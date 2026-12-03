import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { EMAIL_PATTERN, checkPasswordComplexity } from "@/lib/env";
import { createUser, getUser } from "@/lib/db";
import { consumeCode } from "@/lib/email";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const { email, code, password } = await req.json().catch(() => ({}));
  if (!email || !EMAIL_PATTERN.test(email))
    return NextResponse.json({ ok: false, msg: "请输入正确的邮箱格式" }, { status: 400 });
  if (!code) return NextResponse.json({ ok: false, msg: "请输入验证码" }, { status: 400 });
  const pwdCheck = checkPasswordComplexity(password || "");
  if (!pwdCheck.ok) return NextResponse.json({ ok: false, msg: pwdCheck.msg }, { status: 400 });

  const codeCheck = consumeCode(email, code);
  if (!codeCheck.ok) return NextResponse.json({ ok: false, msg: codeCheck.msg }, { status: 400 });

  const hash = await bcrypt.hash(password, 10);
  const ok = createUser(email, hash);
  if (!ok) return NextResponse.json({ ok: false, msg: "该邮箱已被注册" }, { status: 400 });

  await setSessionCookie(email);
  return NextResponse.json({ ok: true, msg: "注册成功", email });
}
