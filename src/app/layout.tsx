import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "智媒工坊：面向校园的多模态融媒体智能助手",
  description: "AI 文案 / 语音交互 / AI 配音 / 文生图 / 作品管理",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
