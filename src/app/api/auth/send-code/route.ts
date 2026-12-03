import { NextResponse } from "next/server";
import { EMAIL_PATTERN } from "@/lib/env";
import { getUser } from "@/lib/db";
import { sendVerificationEmail, saveCode, randomCode } from "@/lib/email";

export async function POST(req: Request) {
  const { email, kind } = await req.json().catch(() => ({}));
  if (!email || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json({ ok: false, msg: "请输入正确的邮箱格式" }, { status: 400 });
  }
  const isRegister = kind === "register";
  const exists = !!getUser(email);
  if (isRegister && exists) {
    return NextResponse.json({ ok: false, msg: "该邮箱已注册，请直接登录" }, { status: 400 });
  }
  if (!isRegister && !exists) {
    return NextResponse.json({ ok: false, msg: "该邮箱未注册" }, { status: 400 });
  }
  const code = randomCode();
  const r = await sendVerificationEmail(email, code);
  if (!r.ok) return NextResponse.json({ ok: false, msg: r.msg }, { status: 500 });
  saveCode(email, code);
  return NextResponse.json({ ok: true, msg: r.msg });
}
