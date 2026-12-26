// 强力清理：一键到底 —— idle 火焰入口 → scanning 深度扫描 → purging 全量清除 → done 战报
// 自含完整状态机；完成后 saveSummary + onCleanDone 通知父级（写入历史并刷新全局磁盘）
// Props 契约见 src/types/index.ts；玻璃原语来自 @/components/Glass
// 响应式契约：手机端（lg 以下）保持竖屏单列原样；lg(≥1024px) 起四个阶段均为双栏宽屏布局，
// 双栏通过给同一张玻璃卡加 lg:grid 实现，移动端 DOM 流与间距不受影响
import { useEffect, useRef, useState } from "react";
import {
  Check,
  Flame,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Zap,
} from "lucide-react";
import {
  GlassCard,
  PageHeader,
  PillButton,
  ProgressBar,
} from "@/components/Glass";
import {
  buildSummary,
  categoryLabel,
  formatMb,
  generateScanItems,
  saveSummary,
} from "@/lib/cleaner";
import type { CleanSummary, JunkItem, PowerCleanViewProps } from "@/types";

type Phase = "idle" | "scanning" | "purging" | "done";

const SCAN_MS = 80;
const PURGE_MS = 60;

/** 强力模式新覆盖的深层区域（chips 展示用） */
const POWER_ZONES = [
  "回收站积压",
  "浏览器痕迹",
  "系统深层缓存",
  "更新分发缓存",
  "常用软件缓存",
  "故障转储档案",
];

