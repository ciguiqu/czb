"use client";
import { create } from "zustand";

interface TtsPlayerState {
  url: string | null;
  title: string;
  playing: boolean;
  currentTime: number;
  duration: number;
  audioEl: HTMLAudioElement | null;
  play: (url: string, title?: string) => void;
  toggle: () => void;
  stop: () => void;
  setTime: (t: number) => void;
  setDuration: (d: number) => void;
  _setEl: (el: HTMLAudioElement | null) => void;
}

export const useTtsPlayer = create<TtsPlayerState>((set, get) => ({
  url: null,
  title: "",
  playing: false,
  currentTime: 0,
  duration: 0,
  audioEl: null,

  _setEl: (el) => set({ audioEl: el }),

  play: (url, title = "AI 语音播报") => {
    const prev = get().audioEl;
    if (prev) {
      prev.pause();
      prev.src = "";
    }
    const audio = new Audio(url);
    audio.addEventListener("timeupdate", () => set({ currentTime: audio.currentTime }));
    audio.addEventListener("loadedmetadata", () => set({ duration: audio.duration }));
    audio.addEventListener("ended", () => set({ playing: false }));
    // 浏览器要求播放必须由用户手势触发，自动播放可能失败
    audio.play().catch(() => {
      // 自动播放被拦截，只显示播放器让用户手动点
      set({ playing: false });
    });
    set({
      url,
      title,
      playing: true,
      currentTime: 0,
      duration: 0,
      audioEl: audio,
    });
  },

  toggle: () => {
    const { audioEl, playing } = get();
    if (!audioEl) return;
    if (playing) {
      audioEl.pause();
      set({ playing: false });
    } else {
      audioEl.play();
      set({ playing: true });
    }
  },

  stop: () => {
    const { audioEl } = get();
    if (audioEl) {
      audioEl.pause();
      audioEl.src = "";
    }
    set({ url: null, playing: false, currentTime: 0, duration: 0, audioEl: null });
  },

  setTime: (t) => {
    const { audioEl } = get();
    if (audioEl) {
      audioEl.currentTime = t;
      set({ currentTime: t });
    }
  },

  setDuration: (d) => set({ duration: d }),
}));
