// 开屏后的问候弹窗组（ColorOS 玻璃风格，外壳在开屏动画结束后挂载）：
// 1. WelcomeDialog：全屏大框「有缺点请到我的 GitHub Issues 留言，我会更新新版」+ 留言跳转按钮 + 确定按钮
// 2. StarCard：点确定约 0.9s 后弹出右下角 GitHub 点星提醒，可随时关闭
// 仓库地址单点在 @/lib/cleaner 的 REPO_URL，发布后只改那一处；?greet=star 可直达点星卡（验收/分享用）
import { useEffect, useRef, useState } from "react";
import { Flame, MessageSquare, Star, X } from "lucide-react";
import { PillButton } from "@/components/Glass";
import { BRAND, REPO_URL } from "@/lib/cleaner";
import { cn } from "@/lib/utils";

/** 欢迎大框：开屏结束后出现；「留言」跳我的 GitHub Issues，「确定」进入主界面并触发点星提醒 */
function WelcomeDialog({ onConfirm }: { onConfirm: () => void }) {
  return (
    <div className="fixed inset-0 z-[96] grid place-items-center overflow-y-auto bg-black/30 p-5 backdrop-blur-[3px]">
      <div className="glass-card animate-pop my-auto w-full max-w-[440px] p-7 sm:p-8">
        <div className="flex items-center gap-3.5">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-flame via-[#ff7a45] to-[#ffb03a] shadow-[0_12px_26px_-12px_rgba(255,92,57,0.7)]">
            <Flame size={24} strokeWidth={2.2} className="text-white" aria-hidden />
          </span>
          <div>
            <h2 className="text-[19px] font-bold tracking-tight text-ink">
              欢迎使用 {BRAND.name}
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-soft">
              {BRAND.edition} {BRAND.version} · 开发者留言
            </p>
          </div>
        </div>

        <p className="mt-5 text-[14px] leading-relaxed text-ink/90">
          这个应用还在不断打磨。如果你发现
          <span className="font-semibold text-flame-deep">任何缺点</span>
          ，或者希望增加新功能，请到我的
          <span className="font-semibold text-brand"> GitHub Issues </span>
          页面留言 —— 我会逐条看，并持续更新新版本，把清理体验做到最好。
        </p>

        <p className="mt-3 rounded-2xl bg-white/50 px-4 py-3 text-[12.5px] leading-relaxed text-ink-soft">
          小提醒：本页面为界面演示，所有扫描与清理数据均为模拟样本，不会访问你电脑的真实文件。
        </p>

        <div className="mt-6 flex gap-2.5">
          <a
            href={`${REPO_URL}/issues`}
            target="_blank"
            rel="noreferrer"
            className="flex h-[52px] flex-1 items-center justify-center gap-1.5 rounded-full bg-white/65 text-[14.5px] font-semibold text-ink/80 transition-all duration-200 hover:bg-white/85 active:scale-[0.97]"
          >
            <MessageSquare size={16} aria-hidden />
            留 言
          </a>
          <PillButton tone="brand" className="flex-1 px-0" onClick={onConfirm}>
            确 定
          </PillButton>
        </div>
      </div>
    </div>
  );
}

/** 右下角 GitHub 点星提醒卡：可关闭，带弹出动画 */
function StarCard({ onClose }: { onClose: () => void }) {
  return (
    <div className="animate-pop fixed bottom-24 right-4 z-[95] w-[min(92vw,340px)] sm:bottom-6 sm:right-6 lg:bottom-8 lg:right-10">
      <div className="glass-card relative p-5 pr-9">
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭提醒"
          className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-white/55 text-ink/60 transition hover:bg-white/80 active:scale-90"
        >
          <X size={13} aria-hidden />
        </button>

        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#1c1e24]">
            <Star size={19} className="fill-[#ffb03a] text-[#ffb03a]" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[14.5px] font-bold leading-snug text-ink">
              喜欢的话，去 GitHub 点个 Star 吧
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
              你的每一颗 ⭐ 都是更新 {BRAND.name} 的动力，Issues 留言我也会逐条看。
            </p>
          </div>
        </div>

        <div className="mt-4 flex gap-2.5">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-brand text-[13.5px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(10,89,240,0.8)] transition-all duration-200 hover:bg-brand-deep active:scale-95"
          >
            <Star size={14} aria-hidden />
            去点 Star
          </a>
          <button
            type="button"
            onClick={onClose}
            className="h-10 flex-1 rounded-full bg-white/55 text-[13.5px] font-semibold text-ink/75 transition-all duration-200 hover:bg-white/80 active:scale-95"
          >
            以后再说
          </button>
        </div>
      </div>
    </div>
  );
}

/** 外壳唯一入口：ready（开屏动画结束）后弹欢迎框；确定约 0.9 秒后弹点星提醒 */
export function GreetingDialogs({ ready }: { ready: boolean }) {
  const [welcome, setWelcome] = useState(false);
  const [star, setStar] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    if (!ready) return;
    // ?greet=star：跳过欢迎框直接展示点星卡（便于验收与分享）
    if (new URLSearchParams(window.location.search).get("greet") === "star") {
      setStar(true);
      return;
    }
    const t = window.setTimeout(() => setWelcome(true), 200);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(timer.current);
    };
  }, [ready]);

  if (!ready) return null;

  return (
    <div className={cn(!welcome && !star && "contents")}>
      {welcome && (
        <WelcomeDialog
          onConfirm={() => {
            setWelcome(false);
            timer.current = window.setTimeout(() => setStar(true), 900);
          }}
        />
      )}
      {star && <StarCard onClose={() => setStar(false)} />}
    </div>
  );
}