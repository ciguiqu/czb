import nodemailer from "nodemailer";
import { env } from "./env";

export async function sendVerificationEmail(
  receiver: string,
  code: string
): Promise<{ ok: boolean; msg: string }> {
  if (!env.SENDER_EMAIL || !env.SENDER_AUTH_CODE) {
    return { ok: false, msg: "邮件服务未配置" };
  }
  const transporter = nodemailer.createTransport({
    host: env.SMTP_SERVER,
    port: env.SMTP_PORT,
    secure: true,
    auth: { user: env.SENDER_EMAIL, pass: env.SENDER_AUTH_CODE },
  });
  const html = `<p>您好，</p>
    <p>您的验证码是：<strong style="font-size:20px;color:#2563eb;">${code}</strong></p>
    <p>验证码 5 分钟内有效，请勿泄露给他人。</p>
    <p>如非本人操作，请忽略此邮件。</p>`;
  try {
    await transporter.sendMail({
      from: env.SENDER_EMAIL,
      to: receiver,
      subject: env.EMAIL_SUBJECT,
      html,
    });
    return { ok: true, msg: "验证码已发送，5分钟内有效" };
  } catch (e: any) {
    console.error("[SMTP 发送失败]", e?.code || "", e?.message || e);
    return {
      ok: false,
      msg: `邮件发送失败：${String(e?.message || e).slice(0, 120)}`,
    };
  }
}

// 内存验证码存储
// 用 globalThis 避免 Next.js dev 热更新时模块重载导致内存丢失
const globalForCodes = globalThis as unknown as { codeStore?: Map<string, { code: string; expire: number }> };
const codeStore = globalForCodes.codeStore ?? new Map();
if (!globalForCodes.codeStore) globalForCodes.codeStore = codeStore;

export function saveCode(email: string, code: string, ttlMs = 5 * 60 * 1000) {
  codeStore.set(email, { code, expire: Date.now() + ttlMs });
}

export function consumeCode(email: string, input: string): { ok: boolean; msg: string } {
  const rec = codeStore.get(email);
  if (!rec) return { ok: false, msg: "请先获取验证码" };
  if (Date.now() > rec.expire) {
    codeStore.delete(email);
    return { ok: false, msg: "验证码已过期，请重新获取" };
  }
  if (input.trim() !== rec.code) return { ok: false, msg: "验证码输入错误" };
  codeStore.delete(email);
  return { ok: true, msg: "验证通过" };
}

export function randomCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}
