"use client";
import { useTtsPlayer } from "@/stores/useTtsPlayer";

function fmt(t: number) {
  if (!t || isNaN(t)) return "0:00";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function TtsPlayer() {
  const { url, title, playing, currentTime, duration, toggle, stop, setTime } =
    useTtsPlayer();

  if (!url) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="flex items-center gap-3">
        <button
          onClick={toggle}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent-purple text-white shadow-lg hover:scale-105 transition"
          title={playing ? "暂停" : "继续"}
        >
          {playing ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between text-xs">
            <span className="truncate font-medium">🔊 {title}</span>
            <span className="shrink-0 text-slate-500">
              {fmt(currentTime)} / {fmt(duration)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={currentTime}
            onChange={(e) => setTime(Number(e.target.value))}
            className="mt-1 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-primary dark:bg-slate-700"
          />
        </div>

        <button
          onClick={() => {
            const a = document.createElement("a");
            a.href = url;
            a.download = `AI配音_${Date.now()}.mp3`;
            a.click();
          }}
          className="shrink-0 rounded-lg px-2 py-1 text-xs text-primary hover:bg-primary/10"
          title="下载 MP3"
        >
          💾
        </button>
        <button
          onClick={stop}
          className="shrink-0 rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          title="关闭播报"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
