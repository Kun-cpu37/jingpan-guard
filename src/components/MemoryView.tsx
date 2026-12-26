// 内存清理：实时内存监控 + 一键释放 + 清理前后对比（ColorOS 手机管家风格）
// Props 契约见 src/types/index.ts；玻璃原语来自 @/components/Glass
// 布局契约：手机端竖屏单列不变；lg 起双栏——左主仪表（吸顶），右对比与进程排行
import { useEffect, useMemo, useRef, useState } from "react";
import { Cpu, MemoryStick, Sparkles, SquareCheck, Zap } from "lucide-react";
import {
  GlassCard,
  PageHeader,
  PillButton,
  ProgressBar,
  RingGauge,
} from "@/components/Glass";
import { formatMb, generateMemorySnapshot } from "@/lib/cleaner";
import { cn } from "@/lib/utils";
import type {
  MemoryReleaseResult,
  MemorySnapshot,
  MemoryViewProps,
} from "@/types";

const SAMPLE_MS = 1500; // 实时采样间隔
const RELEASE_MS = 1700; // 释放动画时长
const DONE_HOLD_MS = 6000; // 完成态停留后回到实时监控

type Stage = "monitoring" | "releasing" | "done";

export function MemoryView({ onRelease }: MemoryViewProps) {
  const [snap, setSnap] = useState<MemorySnapshot>(() => generateMemorySnapshot());
  const [stage, setStage] = useState<Stage>("monitoring");
  const [result, setResult] = useState<MemoryReleaseResult | null>(null);
  const busyRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const onReleaseRef = useRef(onRelease);
  onReleaseRef.current = onRelease;

  // 卸载时清理所有延时器
  useEffect(
    () => () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  // 实时采样：仅监控态推进，释放过程中冻结数值
  useEffect(() => {
    if (stage !== "monitoring") return;
    const t = window.setInterval(() => setSnap(generateMemorySnapshot()), SAMPLE_MS);
    return () => window.clearInterval(t);
  }, [stage]);

  const processes = snap.processes?.length ? snap.processes : [];
  const totalMb = snap.totalMb || 16384;
  const usedMb = Math.min(snap.usedMb, totalMb);
  const usedPct = Math.round((usedMb / totalMb) * 100);
  const releasableMb = processes.reduce((s, p) => s + p.releasableMb, 0);
  const gaugeColor = usedPct >= 85 ? "#ff5c39" : usedPct >= 68 ? "#0a59f0" : "#00a86b";

  const topProcs = useMemo(
    () => [...processes].sort((a, b) => b.usedMb - a.usedMb).slice(0, 8),
    [processes],
  );

  const handleRelease = () => {
    if (stage !== "monitoring" || busyRef.current) return;
    busyRef.current = true;
    setStage("releasing");

    const beforeMb = usedMb;
    const target = Math.max(
      Math.round(totalMb * 0.26),
      beforeMb - Math.round(releasableMb * (0.72 + Math.random() * 0.16)),
    );
    const afterMb = Math.min(beforeMb, target);

    timersRef.current.push(
      window.setTimeout(() => {
        const r: MemoryReleaseResult = {
          beforeMb,
          afterMb,
          freedMb: beforeMb - afterMb,
          finishedAt: new Date().toISOString(),
        };
        setResult(r);
        setSnap((s) => ({ ...s, usedMb: afterMb }));
        setStage("done");
        onReleaseRef.current(r);
        timersRef.current.push(
          window.setTimeout(() => {
            busyRef.current = false;
            setStage("monitoring");
          }, DONE_HOLD_MS),
        );
      }, RELEASE_MS),
    );
  };

  const stagePill = (
    <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 text-[11px] font-semibold text-ink-soft">
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          stage === "releasing"
            ? "animate-blink bg-flame"
            : stage === "done"
              ? "bg-ok"
              : "animate-blink bg-brand",
        )}
        aria-hidden
      />
      {stage === "monitoring" ? "实时监控" : stage === "releasing" ? "深度清理中" : "释放完成"}
    </span>
  );

  return (
    <div>
      <PageHeader
        title="内存清理"
        subtitle="实时监测运行内存占用，一键释放"
        right={stagePill}
      />

      {/* 手机端竖屏单列；lg 起左主仪表 + 右对比/排行双栏 */}
      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start lg:gap-5 lg:space-y-0">
        {/* ── 左栏：主仪表 ── */}
        <GlassCard className="relative overflow-hidden p-6 lg:sticky lg:top-7">
          {stage === "releasing" && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="animate-sweep h-full w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
            </div>
          )}

          <div className="flex flex-col items-center">
            <RingGauge
              pct={stage === "done" ? Math.round((result!.afterMb / totalMb) * 100) : usedPct}
              size={196}
              stroke={16}
              color={gaugeColor}
            >
              <span className="tnum text-[46px] font-bold leading-none tracking-tight text-ink">
                {stage === "done"
                  ? Math.round((result!.afterMb / totalMb) * 100)
                  : usedPct}
                <span className="text-xl font-semibold text-ink-soft">%</span>
              </span>
              <span className="mt-1.5 text-[12px] font-medium text-ink-soft">内存占用</span>
              <span className="tnum mt-0.5 font-mono text-[11px] text-ink-soft/80">
                {formatMb(stage === "done" ? result!.afterMb : usedMb)} / {formatMb(totalMb)}
              </span>
            </RingGauge>

            <dl className="mt-6 grid w-full grid-cols-3 divide-x divide-white/60 border-t border-white/60 pt-4 text-center">
              {[
                { label: "已使用", value: formatMb(stage === "done" ? result!.afterMb : usedMb), tone: "text-ink" },
                { label: "可用", value: formatMb(totalMb - (stage === "done" ? result!.afterMb : usedMb)), tone: "text-ok" },
                { label: "预计可释放", value: formatMb(releasableMb), tone: "text-brand" },
              ].map((s) => (
                <div key={s.label} className="px-2">
                  <dt className="text-[11px] text-ink-soft">{s.label}</dt>
                  <dd className={cn("tnum mt-1 text-[15px] font-bold", s.tone)}>{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-5">
            <PillButton
              tone={stage === "monitoring" ? "brand" : stage === "releasing" ? "flame" : "ok"}
              disabled={stage !== "monitoring"}
              onClick={handleRelease}
              className={cn("w-full py-4 text-base", stage === "monitoring" && "animate-pulse-flame")}
            >
              {stage === "monitoring" && (
                <>
                  <Zap size={18} aria-hidden />
                  一键释放内存
                </>
              )}
              {stage === "releasing" && (
                <>
                  <Sparkles size={18} aria-hidden />
                  正在深度清理内存…
                </>
              )}
              {stage === "done" && (
                <>
                  <SquareCheck size={18} aria-hidden />
                  已释放 {formatMb(result?.freedMb ?? 0)}
                </>
              )}
            </PillButton>
            <p className="mt-2.5 text-center text-[11px] text-ink-soft">
              仅回收后台缓存与空闲占用，不会关闭你正在使用的窗口内容
            </p>
          </div>
        </GlassCard>

        {/* ── 右栏：前后对比 + 进程排行 ── */}
        <div className="space-y-4">
          {/* 清理前后对比（释放完成后出现） */}
          {result && (
            <GlassCard className="animate-pop p-5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                  <MemoryStick size={16} className="text-brand" aria-hidden />
                  清理前后对比
                </h3>
                <span className="tnum text-[13px] font-bold text-ok">
                  ↓ {formatMb(result.freedMb)}
                </span>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:gap-6">
                {[
                  { label: "清理前", mb: result.beforeMb, tone: "flame" as const },
                  { label: "清理后", mb: result.afterMb, tone: "ok" as const },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="mb-1.5 flex items-baseline justify-between text-[12px]">
                      <span className="font-semibold text-ink">{row.label}</span>
                      <span className="tnum font-mono text-ink-soft">
                        {formatMb(row.mb)} · {Math.round((row.mb / totalMb) * 100)}%
                      </span>
                    </div>
                    <ProgressBar pct={(row.mb / totalMb) * 100} tone={row.tone} />
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {/* 内存占用排行 */}
          <GlassCard className="overflow-hidden">
            <div className="flex items-center justify-between px-5 pb-3 pt-4">
              <h3 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                <Cpu size={16} className="text-brand" aria-hidden />
                内存占用排行
              </h3>
              <span className="tnum text-[11px] text-ink-soft">
                每 {(SAMPLE_MS / 1000).toFixed(1)} 秒刷新
              </span>
            </div>
            <ul className="divide-y divide-white/50 pb-1">
              {topProcs.map((p) => {
                const pct = Math.min(100, (p.usedMb / totalMb) * 100);
                const cleaned = stage === "done" && p.kind === "app";
                return (
                  <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                    <span
                      className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-2xl text-[13px] font-bold",
                        p.kind === "system" ? "bg-white/60 text-ink-soft" : "bg-brand-soft text-brand",
                      )}
                    >
                      {p.name.slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-[13px] font-semibold text-ink">{p.name}</p>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-1.5 py-px text-[10px] font-medium",
                            p.kind === "system" ? "bg-white/70 text-ink-soft" : "bg-brand-soft text-brand",
                          )}
                        >
                          {p.kind === "system" ? "系统" : "软件"}
                        </span>
                      </div>
                      <ProgressBar
                        pct={cleaned ? Math.max(4, pct - 55) : pct}
                        tone={pct >= 18 ? "flame" : "brand"}
                        className={cn("mt-1.5 h-1.5", stage === "releasing" && "animate-blink")}
                      />
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="tnum text-[13px] font-bold text-ink">
                        {formatMb(cleaned ? Math.round(p.usedMb * 0.45) : p.usedMb)}
                      </p>
                      <p className="tnum text-[10.5px] text-ok">可回收 {formatMb(p.releasableMb)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
