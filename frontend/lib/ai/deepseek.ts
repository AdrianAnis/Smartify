import "server-only";
import { z } from "zod";
import { AiProviderError, type AiJsonCompletion, type AiJsonRequest, type AiTextProvider } from "./provider";

const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";
const REQUEST_TIMEOUT_MS = 60_000;

const deepseekResponseSchema = z.object({
  model: z.string().optional(),
  choices: z
    .array(z.object({ message: z.object({ content: z.string().nullable() }) }))
    .min(1),
  usage: z
    .object({
      prompt_tokens: z.number().int().nonnegative(),
      completion_tokens: z.number().int().nonnegative(),
    })
    .optional(),
});

function getModel() {
  return process.env.DEEPSEEK_MODEL || "deepseek-chat";
}

async function completeJson(request: AiJsonRequest): Promise<AiJsonCompletion> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new AiProviderError("Layanan AI belum dikonfigurasi");
  }

  const model = getModel();
  let response: Response;
  try {
    response = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: request.system },
          { role: "user", content: request.user },
        ],
        response_format: { type: "json_object" },
        max_tokens: request.maxTokens,
        temperature: 0.3,
        stream: false,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    console.error("DeepSeek request failed:", error);
    throw new AiProviderError("Layanan AI sedang bermasalah. Silakan coba beberapa saat lagi.");
  }

  if (!response.ok) {
    console.error("DeepSeek responded with status", response.status);
    throw new AiProviderError("Layanan AI sedang bermasalah. Silakan coba beberapa saat lagi.");
  }

  const parsed = deepseekResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    console.error("DeepSeek response shape invalid:", parsed.error.message);
    throw new AiProviderError("Respons layanan AI tidak dapat dibaca. Silakan coba lagi.");
  }

  const content = parsed.data.choices[0].message.content;
  if (!content) {
    throw new AiProviderError("Layanan AI tidak mengembalikan hasil. Silakan coba lagi.");
  }

  return {
    content,
    usage: {
      model: parsed.data.model ?? model,
      promptTokens: parsed.data.usage?.prompt_tokens ?? 0,
      completionTokens: parsed.data.usage?.completion_tokens ?? 0,
    },
  };
}

export const deepseekProvider: AiTextProvider = { completeJson };
