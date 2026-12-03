/**
 * JWT 会话管理（jose 库，httpOnly cookie）
 * 登录成功后签发 7 天有效的 JWT，写入 httpOnly cookie，前端无法读取
 */
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { env } from "./env";

export const COOKIE_NAME = "zm_session";
const secret = new TextEncoder().encode(env.JWT_SECRET);

export interface SessionPayload {
  email: string;
}

/** 生成 JWT token（HS256 签名，7 天有效期） */
export async function createSessionToken(email: string): Promise<string> {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

/** 验证 JWT，失败返回 null */
export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify<SessionPayload>(token, secret);
    return { email: payload.email };
  } catch {
    return null;
  }
}

/** 登录成功：写入 httpOnly cookie */
export async function setSessionCookie(email: string) {
  const token = await createSessionToken(email);
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

/** 退出登录：清除 cookie */
export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

/** 从 cookie 读取当前登录用户邮箱 */
export async function getSessionEmail(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  return payload?.email || null;
}

/** 路由守卫：未登录直接抛 401 */
export async function requireAuth(): Promise<string> {
  const email = await getSessionEmail();
  if (!email) {
    throw new Response(JSON.stringify({ error: "未登录" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  return email;
}
