import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { EMAIL_PATTERN } from "@/lib/env";
import { getUser } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!email || !password)
    return NextResponse.json({ ok: false, msg: "请填写邮箱和密码" }, { status: 400 });
  if (!EMAIL_PATTERN.test(email))
    return NextResponse.json({ ok: false, msg: "请输入正确的邮箱格式" }, { status: 400 });
  const user = getUser(email);
  if (!user) return NextResponse.json({ ok: false, msg: "该邮箱未注册，请先注册" }, { status: 400 });
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return NextResponse.json({ ok: false, msg: "密码错误，请重新输入" }, { status: 400 });
  await setSessionCookie(email);
  return NextResponse.json({ ok: true, msg: "登录成功", email });
}
