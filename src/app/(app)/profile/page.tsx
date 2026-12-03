"use client";
import { useCallback, useEffect, useState } from "react";
import { useAuthStore } from "@/stores/useAuthStore";

interface Work {
  id: number;
  work_type: string;
  title: string;
  content: string | null;
  created_at: string;
  hasFile: boolean;
  file_name: string | null;
  mime_type: string | null;
  isFavorite: boolean;
  imageBase64: string | null;
}

const TABS = ["全部", "校园文案", "语音转写", "AI配音", "生成图片", "收藏"];

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const [tab, setTab] = useState("全部");
  const [works, setWorks] = useState<Work[]>([]);
  const [nickname, setNickname] = useState(user?.nickname || "");
  const [hasAvatar, setHasAvatar] = useState(user?.hasAvatar || false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [stats, setStats] = useState<any>(null);

  const loadWorks = useCallback(async (t: string) => {
    const url =
      t === "收藏" ? "/api/works?fav=1" : t === "全部" ? "/api/works" : `/api/works?type=${encodeURIComponent(t)}`;
    const r = await fetch(url, { cache: "no-store" });
    const d = await r.json();
    setWorks(d.works || []);
  }, []);

  const loadMe = useCallback(async () => {
    const r = await fetch("/api/me", { cache: "no-store" });
    if (r.ok) {
      const d = await r.json();
      setStats(d.stats);
      if (d.user) {
        setUser(d.user);
        setNickname(d.user.nickname);
        setHasAvatar(!!d.user.hasAvatar);
      }
    }
  }, [setUser]);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  useEffect(() => {
    loadWorks(tab);
  }, [tab, loadWorks]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const fd = new FormData();
    fd.append("nickname", nickname);
    const avatar = (document.getElementById("avatar") as HTMLInputElement).files?.[0];
    if (avatar) fd.append("avatar", avatar);
    const r = await fetch("/api/profile", { method: "POST", body: fd });
    const d = await r.json();
    if (d.ok) {
      setMsg("✅ 资料已更新");
      setHasAvatar(true);
      loadMe();
    } else setMsg(d.msg || "保存失败");
  }

  function onPickAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) setAvatarPreview(URL.createObjectURL(f));
  }

  async function toggleFavorite(w: Work) {
    await fetch(`/api/works/${w.id}/favorite`, { method: "POST" });
    loadWorks(tab);
  }
  async function removeWork(w: Work) {
    if (!confirm("确定删除？")) return;
    await fetch(`/api/works/${w.id}`, { method: "DELETE" });
    loadWorks(tab);
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">🎨 个人创作主页</h1>

      {/* 用户卡 */}
      <div className="card-zm mb-4 flex flex-wrap items-center gap-4">
        <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-primary to-accent-purple text-4xl font-bold text-white ring-4 ring-white dark:ring-slate-800 shadow-lg">
          {avatarPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarPreview} alt="avatar" className="h-full w-full object-cover" />
          ) : hasAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/profile/avatar?t=${Date.now()}`} alt="avatar" className="h-full w-full object-cover" />
          ) : (
            (nickname || "?")[0].toUpperCase()
          )}
        </div>
        <div className="flex-1">
          <div className="text-xl font-bold">{nickname}</div>
          <div className="text-xs text-slate-500">{user?.email}</div>
          {stats && (
            <div className="mt-2 flex flex-wrap gap-3 text-xs">
              <span>📚 全部 {stats.total}</span>
              <span>📝 文案 {stats["校园文案"]}</span>
              <span>🎤 转写 {stats["语音转写"]}</span>
              <span>🔊 配音 {stats["AI配音"]}</span>
              <span>🖼️ 图片 {stats["生成图片"]}</span>
              <span>⭐ 收藏 {stats.favorites}</span>
            </div>
          )}
        </div>
        <form onSubmit={saveProfile} className="w-full md:w-auto space-y-2">
          <input
            className="input-zm"
            placeholder="昵称"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
          />
          <label className="block cursor-pointer rounded-lg border border-dashed border-primary/40 bg-primary/5 px-3 py-2 text-center text-xs text-primary hover:bg-primary/10 transition">
            📷 点击上传头像
            <input id="avatar" type="file" accept="image/*" className="hidden" onChange={onPickAvatar} />
          </label>
          <button className="btn-brand w-full text-sm" type="submit">保存资料</button>
          {msg && <div className="text-xs text-emerald-600">{msg}</div>}
        </form>
      </div>

      {/* Tabs */}
      <div className="mb-3 flex flex-wrap gap-1 border-b border-slate-200 dark:border-slate-700">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-2 text-sm ${
              tab === t ? "border-b-2 border-primary font-semibold text-primary" : "text-slate-500"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* 作品列表 */}
      {works.length === 0 && (
        <div className="py-10 text-center text-sm text-slate-400">这里还没有作品，去创作一个吧～</div>
      )}
      <div className="space-y-3">
        {works.map((w) => (
          <div key={w.id} className="card-zm">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold">{w.title || "未命名"}</div>
                <div className="text-xs text-slate-500">
                  {w.work_type} · {w.created_at}
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => toggleFavorite(w)} className="text-sm">
                  {w.isFavorite ? "⭐ 已收藏" : "☆ 收藏"}
                </button>
                <button onClick={() => removeWork(w)} className="text-sm text-rose-600">🗑 删除</button>
                {w.hasFile && (
                  <a href={`/api/works/${w.id}/file`} className="text-sm text-primary">💾 下载</a>
                )}
              </div>
            </div>
            {w.work_type === "生成图片" && w.imageBase64 && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={w.imageBase64} alt="" className="mt-2 max-w-xs rounded-lg" />
            )}
            {w.content && (
              <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-2 text-xs dark:bg-slate-800">
                {w.content}
              </pre>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
