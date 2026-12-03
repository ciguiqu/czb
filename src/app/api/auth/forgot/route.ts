import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { EMAIL_PATTERN, checkPasswordComplexity } from "@/lib/env";
import { getUser, updatePassword } from "@/lib/db";
import { consumeCode } from "@/lib/email";
import { clearSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const { email, code, newPassword } = await req.json().catch(() => ({}));
  if (!email || !EMAIL_PATTERN.test(email))
    return NextResponse.json({ ok: false, msg: "请输入正确的邮箱格式" }, { status: 400 });
  if (!code) return NextResponse.json({ ok: false, msg: "请输入验证码" }, { status: 400 });
  const pwdCheck = checkPasswordComplexity(newPassword || "");
  if (!pwdCheck.ok) return NextResponse.json({ ok: false, msg: pwdCheck.msg }, { status: 400 });

  const codeCheck = consumeCode(email, code);
  if (!codeCheck.ok) return NextResponse.json({ ok: false, msg: codeCheck.msg }, { status: 400 });

  const user = getUser(email);
  if (!user) return NextResponse.json({ ok: false, msg: "该邮箱未注册" }, { status: 400 });
  if (await bcrypt.compare(newPassword, user.password_hash))
    return NextResponse.json({ ok: false, msg: "新密码不能与原密码相同" }, { status: 400 });

  updatePassword(email, await bcrypt.hash(newPassword, 10));
  await clearSessionCookie();
  return NextResponse.json({ ok: true, msg: "密码修改成功，请使用新密码登录" });
}
