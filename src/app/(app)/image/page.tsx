"use client";
import { useState } from "react";

interface HistoryItem {
  time: string;
  prompt: string;
  imageBase64: string;
  size: string;
}

export default function ImagePage() {
  const [prompt, setPrompt] = useState("");
  const [negative, setNegative] = useState("");
  const [size, setSize] = useState("1024*1024");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [current, setCurrent] = useState<HistoryItem | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  async function generate() {
    if (!prompt.trim() || busy) return;
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, negativePrompt: negative, size }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.msg);
      const item: HistoryItem = {
        time: new Date().toLocaleString(),
        prompt,
        imageBase64: d.imageBase64,
        size,
      };
      setCurrent(item);
      setHistory((h) => [item, ...h]);
    } catch (e: any) {
      setErr(String(e.message || e));
    } finally {
      setBusy(false);
    }
  }

  function download(item: HistoryItem) {
    const a = document.createElement("a");
    a.href = item.imageBase64;
    a.download = `qwen_image_${Date.now()}.png`;
    a.click();
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-2xl font-bold">🎨 通义万相文生图</h1>
        <p className="text-sm text-slate-500">输入描述，AI 为你生成图像</p>
      </div>

      {err && (
        <div className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/40">
          {err}
        </div>
      )}

      <div className="card-zm mb-4 grid gap-3 md:grid-cols-2">
        <textarea
          className="input-zm h-32"
          placeholder="📝 正面提示词，如：一间有着精致窗户的花店..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <textarea
          className="input-zm h-32"
          placeholder="🚫 负面提示词，如：模糊，变形，水印..."
          value={negative}
          onChange={(e) => setNegative(e.target.value)}
        />
        <select
          className="input-zm md:col-span-2"
          value={size}
          onChange={(e) => setSize(e.target.value)}
        >
          {["1024*1024", "1280*1280", "1024*1536", "1536*1024"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button onClick={generate} disabled={busy} className="btn-brand md:col-span-2">
          {busy ? "生成中（约 30-60 秒）..." : "🎨 生成图片"}
        </button>
      </div>

      {current && (
        <div className="card-zm mb-4">
          <div className="section-title">当前结果</div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current.imageBase64} alt={current.prompt} className="mx-auto rounded-lg" />
          <div className="mt-2 text-xs text-slate-500">
            {current.prompt}（{current.size}）
          </div>
          <button onClick={() => download(current)} className="btn-ghost mt-2 text-sm">
            💾 下载
          </button>
        </div>
      )}

      {history.length > 0 && (
        <div>
          <div className="section-title">📜 历史生成</div>
          <div className="grid gap-3 md:grid-cols-2">
            {history.map((h, i) => (
              <div key={i} className="card-zm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={h.imageBase64} alt={h.prompt} className="w-full rounded-lg" />
                <div className="mt-2 truncate text-xs text-slate-500">{h.prompt}</div>
                <button onClick={() => download(h)} className="btn-ghost mt-2 text-xs">
                  💾 下载
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
