// 强力清理执行视图：实时释放量 + 逐项删除动画，全部完成后回传清理结果
// Props 契约见 src/types/index.ts：{ items: JunkItem[]; onFinished: (s: CleanSummary) => void }
// 玻璃原语复用 @/components/Glass；数据工具复用 @/lib/cleaner
// 布局契约：手机端保持单列不变；lg(1024px) 起双栏 —— 左列释放统计主卡，右列删除队列
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Flame, Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { GlassCard, PageHeader, ProgressBar } from "@/components/Glass";
import { buildSummary, categoryLabel, formatMb } from "@/lib/cleaner";
import type { CleanSummary, DiskPurgeProps, JunkItem } from "@/types";

/** 每条删除的间隔（毫秒） */
const STEP_MS = 170;
/** 全部删完后的停留时间，再进入报告 */
const DONE_PAUSE_MS = 950;

export function DiskPurge({ items, onFinished }: DiskPurgeProps) {
  const list: JunkItem[] = items?.length ? items : [];
  const mode = list.some((i) => i.powerOnly) ? "power" : "disk";

  const [activeIndex, setActiveIndex] = useState(0);
  const startRef = useRef(Date.now());
  const firedRef = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  const activeRowRef = useRef<HTMLDivElement | null>(null);

  // 空列表保护：直接回传空结果，避免卡在执行页
  useEffect(() => {
    if (list.length > 0 || firedRef.current) return;
    firedRef.current = true;
    onFinishedRef.current(buildSummary([], 0, mode));
  }, [list.length, mode]);

  // 逐项推进删除
  useEffect(() => {
    if (list.length === 0) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev >= list.length ? prev : prev + 1));
    }, STEP_MS);
    return () => window.clearInterval(timer);
  }, [list]);

  // 全部删完后短暂停留，回传清理结果（只触发一次）
  useEffect(() => {
    if (list.length === 0 || activeIndex < list.length || firedRef.current) return;
    const t = window.setTimeout(() => {
      if (firedRef.current) return;
      firedRef.current = true;
      const sec = Math.max(1, Math.round((Date.now() - startRef.current) / 100) / 10);
      onFinishedRef.current(buildSummary(list, sec, mode));
    }, DONE_PAUSE_MS);
    return () => window.clearTimeout(t);
  }, [activeIndex, list, mode]);

  // 让正在删除的行保持在可视区
  useEffect(() => {
    activeRowRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeIndex]);

  const doneItems = list.slice(0, Math.min(activeIndex, list.length));
  const freedMb = doneItems.reduce((s, i) => s + i.sizeMb, 0);
  const totalMb = useMemo(() => list.reduce((s, i) => s + i.sizeMb, 0), [list]);
  const pct = totalMb > 0 ? Math.min(100, Math.round((freedMb / totalMb) * 100)) : 100;
  const allDone = activeIndex >= list.length;
  const current = list[Math.min(activeIndex, list.length - 1)];

  return (
    <div className="animate-fade-up space-y-4 lg:grid lg:grid-cols-[minmax(320px,400px)_1fr] lg:items-start lg:gap-5 lg:space-y-0">
      {/* 页头：lg 双栏下横跨整行 */}
      <div className="lg:col-span-2">
        <PageHeader
          title={mode === "power" ? "强力清理进行中" : "深度清理进行中"}
          subtitle="严格按你确认的清单逐项删除，个人目录不受影响"
          right={
            <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-flame-soft px-3 py-1.5 text-[12px] font-semibold text-flame-deep">
              <Flame size={14} aria-hidden />
              {mode === "power" ? "深度模式" : "标准模式"}
            </span>
          }
        />
      </div>

      {/* ── 左列：实时释放量主卡 ── */}
      <div className="space-y-4 lg:sticky lg:top-1">
        <GlassCard className="relative overflow-hidden p-6">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-semibold tracking-wide text-ink-soft">
              已释放空间
            </p>
            <p className="flex items-center gap-1.5 font-mono text-[11px] text-ink-soft">
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  allDone ? "bg-ok" : "animate-blink bg-flame"
                }`}
                aria-hidden
              />
              {allDone ? "清理完成" : "正在删除"}
            </p>
          </div>

          <p className="tnum mt-2 bg-gradient-to-r from-flame to-[#ff8a3d] bg-clip-text text-[52px] font-bold leading-none tracking-tight text-transparent sm:text-6xl">
            {formatMb(freedMb)}
          </p>
          <p className="tnum mt-2.5 text-[13px] text-ink-soft">
            已删除 <span className="font-semibold text-ink">{doneItems.length}</span> /{" "}
            {list.length} 项 · 预计共 {formatMb(totalMb)}
          </p>

          {/* 进度条 + 扫光 */}
          <div className="relative mt-5">
            <ProgressBar pct={pct} tone="flame" />
            {!allDone && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
                <div className="animate-sweep h-full w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
              </div>
            )}
          </div>
          <p className="tnum mt-1.5 text-right text-[11px] font-medium text-ink-soft">
            {pct}%
          </p>

          {/* 当前删除项提示（lg 左列补充展示，手机端在队列底部状态行看） */}
          <p className="mt-4 hidden truncate rounded-2xl bg-white/45 px-4 py-2.5 text-center font-mono text-[11px] text-ink-soft lg:block">
            {allDone ? "所有勾选项目已清除" : `正在删除：${current?.name ?? "…"}`}
          </p>
        </GlassCard>
      </div>

      {/* ── 右列：逐项删除清单 ── */}
      <GlassCard className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/50 px-5 py-3.5">
          <h3 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
            <Trash2 size={15} className="text-flame" aria-hidden />
            删除队列
          </h3>
          <span className="tnum font-mono text-[11px] text-ink-soft">
            {doneItems.length}/{list.length}
          </span>
        </div>

        <ul className="max-h-[320px] divide-y divide-white/40 overflow-y-auto px-1 py-1 lg:max-h-[520px]">
          {list.map((item, idx) => {
            const status =
              idx < activeIndex ? "done" : idx === activeIndex ? "deleting" : "pending";
            const isActive = status === "deleting";
            return (
              <li
                key={item.id}
                className={`rounded-[20px] px-4 py-3 transition-colors duration-200 ${
                  isActive ? "bg-flame-soft/70" : ""
                }`}
              >
                <div ref={isActive ? activeRowRef : undefined} className="flex items-center gap-3">
                  {/* 状态图标 */}
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                    {status === "done" && (
                      <span className="animate-pop flex h-6 w-6 items-center justify-center rounded-full bg-ok text-white">
                        <Check size={13} strokeWidth={3} aria-hidden />
                      </span>
                    )}
                    {status === "deleting" && (
                      <Loader2 size={18} className="animate-spin text-flame" aria-hidden />
                    )}
                    {status === "pending" && (
                      <span className="h-4 w-4 rounded-full border-2 border-ink-soft/30" aria-hidden />
                    )}
                  </span>

                  {/* 名称与路径 */}
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-[14px] font-medium leading-tight ${
                        status === "done" ? "text-ink-soft/70 line-through" : "text-ink"
                      }`}
                    >
                      {item.name}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10.5px] leading-none text-ink-soft/70">
                      {item.path}
                    </p>
                  </div>

                  {/* 类别芯片 */}
                  <span className="hidden shrink-0 rounded-full bg-white/60 px-2.5 py-1 text-[10px] font-medium text-ink-soft sm:inline">
                    {categoryLabel(item.category)}
                  </span>

                  {/* 大小 */}
                  <span
                    className={`tnum w-16 shrink-0 text-right font-mono text-[13px] font-semibold ${
                      status === "done"
                        ? "text-ok"
                        : status === "pending"
                          ? "text-ink-soft/50"
                          : "text-ink"
                    }`}
                  >
                    {status === "done" ? `-${formatMb(item.sizeMb)}` : formatMb(item.sizeMb)}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>

        {/* 底部状态行 */}
        <div className="flex items-center justify-between gap-3 border-t border-white/50 px-5 py-3">
          <p className="flex items-center gap-1.5 text-[11px] text-ink-soft">
            <ShieldCheck size={13} className="text-ok" aria-hidden />
            安全过滤已生效 · 文档、图片、视频不受影响
          </p>
          <p className="hidden truncate text-[11px] text-ink-soft sm:block lg:hidden">
            {allDone ? "所有勾选项目已清除" : `正在删除：${current?.name ?? "…"}`}
          </p>
        </div>
      </GlassCard>
    </div>
  );
}
