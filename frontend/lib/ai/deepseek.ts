import "server-only";
import { z } from "zod";
import {
  AiProviderError,
  type AiChatCompletion,
  type AiChatMessage,
  type AiChatRequest,
  type AiJsonCompletion,
  type AiJsonRequest,
  type AiTextProvider,
  type AiUsage,
} from "./provider";

const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";
const REQUEST_TIMEOUT_MS = 60_000;
const UNAVAILABLE = "Layanan AI sedang bermasalah. Silakan coba beberapa saat lagi.";

const toolCallSchema = z.object({
  id: z.string(),
  type: z.literal("function"),
  function: z.object({ name: z.string(), arguments: z.string() }),
});

const deepseekResponseSchema = z.object({
  model: z.string().optional(),
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().nullable(),
          tool_calls: z.array(toolCallSchema).nullish(),
        }),
      }),
    )
    .min(1),
  usage: z
    .object({
      prompt_tokens: z.number().int().nonnegative(),
      completion_tokens: z.number().int().nonnegative(),
    })
    .optional(),
});

type DeepseekResponse = z.infer<typeof deepseekResponseSchema>;

function getModel() {
  return process.env.DEEPSEEK_MODEL || "deepseek-chat";
}

async function callDeepseek(body: Record<string, unknown>): Promise<{ data: DeepseekResponse; usage: AiUsage }> {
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
      body: JSON.stringify({ model, stream: false, ...body }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    console.error("DeepSeek request failed:", error);
    throw new AiProviderError(UNAVAILABLE);
  }

  if (!response.ok) {
    console.error("DeepSeek responded with status", response.status);
    throw new AiProviderError(UNAVAILABLE);
  }

  const parsed = deepseekResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    console.error("DeepSeek response shape invalid:", parsed.error.message);
    throw new AiProviderError("Respons layanan AI tidak dapat dibaca. Silakan coba lagi.");
  }

  return {
    data: parsed.data,
    usage: {
      model: parsed.data.model ?? model,
      promptTokens: parsed.data.usage?.prompt_tokens ?? 0,
      completionTokens: parsed.data.usage?.completion_tokens ?? 0,
    },
  };
}

function toUserContent({ user, images }: AiJsonRequest) {
  if (!images?.length) return user;
  return [
    { type: "text", text: user },
    ...images.flatMap((image) => [
      { type: "text", text: `Gambar ${image.id}:` },
      { type: "image_url", image_url: { url: image.dataUrl } },
    ]),
  ];
}

async function completeJson(request: AiJsonRequest): Promise<AiJsonCompletion> {
  const { data, usage } = await callDeepseek({
    messages: [
      { role: "system", content: request.system },
      { role: "user", content: toUserContent(request) },
    ],
    response_format: { type: "json_object" },
    max_tokens: request.maxTokens,
    temperature: 0.3,
  });

  const content = data.choices[0].message.content;
  if (!content) {
    throw new AiProviderError("Layanan AI tidak mengembalikan hasil. Silakan coba lagi.");
  }
  return { content, usage };
}

function toDeepseekMessage(message: AiChatMessage) {
  if (message.role === "tool") {
    return { role: "tool", tool_call_id: message.toolCallId, content: message.content };
  }
  if (message.role === "assistant" && message.toolCalls?.length) {
    return {
      role: "assistant",
      content: message.content,
      tool_calls: message.toolCalls.map((call) => ({
        id: call.id,
        type: "function",
        function: { name: call.name, arguments: call.arguments },
      })),
    };
  }
  return { role: message.role, content: message.content };
}

async function chat(request: AiChatRequest): Promise<AiChatCompletion> {
  const { data, usage } = await callDeepseek({
    messages: request.messages.map(toDeepseekMessage),
    tools: request.tools.map((tool) => ({
      type: "function",
      function: { name: tool.name, description: tool.description, parameters: tool.parameters },
    })),
    max_tokens: request.maxTokens,
    temperature: 0.3,
  });

  const message = data.choices[0].message;
  return {
    content: message.content ?? "",
    toolCalls: (message.tool_calls ?? []).map((call) => ({
      id: call.id,
      name: call.function.name,
      arguments: call.function.arguments,
    })),
    usage,
  };
}

export const deepseekProvider: AiTextProvider = { completeJson, chat };
