// 磁盘清理 · 扫描过程视图：玻璃卡片 + 环形进度 + 分类阶段 + 实时发现日志
// 布局契约：手机端保持竖屏单列；lg(1024px) 起双栏 —— 左列进度主卡+扫描阶段，右列发现日志（吸顶、更高）
// Props 契约见 src/types/index.ts；玻璃原语来自 @/components/Glass
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, Radar, ShieldCheck, Square } from "lucide-react";
import {
  GlassCard,
  PageHeader,
  PillButton,
  ProgressBar,
  RingGauge,
} from "@/components/Glass";
import { CATEGORIES, formatMb, generateScanItems } from "@/lib/cleaner";
import type { DiskScanRunProps, JunkItem } from "@/types";

/** 每揭示一条发现的时间间隔 */
const STEP_MS = 260;
/** 扫描完成后停留时间，再回传结果 */
const DONE_PAUSE_MS = 1000;

export function DiskScanRun({ disk, onDone, onCancel }: DiskScanRunProps) {
  // 挂载时一次性生成本轮垃圾项，按类别顺序排入扫描时间线
  const [items] = useState<JunkItem[]>(() => {
    const cats = CATEGORIES.filter((c) => !c.powerOnly);
    const all = generateScanItems("disk");
    return cats.flatMap((c) => all.filter((i) => i.category === c.id));
  });

  const [revealed, setRevealed] = useState(0);
  const [finished, setFinished] = useState(false);
  const firedRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const logRef = useRef<HTMLDivElement>(null);

  // 时间线推进：逐条揭示发现，全部揭示后短暂停留再标记完成
  useEffect(() => {
    if (revealed < items.length) {
      const t = window.setTimeout(() => setRevealed((n) => n + 1), STEP_MS);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setFinished(true), 420);
    return () => window.clearTimeout(t);
  }, [revealed, items.length]);

  // 完成后回传全部发现（只触发一次）
  useEffect(() => {
    if (!finished || firedRef.current) return;
    firedRef.current = true;
    const t = window.setTimeout(() => onDoneRef.current(items), DONE_PAUSE_MS);
    return () => window.clearTimeout(t);
  }, [finished, items]);

  // 日志自动滚到最新一条
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [revealed]);

  const revealedItems = items.slice(0, revealed);
  const foundMb = revealedItems.reduce((s, i) => s + i.sizeMb, 0);
  const totalMb = items.reduce((s, i) => s + i.sizeMb, 0);
  const pct = Math.round((revealed / items.length) * 100);
  const activeCategory = revealed < items.length ? items[revealed].category : null;

  // 每个类别的总数与已发现数，用于阶段状态判定
  const stageRows = useMemo(() => {
    return CATEGORIES.filter((c) => !c.powerOnly).map((c) => {
      const total = items.filter((i) => i.category === c.id).length;
      const list = revealedItems.filter((i) => i.category === c.id);
      const sizeMb = list.reduce((s, i) => s + i.sizeMb, 0);
      const state: "pending" | "active" | "done" =
        list.length >= total ? "done" : c.id === activeCategory ? "active" : "pending";
      return { ...c, total, count: list.length, sizeMb, state };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed, activeCategory]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="磁盘清理"
        subtitle={finished ? "扫描完成 · 正在打开预览…" : "智能扫描引擎正在深度扫描 C 盘"}
        right={
          <PillButton
            tone="ghost"
            onClick={onCancel}
            disabled={finished}
            className="!px-4 !py-2 !text-[13px]"
          >
            <Square size={12} fill="currentColor" aria-hidden />
            停止
          </PillButton>
        }
      />

      {/* lg 起双栏：左=进度与阶段，右=发现日志；手机端仍为单列顺序堆叠 */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:items-start">
        {/* ── 左列 ── */}
        <div className="min-w-0 space-y-4">
          {/* 主进度卡：环形仪表 + 统计 */}
          <GlassCard className="flex flex-col items-center px-6 py-7">
            <RingGauge pct={pct} size={172} stroke={15} color="#0a59f0">
              <p className="tnum text-[44px] font-bold leading-none tracking-tight text-ink">
                {pct}
                <span className="text-xl font-semibold text-ink-soft">%</span>
              </p>
              <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-ink-soft">
                {!finished && <Radar size={12} className="animate-spin text-brand" aria-hidden />}
                {finished ? "扫描完成" : "正在扫描"}
              </p>
            </RingGauge>

            <div className="mt-5 flex w-full items-baseline justify-between px-1 text-[13px]">
              <span className="text-ink-soft">
                已发现 <span className="tnum font-semibold text-brand">{revealed}</span> /{" "}
                <span className="tnum">{items.length}</span> 项
              </span>
              <span className="tnum font-semibold text-ink">{formatMb(foundMb)}</span>
            </div>
            <ProgressBar pct={pct} className="mt-2" />

            <p className="tnum mt-4 w-full rounded-2xl bg-white/45 px-4 py-2.5 text-center text-[11px] text-ink-soft">
              本地磁盘 (C:) 共 {disk.totalGb} GB · 已用 {Math.round(disk.usedGb)} GB ·
              预计可释放约 {formatMb(totalMb)}
            </p>
          </GlassCard>

          {/* 分类扫描阶段 */}
          <GlassCard className="p-5">
            <h2 className="text-[15px] font-semibold text-ink">扫描阶段</h2>
            <ul className="mt-3 space-y-1.5">
              {stageRows.map((row) => (
                <li
                  key={row.id}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition-colors duration-300 ${
                    row.state === "done"
                      ? "bg-ok-soft/70 text-ink"
                      : row.state === "active"
                        ? "bg-brand-soft/80 text-ink"
                        : "text-ink-soft/70"
                  }`}
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                    {row.state === "done" ? (
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-ok text-white">
                        <Check size={12} strokeWidth={3} aria-hidden />
                      </span>
                    ) : row.state === "active" ? (
                      <Loader2 size={16} className="animate-spin text-brand" aria-hidden />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-ink-soft/30" aria-hidden />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium">{row.label}</span>
                  <span className="tnum shrink-0 font-mono text-[11px]">
                    {row.state === "pending"
                      ? "等待中"
                      : row.state === "active"
                        ? `扫描中 ${row.count}/${row.total}`
                        : `${row.count} 项 · ${formatMb(row.sizeMb)}`}
                  </span>
                </li>
              ))}
            </ul>
          </GlassCard>
        </div>

        {/* ── 右列：实时发现日志（lg 吸顶加高） ── */}
        <GlassCard className="min-w-0 overflow-hidden lg:sticky lg:top-7">
          <div className="flex items-center justify-between border-b border-white/50 px-5 py-3">
            <h2 className="text-[15px] font-semibold text-ink">发现记录</h2>
            <span className="tnum font-mono text-[11px] text-ink-soft">
              {revealed}/{items.length}
            </span>
          </div>
          <div
            ref={logRef}
            className="max-h-[240px] overflow-y-auto px-5 py-3 lg:max-h-[520px]"
          >
            {revealedItems.length === 0 ? (
              <p className="font-mono text-xs text-ink-soft">正在读取磁盘目录结构…</p>
            ) : (
              <ul className="space-y-1.5">
                {revealedItems.map((item, idx) => (
                  <li
                    key={item.id}
                    className={`animate-fade-up flex items-baseline gap-2.5 font-mono text-[11px] leading-snug ${
                      idx === revealed - 1 && !finished ? "text-brand" : "text-ink-soft"
                    }`}
                  >
                    <span className="tnum shrink-0 text-ink-soft/50">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1 truncate" title={item.path}>
                      {item.path}
                    </span>
                    <span className="tnum shrink-0 font-semibold">{formatMb(item.sizeMb)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="flex items-center gap-1.5 border-t border-white/50 bg-ok-soft/50 px-5 py-2.5 text-[11px] font-medium text-ink">
            <ShieldCheck size={13} className="shrink-0 text-ok" aria-hidden />
            安全过滤已开启：文档、图片、视频等个人目录已自动跳过
          </p>
        </GlassCard>
      </div>
    </div>
  );
}
