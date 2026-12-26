// 清理报告：释放总量英雄卡、C盘前后对比、分类明细、安全承诺与后续操作
// 布局契约：lg 以下保持手机竖屏单列不变；lg 起双栏——左列英雄卡+前后对比，右列分类明细+操作
// Props 契约见 @/types；玻璃原语来自 @/components/Glass；disk 为清理完成后的最新磁盘状态
import {
  ArrowLeft,
  Flame,
  HardDrive,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
  Trash2,
} from "lucide-react";
import { GlassCard, PageHeader, PillButton, ProgressBar } from "@/components/Glass";
import { formatMb } from "@/lib/cleaner";
import type { CategoryStat, DiskReportProps } from "@/types";

const pad = (n: number) => String(n).padStart(2, "0");

/** 内联：前后对比行 */
function CompareBar({
  label,
  usedGb,
  totalGb,
  tone,
}: {
  label: string;
  usedGb: number;
  totalGb: number;
  tone: "flame" | "ok";
}) {
  const pct = Math.round((usedGb / totalGb) * 100);
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-[13px]">
        <span className="font-medium text-ink">{label}</span>
        <span className="tnum text-ink-soft">
          已用 <span className="font-semibold text-ink">{usedGb.toFixed(1)}</span> / {totalGb} GB ·{" "}
          <span className={tone === "ok" ? "font-semibold text-ok" : "font-semibold text-flame-deep"}>
            剩余 {(totalGb - usedGb).toFixed(1)} GB
          </span>
        </span>
      </div>
      <ProgressBar pct={pct} tone={tone} />
    </div>
  );
}

/** 内联：分类明细行 */
function StatRow({ stat, maxMb, index }: { stat: CategoryStat; maxMb: number; index: number }) {
  return (
    <li className="animate-fade-up" style={{ animationDelay: `${index * 60}ms` }}>
      <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
        <span className="min-w-0 truncate font-medium text-ink">{stat.label}</span>
        <span className="tnum shrink-0 text-[12px] text-ink-soft">
          {stat.count} 项 ·{" "}
          <span className="font-semibold text-flame-deep">{formatMb(stat.sizeMb)}</span>
        </span>
      </div>
      <div className="mt-1.5">
        <ProgressBar pct={Math.max(4, (stat.sizeMb / maxMb) * 100)} tone="flame" className="h-1.5" />
      </div>
    </li>
  );
}

