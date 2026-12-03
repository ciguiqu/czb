import { env } from "./env";
import OpenAI from "openai";

export function getQwenClient() {
  return new OpenAI({
    apiKey: env.DASHSCOPE_API_KEY,
    baseURL: env.ALI_BASE_URL,
  });
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

/**
 * 流式对话：返回一个 ReadableStream，前端用 fetch reader 逐块读取。
 * 每个 chunk 以 "data: " 开头、"\n\n" 结尾（SSE 风格），事件类型通过前缀区分：
 *   data: {"type":"delta","text":"..."}
 *   data: {"type":"done"}
 *   data: {"type":"error","msg":"..."}
 */
export async function streamChatCompletion(
  messages: ChatMessage[]
): Promise<ReadableStream<Uint8Array>> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) =>
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(obj)}\n\n`)
        );
      try {
        if (!env.DASHSCOPE_API_KEY) {
          send({ type: "error", msg: "未配置 DASHSCOPE_API_KEY" });
          controller.close();
          return;
        }
        const client = getQwenClient();
        const stream = await client.chat.completions.create({
          model: env.ALI_MODEL,
          messages,
          stream: true,
        });
        for await (const chunk of stream) {
          const text = chunk.choices?.[0]?.delta?.content;
          if (text) send({ type: "delta", text });
        }
        send({ type: "done" });
      } catch (e: any) {
        send({ type: "error", msg: String(e?.message || e).slice(0, 120) });
      } finally {
        controller.close();
      }
    },
  });
}