export function PowerCleanView({ disk, onCleanDone }: PowerCleanViewProps) {
  const [items] = useState<JunkItem[]>(() => generateScanItems("power"));
  const [phase, setPhase] = useState<Phase>("idle");
  const [revealed, setRevealed] = useState(0);
  const [purged, setPurged] = useState(0);
  const [summary, setSummary] = useState<CleanSummary | null>(null);
  const beforeGbRef = useRef(disk?.usedGb ?? 0);
  const startRef = useRef(0);
  const onCleanDoneRef = useRef(onCleanDone);
  onCleanDoneRef.current = onCleanDone;

  const safeItems = items?.length ? items : [];
  const totalMb = safeItems.reduce((s, i) => s + i.sizeMb, 0);
  const total = safeItems.length;

  // 扫描推进：逐条揭示发现，扫完自动进入清除（一键到底，无需确认）
  useEffect(() => {
    if (phase !== "scanning") return;
    if (revealed < total) {
      const t = window.setTimeout(() => setRevealed((n) => n + 1), SCAN_MS);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setPhase("purging"), 550);
    return () => window.clearTimeout(t);
  }, [phase, revealed, total]);

  // 清除推进：逐项删除，删完生成战报并通知父级
  useEffect(() => {
    if (phase !== "purging") return;
    if (purged < total) {
      const t = window.setTimeout(() => setPurged((n) => n + 1), PURGE_MS);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      const sec = Math.max(1, Math.round((Date.now() - startRef.current) / 100) / 10);
      const s = buildSummary(safeItems, sec, "power");
      saveSummary(s);
      setSummary(s);
      setPhase("done");
      onCleanDoneRef.current(s);
    }, 650);
    return () => window.clearTimeout(t);
  }, [phase, purged, total, safeItems]);

  const start = () => {
    beforeGbRef.current = disk?.usedGb ?? 0;
    startRef.current = Date.now();
    setRevealed(0);
    setPurged(0);
    setSummary(null);
    setPhase("scanning");
  };

  const usedPct = disk && disk.totalGb > 0 ? (disk.usedGb / disk.totalGb) * 100 : 0;

  // ── 入口态：lg 左火焰主视觉 / 右覆盖区域+磁盘状态 ──────────
  if (phase === "idle") {
    return (
      <div>
        <PageHeader
          title="强力清理"
          subtitle={`深度扫描 ${total} 类缓存残留，一个不留`}
          right={
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-flame-soft px-3 py-1.5 text-[11px] font-semibold text-flame-deep">
              <Zap size={12} strokeWidth={2.6} aria-hidden />
              深度模式
            </span>
          }
        />

        <GlassCard className="overflow-hidden lg:grid lg:grid-cols-[1.08fr_1fr]">
          {/* 火焰主视觉（lg 左栏，纵向居中） */}
          <div className="flex flex-col items-center px-6 pb-6 pt-8 lg:row-span-2 lg:justify-center lg:border-r lg:border-white/60">
            <div className="animate-pulse-flame grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-flame via-[#ff7a45] to-[#ffb03a] shadow-[0_18px_40px_-14px_rgba(255,92,57,0.65)]">
              <Flame size={44} strokeWidth={2} className="text-white" aria-hidden />
            </div>
            <h2 className="mt-5 text-[22px] font-bold tracking-tight text-ink">
              一键到底，彻底清扫
            </h2>
            <p className="mt-2 max-w-[340px] text-center text-[13px] leading-relaxed text-ink-soft">
              在普通清理的基础上，追加回收站、浏览器痕迹、系统深层缓存等 6 大重灾区，
              把能清的缓存全部清干净。
            </p>
          </div>

          {/* 覆盖区域 chips（lg 右栏上） */}
          <div className="flex flex-wrap justify-center gap-2 px-6 pb-6 lg:content-center">
            {POWER_ZONES.map((z) => (
              <span
                key={z}
                className="rounded-full border border-flame/25 bg-flame-soft/70 px-3 py-1 text-[11px] font-medium text-flame-deep"
              >
                {z}
              </span>
            ))}
          </div>

          {/* 当前磁盘状态（lg 右栏下） */}
          <div className="border-t border-white/60 bg-white/35 px-6 py-5">
            <div className="flex items-baseline justify-between text-[13px]">
              <span className="font-medium text-ink">本地磁盘 (C:) 当前占用</span>
              <span className="tnum font-semibold text-flame-deep">
                {Math.round(usedPct)}%
              </span>
            </div>
            <ProgressBar pct={usedPct} tone="flame" className="mt-2.5" />
            <p className="tnum mt-2 font-mono text-[11px] text-ink-soft">
              已用 {disk?.usedGb.toFixed(0) ?? "--"} GB / {disk?.totalGb ?? "--"} GB ·
              预估可再释放 {formatMb(totalMb)}
            </p>
          </div>
        </GlassCard>

        {/* 主按钮 + 安全说明：lg 同行排布 */}
        <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center">
          <PillButton
            tone="flame"
            onClick={start}
            disabled={total === 0}
            className="w-full py-4 text-base lg:w-[320px] lg:shrink-0"
          >
            <Flame size={18} aria-hidden />
            开始强力清理
          </PillButton>

          <div className="flex items-start gap-2.5 rounded-[20px] border border-white/60 bg-ok-soft/60 px-4 py-3.5 lg:flex-1">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-ok" aria-hidden />
            <p className="text-[12px] leading-relaxed text-ink-soft">
              强力模式依然受安全过滤保护：文档、图片、视频、桌面等个人目录绝不触碰，
              清理结果会记入「安全」页的历史记录。
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ── 扫描态：lg 左进度读数 / 右实时发现日志 ────────────────
  if (phase === "scanning") {
    const foundMb = safeItems
      .slice(0, revealed)
      .reduce((s, i) => s + i.sizeMb, 0);
    const pct = total > 0 ? Math.round((revealed / total) * 100) : 0;
    const recent = safeItems.slice(Math.max(0, revealed - 6), revealed).reverse();

    return (
      <div>
        <PageHeader title="强力清理" subtitle="深度扫描进行中，请勿离开" />
        <GlassCard className="p-6 lg:grid lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-6">
          <div>
            <div className="flex items-center justify-between">
              <p className="tnum text-[44px] font-bold leading-none tracking-tight text-flame-deep">
                {pct}
                <span className="ml-1 text-xl font-semibold text-ink-soft">%</span>
              </p>
              <div className="flex items-center gap-2 text-[12px] font-medium text-ink-soft">
                <Loader2 size={15} className="animate-spin text-flame" aria-hidden />
                深层扫描
              </div>
            </div>
            <ProgressBar pct={pct} tone="flame" className="mt-4" />
            <p className="tnum mt-3 text-[12px] text-ink-soft">
              已排查 <span className="font-semibold text-ink">{revealed}</span> / {total} 处 ·
              累计发现 <span className="font-semibold text-flame-deep">{formatMb(foundMb)}</span>
            </p>
          </div>

          {/* 实时发现日志（lg 右栏） */}
          <div className="mt-5 rounded-[20px] bg-ink/[0.05] px-4 py-3 lg:mt-0 lg:min-h-[220px]">
            <ul className="space-y-1.5">
              {recent.map((item) => (
                <li
                  key={item.id}
                  className="animate-fade-up flex items-baseline gap-2 font-mono text-[11px] text-ink-soft"
                >
                  <Check size={11} className="shrink-0 self-center text-flame" aria-hidden />
                  <span className="min-w-0 flex-1 truncate" title={item.path}>
                    {item.path}
                  </span>
                  <span className="tnum shrink-0 font-semibold text-ink">
                    {formatMb(item.sizeMb)}
                  </span>
                </li>
              ))}
              {recent.length === 0 && (
                <li className="font-mono text-[11px] text-ink-soft">
                  正在读取深层目录结构<span className="animate-blink">…</span>
                </li>
              )}
            </ul>
          </div>
        </GlassCard>
      </div>
    );
  }

  // ── 清除态：lg 左释放统计 / 右当前删除项 ──────────────────
  if (phase === "purging") {
    const freedMb = safeItems.slice(0, purged).reduce((s, i) => s + i.sizeMb, 0);
    const pct = total > 0 ? Math.round((purged / total) * 100) : 100;
    const current = safeItems[Math.min(purged, total - 1)];

    return (
      <div>
        <PageHeader title="强力清理" subtitle="正在彻底清除，一个不留" />
        <GlassCard className="p-6 lg:grid lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-6">
          <div>
            <p className="text-[12px] font-medium tracking-wide text-ink-soft">已释放空间</p>
            <p className="tnum mt-1 text-[46px] font-bold leading-none tracking-tight text-ink">
              {formatMb(freedMb)}
            </p>
            <ProgressBar pct={pct} tone="flame" className="mt-4" />
            <p className="tnum mt-3 text-[12px] text-ink-soft">
              已清除 <span className="font-semibold text-flame-deep">{purged}</span> / {total} 项
            </p>
          </div>

          {/* 当前删除项（lg 右栏） */}
          <div>
            {current && (
              <div className="mt-5 flex items-center gap-3 rounded-[20px] bg-flame-soft/70 px-4 py-3.5 lg:mt-0">
                <Loader2 size={17} className="animate-spin shrink-0 text-flame" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">
                    {current.name}
                  </p>
                  <p className="truncate font-mono text-[10.5px] text-ink-soft">
                    {current.path}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-medium text-flame-deep">
                  {categoryLabel(current.category)}
                </span>
              </div>
            )}

            <div className="relative mt-5 h-1.5 overflow-hidden rounded-full bg-white/50">
              <div className="animate-sweep absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-flame/70 to-transparent" />
            </div>
          </div>
        </GlassCard>
      </div>
    );
  }

  // ── 战报态：lg 左结果+前后对比 / 右战利品明细 ─────────────
  const beforeGb = beforeGbRef.current;
  const freedGb = (summary?.freedMb ?? 0) / 1024;
  const afterGb = Math.max(0, beforeGb - freedGb);
  const totalGb = disk?.totalGb ?? 1;
  const topStats = (summary?.stats ?? []).slice(0, 5);

  return (
    <div>
      <PageHeader title="强力清理完成" subtitle="能清的缓存，这次一个都没留" />

      <GlassCard className="overflow-hidden lg:grid lg:grid-cols-[1.15fr_1fr]">
        {/* 左栏：结果英雄区 + 前后对比 */}
        <div className="lg:border-r lg:border-white/60">
          <div className="flex flex-col items-center bg-gradient-to-b from-flame-soft/80 to-transparent px-6 pb-5 pt-8">
            <div className="animate-pop grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-flame to-[#ffb03a] shadow-[0_14px_32px_-12px_rgba(255,92,57,0.6)]">
              <Check size={32} strokeWidth={3} className="text-white" aria-hidden />
            </div>
            <p className="tnum mt-4 text-[52px] font-bold leading-none tracking-tight text-ink">
              {formatMb(summary?.freedMb ?? 0)}
            </p>
            <p className="tnum mt-2 text-[13px] text-ink-soft">
              共清除 {summary?.itemCount ?? 0} 项 · 耗时 {(summary?.durationSec ?? 0).toFixed(1)} 秒
            </p>
          </div>

          <div className="space-y-4 border-t border-white/60 px-6 py-5">
            {[
              { label: "清理前", used: beforeGb, tone: "flame" as const },
              { label: "清理后", used: afterGb, tone: "ok" as const },
            ].map((row) => (
              <div key={row.label}>
                <div className="mb-1.5 flex items-baseline justify-between text-[12px]">
                  <span className="font-medium text-ink">{row.label}</span>
                  <span className="tnum text-ink-soft">
                    剩余{" "}
                    <span
                      className={
                        row.tone === "ok"
                          ? "font-semibold text-ok"
                          : "font-semibold text-flame-deep"
                      }
                    >
                      {(totalGb - row.used).toFixed(0)} GB
                    </span>
                  </span>
                </div>
                <ProgressBar pct={(row.used / totalGb) * 100} tone={row.tone} />
              </div>
            ))}
          </div>
        </div>

        {/* 战利品明细（lg 右栏） */}
        {topStats.length > 0 && (
          <div className="border-t border-white/60 px-6 py-5 lg:border-t-0">
            <p className="text-[12px] font-semibold text-ink">本次清掉的大头</p>
            <ul className="mt-3 space-y-2">
              {topStats.map((s) => (
                <li key={s.id} className="flex items-center gap-3 text-[12px]">
                  <span className="min-w-0 flex-1 truncate text-ink">{s.label}</span>
                  <span className="tnum shrink-0 text-ink-soft">{s.count} 项</span>
                  <span className="tnum w-16 shrink-0 text-right font-semibold text-flame-deep">
                    {formatMb(s.sizeMb)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </GlassCard>

      {/* 说明 + 再清一次：lg 同行排布 */}
      <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="flex items-center gap-2 rounded-[20px] border border-white/60 bg-white/45 px-4 py-3">
          <Trash2 size={14} className="shrink-0 text-ink-soft" aria-hidden />
          <p className="text-[11.5px] leading-relaxed text-ink-soft">
            结果已写入「安全」页清理历史。缓存会在日常使用中自动重建，不影响任何文件与账号。
          </p>
        </div>

        <PillButton
          tone="flame"
          onClick={start}
          className="w-full py-4 lg:w-auto lg:min-w-[240px]"
        >
          <RotateCcw size={17} aria-hidden />
          再清一次
        </PillButton>
      </div>
    </div>
  );
}
