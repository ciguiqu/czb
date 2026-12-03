/**
 * 百度语音服务：ASR 语音识别 + TTS 语音合成
 * ASR 走 Python SDK
 * TTS 走 Node fetch 直接调百度 REST API
 */
import { env } from "./env";
import { execFile } from "child_process";
import { promisify } from "util";
import { writeFileSync, mkdirSync } from "fs";
import path from "path";
const execFileAsync = promisify(execFile);

// 录音和播报文件目录，每次覆盖 latest.wav / latest.mp3
const RECORD_DIR = path.join(process.cwd(), "data", "recordings");
const TTS_DIR = path.join(process.cwd(), "data", "tts");
mkdirSync(RECORD_DIR, { recursive: true });
mkdirSync(TTS_DIR, { recursive: true });

/** 百度 access_token 缓存（有效期 30 天，提前 1 分钟刷新） */
let cachedToken: { token: string; expireAt: number } | null = null;
async function getBaiduToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expireAt - 60_000) return cachedToken.token;
  const r = await fetch(
    `https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${env.BAIDU_API_KEY}&client_secret=${env.BAIDU_SECRET_KEY}`,
    { method: "POST" }
  );
  const data = await r.json();
  if (!data.access_token) throw new Error("获取百度 token 失败");
  cachedToken = { token: data.access_token, expireAt: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

/**
 * 语音识别：WAV Buffer → 百度短语音识别 REST API（纯 Node）
 */
export async function recognizeWav(wavBuffer: Buffer): Promise<string> {
  const wavPath = path.join(RECORD_DIR, "latest.wav");
  writeFileSync(wavPath, wavBuffer);  // 每次覆盖
  const token = await getBaiduToken();
  const speechBase64 = wavBuffer.toString("base64");
  const body = {
    format: "wav",
    rate: 16000,
    channel: 1,
    cuid: "zhimei-web",
    token,
    speech: speechBase64,
    len: wavBuffer.length,
  };
  const r = await fetch("https://vop.baidu.com/server_api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  if (data.err_no === 0) return (data.result || []).join("").trim();
  throw new Error(`ASR 失败 [${data.err_no}] ${data.err_msg || ""}`);
}

/**
 * 语音合成：文字 → MP3 Buffer
 * per: 发音人（0=普通女声, 1=普通男声, 3=情感女声, 4=情感男声）
 */
export async function synthesizeTts(text: string, per: number): Promise<Buffer> {
  const token = await getBaiduToken();
  const url = `https://tsn.baidu.com/text2audio?access_token=${token}`;
  const body = new URLSearchParams({
    tex: text, tok: token, cuid: "zhimei-web", ctp: "1",
    lan: "zh", spd: "5", pit: "5", vol: "8", per: String(per), aue: "3",
  });
  const r = await fetch(url, { method: "POST", body });
  const ct = r.headers.get("content-type") || "";
  if (ct.includes("audio")) {
    const buf = Buffer.from(await r.arrayBuffer());
    writeFileSync(path.join(TTS_DIR, "latest.mp3"), buf);  // 每次覆盖
    return buf;
  }
  const data = await r.json().catch(() => ({}));
  throw new Error(`TTS 失败 [${data.err_no}] ${data.err_msg || ""}`);
}
