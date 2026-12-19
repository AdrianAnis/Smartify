import "server-only";
import { AiProviderError, getAiProvider, type AiImage, type AiUsage } from "./provider";

export type JsonCheck<T> = { value: T } | { errors: string[] };

export interface JsonTaskInput<T> {
  label: string;
  system: string;
  buildUser: (previousErrors: string[]) => string;
  images?: AiImage[];
  maxTokens: number;
  attempts: number;
  check: (json: unknown) => JsonCheck<T>;
}

export class JsonTaskError extends Error {
  constructor(
    message: string,
    readonly kind: "provider" | "invalid",
  ) {
    super(message);
  }
}

function addUsage(total: AiUsage | null, next: AiUsage): AiUsage {
  if (!total) return next;
  return {
    model: next.model,
    promptTokens: total.promptTokens + next.promptTokens,
    completionTokens: total.completionTokens + next.completionTokens,
  };
}

export async function runJsonTask<T>(input: JsonTaskInput<T>): Promise<{ value: T; usage: AiUsage }> {
  const provider = getAiProvider();
  let previousErrors: string[] = [];
  let usage: AiUsage | null = null;

  for (let attempt = 1; attempt <= input.attempts; attempt++) {
    let completion;
    try {
      completion = await provider.completeJson({
        system: input.system,
        user: input.buildUser(previousErrors),
        images: input.images,
        maxTokens: input.maxTokens,
      });
    } catch (error) {
      if (error instanceof AiProviderError) throw new JsonTaskError(error.message, "provider");
      throw error;
    }

    usage = addUsage(usage, completion.usage);

    let json: unknown;
    try {
      json = JSON.parse(completion.content);
    } catch {
      previousErrors = ["respons bukan JSON yang valid"];
      continue;
    }

    const result = input.check(json);
    if ("value" in result) return { value: result.value, usage };

    console.warn(`${input.label} output invalid (attempt ${attempt}):`, result.errors);
    previousErrors = result.errors;
  }

  throw new JsonTaskError(`${input.label} output invalid`, "invalid");
}
