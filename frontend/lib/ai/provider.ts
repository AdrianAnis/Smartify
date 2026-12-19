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

export interface AiToolCall {
  id: string;
  name: string;
  arguments: string;
}

export type AiChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string; toolCalls?: AiToolCall[] }
  | { role: "tool"; toolCallId: string; content: string };

export interface AiToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface AiChatRequest {
  messages: AiChatMessage[];
  tools: AiToolDefinition[];
  maxTokens: number;
}

export interface AiChatCompletion {
  content: string;
  toolCalls: AiToolCall[];
  usage: AiUsage;
}

export interface AiTextProvider {
  completeJson(request: AiJsonRequest): Promise<AiJsonCompletion>;
  chat(request: AiChatRequest): Promise<AiChatCompletion>;
}

export class AiProviderError extends Error {}

export function getAiProvider(): AiTextProvider {
  return deepseekProvider;
}
