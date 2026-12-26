// 首页：响应式外壳 —— 桌面端(lg+)左侧导航 + 右侧内容区宽屏多栏；手机端回落竖屏窄列 + 底部玻璃 Dock
// ── 横屏改造契约（所有视图组件遵守）──
// 1. 断点统一 lg(1024px)：lg 以下保持现有手机竖屏单列样式不动；lg 起内容区为宽屏，
//    各视图根容器改用 lg:grid 多栏充分利用横向空间（具体分栏见各组件文件头注释）。
// 2. 组件内部不再假设 560px 宽度上限（该限制只在手机端由本外壳施加，桌面端 main 全宽）。
// 3. 手机端悬浮元素（如 DiskResults 底部操作条）在 lg 下不得遮挡左侧导航。
// 4. 玻璃原语继续复用 @/components/Glass；数据工具继续复用 @/lib/cleaner。
// 5. 深浅色：ThemeProvider(next-themes) 在 html 挂 .dark；壁纸深色渐变写在本文件，
//    玻璃卡片/语义 token 的暗色适配集中在 src/styles.css「深色玻璃」区块，组件零改动生效。
// 6. ColorOS 系统层（@/components/ColorOsFx）：光随指针、模拟音量键 HUD、控制中心，
//    由本外壳统一挂载；开屏动画 BootSplash 每次加载播放一次。
import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  BatteryMedium,
  SignalHigh,
  Wifi,
} from "lucide-react";
import { SideNav } from "@/components/SideNav";
import { HomeView } from "@/components/HomeView";
import { DiskCleanView } from "@/components/DiskCleanView";
import { PowerCleanView } from "@/components/PowerCleanView";
import { MemoryView } from "@/components/MemoryView";
import { SafetyView } from "@/components/SafetyView";
import { ControlCenter, usePointerGlow, VolumeSystem } from "@/components/ColorOsFx";
import { GreetingDialogs } from "@/components/GreetingDialogs";
import { BRAND, DISK, formatMb, loadHistory, loadLastResult } from "@/lib/cleaner";
import { cn } from "@/lib/utils";
import type { CleanSummary, DiskInfo, MemoryReleaseResult, ViewId } from "@/types";
import {
  Flame,
  Gauge,
  HardDrive,
  House,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export const Route = createFileRoute("/")({
  component: Index,
});

export const NAV_TABS: { id: ViewId; label: string; desc: string; Icon: LucideIcon }[] = [
  { id: "home", label: "首页", desc: "总览与快捷入口", Icon: House },
  { id: "disk", label: "磁盘清理", desc: "扫描预览逐项确认", Icon: HardDrive },
  { id: "power", label: "强力清理", desc: "全部缓存一个不留", Icon: Flame },
  { id: "memory", label: "内存清理", desc: "实时监控一键释放", Icon: Gauge },
  { id: "safety", label: "安全防护", desc: "过滤名单与历史", Icon: ShieldCheck },
];

/** 系统级开屏动画：品牌启动页驻留约 1.3 秒后淡出（每次加载仅出现一次） */
function BootSplash({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const t1 = window.setTimeout(() => setLeaving(true), 1300);
    const t2 = window.setTimeout(onDone, 1780);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onDone]);
  return (
    <div
      className={cn(
        "fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-[linear-gradient(160deg,#c7ddff_0%,#dfe6ff_34%,#f3e8ff_62%,#ffe9df_100%)] dark:bg-[linear-gradient(160deg,#0b1020_0%,#141b30_45%,#1c1730_75%,#261a22_100%)]",
        leaving && "animate-boot-out",
      )}
    >
      <span className="animate-pop grid h-20 w-20 place-items-center rounded-[26px] bg-gradient-to-br from-flame via-[#ff7a45] to-[#ffb03a] shadow-[0_20px_50px_-16px_rgba(255,92,57,0.75)]">
        <Flame size={40} strokeWidth={2.2} className="text-white" aria-hidden />
      </span>
      <div className="text-center">
        <p className="text-2xl font-bold tracking-tight text-ink">{BRAND.name}</p>
        <p className="mt-1 text-[12.5px] font-medium text-ink-soft">
          {BRAND.edition} · {BRAND.slogan}
        </p>
      </div>
      <div className="h-1.5 w-44 overflow-hidden rounded-full bg-white/50">
        <div className="animate-boot-bar h-full rounded-full bg-gradient-to-r from-brand to-flame" />
      </div>
      <p className="tnum absolute bottom-8 text-[11px] text-ink-soft/70">{BRAND.version}</p>
    </div>
  );
}

