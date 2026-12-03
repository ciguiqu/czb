"use client";
import { useState } from "react";

/** 把 AI 回复文本按 ``` 分割成代码块，代码块带复制按钮 */
export default function ChatContent({ text }: { text: string }) {
  const parts = text.split(/```(\w*)\n?/);
  const blocks: React.ReactNode[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) blocks.push(<p key={i} className="whitespace-pre-wrap">{parts[i]}</p>);
    if (parts[i + 1] !== undefined) {
      const lang = parts[i + 1] || "code";
      const code = parts[i + 2] || "";
      blocks.push(<CodeBlock key={i + 1} lang={lang} code={code} />);
    }
  }
  return <div className="space-y-2">{blocks}</div>;
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(code.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="overflow-hidden rounded-lg border border-slate-300 bg-slate-900 dark:bg-black">
      <div className="flex items-center justify-between bg-slate-800 px-3 py-1.5 text-xs text-slate-300">
        <span className="opacity-60">{lang && lang !== "code" ? lang : ""}</span>
        <button
          onClick={copy}
          className="rounded bg-slate-700 px-2 py-0.5 hover:bg-slate-600"
        >
          {copied ? "✅ 已复制" : "📋 复制"}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 text-xs text-emerald-300">
        <code>{code.trim()}</code>
      </pre>
    </div>
  );
}
