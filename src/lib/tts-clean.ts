import { MAX_SYNTH_TEXT_LENGTH } from "./env";

/** 清洗文本用于 TTS：去 markdown / emoji / 链接，压缩空白 */
export function cleanTextForSpeech(text: string): string {
  if (!text) return "";
  let t = text;
  t = t.replace(/https?:\/\/\S+/g, "");
  t = t.replace(/\*\*(.*?)\*\*/g, "$1");
  t = t.replace(/\*(.*?)\*/g, "$1");
  t = t.replace(/^#+\s*/gm, "");
  t = t.replace(/[`>~]/g, "");
  t = t.replace(/^[-=]{3,}$/gm, "");
  // 去 emoji（粗略）
  t = t.replace(
    /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu,
    ""
  );
  t = t.replace(/[\x00-\x08\x0b-\x1f\x7f]/g, "");
  t = t.replace(/\n{2,}/g, "。");
  t = t.replace(/\n/g, "，");
  t = t.replace(/\s+/g, " ");
  t = t.replace(/，{2,}/g, "，");
  t = t.replace(/。{2,}/g, "。");
  t = t.replace(/，。/g, "。");
  t = t.replace(/[|｜]/g, "，");
  t = t.replace(/——/g, "，").replace(/—/g, "，");
  t = t.trim();
  t = t.replace(/[(（].*?小贴士.*?[)）]/g, "");
  t = t.replace(/注：.*$/gm, "");
  if (t.length > MAX_SYNTH_TEXT_LENGTH) {
    const suffix = "，内容过长已截断";
    t = t.slice(0, MAX_SYNTH_TEXT_LENGTH - suffix.length) + suffix;
  }
  return t;
}
