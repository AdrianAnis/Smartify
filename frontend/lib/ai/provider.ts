import { deepseekProvider } from "./deepseek";

export interface AiUsage {
  model: string;
  promptTokens: number;
  completionTokens: number;
}

export interface AiJsonCompletion {
  content: string;
  usage: AiUsage;
}

export interface AiJsonRequest {
  system: string;
  user: string;
  maxTokens: number;
}

export interface AiTextProvider {
  completeJson(request: AiJsonRequest): Promise<AiJsonCompletion>;
}

export class AiProviderError extends Error {}

export function getAiProvider(): AiTextProvider {
  return deepseekProvider;
}
