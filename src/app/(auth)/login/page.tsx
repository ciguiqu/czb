"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Logo from "@/components/Logo";
import { useAuthStore } from "@/stores/useAuthStore";

type Tab = "login" | "register" | "forgot";

export default function LoginPage() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const [tab, setTab] = useState<Tab>("login");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPwd, setLoginPwd] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regCode, setRegCode] = useState("");
  const [regPwd, setRegPwd] = useState("");
  const [regPwd2, setRegPwd2] = useState("");
  const [fgEmail, setFgEmail] = useState("");
  const [fgCode, setFgCode] = useState("");
  const [fgPwd, setFgPwd] = useState("");
  const [fgPwd2, setFgPwd2] = useState("");
  const [codeCooldown, setCodeCooldown] = useState(0);

  async function sendCode(kind: "register" | "forgot", email: string) {
    if (!email) return setMsg({ ok: false, text: "请输入邮箱" });
    setMsg(null);
    const r = await fetch("/api/auth/send-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, kind }),
    });
    const d = await r.json();
    setMsg({ ok: d.ok, text: d.msg });
    if (d.ok) {
      setCodeCooldown(60);
      const t = setInterval(() => {
        setCodeCooldown((c) => {
          if (c <= 1) {
            clearInterval(t);
            return 0;
          }
          return c - 1;
        });
      }, 1000);
    }
  }

  async function doLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    const r = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: loginEmail, password: loginPwd }),
    });
    const d = await r.json();
    setLoading(false);
    if (d.ok) {
      setUser({ email: d.email, nickname: d.email.split("@")[0], hasAvatar: false });
      router.push("/dashboard");
    } else setMsg({ ok: false, text: d.msg });
  }

  async function doRegister(e: React.FormEvent) {
    e.preventDefault();
    if (regPwd !== regPwd2) return setMsg({ ok: false, text: "两次密码不一致" });
    setLoading(true);
    setMsg(null);
    const r = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: regEmail, code: regCode, password: regPwd }),
    });
    const d = await r.json();
    setLoading(false);
    if (d.ok) {
      setUser({ email: d.email, nickname: d.email.split("@")[0], hasAvatar: false });
      router.push("/dashboard");
    } else setMsg({ ok: false, text: d.msg });
  }

  async function doForgot(e: React.FormEvent) {
    e.preventDefault();
    if (fgPwd !== fgPwd2) return setMsg({ ok: false, text: "两次密码不一致" });
    setLoading(true);
    setMsg(null);
    const r = await fetch("/api/auth/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: fgEmail, code: fgCode, newPassword: fgPwd }),
    });
    const d = await r.json();
    setLoading(false);
    setMsg({ ok: d.ok, text: d.msg });
    if (d.ok) setTab("login");
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "login", label: "🔑 登录" },
    { key: "register", label: "✨ 注册" },
    { key: "forgot", label: "🔒 找回密码" },
  ];

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-gradient-to-br from-slate-100 to-indigo-50 py-8 dark:from-slate-950 dark:to-slate-900">
      <div className="w-[92%] lg:w-[80%]">
      {/* 顶部品牌横幅 */}
      <div className="w-full rounded-t-2xl bg-brand-hero px-8 py-12 text-white md:px-14 md:py-16">
        <div className="flex items-center gap-4">
          <Logo size={56} />
          <div>
            <div className="text-2xl font-black tracking-widest md:text-3xl">智媒工坊</div>
            <div className="mt-1 text-xs opacity-90 md:text-sm">
              面向校园的多模态融媒体智能助手
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {["✍️ 文案生成", "🎙 语音交互", "🔊 AI 配音", "🎨 文生图", "🗂 作品管理"].map(
            (c) => (
              <span
                key={c}
                className="rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs backdrop-blur"
              >
                {c}
              </span>
            )
          )}
        </div>
      </div>

      {/* 表单区 */}
      <div className="w-full rounded-b-2xl bg-white px-8 py-12 shadow-xl dark:bg-slate-900 md:px-14 md:py-14">
          <div className="mb-6 flex gap-1 border-b border-slate-200 dark:border-slate-700">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex-1 py-3 text-base font-medium transition-colors md:text-lg ${
                  tab === t.key
                    ? "border-b-2 border-primary text-primary"
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {msg && (
            <div
              className={`mb-4 rounded-lg px-4 py-3 text-sm ${
                msg.ok
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40"
                  : "bg-rose-50 text-rose-700 dark:bg-rose-950/40"
              }`}
            >
              {msg.text}
            </div>
          )}

          {tab === "login" && (
            <form onSubmit={doLogin} className="space-y-4">
              <div className="section-title">账号登录</div>
              <input
                className="input-zm"
                placeholder="📧 注册邮箱"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
              <input
                className="input-zm"
                type="password"
                placeholder="🔒 密码"
                value={loginPwd}
                onChange={(e) => setLoginPwd(e.target.value)}
              />
              <button className="btn-brand w-full py-3 text-base" disabled={loading}>
                {loading ? "登录中..." : "立即登录"}
              </button>
            </form>
          )}

          {tab === "register" && (
            <form onSubmit={doRegister} className="space-y-4">
              <div className="section-title">新用户注册</div>
              <div className="flex gap-3">
                <input
                  className="input-zm flex-1"
                  placeholder="📧 邮箱"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => sendCode("register", regEmail)}
                  disabled={codeCooldown > 0}
                  className="btn-ghost whitespace-nowrap"
                >
                  {codeCooldown > 0 ? `${codeCooldown}s` : "获取验证码"}
                </button>
              </div>
              <input
                className="input-zm"
                placeholder="🔢 6位验证码"
                value={regCode}
                onChange={(e) => setRegCode(e.target.value)}
              />
              <input
                className="input-zm"
                type="password"
                placeholder="🔒 至少6位，含大小写/数字/特殊字符"
                value={regPwd}
                onChange={(e) => setRegPwd(e.target.value)}
              />
              <input
                className="input-zm"
                type="password"
                placeholder="🔒 确认密码"
                value={regPwd2}
                onChange={(e) => setRegPwd2(e.target.value)}
              />
              <button className="btn-brand w-full py-3 text-base" disabled={loading}>
                {loading ? "提交中..." : "完成注册"}
              </button>
            </form>
          )}

          {tab === "forgot" && (
            <form onSubmit={doForgot} className="space-y-4">
              <div className="section-title">重置密码</div>
              <div className="flex gap-3">
                <input
                  className="input-zm flex-1"
                  placeholder="📧 注册邮箱"
                  value={fgEmail}
                  onChange={(e) => setFgEmail(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => sendCode("forgot", fgEmail)}
                  disabled={codeCooldown > 0}
                  className="btn-ghost whitespace-nowrap"
                >
                  {codeCooldown > 0 ? `${codeCooldown}s` : "获取验证码"}
                </button>
              </div>
              <input
                className="input-zm"
                placeholder="🔢 验证码"
                value={fgCode}
                onChange={(e) => setFgCode(e.target.value)}
              />
              <input
                className="input-zm"
                type="password"
                placeholder="🔒 新密码"
                value={fgPwd}
                onChange={(e) => setFgPwd(e.target.value)}
              />
              <input
                className="input-zm"
                type="password"
                placeholder="🔒 确认新密码"
                value={fgPwd2}
                onChange={(e) => setFgPwd2(e.target.value)}
              />
              <button className="btn-brand w-full py-3 text-base" disabled={loading}>
                {loading ? "提交中..." : "确认修改密码"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
