// 磁盘清理容器：idle → scanning → preview → cleaning → report 阶段状态机
// 各阶段视图由独立组件实现（契约见 src/types/index.ts），本文件只负责编排与数据流转
import { useState } from "react";
import { HardDrive, ScanSearch, ShieldCheck } from "lucide-react";
import { DiskScanRun } from "@/components/DiskScanRun";
import { DiskResults } from "@/components/DiskResults";
import { DiskPurge } from "@/components/DiskPurge";
import { DiskReport } from "@/components/DiskReport";
import { GlassCard, PageHeader, PillButton, RingGauge } from "@/components/Glass";
import { CATEGORIES, formatMb, saveSummary } from "@/lib/cleaner";
import type {
  CleanSummary,
  DiskCleanViewProps,
  DiskPhase,
  JunkItem,
} from "@/types";

/** idle 起始页：磁盘占用环盘 + 开始扫描入口 */
function DiskIdle({ disk, onStart }: { disk: DiskCleanViewProps["disk"]; onStart: () => void }) {
  const usedPct = Math.round((disk.usedGb / disk.totalGb) * 100);
  const freeGb = Math.max(0, disk.totalGb - disk.usedGb);
  const tight = usedPct >= 85;

  // lg 起双栏：左=环盘主卡，右=扫描范围说明；手机端保持竖排单列
  return (
    <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-stretch lg:gap-5 lg:space-y-0">
      {/* ── 左栏：磁盘环盘 + 开始扫描入口 ── */}
      <GlassCard className="flex flex-col items-center justify-center px-6 py-8">
        <RingGauge
          pct={usedPct}
          size={176}
          stroke={16}
          color={tight ? "#ff5c39" : "#0a59f0"}
        >
          <p className="tnum text-[44px] font-bold leading-none tracking-tight text-ink">
            {usedPct}
            <span className="text-lg font-semibold text-ink-soft">%</span>
          </p>
          <p className="mt-1.5 text-[12px] font-medium text-ink-soft">
            {tight ? "空间告急" : "已占用"}
          </p>
        </RingGauge>

        <div className="mt-6 flex items-center gap-6 text-center">
          <div>
            <p className="tnum text-[17px] font-bold text-ink">{freeGb.toFixed(0)} GB</p>
            <p className="mt-0.5 text-[11px] text-ink-soft">剩余空间</p>
          </div>
          <span className="h-8 w-px bg-white/60" aria-hidden />
          <div>
            <p className="tnum text-[17px] font-bold text-ink">{disk.usedGb.toFixed(0)} GB</p>
            <p className="mt-0.5 text-[11px] text-ink-soft">已使用</p>
          </div>
          <span className="h-8 w-px bg-white/60" aria-hidden />
          <div>
            <p className="tnum text-[17px] font-bold text-ink">{disk.totalGb} GB</p>
            <p className="mt-0.5 text-[11px] text-ink-soft">总容量</p>
          </div>
        </div>

        <PillButton tone="brand" className="mt-7 w-full max-w-[300px]" onClick={onStart}>
          <ScanSearch size={17} aria-hidden />
          开始智能扫描
        </PillButton>

        <p className="mt-4 flex items-center gap-1.5 text-[12px] text-ink-soft">
          <ShieldCheck size={14} className="text-ok" aria-hidden />
          文档、图片、视频等个人目录已受保护，绝不会被清理
        </p>
      </GlassCard>

      {/* ── 右栏：扫描范围说明（宽屏补充 6 类明细网格） ── */}
      <GlassCard className="flex flex-col px-5 py-5 lg:px-6">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
            <HardDrive size={17} aria-hidden />
          </span>
          <div>
            <p className="text-[14px] font-semibold text-ink">扫描范围</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
              系统临时文件、浏览器与软件缓存、错误日志、安装包残留、更新遗留文件、缩略图缓存。
              需要更彻底？去「强力清理」把所有缓存一个不留。
            </p>
          </div>
        </div>
        <ul className="mt-4 hidden grid-cols-2 gap-2 lg:grid">
          {CATEGORIES.filter((c) => !c.powerOnly).map((c) => (
            <li key={c.id} className="rounded-2xl bg-white/50 px-3 py-2.5">
              <p className="text-[12.5px] font-semibold text-ink">{c.label}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-ink-soft">{c.blurb}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 hidden items-center gap-1.5 text-[11px] text-ink-soft lg:mt-auto lg:flex lg:pt-4">
          <ShieldCheck size={13} className="shrink-0 text-ok" aria-hidden />
          快速模式覆盖 6 类公认安全区域 · 强力清理扩展至全部 12 类
        </p>
      </GlassCard>
    </div>
  );
}

export function DiskCleanView({ disk, onCleanDone }: DiskCleanViewProps) {
  const [phase, setPhase] = useState<DiskPhase>("idle");
  const [items, setItems] = useState<JunkItem[]>([]);
  const [selected, setSelected] = useState<JunkItem[]>([]);
  const [result, setResult] = useState<CleanSummary | null>(null);

  const backToIdle = () => {
    setItems([]);
    setSelected([]);
    setResult(null);
    setPhase("idle");
  };

  return (
    <div>
      <PageHeader
        title="磁盘清理"
        subtitle={`本地磁盘 (C:) · ${formatMb(Math.max(0, disk.totalGb - disk.usedGb) * 1024)} 可用`}
      />

      {phase === "idle" && (
        <DiskIdle disk={disk} onStart={() => setPhase("scanning")} />
      )}

      {phase === "scanning" && (
        <DiskScanRun
          disk={disk}
          onDone={(found) => {
            setItems(found);
            setPhase("preview");
          }}
          onCancel={backToIdle}
        />
      )}

      {phase === "preview" && (
        <DiskResults
          items={items}
          disk={disk}
          onClean={(picked) => {
            setSelected(picked);
            setPhase("cleaning");
          }}
          onBack={backToIdle}
        />
      )}

      {phase === "cleaning" && (
        <DiskPurge
          items={selected}
          onFinished={(summary) => {
            saveSummary(summary);
            setResult(summary);
            onCleanDone(summary);
            setPhase("report");
          }}
        />
      )}

      {phase === "report" && result && (
        <DiskReport
          result={result}
          disk={disk}
          onAgain={() => setPhase("scanning")}
          onHome={backToIdle}
        />
      )}
    </div>
  );
}
