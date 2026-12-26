// 桌面端左侧玻璃导航（仅 lg+ 由外壳渲染）：品牌区 + 5 导航项 + 存储/内存迷你仪表
// Props 契约见 src/types/index.ts（SideNavProps）；玻璃原语复用 @/components/Glass
import {
  Flame,
  Gauge,
  HardDrive,
  House,
  Moon,
  ShieldCheck,
  Sun,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { GlassCard, ProgressBar } from "@/components/Glass";
import { BRAND, DISK } from "@/lib/cleaner";
import { cn } from "@/lib/utils";
import type { SideNavProps, ViewId } from "@/types";

// 与外壳底部 Dock 保持同一组入口（自含定义，避免与路由文件循环引用）
const NAV_ITEMS: { id: ViewId; label: string; desc: string; Icon: LucideIcon }[] = [
  { id: "home", label: "首页", desc: "总览与快捷入口", Icon: House },
  { id: "disk", label: "磁盘清理", desc: "扫描预览逐项确认", Icon: HardDrive },
  { id: "power", label: "强力清理", desc: "全部缓存一个不留", Icon: Flame },
  { id: "memory", label: "内存清理", desc: "实时监控一键释放", Icon: Gauge },
  { id: "safety", label: "安全防护", desc: "过滤名单与历史", Icon: ShieldCheck },
];

export function SideNav({ view, onNavigate, diskFreeGb, memUsedPct }: SideNavProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const totalGb = DISK?.totalGb ?? 1;
  const freeGb = Math.max(0, Math.min(diskFreeGb ?? 0, totalGb));
  const usedPct = Math.round(((totalGb - freeGb) / totalGb) * 100);
  const tight = usedPct >= 85;
  const mem = Math.min(100, Math.max(0, memUsedPct ?? 0));
  const memTight = mem >= 85;

  return (
    <div className="flex max-h-[calc(100dvh-56px)] flex-col gap-3">
      {/* ── 品牌区 ── */}
      <GlassCard className="flex items-center gap-3.5 px-5 py-4.5">
        <span className="animate-pulse-flame grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-flame via-[#ff7a45] to-[#ffb03a] shadow-[0_12px_26px_-12px_rgba(255,92,57,0.7)]">
          <Flame size={24} strokeWidth={2.2} className="text-white" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[17px] font-bold leading-tight tracking-tight text-ink">
            {BRAND.name}
            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
              {BRAND.edition}
            </span>
          </p>
          <p className="mt-0.5 truncate text-[11.5px] text-ink-soft">
            {BRAND.slogan} · {BRAND.version}
          </p>
        </div>
      </GlassCard>

      {/* ── 导航列表 ── */}
      <GlassCard className="flex-1 overflow-y-auto p-2.5">
        <nav aria-label="主导航" className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ id, label, desc, Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex items-center gap-3 rounded-[20px] px-3.5 py-3 text-left transition-all duration-200 ease-out active:scale-[0.98]",
                  active
                    ? "bg-white/80 shadow-[0_8px_20px_-10px_rgba(10,89,240,0.35)]"
                    : "hover:bg-white/45",
                )}
              >
                <span
                  className={cn(
                    "grid h-10 w-10 shrink-0 place-items-center rounded-2xl transition-colors duration-200",
                    id === "power"
                      ? active
                        ? "bg-flame text-white"
                        : "bg-flame-soft text-flame-deep group-hover:bg-flame/80 group-hover:text-white"
                      : active
                        ? "bg-brand text-white"
                        : "bg-brand-soft text-brand group-hover:bg-brand/85 group-hover:text-white",
                  )}
                >
                  <Icon size={19} strokeWidth={active ? 2.4 : 2} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block text-[14.5px] font-semibold leading-tight",
                      active ? "text-ink" : "text-ink/85",
                    )}
                  >
                    {label}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-ink-soft">
                    {desc}
                  </span>
                </span>
                {active && (
                  <span className="h-6 w-1 shrink-0 rounded-full bg-brand/70" aria-hidden />
                )}
              </button>
            );
          })}
        </nav>
      </GlassCard>

      {/* ── 存储 / 内存迷你仪表 ── */}
      <GlassCard className="space-y-3.5 px-5 py-4">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-ink-soft">
              <HardDrive size={13} aria-hidden />
              C 盘剩余
            </p>
            <p className="tnum text-[14px] font-bold text-ink">
              {freeGb.toFixed(1)}
              <span className="ml-0.5 text-[11px] font-medium text-ink-soft">GB</span>
            </p>
          </div>
          <ProgressBar pct={usedPct} tone={tight ? "flame" : "brand"} className="mt-2 h-1.5" />
          <p className="tnum mt-1 text-[10.5px] text-ink-soft">
            {tight ? "空间告急，建议立即强力清理" : `已占用 ${usedPct}% · 共 ${totalGb} GB`}
          </p>
        </div>

        <div className="border-t border-white/60 pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-ink-soft">
              <Gauge size={13} aria-hidden />
              运行内存
            </p>
            <p
              className={cn(
                "tnum text-[14px] font-bold",
                memTight ? "text-flame-deep" : "text-ink",
              )}
            >
              {mem}
              <span className="ml-0.5 text-[11px] font-medium text-ink-soft">%</span>
            </p>
          </div>
          <ProgressBar pct={mem} tone={memTight ? "flame" : "ok"} className="mt-2 h-1.5" />
          <p className="mt-1 flex items-center gap-1 text-[10.5px] text-ink-soft">
            <Zap size={10} className="text-ok" aria-hidden />
            {memTight ? "内存吃紧，去内存清理释放" : "状态良好，保持实时监控"}
          </p>
        </div>
      </GlassCard>

      {/* ── 外观：ColorOS 深浅色玻璃切换 ── */}
      <GlassCard className="flex items-center justify-between px-5 py-3.5">
        <p className="flex items-center gap-1.5 text-[12px] font-medium text-ink-soft">
          {dark ? <Moon size={13} aria-hidden /> : <Sun size={13} aria-hidden />}
          外观
        </p>
        <button
          type="button"
          onClick={() => setTheme(dark ? "light" : "dark")}
          className="rounded-full bg-white/55 px-3 py-1.5 text-[11.5px] font-semibold text-ink/80 transition-all duration-200 hover:bg-white/80 active:scale-95"
        >
          {dark ? "深色玻璃" : "浅色玻璃"}
        </button>
      </GlassCard>
    </div>
  );
}
