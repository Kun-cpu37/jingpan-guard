// 清理预览：ColorOS 玻璃质感分组勾选清单 + 汇总与操作
// 布局契约：<lg 手机竖屏（顶部汇总卡 + 分组清单 + 底部悬浮操作条，样式与原版一致）；
// lg+ 桌面双栏：左分组清单，右栏（汇总卡 + 操作面板）随页面滚动吸顶。
// Props 契约 @/types；玻璃原语复用 @/components/Glass；数据来自 @/lib/cleaner
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { CATEGORIES, formatMb } from "@/lib/cleaner";
import {
  GlassCard,
  PageHeader,
  PillButton,
  ProgressBar,
} from "@/components/Glass";
import { cn } from "@/lib/utils";
import type { DiskResultsProps, JunkItem } from "@/types";

// ── 内联子组件：圆形勾选框（与列表紧耦合，同文件闭环） ──
function CheckBox({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-full border-2 transition-all duration-150 active:scale-90",
        checked
          ? "border-brand bg-brand text-white"
          : "border-ink-soft/40 bg-white/70 text-transparent hover:border-brand/60",
      )}
    >
      <Check size={14} strokeWidth={3} aria-hidden />
    </button>
  );
}

// 单行垃圾项
function JunkRow({
  item,
  checked,
  onToggle,
}: {
  item: JunkItem;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <li
      className={cn(
        "flex items-center gap-3 border-t border-white/50 px-4 py-3 transition-opacity duration-150",
        !checked && "opacity-45",
      )}
    >
      <CheckBox checked={checked} onToggle={onToggle} label={`选择清理 ${item.name}`} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-medium leading-tight text-ink">
          {item.name}
        </p>
        <p
          className="mt-1 truncate font-mono text-[11px] leading-none text-ink-soft/85"
          title={item.path}
        >
          {item.path}
        </p>
      </div>
      <span className="tnum w-[70px] shrink-0 text-right text-[14px] font-semibold text-ink">
        {formatMb(item.sizeMb)}
      </span>
    </li>
  );
}

// ── 内联子组件：可安全清理总量汇总卡（手机端顶部 / 桌面端右栏共用） ──
function SummaryCard({
  totalMb,
  usedGb,
  afterUsedGb,
  allSelected,
  onToggleAll,
}: {
  totalMb: number;
  usedGb: number;
  afterUsedGb: number;
  allSelected: boolean;
  onToggleAll: () => void;
}) {
  return (
    <GlassCard className="mb-4 p-5 lg:mb-0">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[12px] font-medium tracking-wide text-ink-soft">
            可安全清理总量
          </p>
          <p className="tnum mt-1 text-[34px] font-bold leading-none tracking-tight text-brand">
            {formatMb(totalMb)}
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleAll}
          className="rounded-full bg-white/65 px-4 py-2 text-[13px] font-semibold text-ink transition-colors duration-150 hover:bg-white/90 active:scale-95"
        >
          {allSelected ? "全部取消" : "全选"}
        </button>
      </div>
      <ProgressBar
        pct={usedGb > 0 ? (totalMb / 1024 / usedGb) * 100 : 0}
        className="mt-4"
      />
      <p className="tnum mt-2 text-[12px] text-ink-soft">
        约占当前已用空间的{" "}
        <span className="font-semibold text-ink">
          {Math.min(100, Math.round((totalMb / 1024 / Math.max(usedGb, 1)) * 100))}%
        </span>
        ，清理后 C 盘占用预计降至 {Math.round(afterUsedGb)} GB
      </p>
      <p className="mt-3 flex items-center gap-1.5 rounded-2xl bg-ok-soft/80 px-3 py-2 text-[12px] font-medium text-ok">
        <ShieldCheck size={14} className="shrink-0" aria-hidden />
        文档、图片、视频等个人目录不在清单中，取消勾选即可跳过任何一项
      </p>
    </GlassCard>
  );
}

// ── 内联子组件：汇总操作面板 ──
// 手机端：fixed 底部悬浮玻璃条（避开 Dock，不遮挡左侧导航——lg 下转为右栏静态卡片）；
// 桌面端：作为右栏吸顶列底部的操作卡，透明玻璃按浅色彩色壁纸配深色文字。
function ActionPanel({
  selectedCount,
  totalCount,
  selectedMb,
  usedGb,
  afterUsedGb,
  onClean,
}: {
  selectedCount: number;
  totalCount: number;
  selectedMb: number;
  usedGb: number;
  afterUsedGb: number;
  onClean: () => void;
}) {
  return (
    <div className="glass-dock fixed bottom-[88px] left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-[528px] -translate-x-1/2 items-center gap-3 px-4 py-2.5 lg:static lg:z-auto lg:w-full lg:max-w-none lg:translate-x-0 lg:flex-col lg:items-stretch lg:gap-4 lg:rounded-[28px] lg:px-5 lg:py-5">
      <div className="min-w-0 flex-1 lg:flex-none">
        <p className="tnum truncate text-[13px] font-semibold text-ink">
          已选 {selectedCount}/{totalCount} 项 · 将释放{" "}
          <span className="text-brand">{formatMb(selectedMb)}</span>
        </p>
        <p className="tnum truncate text-[11px] text-ink-soft">
          C 盘占用 {Math.round(usedGb)} GB → 预计 {Math.round(afterUsedGb)} GB
        </p>
      </div>
      <PillButton
        tone="brand"
        disabled={selectedCount === 0}
        onClick={onClean}
        className="shrink-0 px-5 py-2.5 text-[14px] lg:w-full lg:py-3.5 lg:text-[15px]"
      >
        <Trash2 size={15} aria-hidden />
        开始清理
      </PillButton>
      <p className="hidden text-[11px] leading-relaxed text-ink-soft lg:block">
        只删除已勾选的缓存与垃圾，个人目录不受影响；返回上一步可随时改选。
      </p>
    </div>
  );
}

