import { NextResponse } from "next/server";
import { getSessionEmail } from "@/lib/auth";
import {
  addFavorite,
  removeFavorite,
  isFavorite,
  getWork,
} from "@/lib/db";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const email = await getSessionEmail();
  if (!email) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;
  const wid = Number(id);
  if (!getWork(wid, email))
    return NextResponse.json({ ok: false, msg: "作品不存在" }, { status: 404 });

  const fav = isFavorite(email, wid);
  if (fav) removeFavorite(email, wid);
  else addFavorite(email, wid);
  return NextResponse.json({ ok: true, isFavorite: !fav });
}