export function DiskReport({ result, disk, onAgain, onHome }: DiskReportProps) {
  const stats = result.stats?.length ? result.stats : [];
  const freedGb = result.freedMb / 1024;
  // disk 是清理完成后的最新状态，清理前占用 = 当前占用 + 本次释放
  const beforeUsedGb = Math.min(disk.totalGb, disk.usedGb + freedGb);
  const maxMb = stats.length ? Math.max(...stats.map((s) => s.sizeMb)) : 1;

  const finished = new Date(result.finishedAt);
  const timeLabel = Number.isNaN(finished.getTime())
    ? ""
    : `${pad(finished.getHours())}:${pad(finished.getMinutes())}`;

  return (
    <div className="space-y-4">
      <PageHeader
        title="清理报告"
        subtitle={timeLabel ? `本次清理于 ${timeLabel} 完成` : "本次清理已完成"}
        right={
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/70 px-3 py-1.5 text-[11px] font-semibold text-ink">
            {result.mode === "power" ? (
              <>
                <Flame size={12} className="text-flame" aria-hidden />
                强力清理
              </>
            ) : (
              <>
                <Sparkles size={12} className="text-brand" aria-hidden />
                快速清理
              </>
            )}
          </span>
        }
      />

      {/* lg 起双栏：左列英雄卡+对比，右列明细+操作；手机端按 DOM 顺序仍是单列 */}
      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-5 lg:space-y-0">
        {/* ── 左列 ── */}
        <div className="space-y-4">
          {/* 英雄卡：释放总量 */}
          <div className="animate-pop relative overflow-hidden rounded-[28px] bg-gradient-to-br from-flame via-[#ff7a45] to-[#ffab5e] p-6 text-white shadow-[0_18px_44px_-16px_rgba(255,92,57,0.6)] sm:p-7">
            <div className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full bg-white/15 blur-2xl" aria-hidden />
            <div className="pointer-events-none absolute -bottom-16 left-10 h-40 w-40 rounded-full bg-[#ffd9a8]/25 blur-2xl" aria-hidden />
            <p className="relative flex items-center gap-1.5 text-[12px] font-medium tracking-wide text-white/85">
              <ShieldCheck size={14} aria-hidden />
              全程未触碰文档、图片、视频等个人文件
            </p>
            <div className="relative mt-3 flex items-end gap-2">
              <span className="tnum text-[56px] font-bold leading-none tracking-tight sm:text-6xl lg:text-[68px]">
                {freedGb.toFixed(1)}
              </span>
              <span className="pb-1.5 text-xl font-semibold text-white/90">GB</span>
              <span className="pb-2 pl-1 text-[13px] text-white/85">空间已释放</span>
            </div>
            <div className="relative mt-5 grid grid-cols-3 gap-2 border-t border-white/25 pt-4">
              {[
                { Icon: Trash2, label: "删除项目", value: `${result.itemCount} 项` },
                { Icon: Timer, label: "耗时", value: `${result.durationSec.toFixed(1)} 秒` },
                { Icon: HardDrive, label: "当前剩余", value: `${(disk.totalGb - disk.usedGb).toFixed(1)} GB` },
              ].map((m) => (
                <div key={m.label}>
                  <p className="flex items-center gap-1 text-[11px] text-white/75">
                    <m.Icon size={12} aria-hidden />
                    {m.label}
                  </p>
                  <p className="tnum mt-1 text-[15px] font-bold">{m.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* C盘空间前后对比 */}
          <GlassCard className="p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">
              <HardDrive size={16} className="text-brand" aria-hidden />
              C 盘空间变化
            </h2>
            <div className="mt-4 space-y-5">
              <CompareBar label="清理前" usedGb={beforeUsedGb} totalGb={disk.totalGb} tone="flame" />
              <CompareBar label="清理后" usedGb={disk.usedGb} totalGb={disk.totalGb} tone="ok" />
            </div>
            <p className="mt-4 rounded-2xl bg-ok-soft px-4 py-2.5 text-[12.5px] leading-relaxed text-ok">
              占用率从 {Math.round((beforeUsedGb / disk.totalGb) * 100)}% 降到{" "}
              {Math.round((disk.usedGb / disk.totalGb) * 100)}%，系统更新、软件启动都会更顺畅。
            </p>
          </GlassCard>
        </div>

        {/* ── 右列 ── */}
        <div className="space-y-4">
          {/* 分类明细 */}
          <GlassCard className="p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[15px] font-bold text-ink">本次清除了什么</h2>
              <span className="tnum text-[12px] text-ink-soft">合计 {formatMb(result.freedMb)}</span>
            </div>
            {stats.length > 0 ? (
              <ul className="mt-4 space-y-3.5">
                {stats.map((s, i) => (
                  <StatRow key={s.id} stat={s} maxMb={maxMb} index={i} />
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[13px] text-ink-soft">本次没有勾选任何清理项。</p>
            )}
            <p className="mt-4 border-t border-white/60 pt-3 text-[11.5px] leading-relaxed text-ink-soft">
              缓存与缩略图会在你日常使用时自动重新生成，不影响任何文件、账号与设置。
            </p>
          </GlassCard>

          {/* 操作 */}
          <div className="flex gap-3 px-1 pt-1">
            <PillButton tone="brand" onClick={onAgain} className="flex-1">
              <RotateCcw size={16} aria-hidden />
              再清一次
            </PillButton>
            <PillButton tone="ghost" onClick={onHome} className="flex-1">
              <ArrowLeft size={16} aria-hidden />
              回首页
            </PillButton>
          </div>
        </div>
      </div>
    </div>
  );
}
