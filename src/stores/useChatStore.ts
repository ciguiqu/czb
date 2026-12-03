"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

interface ChatState {
  messages: ChatMsg[];
  mode: string; // 通用对话 / 校园模板名
  docContext: string;
  docName: string;
  setMode: (m: string) => void;
  setDoc: (content: string, name: string) => void;
  clearDoc: () => void;
  appendUser: (text: string) => void;
  appendAssistant: (text: string) => void;
  updateLastAssistant: (delta: string) => void;
  clear: () => void;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      messages: [],
      mode: "通用对话",
      docContext: "",
      docName: "",
      setMode: (m) => set({ mode: m }),
      setDoc: (content, name) => set({ docContext: content, docName: name }),
      clearDoc: () => set({ docContext: "", docName: "" }),
      appendUser: (text) =>
        set({ messages: [...get().messages, { role: "user", content: text }] }),
      appendAssistant: (text) =>
        set({ messages: [...get().messages, { role: "assistant", content: text }] }),
      updateLastAssistant: (delta) => {
        const msgs = [...get().messages];
        if (msgs.length && msgs[msgs.length - 1].role === "assistant") {
          msgs[msgs.length - 1] = {
            role: "assistant",
            content: msgs[msgs.length - 1].content + delta,
          };
          set({ messages: msgs });
        } else {
          set({ messages: [...msgs, { role: "assistant", content: delta }] });
        }
      },
      clear: () => set({ messages: [] }),
    }),
    { name: "zm-chat", partialize: (s) => ({ messages: s.messages, mode: s.mode }) }
  )
);
