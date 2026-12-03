import { NextResponse } from "next/server";
import { getSessionEmail } from "@/lib/auth";
import { saveProfile, getProfile } from "@/lib/db";

export async function POST(req: Request) {
  const email = await getSessionEmail();
  if (!email) return NextResponse.json({ ok: false, msg: "未登录" }, { status: 401 });

  const ct = req.headers.get("content-type") || "";
  let nickname = "";
  let avatar: Buffer | null = null;
  let avatarMime: string | null = null;

  if (ct.includes("multipart/form-data")) {
    const form = await req.formData();
    nickname = String(form.get("nickname") || "").trim();
    const file = form.get("avatar");
    if (file && typeof file !== "string" && (file as File).size > 0) {
      const f = file as File;
      avatar = Buffer.from(await f.arrayBuffer());
      avatarMime = f.type;
    }
  } else {
    const body = await req.json().catch(() => ({}));
    nickname = String(body.nickname || "").trim();
  }

  if (!nickname) {
    const p = getProfile(email);
    nickname = p.nickname || email.split("@")[0];
  }
  saveProfile(email, nickname, avatar, avatarMime);
  return NextResponse.json({ ok: true, nickname });
}
