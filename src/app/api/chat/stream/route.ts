/**
 * AI 对话流式 API（SSE）
 * 支持：通用对话、校园文案模板、天气查询
 * 地域补全优先级：当前输入 > 历史消息 > 前端传入位置(IP/手动)
 */
import { getSessionEmail } from "@/lib/auth";
import { streamChatCompletion, ChatMessage } from "@/lib/qwen";
import { CAMPUS_TEMPLATES } from "@/lib/templates";
import { classifyQuestionType, parseTimeKeyword } from "@/lib/classifier";
import { extractCandidateLocation, verifyLocation, getWeatherByAdcode, getWeatherInfo } from "@/lib/amap";
import { addWork } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  // 1. 鉴权：从 httpOnly cookie 读取 JWT
  const email = await getSessionEmail();
  if (!email) return new Response("Unauthorized", { status: 401 });

  // 2. 解析请求体
  const body = await req.json().catch(() => ({}));
  const userInput: string = String(body.input || "").trim();
  const mode: string = String(body.mode || "通用对话");
  const history: ChatMessage[] = Array.isArray(body.history) ? body.history : [];
  const currentLocation: string = String(body.location || "");  // 前端传入的位置（IP/手动校准）
  const currentTime: string = String(body.currentTime || "");
  const docContext: string = String(body.docContext || "");  // 上传文档的上下文

  if (!userInput) {
    return new Response("empty input", { status: 400 });
  }

  // 3. 校园文案模板模式：直接用模板 system prompt 生成
  if (mode !== "通用对话" && CAMPUS_TEMPLATES[mode]) {
    const tpl = CAMPUS_TEMPLATES[mode];
    const messages: ChatMessage[] = [
      { role: "system", content: tpl.system_prompt },
      {
        role: "user",
        content: `请基于以下核心关键词生成「${mode}」：${userInput}`,
      },
    ];
    const stream = await streamChatCompletion(messages);
    // 用一个 tee 收集完整文本，结束后入库
    const ts = new TextDecoder();
    let full = "";
    const reader = stream.getReader();
    const output = new ReadableStream<Uint8Array>({
      async start(controller) {
        const enc = new TextEncoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const text = ts.decode(value, { stream: true });
          for (const line of text.split("\n\n")) {
            const m = line.match(/data: (.+)/);
            if (!m) continue;
            try {
              const obj = JSON.parse(m[1]);
              if (obj.type === "delta") full += obj.text;
            } catch {}
          }
          controller.enqueue(value);
        }
        if (full && !full.startsWith("❌")) {
          try {
            addWork(
              email,
              "校园文案",
              `${mode}｜${userInput.slice(0, 20)}`,
              full,
              null,
              null,
              null,
              { template: mode, keywords: userInput }
            );
          } catch {}
        }
        controller.close();
      },
    });
    return new Response(output, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  }

  // 通用对话：天气识别
  const finalUserText = docContext
    ? `【参考文档】\n${docContext}\n\n【我的问题】\n${userInput}`
    : userInput;

  // 4. 分类问题类型：天气类 vs 普通对话
  const qType = classifyQuestionType(finalUserText);
  let messages: ChatMessage[] = [
    {
      role: "system",
      content:
        "你是友好的智能助手，能理解上下文进行多轮对话，语气亲切自然。回答普通问题保持简洁口语化（1-2句话）；涉及代码、公式、配置时，必须使用 Markdown 代码块格式包裹，并标注对应语言类型。",
    },
  ];
  // 历史消息只取最近20条，避免超长，且只保留 user/assistant
  for (const m of history.slice(-20)) {
    if (m.role === "user" || m.role === "assistant") {
      messages.push({ role: m.role, content: m.content });
    }
  }

  // ============ 天气查询路径 ============
  if (qType === "weather") {
    // 地域补全优先级：当前输入 > 历史消息 > 前端传入位置(IP/手动)
    let verified: { name: string; adcode: string; address: string } | null = null;

    // 第一优先级：从当前用户输入提取地名
    const candidate = extractCandidateLocation(finalUserText);
    if (candidate) verified = await verifyLocation(candidate);

    // 第二优先级：当前输入没地名，从历史 user 消息里找最近提到的城市
    if (!verified) {
      for (let i = history.length - 1; i >= 0; i--) {
        const h = history[i];
        if (h.role !== "user") continue;
        const histCandidate = extractCandidateLocation(h.content);
        if (histCandidate) {
          const v = await verifyLocation(histCandidate);
          if (v) { verified = v; break; }
        }
      }
    }

    // 解析时间关键词（今天/明天/后天）
    const offset = parseTimeKeyword(finalUserText);
    let weatherText: string;
    let displayName: string;
    if (verified) {
      // 高德确认过的城市：直接用 adcode 查天气
      displayName = verified.name;
      weatherText = await getWeatherByAdcode(verified.adcode, verified.name, offset);
    } else {
      // 兜底：用前端传入的位置（IP 定位或手动校准）
      displayName = currentLocation;
      weatherText = await getWeatherInfo(currentLocation, offset);
    }
    // 前缀：天气数据直接发，再让 AI 补充外景拍摄建议
    const prefix = `🌤 ${displayName} 的天气：${weatherText}\n\n💡 外景拍摄建议：\n`;
    messages.push({
      role: "user",
      content: `基于以下天气信息，给用户提供外景拍摄建议（防晒/雨伞/穿搭等），简洁：\n用户问题：${finalUserText}\n天气：${weatherText}`,
    });
    const raw = await streamChatCompletion(messages);
    // 把天气前缀先发出去，再转发 AI 的流式建议
    const enc = new TextEncoder();
    const out = new ReadableStream<Uint8Array>({
      async start(controller) {
        controller.enqueue(
          enc.encode(`data: ${JSON.stringify({ type: "delta", text: prefix })}\n\n`)
        );
        const reader = raw.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          controller.enqueue(value);
        }
        controller.close();
      },
    });
    return new Response(out, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  }

  // ============ 普通对话路径 ============
  // 地域补全优先级：当前输入 > 历史消息 > 前端传入位置
  let inferredLocation = currentLocation;
  // 1. 先从当前输入提取地名
  const curCandidate = extractCandidateLocation(finalUserText);
  if (curCandidate) {
    const v = await verifyLocation(curCandidate);
    if (v) inferredLocation = v.name;
  }
  // 2. 当前输入没地名，从历史消息找最近的
  if (inferredLocation === currentLocation) {
    for (let i = history.length - 1; i >= 0; i--) {
      const h = history[i];
      if (h.role !== "user") continue;
      const c = extractCandidateLocation(h.content);
      if (c) {
        const v = await verifyLocation(c);
        if (v) { inferredLocation = v.name; break; }
      }
    }
  }
  messages.push({
    role: "user",
    content: `用户问题：${finalUserText}\n参考信息：当前位置【${inferredLocation}】，当前时间【${currentTime}】`,
  });
  const stream = await streamChatCompletion(messages);
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
