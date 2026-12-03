import { getSessionEmail } from "@/lib/auth";
import { synthesizeTts } from "@/lib/baidu";
import { cleanTextForSpeech } from "@/lib/tts-clean";
import { VOICE_STYLES } from "@/lib/env";
import { addWork } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const email = await getSessionEmail();
  if (!email) return new Response("Unauthorized", { status: 401 });

  const { text, voice = "默认女声", saveWork = false } = await req.json();
  if (!text || !String(text).trim())
    return new Response("empty text", { status: 400 });

  const cleaned = cleanTextForSpeech(String(text));
  if (!cleaned) return new Response("no valid text", { status: 400 });

  try {
    const mp3 = await synthesizeTts(cleaned, VOICE_STYLES[voice] ?? 0);
    if (saveWork) {
      addWork(
        email,
        "AI配音",
        `AI配音｜${String(text).slice(0, 20)}`,
        String(text),
        mp3,
        `AI配音_${Date.now()}.mp3`,
        "audio/mpeg",
        { voice }
      );
    }
    return new Response(new Uint8Array(mp3), {
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Disposition": `attachment; filename="tts.mp3"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e: any) {
    return new Response(String(e.message || e), { status: 500 });
  }
}
