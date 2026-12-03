"use client";
import { useEffect, useRef, useState } from "react";
import { useChatStore } from "@/stores/useChatStore";
import { useAppStore } from "@/stores/useAppStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { CAMPUS_TEMPLATES } from "@/lib/templates";
import RecorderButton from "@/components/RecorderButton";
import MicRecorder from "@/components/MicRecorder";
import ChatContent from "@/components/ChatContent";
import TtsPlayer from "@/components/TtsPlayer";
import Logo from "@/components/Logo";
import { blobToWav, resampleTo16kMono } from "@/lib/audio-utils";
import { useTtsPlayer } from "@/stores/useTtsPlayer";

type InputMode = "text" | "voice";
type TextAction = "chat" | "tts" | "asr";
type VoiceAction = "chat" | "asr";

export default function DashboardPage() {
  const {
    messages, mode, setMode, docContext, docName, setDoc, clearDoc,
    appendUser, appendAssistant, updateLastAssistant, clear,
  } = useChatStore();
  const { voice, soundEnabled, location, currentTime, setCurrentTime } = useAppStore();
  const user = useAuthStore((s) => s.user);

  const [inputMode, setInputMode] = useState<InputMode>("text");
  const [textAction, setTextAction] = useState<TextAction>("chat");
  const [voiceAction, setVoiceAction] = useState<VoiceAction>("chat");
  const [text, setText] = useState("");
  const [ttsText, setTtsText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [transcript, setTranscript] = useState("");
  const [uploadedAudio, setUploadedAudio] = useState<{ file: File; name: string } | null>(null);
  const [duration, setDuration] = useState(5);
  const bottomRef = useRef<HTMLDivElement>(null);

  // 时钟
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      const week = ["日", "一", "二", "三", "四", "五", "六"][d.getDay()];
      setCurrentTime(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
          d.getDate()
        ).padStart(2, "0")} ${d.toTimeString().slice(0, 8)} 星期${week}`
      );
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [setCurrentTime]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendChat() {
    const content = text.trim();
    if (!content || busy) return;
    setErr("");
    appendUser(content);
    setText("");
    setBusy(true);
    // 先追加空 assistant 消息
    appendAssistant("");
    try {
      const r = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: content,
          mode,
          history: messages.slice(-20).map((m) => ({
            role: m.role === "user" ? "user" : "assistant",
            content: m.content,
          })),
          location,
          currentTime,
          docContext,
        }),
      });
      if (!r.body) throw new Error("无响应");
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          const m = line.match(/data: (.+)/);
          if (!m) continue;
          try {
            const obj = JSON.parse(m[1]);
            if (obj.type === "delta") updateLastAssistant(obj.text);
            else if (obj.type === "error") setErr(obj.msg);
          } catch {}
        }
      }
      // TTS 播放最后一条
      if (soundEnabled) {
        const last = useChatStore.getState().messages[
          useChatStore.getState().messages.length - 1
        ];
        if (last?.content) playTts(last.content);
      }
    } catch (e: any) {
      setErr(String(e.message || e));
    } finally {
      setBusy(false);
      clearDoc();
    }
  }

  async function playTts(t: string) {
    try {
      const r = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: t, voice, saveWork: false }),
      });
      if (!r.ok) return;
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      useTtsPlayer.getState().play(url, "AI 语音播报");
    } catch {}
  }

  async function generateTts() {
    if (!ttsText.trim() || busy) return;
    setBusy(true);
    try {
      const r = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: ttsText, voice, saveWork: true }),
      });
      if (!r.ok) throw new Error(await r.text());
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      useTtsPlayer.getState().play(url, "AI 配音");
    } catch (e: any) {
      setErr(String(e.message || e));
    } finally {
      setBusy(false);
    }
  }

  async function handleAudioBlob(blob: Blob, mode: VoiceAction) {
    setBusy(true);
    setErr("");
    try {
      const wav = await blobToWav(blob);
      const form = new FormData();
      form.append("audio", wav, "rec.wav");
      form.append("source", "录音");
      form.append("mode", mode);  // chat=语音输入给AI(不保存)，asr=音频转写(保存)
      const r = await fetch("/api/asr", { method: "POST", body: form });
      const d = await r.json();
      if (!d.ok) throw new Error(d.msg);
      if (mode === "chat") {
        setTimeout(() => {
          // 自动发送
          const ev = new CustomEvent("__auto_send", { detail: d.text });
          window.dispatchEvent(ev);
        }, 100);
      } else {
        setTranscript(d.text);
      }
    } catch (e: any) {
      setErr(String(e.message || e));
    } finally {
      setBusy(false);
    }
  }

  // 监听自动发送事件
  useEffect(() => {
    const handler = (e: any) => {
      const content = e.detail as string;
      if (!content) return;
      appendUser(content);
      updateLastAssistant("");
      fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: content,
          mode,
          history: useChatStore.getState().messages.slice(-20),
          location,
          currentTime,
          docContext,
        }),
      }).then(async (r) => {
        const reader = r.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            const m = line.match(/data: (.+)/);
            if (!m) continue;
            try {
              const obj = JSON.parse(m[1]);
              if (obj.type === "delta") updateLastAssistant(obj.text);
            } catch {}
          }
        }
        // 自动 TTS 播报（跟随开关）
        if (useAppStore.getState().soundEnabled) {
          const last = useChatStore.getState().messages[
            useChatStore.getState().messages.length - 1
          ];
          if (last?.content) playTts(last.content);
        }
        setBusy(false);
      });
      setBusy(true);
    };
    window.addEventListener("__auto_send", handler);
    return () => window.removeEventListener("__auto_send", handler);
  }, [mode, location, currentTime, docContext, appendUser, updateLastAssistant]);

  async function handleDocUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.name.endsWith(".docx")) {
      const mammoth = (await import("mammoth/mammoth.browser")).default;
      const arr = await f.arrayBuffer();
      const res = await mammoth.extractRawText({ arrayBuffer: arr });
      setDoc(res.value, f.name);
    } else {
      const reader = new FileReader();
      reader.onload = () => setDoc(String(reader.result || ""), f.name);
      reader.readAsText(f);
    }
  }

  async function handleTtsFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.name.endsWith(".docx")) {
      const mammoth = (await import("mammoth/mammoth.browser")).default;
      const arr = await f.arrayBuffer();
      const res = await mammoth.extractRawText({ arrayBuffer: arr });
      setTtsText(res.value);
    } else {
      const reader = new FileReader();
      reader.onload = () => setTtsText(String(reader.result || ""));
      reader.readAsText(f);
    }
  }

  function downloadTranscript(format: "txt" | "docx") {
    if (!transcript) return;
    if (format === "txt") {
      const blob = new Blob([transcript], { type: "text/plain;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `语音转写_${Date.now()}.txt`;
      a.click();
    } else {
      // 简单生成 docx：用 HTML 字符串生成 Word 可打开的文件
      const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"></head><body><p>${transcript.replace(/\n/g, "</p><p>")}</p></body></html>`;
      const blob = new Blob(["\ufeff", html], { type: "application/msword" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `语音转写_${Date.now()}.doc`;
      a.click();
    }
  }

  const tplDesc = CAMPUS_TEMPLATES[mode]?.desc;

  return (
    <div>
      {/* 顶部品牌条 */}
      <div className="mb-6 flex flex-col gap-2 rounded-2xl bg-brand-gradient p-5 text-white shadow-zm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Logo size={40} />
          <div>
            <div className="text-xl font-extrabold tracking-wider">智媒工坊</div>
            <div className="text-xs opacity-85">面向校园的多模态融媒体智能助手</div>
          </div>
        </div>
        <div className="self-start rounded-full bg-white/15 px-3 py-1.5 text-xs sm:self-auto">
          📍 {location || "定位中..."}　|　🕒 {currentTime}
        </div>
      </div>

      {err && (
        <div className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/40">
          {err}
        </div>
      )}

      {/* 对话模式 */}
      <div className="mb-5">
        <div className="mb-2 text-sm font-semibold">对话模式</div>
        <select
          className="input-zm w-72"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
        >
          <option value="通用对话">通用对话</option>
          {Object.keys(CAMPUS_TEMPLATES).map((k) => (
            <option key={k} value={k}>{k}</option>
          ))}
        </select>
        <span className="ml-3 text-xs text-slate-500">
          💡 {tplDesc || "通用对话模式：无内置提示词，支持天气查询、自由问答、代码编写等"}
        </span>
      </div>

      {/* 聊天历史 */}
      <div className="mb-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">💬 聊天历史</h2>
          <div className="flex gap-2">
            <button onClick={clear} className="btn-ghost text-xs">🗑 清空当前聊天记录</button>
          </div>
        </div>
        <div className="max-h-[50vh] min-h-[25vh] overflow-y-auto p-2">
          {messages.length === 0 && (
            <div className="rounded-lg bg-indigo-50 py-6 text-center text-sm text-indigo-600 dark:bg-indigo-950/30">
              暂无聊天记录，开始与 AI 对话吧！
            </div>
          )}
          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="chat-user">
                <div className="mb-1 text-xs font-bold text-primary">你</div>
                <div className="whitespace-pre-wrap text-sm">{m.content}</div>
              </div>
            ) : (
              <div key={i} className="chat-assistant">
                <div className="mb-1 text-xs font-bold text-rose-600">AI</div>
                {m.content ? <ChatContent text={m.content} /> : <div className="text-sm">思考中...</div>}
              </div>
            )
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* 输入用途 */}
      <div className="mb-3">
        <div className="mb-2 text-sm font-semibold">请选择输入用途</div>
        <div className="flex gap-4">
          <label className="flex cursor-pointer items-center gap-1.5 text-sm">
            <input
              type="radio"
              checked={textAction === "chat"}
              onChange={() => setTextAction("chat")}
              className="accent-primary"
            />
            💬 发送给 AI
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-sm">
            <input
              type="radio"
              checked={textAction === "tts"}
              onChange={() => setTextAction("tts")}
              className="accent-primary"
            />
            🔊 生成配音
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-sm">
            <input
              type="radio"
              checked={textAction === "asr"}
              onChange={() => setTextAction("asr")}
              className="accent-primary"
            />
            📝 音频转写
          </label>
        </div>
      </div>

      {/* 对话输入 */}
      {textAction === "chat" && (
        <div className="space-y-3">
          <div className="text-xs text-slate-500">📎 对话模式：可上传文档作为上下文，然后输入问题并回车，文档内容会与你的问题一起发送给 AI</div>
          <div>
            <label className="btn-ghost cursor-pointer text-xs">
              📁 上传文档作为参考上下文（.txt / .docx，可选）
              <input type="file" accept=".txt,.md,.docx" hidden onChange={handleDocUpload} />
            </label>
            {docName && (
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs dark:bg-indigo-950/40">
                <span>📎 {docName}（{docContext.length} 字）</span>
                <button onClick={clearDoc} className="text-rose-600">✕</button>
              </div>
            )}
          </div>
          <div>
            <div className="mb-1.5 text-sm font-semibold">请输入你的问题</div>
            <div className="flex gap-2">
              <input
                className="input-zm flex-1"
                placeholder={
                  mode === "通用对话"
                    ? "通用模式：问天气、写代码、聊问题；校园模式：输入活动主题/关键词即可生成文案"
                    : `输入关键词生成「${mode}」...`
                }
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendChat()}
              />
              <MicRecorder onResult={(b) => handleAudioBlob(b, "chat")} onError={setErr} />
              <button onClick={sendChat} disabled={busy} className="btn-brand">
                {busy ? "生成中..." : "发送"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 生成配音 */}
      {textAction === "tts" && (
        <div className="space-y-3">
          <textarea
            className="input-zm h-32"
            placeholder="输入需要配音的文字（建议 ≤450 字），或上传 txt/word 文档"
            value={ttsText}
            onChange={(e) => setTtsText(e.target.value)}
          />
          <label className="btn-ghost block cursor-pointer text-center text-xs">
            📄 上传 txt/word 文档作为配音内容
            <input type="file" accept=".txt,.md,.docx" hidden onChange={handleTtsFileUpload} />
          </label>
          <button onClick={generateTts} disabled={busy} className="btn-brand w-full">
            {busy ? "合成中..." : "🔊 生成配音"}
          </button>
        </div>
      )}

      {/* 音频转写 */}
      {textAction === "asr" && (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500">🎙 录音：</span>
            <MicRecorder variant="bar" onResult={(b) => handleAudioBlob(b, "asr")} onError={setErr} />
          </div>
          <label className="btn-ghost block cursor-pointer text-center text-xs">
            📂 或上传音频文件（mp3/m4a/wav，自动转格式识别）
            <input
              type="file"
              accept="audio/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setUploadedAudio({ file: f, name: f.name });
              }}
            />
          </label>
          {uploadedAudio && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="truncate">📎 {uploadedAudio.name}</span>
                <button
                  onClick={async () => {
                    setBusy(true);
                    setErr("");
                    try {
                      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
                      const arr = await uploadedAudio.file.arrayBuffer();
                      const audioBuf = await ctx.decodeAudioData(arr);
                      const wav = await resampleTo16kMono(audioBuf);
                      await handleAudioBlob(wav, "asr");
                    } catch (err: any) {
                      setErr("音频解码失败：" + (err.message || err));
                    } finally {
                      setBusy(false);
                    }
                  }}
                  disabled={busy}
                  className="btn-brand shrink-0 px-4 py-1.5 text-xs"
                >
                  {busy ? "识别中..." : "🎙 开始转写"}
                </button>
              </div>
            </div>
          )}
          {transcript && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <div className="section-title mb-0">📄 转写结果</div>
                <div className="flex gap-2">
                  <button onClick={() => downloadTranscript("txt")} className="btn-ghost text-xs">📥 下载 TXT</button>
                  <button onClick={() => downloadTranscript("docx")} className="btn-ghost text-xs">📥 下载 Word</button>
                </div>
              </div>
              <textarea className="input-zm h-32" value={transcript} readOnly />
            </div>
          )}
        </div>
      )}

      {/* 语音播报播放器（输入框下方） */}
      <div className="mt-6">
        <TtsPlayer />
      </div>
    </div>
  );
}
