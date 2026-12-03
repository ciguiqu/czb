import Logo from "./Logo";

export default function AuthHero() {
  return (
    <div className="rounded-2xl bg-brand-hero p-8 mb-5 shadow-zm-lg">
      <div className="text-center text-white">
        <div className="flex justify-center mb-3 drop-shadow-[0_10px_24px_rgba(6,182,212,.45)]">
          <Logo size={88} />
        </div>
        <div className="text-4xl font-black tracking-widest">智媒工坊</div>
        <div className="mt-1.5 text-sm opacity-90 tracking-widest">
          面向校园的多模态融媒体智能助手
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {["✍️ 文案生成", "🎙 语音交互", "🔊 AI 配音", "🎨 文生图", "🗂 作品管理"].map(
            (c) => (
              <span
                key={c}
                className="rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs text-white backdrop-blur"
              >
                {c}
              </span>
            )
          )}
        </div>
      </div>
    </div>
  );
}
