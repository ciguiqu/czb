"use client";
import { useRef, useState } from "react";

interface Props {
  onResult: (blob: Blob) => void;
  onError?: (msg: string) => void;
  maxSeconds?: number;
  className?: string;
}

/** 浏览器 MediaRecorder 录音按钮：录 maxSeconds 秒后自动 stop，返回 webm/wav blob */
export default function RecorderButton({
  onResult,
  onError,
  maxSeconds = 5,
  className = "",
}: Props) {
  const [recording, setRecording] = useState(false);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function start() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        onError?.(
          "麦克风需要 HTTPS 环境：请使用公网地址 https://...ngrok-free.dev 访问，不要用局域网 IP"
        );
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
      timerRef.current = setTimeout(() => {
        if (recRef.current?.state === "recording") recRef.current.stop();
        setRecording(false);
      }, maxSeconds * 1000);
    } catch (e: any) {
      onError?.(`麦克风不可用：${e.message || e}`);
    }
  }

  function stop() {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (recRef.current?.state === "recording") recRef.current.stop();
    setRecording(false);
  }

  return (
    <button
      type="button"
      onClick={recording ? stop : start}
      className={className}
    >
      {recording ? "⏹ 停止录音" : "🎤 开始录音"}
    </button>
  );
}
