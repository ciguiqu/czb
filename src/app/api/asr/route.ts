import { NextResponse } from "next/server";
import { getSessionEmail } from "@/lib/auth";
import { recognizeWav } from "@/lib/baidu";
import { addWork } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const email = await getSessionEmail();
  if (!email) return NextResponse.json({ ok: false, msg: "未登录" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("audio");
  const source = String(form.get("source") || "录音");
  if (!file || typeof file === "string")
    return NextResponse.json({ ok: false, msg: "未收到音频文件" }, { status: 400 });

  const buf = Buffer.from(await (file as File).arrayBuffer());
  try {
    const text = await recognizeWav(buf);
    const asrMode = String(form.get("mode") || "asr");
    // 只有音频转写模式才保存作品，语音输入给AI不保存
    if (asrMode === "asr") {
      addWork(
        email,
        "语音转写",
        `音频转写｜${(file as File).name || source}`,
        text,
        null,
        null,
        null,
        { source }
      );
    }
    return NextResponse.json({ ok: true, text });
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, msg: String(e.message || e).slice(0, 120) },
      { status: 500 }
    );
  }
}
