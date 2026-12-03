import { NextResponse } from "next/server";
import { getSessionEmail } from "@/lib/auth";
import { getWorks, getFavoriteWorks, addWork, Work } from "@/lib/db";

export const dynamic = "force-dynamic";

function serialize(w: Work, favSet: Set<number>) {
  const hasFile = !!w.file_data;
  return {
    id: w.id,
    work_type: w.work_type,
    title: w.title,
    content: w.content,
    created_at: w.created_at,
    file_name: w.file_name,
    mime_type: w.mime_type,
    hasFile,
    isFavorite: favSet.has(w.id),
    meta: safeJson(w.meta),
    // 图片类直接返回 base64，避免额外请求
    imageBase64:
      hasFile && (w.mime_type || "").startsWith("image") && w.file_data
        ? `data:${w.mime_type};base64,${Buffer.from(w.file_data as Uint8Array).toString("base64")}`
        : null,
  };
}

function safeJson(s: string | null) {
  if (!s) return {};
  try {
    return JSON.parse(s);
  } catch {
    return {};
  }
}

export async function GET(req: Request) {
  const email = await getSessionEmail();
  if (!email) return NextResponse.json({ works: [] }, { status: 401 });

  const url = new URL(req.url);
  const type = url.searchParams.get("type") || "";
  const favOnly = url.searchParams.get("fav") === "1";

  const favList = getFavoriteWorks(email);
  const favSet = new Set(favList.map((w) => w.id));

  const list = favOnly
    ? favList
    : getWorks(email, type || null);
  return NextResponse.json({ works: list.map((w) => serialize(w, favSet)) });
}

export async function POST(req: Request) {
  const email = await getSessionEmail();
  if (!email) return NextResponse.json({ ok: false }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const id = addWork(
    email,
    body.work_type || "其他",
    body.title || "未命名",
    body.content || null,
    null,
    null,
    null,
    body.meta || {}
  );
  return NextResponse.json({ ok: true, id });
}