/** 顶部模拟手机状态栏（仅移动端显示） */
function StatusBar() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes(),
  ).padStart(2, "0")}`;
  return (
    <div className="sticky top-0 z-40 mx-auto flex h-9 w-full max-w-[560px] items-center justify-between px-6 text-[12px] font-semibold text-ink/75">
      <span className="tnum">{time}</span>
      <div className="flex items-center gap-1.5">
        <SignalHigh size={14} strokeWidth={2.4} aria-hidden />
        <Wifi size={14} strokeWidth={2.4} aria-hidden />
        <span className="tnum ml-0.5">82%</span>
        <BatteryMedium size={17} aria-hidden />
      </div>
    </div>
  );
}

/** 底部悬浮玻璃 Dock（仅移动端显示） */
function Dock({ view, onNavigate }: { view: ViewId; onNavigate: (v: ViewId) => void }) {
  return (
    <nav aria-label="主导航" className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2">
      <div className="glass-dock flex items-center gap-1 px-2 py-1.5">
        {NAV_TABS.map(({ id, label, Icon }) => {
          const active = view === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-full px-3 py-2 text-[10px] font-medium transition-all duration-200 ease-out active:scale-95 sm:px-4",
                active
                  ? "bg-white/75 text-brand shadow-[0_4px_14px_-6px_rgba(10,89,240,0.5)]"
                  : "text-ink-soft hover:bg-white/40",
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={19} strokeWidth={active ? 2.4 : 2} aria-hidden />
              {label.replace("清理", "").replace("防护", "")}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/** 支持 ?view=xxx 地址直达某个视图，便于分享与逐页验收 */
function readViewFromUrl(): ViewId {
  const v = new URLSearchParams(window.location.search).get("view");
  return NAV_TABS.some((t) => t.id === v) ? (v as ViewId) : "home";
}

/** 支持 ?theme=dark|light 地址直达深浅色玻璃 */
function readThemeFromUrl(): "dark" | "light" | null {
  const t = new URLSearchParams(window.location.search).get("theme");
  return t === "dark" || t === "light" ? t : null;
}

function Index() {
  const { setTheme } = useTheme();
  const [view, setView] = useState<ViewId>(readViewFromUrl);
  const [disk, setDisk] = useState<DiskInfo>(DISK);
  const [memUsedPct, setMemUsedPct] = useState(64);
  const [lastClean, setLastClean] = useState<CleanSummary | null>(() => loadLastResult());
  const [history, setHistory] = useState<CleanSummary[]>(() => loadHistory());
  const [booted, setBooted] = useState(false);
  const finishBoot = useCallback(() => setBooted(true), []);

  // ?theme= 直达优先于本地记忆
  useEffect(() => {
    const t = readThemeFromUrl();
    if (t) setTheme(t);
  }, [setTheme]);

  // ColorOS 光随指针：全局 pointermove → 卡片流光 + 全屏光晕
  usePointerGlow();

  const handleNavigate = (v: ViewId) => {
    setView(v);
    const url = new URL(window.location.href);
    url.searchParams.set("view", v);
    window.history.replaceState(null, "", url.toString());
  };

  const handleCleanDone = (summary: CleanSummary) => {
    setDisk((d) => ({ ...d, usedGb: Math.max(0, d.usedGb - summary.freedMb / 1024) }));
    setLastClean(summary);
    setHistory(loadHistory());
  };

  const handleMemRelease = (r: MemoryReleaseResult) => {
    // 模拟机器为 16 GB 内存，与 cleaner.ts 中 MEM_TOTAL_MB 一致
    setMemUsedPct(Math.round((r.afterMb / 16384) * 100));
    toast.success(`内存已释放 ${formatMb(r.freedMb)}`, {
      description: "可用内存明显变宽裕了",
    });
  };

  const freeGb = Math.max(0, disk.totalGb - disk.usedGb);

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-[#dbe7ff] text-ink transition-colors duration-500 dark:bg-[#0a0e1a]">
      {!booted && <BootSplash onDone={finishBoot} />}

      {/* ColorOS 风格渐变壁纸 + 漂浮光斑（深浅色双渐变） */}
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(160deg,#c7ddff_0%,#dfe6ff_34%,#f3e8ff_62%,#ffe9df_100%)] transition-opacity duration-500 dark:bg-[linear-gradient(160deg,#0b1020_0%,#141b30_45%,#1c1730_75%,#261a22_100%)]" />
      <div className="animate-blob pointer-events-none fixed -left-24 top-16 h-80 w-80 rounded-full bg-[#7fb0ff]/45 blur-[90px] dark:bg-[#2f5fae]/45" />
      <div className="animate-blob pointer-events-none fixed -right-28 top-1/3 h-96 w-96 rounded-full bg-[#c9a6ff]/40 blur-[110px] [animation-delay:-6s] dark:bg-[#5b3f96]/40" />
      <div className="animate-blob pointer-events-none fixed -bottom-24 left-1/4 h-72 w-72 rounded-full bg-[#ffc7a8]/45 blur-[100px] [animation-delay:-10s] dark:bg-[#8a4a2e]/40" />
      {/* 跟随鼠标的全屏柔光 */}
      <div className="pointer-glow" />

      {/* 移动端顶部状态栏 */}
      <div className="lg:hidden">
        <StatusBar />
      </div>

      <div className="relative mx-auto flex w-full max-w-[1440px] items-start gap-6 px-0 lg:px-8 lg:py-7">
        {/* 桌面端左侧导航 */}
        <div className="sticky top-7 hidden w-[248px] shrink-0 lg:block">
          <SideNav
            view={view}
            onNavigate={handleNavigate}
            diskFreeGb={freeGb}
            memUsedPct={memUsedPct}
          />
        </div>

        <main
          key={view}
          className="animate-view-in mx-auto w-full min-w-0 max-w-[560px] flex-1 px-4 pb-32 pt-3 lg:max-w-none lg:px-0 lg:pb-12 lg:pt-0"
        >
          {view === "home" && (
            <HomeView
              disk={disk}
              memUsedPct={memUsedPct}
              lastClean={lastClean}
              onNavigate={handleNavigate}
            />
          )}
          {view === "disk" && <DiskCleanView disk={disk} onCleanDone={handleCleanDone} />}
          {view === "power" && <PowerCleanView disk={disk} onCleanDone={handleCleanDone} />}
          {view === "memory" && <MemoryView onRelease={handleMemRelease} />}
          {view === "safety" && <SafetyView history={history} />}

          <p className="mt-8 px-2 text-center text-[11px] leading-relaxed text-ink-soft/70 lg:text-left">
            {BRAND.name} {BRAND.edition} {BRAND.version} · 本页面为界面演示，扫描与清理数据均为模拟样本，
            不会访问你电脑的真实文件。
          </p>
        </main>
      </div>

      {/* 移动端底部 Dock */}
      <div className="lg:hidden">
        <Dock view={view} onNavigate={handleNavigate} />
      </div>

      {/* ColorOS 系统层：控制中心（顶部把手）+ 模拟音量键与音量 HUD */}
      <ControlCenter />
      <VolumeSystem />

      {/* 开屏结束后的问候弹窗：欢迎留言大框 → 右下角 GitHub 点星提醒 */}
      <GreetingDialogs ready={booted} />
    </div>
  );
}
