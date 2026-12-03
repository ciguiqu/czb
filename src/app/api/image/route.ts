import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { getSessionEmail } from "@/lib/auth";
import { addWork } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const email = await getSessionEmail();
  if (!email) return NextResponse.json({ ok: false, msg: "未登录" }, { status: 401 });

  const { prompt, negativePrompt = "", size = "1024*1024" } = await req.json();
  if (!prompt || !prompt.trim())
    return NextResponse.json({ ok: false, msg: "图片描述不能为空" }, { status: 400 });
  if (!env.DASHSCOPE_API_KEY)
    return NextResponse.json({ ok: false, msg: "未配置 DASHSCOPE_API_KEY" }, { status: 500 });

  const headers = {
    Authorization: `Bearer ${env.DASHSCOPE_API_KEY}`,
    "Content-Type": "application/json",
  };
  const payload: Record<string, unknown> = {
    model: env.DASHSCOPE_IMAGE_MODEL,
    input: {
      messages: [
        { role: "user", content: [{ text: prompt.trim() }] },
      ],
    },
    parameters: {
      prompt_extend: true,
      watermark: false,
      n: 1,
      size,
    },
  };
  if (negativePrompt)
    (payload.parameters as Record<string, unknown>).negative_prompt = negativePrompt;

  try {
    const r = await fetch(env.DASHSCOPE_V2_API_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(90_000),
    });
    const result = await r.json();
    const url: string | undefined =
      result?.output?.choices?.[0]?.message?.content
        ?.find((c: any) => c.image)?.image;
    if (!url) {
      return NextResponse.json(
        { ok: false, msg: `生成失败：${JSON.stringify(result).slice(0, 150)}` },
        { status: 502 }
      );
    }
    const imgResp = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    const imgBuf = Buffer.from(await imgResp.arrayBuffer());

    addWork(
      email,
      "生成图片",
      prompt.slice(0, 30),
      prompt,
      imgBuf,
      `qwen_image_${Date.now()}.png`,
      "image/png",
      { negativePrompt, model: env.DASHSCOPE_IMAGE_MODEL, size }
    );

    return NextResponse.json({
      ok: true,
      imageUrl: url,
      imageBase64: `data:image/png;base64,${imgBuf.toString("base64")}`,
    });
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, msg: `生成失败：${String(e.message || e).slice(0, 120)}` },
      { status: 500 }
    );
  }
}
