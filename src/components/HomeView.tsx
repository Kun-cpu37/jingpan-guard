// 玻璃首页：存储环形仪表 + 内存速览 + 上次战报 + 功能磁贴
// 布局契约：手机端保持竖屏单列；lg(1024px) 起改双栏——左列存储主卡，右列内存/战报/磁贴
// Props 契约见 src/types/index.ts；玻璃原语复用 @/components/Glass
import {
  ChevronRight,
  Flame,
  Gauge,
  HardDrive,
  History,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import {
  GlassCard,
  PageHeader,
  PillButton,
  ProgressBar,
  RingGauge,
} from "@/components/Glass";
import { BRAND, formatMb } from "@/lib/cleaner";
import type { HomeViewProps, ViewId } from "@/types";

const QUICK_TILES: {
  id: ViewId;
  label: string;
  desc: string;
  Icon: LucideIcon;
  iconClass: string;
}[] = [
  {
    id: "power",
    label: "强力清理",
    desc: "全部缓存 一个不留",
    Icon: Flame,
    iconClass: "bg-flame-soft text-flame-deep",
  },
  {
    id: "disk",
    label: "磁盘清理",
    desc: "临时文件与日志",
    Icon: HardDrive,
    iconClass: "bg-brand-soft text-brand",
  },
  {
    id: "memory",
    label: "内存清理",
    desc: "实时释放卡顿",
    Icon: Gauge,
    iconClass: "bg-ok-soft text-ok",
  },
  {
    id: "safety",
    label: "安全防护",
    desc: "个人目录零接触",
    Icon: ShieldCheck,
    iconClass: "bg-white/70 text-ink",
  },
];

export function HomeView({ disk, memUsedPct, lastClean, onNavigate }: HomeViewProps) {
  const total = disk?.totalGb ?? 1;
  const used = Math.min(disk?.usedGb ?? 0, total);
  const free = Math.max(total - used, 0);
  const usedPct = Math.round((used / total) * 100);
  const tight = usedPct >= 85;
  const memTight = (memUsedPct ?? 0) >= 85;

  return (
    <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1.18fr)_minmax(0,1fr)] lg:items-start lg:gap-5 lg:space-y-0">
      {/* 页头：横屏下横跨两栏 */}
      <div className="lg:col-span-2">
        <PageHeader
          title={`${BRAND.name}`}
          subtitle={`${BRAND.edition} · ${BRAND.slogan}`}
          right={
            tight ? (
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-flame-soft px-3 py-1.5 text-[11px] font-semibold text-flame-deep">
                <span className="animate-blink h-1.5 w-1.5 rounded-full bg-flame" />
                空间告急
              </span>
            ) : null
          }
        />
      </div>

      {/* ── 左栏：存储仪表主卡 ── */}
      <GlassCard className="p-5 sm:p-6 lg:row-start-2 lg:col-start-1">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8 lg:flex-col lg:gap-7 xl:flex-row">
          <RingGauge
            pct={usedPct}
            size={172}
            stroke={15}
            color={tight ? "#ff5c39" : "#0a59f0"}
          >
            <p className="tnum text-[40px] font-bold leading-none tracking-tight text-ink">
              {usedPct}
              <span className="text-lg font-semibold text-ink-soft">%</span>
            </p>
            <p className="mt-1.5 text-[12px] font-medium text-ink-soft">C 盘已占用</p>
          </RingGauge>

          <div className="w-full min-w-0 flex-1 space-y-3">
            <div className="flex items-baseline justify-between border-b border-white/60 pb-2.5">
              <span className="text-[13px] text-ink-soft">剩余可用</span>
              <span className="tnum text-xl font-bold text-ink">
                {free.toFixed(1)} <span className="text-[13px] font-medium text-ink-soft">GB</span>
              </span>
            </div>
            <div className="flex items-baseline justify-between border-b border-white/60 pb-2.5">
              <span className="text-[13px] text-ink-soft">已使用</span>
              <span className="tnum text-[15px] font-semibold text-ink">
                {used.toFixed(0)} / {total} GB
              </span>
            </div>
            <p className="text-[12px] leading-relaxed text-ink-soft">
              {tight
                ? "空间快见底了：系统更新会失败、软件会卡顿。建议立即强力清理。"
                : "空间尚可，但深层缓存正在悄悄膨胀，定期清扫能保持顺滑。"}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <PillButton
            tone="flame"
            className="animate-pulse-flame flex-1"
            onClick={() => onNavigate("power")}
          >
            <Flame size={17} aria-hidden />
            开始强力清理
            <ChevronRight size={15} aria-hidden />
          </PillButton>
          <PillButton tone="ghost" className="flex-1" onClick={() => onNavigate("disk")}>
            <Sparkles size={16} aria-hidden />
            快速清理
          </PillButton>
        </div>
      </GlassCard>

      {/* ── 右栏：内存速览 + 上次战报 + 功能磁贴（手机端仍为顺序单列） ── */}
      <div className="space-y-4 lg:col-start-2 lg:row-start-2">
        {/* 内存速览卡 */}
        <GlassCard
          className="flex items-center gap-4 p-5"
          onClick={() => onNavigate("memory")}
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-ok-soft text-ok">
            <Gauge size={21} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[14px] font-semibold text-ink">运行内存</p>
              <p className="tnum text-[13px] font-bold text-ink">
                {memUsedPct}
                <span className="text-[11px] font-medium text-ink-soft"> % 占用</span>
              </p>
            </div>
            <ProgressBar
              pct={memUsedPct}
              tone={memTight ? "flame" : "ok"}
              className="mt-2"
            />
            <p className="mt-1.5 text-[11px] text-ink-soft">
              {memTight ? "内存吃紧，切换软件会卡顿，点这里一键释放" : "状态良好，点击查看实时占用与释放"}
            </p>
          </div>
          <ChevronRight size={18} className="shrink-0 text-ink-soft" aria-hidden />
        </GlassCard>

        {/* 上次清理战报 */}
        <GlassCard className="flex items-center gap-4 p-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/70 text-brand">
            <History size={20} aria-hidden />
          </span>
          {lastClean ? (
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold text-ink">
                上次清理释放{" "}
                <span className="tnum text-brand">{formatMb(lastClean.freedMb)}</span>
              </p>
              <p className="tnum mt-0.5 truncate text-[12px] text-ink-soft">
                {lastClean.mode === "power" ? "强力清理" : "快速清理"} · 清除{" "}
                {lastClean.itemCount} 项 · 耗时 {lastClean.durationSec.toFixed(1)} 秒
              </p>
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold text-ink">还没有清理记录</p>
              <p className="mt-0.5 text-[12px] text-ink-soft">
                首次强力清理通常能释放 15 GB 以上的缓存空间
              </p>
            </div>
          )}
        </GlassCard>

        {/* 功能磁贴 */}
        <div className="grid grid-cols-2 gap-3">
          {QUICK_TILES.map(({ id, label, desc, Icon, iconClass }) => (
            <GlassCard
              key={id}
              className="flex flex-col gap-2.5 p-4"
              onClick={() => onNavigate(id)}
            >
              <span className={`grid h-10 w-10 place-items-center rounded-2xl ${iconClass}`}>
                <Icon size={19} aria-hidden />
              </span>
              <p className="text-[14px] font-semibold text-ink">{label}</p>
              <p className="text-[11px] leading-snug text-ink-soft">{desc}</p>
            </GlassCard>
          ))}
        </div>
      </div>
    </div>
  );
}
