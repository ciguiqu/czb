"use client";
import { useRef, useState, useEffect } from "react";

interface Props {
  onResult: (blob: Blob) => void;
  onError?: (msg: string) => void;
  variant?: "icon" | "bar";  // icon=小图标(输入框旁)，bar=横条(音频转写用)
}

/**
 * 录音组件：点击开始录音，显示波形图，点 X 停止
 * 不预设时长，手动停止
 */
export default function MicRecorder({ onResult, onError, variant = "icon" }: Props) {
  const [recording, setRecording] = useState(false);
  const [bars, setBars] = useState<number[]>(Array(20).fill(0.1));
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  function drawWave() {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);
    // 取前20个频段做波形
    const newBars: number[] = [];
    for (let i = 0; i < 20; i++) {
      newBars.push(Math.max(0.05, data[Math.floor(i * 2)] / 255));
    }
    setBars(newBars);
    rafRef.current = requestAnimationFrame(drawWave);
  }

  async function start() {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        onError?.("麦克风需要 HTTPS 环境：请用公网地址访问");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        stream.getTracks().forEach((t) => t.stop());
        onResult(blob);
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);

      // 初始化波形
      audioCtxRef.current = new AudioContext();
      const source = audioCtxRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioCtxRef.current.createAnalyser();
      analyserRef.current.fftSize = 64;
      source.connect(analyserRef.current);
      drawWave();
    } catch (e: any) {
      onError?.(`麦克风不可用：${e.message || e}`);
    }
  }

  function stop() {
    if (recRef.current?.state === "recording") recRef.current.stop();
    setRecording(false);
    cancelAnimationFrame(rafRef.current);
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }

  if (!recording) {
    if (variant === "bar") {
      return (
        <button
          type="button"
          onClick={start}
          className="btn-brand w-full"
        >
          🎙 点击开始录音
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={start}
        title="语音输入"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-primary/10 hover:text-primary dark:bg-slate-800"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="23" />
        </svg>
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-lg bg-rose-50 px-3 py-2 dark:bg-rose-950/30">
      <button
        type="button"
        onClick={stop}
        title="停止录音"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-500 text-white hover:bg-rose-600"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
      <div className="flex h-8 flex-1 items-center gap-0.5">
        {bars.map((h, i) => (
          <div
            key={i}
            className="w-1 rounded-full bg-rose-500 transition-all duration-75"
            style={{ height: `${Math.max(4, h * 32)}px` }}
          />
        ))}
      </div>
      <span className="shrink-0 text-xs text-rose-600">录音中...</span>
    </div>
  );
}
