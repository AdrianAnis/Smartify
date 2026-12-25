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

export interface AiImage {
  id: string;
  dataUrl: string;
}

export interface AiJsonRequest {
  system: string;
  user: string;
  images?: AiImage[];
  maxTokens: number;
}

export interface AiTextProvider {
  completeJson(request: AiJsonRequest): Promise<AiJsonCompletion>;
}

export class AiProviderError extends Error {}

export function getAiProvider(): AiTextProvider {
  return deepseekProvider;
}
