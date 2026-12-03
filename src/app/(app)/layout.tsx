"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Logo from "@/components/Logo";
import TtsPlayer from "@/components/TtsPlayer";
import { useAuthStore } from "@/stores/useAuthStore";
import { useAppStore } from "@/stores/useAppStore";
import { VOICE_STYLES } from "@/lib/env";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, refresh, logout } = useAuthStore();
  const {
    dark, toggleDark, voice, setVoice, soundEnabled, toggleSound,
    location, manualLocation, setManualLocation, setLocation,
  } = useAppStore();
  const [mounted, setMounted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mounted) document.documentElement.classList.toggle("dark", dark);
  }, [dark, mounted]);

  useEffect(() => {
    if (mounted && !user && pathname.startsWith("/dashboard")) {
      router.replace("/login");
    }
  }, [user, mounted, pathname, router]);

  useEffect(() => {
    if (mounted) {
      fetch("/api/location")
        .then((r) => r.json())
        .then((d) => {
          // 只有没手动设置位置时才用 IP 定位覆盖
          if (!manualLocation) setLocation(d.location || "");
        })
        .catch(() => {});
    }
  }, [mounted, manualLocation, setLocation]);

  // 路由切换自动关抽屉
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  if (!mounted) return null;
  if (!user) return null;

  const nav = [
    { href: "/dashboard", icon: "💬", label: "AI 对话" },
    { href: "/image", icon: "🎨", label: "文生图" },
    { href: "/profile", icon: "👤", label: "个人主页" },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center gap-2 px-1">
        <Logo size={36} />
        <div>
          <div className="font-bold">智媒工坊</div>
          <div className="text-[10px] text-slate-500">面向校园的多模态融媒体智能助手</div>
        </div>
      </div>

      <div className="rounded-xl bg-gradient-to-br from-indigo-50 to-purple-50 p-3 dark:from-indigo-950/40 dark:to-purple-950/40">
        <div className="flex items-center gap-2">
          {user.hasAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/api/profile/avatar"
              alt="头像"
              className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-slate-700"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent-purple text-lg font-bold text-white">
              {(user.nickname || user.email)[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{user.nickname}</div>
            <div className="truncate text-xs text-slate-500">{user.email}</div>
          </div>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        {nav.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
              pathname === n.href
                ? "bg-primary/10 text-primary font-semibold"
                : "hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <span>{n.icon}</span>
            <span>{n.label}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-auto space-y-3 border-t border-slate-200 pt-3 dark:border-slate-700">
        <div>
          <div className="mb-1 text-xs font-semibold">🔊 语音设置</div>
          <label className="flex items-center justify-between text-xs">
            <span>AI 回复语音</span>
            <input type="checkbox" checked={soundEnabled} onChange={toggleSound} />
          </label>
          <select
            className="input-zm mt-2 py-1.5 text-xs"
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
          >
            {Object.keys(VOICE_STYLES).map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>

        <div>
          <div className="mb-1 text-xs font-semibold">🌍 位置</div>
          <div className="truncate text-xs text-slate-500">{location || "检测中..."}</div>
          <input
            className="input-zm mt-1.5 py-1.5 text-xs"
            placeholder="手动校准：如 四川 成都"
            value={manualLocation}
            onChange={(e) => setManualLocation(e.target.value)}
            onBlur={() => manualLocation && setLocation(manualLocation)}
          />
        </div>

        <button onClick={toggleDark} className="btn-ghost w-full text-xs">
          {dark ? "🌙 浅色模式" : "🌞 深色模式"}
        </button>
        <button
          onClick={async () => {
            await logout();
            router.push("/login");
          }}
          className="btn-ghost w-full text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
        >
          🚪 退出登录
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* 桌面端侧边栏：md 以上显示 */}
      <aside className="hidden md:flex w-72 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {sidebarContent}
      </aside>

      {/* 移动端抽屉：md 以下显示，点击汉堡滑出 */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="absolute left-0 top-0 h-full w-72 max-w-[85vw] bg-white dark:bg-slate-900 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* 主区 */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* 移动端顶栏：md 以下显示 */}
        <header className="sticky top-0 z-3 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-900/90">
          <button
            onClick={() => setDrawerOpen(true)}
            className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="菜单"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="flex items-center gap-2">
            <Logo size={28} />
            <span className="font-bold">智媒工坊</span>
          </div>
          <div className="w-9" />
        </header>

        <main className="flex-1 overflow-auto pb-20">
          <div className="mx-auto w-[90%] px-4 py-4 md:px-8" style={{ minHeight: "90vh" }}>{children}</div>
        </main>
      </div>
    </div>
  );
}
