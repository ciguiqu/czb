import { NextResponse } from "next/server";
import { getSessionEmail } from "@/lib/auth";
import { getProfile } from "@/lib/db";

export async function GET() {
  const email = await getSessionEmail();
  if (!email) return NextResponse.json({ avatar: null }, { status: 401 });
  const p = getProfile(email);
  if (!p.avatar) return NextResponse.json({ avatar: null });
  return new NextResponse(new Uint8Array(p.avatar as Uint8Array), {
    headers: {
      "Content-Type": p.avatar_mime || "image/png",
      "Cache-Control": "no-store",
    },
  });
}
