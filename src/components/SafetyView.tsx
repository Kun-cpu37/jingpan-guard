// 安全防护页：安全过滤机制说明（永久排除的个人目录）+ 历史清理记录
// 玻璃原语复用 @/components/Glass；数据来自 @/lib/cleaner；Props 契约见 @/types
// 响应式契约（见 src/routes/index.tsx 头注释）：手机端保持竖屏单列；lg 起双栏——
// 左列（安全承诺横幅 + 永久受保护目录清单）、右列（清理记录，宽屏吸顶并限高滚动）。
import {
  Ban,
  Flame,
  FolderLock,
  History,
  ListChecks,
  Lock,
  ScanSearch,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { GlassCard, PageHeader } from "@/components/Glass";
import { EXCLUDED_DIRS, formatMb } from "@/lib/cleaner";
import type { CleanSummary, SafetyViewProps } from "@/types";

const pad2 = (n: number) => String(n).padStart(2, "0");

function timeLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "时间未知";
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** 清理原则（大白话，强调强力但不越界） */
const PRINCIPLES: { Icon: typeof ShieldCheck; text: string }[] = [
  { Icon: ScanSearch, text: "只在系统临时区、缓存区、日志区、安装包残留区四类公认安全的位置查找垃圾" },
  { Icon: Lock, text: "任何拿不准的文件，一律按「你的文件」保留，宁可少清不可误删" },
  { Icon: ListChecks, text: "强力清理前逐项列出清单，每一项都写明是什么、为什么可以放心删" },
];

/** 单条历史记录（内联子组件） */
function HistoryRow({ record }: { record: CleanSummary }) {
  const isPower = record.mode === "power";
  return (
    <li className="flex items-center gap-3 border-b border-white/50 px-4 py-3 last:border-b-0">
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
          isPower ? "bg-flame-soft text-flame-deep" : "bg-brand-soft text-brand"
        }`}
      >
        {isPower ? <Flame size={16} aria-hidden /> : <Zap size={16} aria-hidden />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold leading-tight text-ink">
          {isPower ? "强力清理" : "快速清理"}
          <span className="ml-2 text-[11px] font-normal text-ink-soft">
            {timeLabel(record.finishedAt)}
          </span>
        </p>
        <p className="tnum mt-0.5 text-xs text-ink-soft">
          清除 {record.itemCount} 项 · 耗时 {record.durationSec.toFixed(1)} 秒
        </p>
      </div>
      <span
        className={`tnum shrink-0 rounded-full px-2.5 py-1 text-[13px] font-bold ${
          isPower ? "bg-flame text-white" : "bg-brand text-white"
        }`}
      >
        +{formatMb(record.freedMb)}
      </span>
    </li>
  );
}

export function SafetyView({ history }: SafetyViewProps) {
  const list = history?.length ? history : [];
  const totalFreedMb = list.reduce((s, r) => s + r.freedMb, 0);

  return (
    <section>
      <PageHeader
        title="安全防护"
        subtitle="个人数据绝不触碰，每一次清理都有据可查"
        right={
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-ok-soft px-3 py-1.5 text-[12px] font-semibold text-ok">
            <span className="animate-blink inline-block h-1.5 w-1.5 rounded-full bg-ok" />
            过滤已开启
          </span>
        }
      />

      {/* 手机端单列；lg 起左（承诺+保护清单）/ 右（清理记录）双栏 */}
      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-5 lg:space-y-0">
        {/* ── 左列：安全承诺 + 永久受保护目录 ── */}
        <div className="space-y-4">
          <GlassCard className="relative overflow-hidden p-5">
            <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-ok/15 blur-2xl" />
            <div className="relative flex items-start gap-3.5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-ok to-[#31c98a] text-white shadow-[0_10px_22px_-10px_rgba(0,168,107,0.7)]">
                <ShieldCheck size={24} strokeWidth={2.2} aria-hidden />
              </span>
              <div>
                <h2 className="text-[17px] font-bold tracking-tight text-ink">
                  再强力，也不碰你的文件
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
                  扫描引擎在读取任何文件夹之前，先比对下方「绝对不碰」名单。
                  名单上的目录连同子文件夹被整体跳过——不是移入回收站，而是根本不出现在结果里。
                </p>
              </div>
            </div>

            <ul className="relative mt-4 space-y-2.5 border-t border-white/60 pt-4">
              {PRINCIPLES.map(({ Icon, text }) => (
                <li key={text} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-ink">
                  <Icon size={15} className="mt-0.5 shrink-0 text-ok" aria-hidden />
                  {text}
                </li>
              ))}
            </ul>
          </GlassCard>

          {/* ── 永久受保护目录清单 ── */}
          <GlassCard className="overflow-hidden">
            <header className="flex items-center justify-between gap-3 px-4 pb-3 pt-4">
              <h3 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                <FolderLock size={16} className="text-brand" aria-hidden />
                永久受保护的个人目录
              </h3>
              <span className="tnum shrink-0 text-[11px] text-ink-soft">
                {EXCLUDED_DIRS?.length ?? 0} 个 · 只读跳过
              </span>
            </header>
            {/* lg 起改为双列网格，充分利用横向空间 */}
            <ul className="grid border-t border-white/60 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {(EXCLUDED_DIRS?.length ? EXCLUDED_DIRS : []).map((dir) => (
                <li
                  key={dir.path}
                  className="flex items-center gap-3 border-b border-white/50 px-4 py-3 last:border-b-0"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/60 text-brand">
                    <FolderLock size={16} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold leading-tight text-ink">{dir.name}</p>
                    <p className="mt-0.5 truncate font-mono text-[10.5px] text-ink-soft" title={dir.path}>
                      {dir.path}
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-ink-soft">{dir.reason}</p>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-ok-soft px-2 py-1 text-[10.5px] font-semibold text-ok">
                    <Ban size={10} strokeWidth={3} aria-hidden />
                    已排除
                  </span>
                </li>
              ))}
            </ul>
          </GlassCard>
        </div>

        {/* ── 右列：清理记录（宽屏吸顶，超长限高滚动） ── */}
        <div className="lg:sticky lg:top-7">
          <GlassCard className="overflow-hidden">
            <header className="flex items-center justify-between gap-3 px-4 pb-3 pt-4">
              <h3 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                <History size={16} className="text-brand" aria-hidden />
                清理记录
              </h3>
              {list.length > 0 && (
                <span className="tnum shrink-0 rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand">
                  累计释放 {formatMb(totalFreedMb)}
                </span>
              )}
            </header>

            {list.length > 0 ? (
              <ul className="border-t border-white/60 lg:max-h-[calc(100vh-220px)] lg:overflow-y-auto">
                {list.map((r, i) => (
                  <HistoryRow key={`${r.finishedAt}-${i}`} record={r} />
                ))}
              </ul>
            ) : (
              <div className="border-t border-white/60 px-4 py-10 text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/60 text-ink-soft">
                  <History size={24} aria-hidden />
                </span>
                <p className="mt-3 text-[14px] font-semibold text-ink">还没有清理记录</p>
                <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
                  完成一次磁盘清理或强力清理后，
                  <br />
                  释放量与明细会自动记录在这里。
                </p>
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </section>
  );
}