export function DiskResults({ items, disk, onClean, onBack }: DiskResultsProps) {
  const safeItems = items?.length ? items : [];

  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(safeItems.map((i) => i.id)),
  );
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const groups = useMemo(
    () =>
      CATEGORIES.map((meta) => ({
        meta,
        list: safeItems.filter((i) => i.category === meta.id),
      })).filter((g) => g.list.length > 0),
    [safeItems],
  );

  const totalMb = useMemo(
    () => safeItems.reduce((s, i) => s + i.sizeMb, 0),
    [safeItems],
  );
  const selectedMb = useMemo(
    () => safeItems.reduce((s, i) => (selected.has(i.id) ? s + i.sizeMb : s), 0),
    [safeItems, selected],
  );
  const selectedCount = selected.size;
  const allSelected = safeItems.length > 0 && selectedCount === safeItems.length;
  const afterUsedGb = Math.max(0, (disk?.usedGb ?? 0) - selectedMb / 1024);
  const usedGb = disk?.usedGb ?? 0;

  const toggleItem = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleGroup = (catId: string) => {
    const ids = safeItems.filter((i) => i.category === catId).map((i) => i.id);
    setSelected((prev) => {
      const next = new Set(prev);
      const allOn = ids.every((id) => next.has(id));
      for (const id of ids) {
        if (allOn) next.delete(id);
        else next.add(id);
      }
      return next;
    });
  };

  const toggleCollapse = (catId: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(safeItems.map((i) => i.id)));
  };

  const backBtn = (
    <button
      type="button"
      onClick={onBack}
      className="flex shrink-0 items-center gap-1 rounded-full bg-white/60 px-3.5 py-1.5 text-[13px] font-medium text-ink transition-colors duration-150 hover:bg-white/85 active:scale-95"
    >
      <ArrowLeft size={14} aria-hidden />
      返回
    </button>
  );

  if (safeItems.length === 0) {
    return (
      <div>
        <PageHeader title="清理预览" right={backBtn} />
        <GlassCard className="px-6 py-12 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-ok-soft text-ok">
            <ShieldCheck size={26} aria-hidden />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-ink">没有发现可清理的垃圾</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            磁盘很干净，个人文件都完好无损。
          </p>
        </GlassCard>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="清理预览"
        subtitle={`共发现 ${safeItems.length} 项 · 合计 ${formatMb(totalMb)}`}
        right={backBtn}
      />

      {/* lg 起双栏：左分组清单，右栏汇总+操作吸顶；手机端为单列瀑布流 */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-5">
        {/* 汇总与操作列（手机端：顶部汇总卡 + 底部悬浮操作条） */}
        <div className="lg:sticky lg:top-7">
          <SummaryCard
            totalMb={totalMb}
            usedGb={usedGb}
            afterUsedGb={afterUsedGb}
            allSelected={allSelected}
            onToggleAll={toggleAll}
          />
          <ActionPanel
            selectedCount={selectedCount}
            totalCount={safeItems.length}
            selectedMb={selectedMb}
            usedGb={usedGb}
            afterUsedGb={afterUsedGb}
            onClean={() => onClean(safeItems.filter((i) => selected.has(i.id)))}
          />
        </div>

        {/* 分组清单 */}
        <div className="space-y-4">
          {groups.map(({ meta, list }) => {
            const groupMb = list.reduce((s, i) => s + i.sizeMb, 0);
            const groupAll = list.every((i) => selected.has(i.id));
            const isCollapsed = collapsed.has(meta.id);
            return (
              <GlassCard key={meta.id} className="overflow-hidden">
                <header className="flex items-center gap-3 px-4 py-3.5">
                  <CheckBox
                    checked={groupAll}
                    onToggle={() => toggleGroup(meta.id)}
                    label={`选择整组 ${meta.label}`}
                  />
                  <button
                    type="button"
                    onClick={() => toggleCollapse(meta.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    aria-expanded={!isCollapsed}
                  >
                    <span className="truncate text-[15px] font-semibold text-ink">
                      {meta.label}
                    </span>
                    <span className="tnum hidden shrink-0 rounded-full bg-white/70 px-2 py-0.5 text-[11px] text-ink-soft sm:inline">
                      {list.length} 项
                    </span>
                    <ChevronDown
                      size={17}
                      aria-hidden
                      className={cn(
                        "ml-auto shrink-0 text-ink-soft transition-transform duration-200",
                        isCollapsed ? "" : "rotate-180",
                      )}
                    />
                  </button>
                  <span className="tnum shrink-0 text-[14px] font-bold text-brand">
                    {formatMb(groupMb)}
                  </span>
                </header>
                {!isCollapsed && (
                  <>
                    <p className="border-t border-white/50 bg-white/30 px-4 py-2 text-[12px] leading-relaxed text-ink-soft">
                      {meta.blurb}
                    </p>
                    <ul>
                      {list.map((item) => (
                        <JunkRow
                          key={item.id}
                          item={item}
                          checked={selected.has(item.id)}
                          onToggle={() => toggleItem(item.id)}
                        />
                      ))}
                    </ul>
                  </>
                )}
              </GlassCard>
            );
          })}
        </div>
      </div>
    </div>
  );
}
