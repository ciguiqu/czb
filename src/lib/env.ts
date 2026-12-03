/** 环境变量读取（服务端专用） */
export const env = {
  DASHSCOPE_API_KEY: process.env.DASHSCOPE_API_KEY || "",
  ALI_BASE_URL:
    process.env.ALI_BASE_URL ||
    "https://dashscope.aliyuncs.com/compatible-mode/v1",
  ALI_MODEL: process.env.ALI_MODEL || "qwen-plus",
  DASHSCOPE_V2_API_URL:
    process.env.DASHSCOPE_V2_API_URL ||
    "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation",
  DASHSCOPE_IMAGE_MODEL: process.env.DASHSCOPE_IMAGE_MODEL || "wanx2.1-t2i-turbo",

  BAIDU_APP_ID: process.env.BAIDU_APP_ID || "",
  BAIDU_API_KEY: process.env.BAIDU_API_KEY || "",
  BAIDU_SECRET_KEY: process.env.BAIDU_SECRET_KEY || "",

  AMAP_WEATHER_KEY: process.env.AMAP_WEATHER_KEY || "",

  SMTP_SERVER: process.env.SMTP_SERVER || "smtp.qq.com",
  SMTP_PORT: Number(process.env.SMTP_PORT || 465),
  SENDER_EMAIL: process.env.SENDER_EMAIL || "",
  SENDER_AUTH_CODE: process.env.SENDER_AUTH_CODE || "",
  EMAIL_SUBJECT: process.env.EMAIL_SUBJECT || "【智媒工坊】验证码",

  JWT_SECRET:
    process.env.JWT_SECRET || "dev-secret-change-me-in-production-please-32chars",
};

export const VOICE_STYLES: Record<string, number> = {
  默认女声: 0,
  默认男声: 1,
  特别男声: 2,
  情感男声: 3,
  情感女声: 4,
  童声: 5,
};

export const MAX_SYNTH_TEXT_LENGTH = 450;

export const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function checkPasswordComplexity(pwd: string): { ok: boolean; msg: string } {
  if (pwd.length < 6) return { ok: false, msg: "密码长度不能少于6位" };
  if (!/[a-z]/.test(pwd)) return { ok: false, msg: "密码必须包含小写英文字母" };
  if (!/[A-Z]/.test(pwd)) return { ok: false, msg: "密码必须包含大写英文字母" };
  if (!/\d/.test(pwd)) return { ok: false, msg: "密码必须包含数字" };
  if (/^[a-zA-Z0-9]+$/.test(pwd))
    return { ok: false, msg: "密码必须包含特殊字符" };
  return { ok: true, msg: "密码符合安全要求" };
}
