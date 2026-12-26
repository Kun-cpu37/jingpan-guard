// ─────────────────────────────────────────────────────────────
// 净盘卫士 · ColorOS 玻璃质感版 共享契约
// 所有业务组件必须 import type { ... } from "@/types"，禁止内联自创接口。
//
// 布局：桌面端(lg+)为「左侧 SideNav + 右侧宽屏内容区」多栏；手机端回落竖屏 + 底部 Dock。
// 横屏改造契约详见 src/routes/index.tsx 文件头注释。
//
// 组件具名导出与路径（装配入口 src/routes/index.tsx，手机系统壳+底部Dock）：
// - @/components/SideNav      export function SideNav(props: SideNavProps) 桌面左侧玻璃导航（移动端不渲染）
// - @/components/HomeView     export function HomeView(props: HomeViewProps)
// - @/components/DiskCleanView export function DiskCleanView(props: DiskCleanViewProps) 容器：phase 状态机
// - @/components/DiskScanRun  export function DiskScanRun(props: DiskScanRunProps)
// - @/components/DiskResults  export function DiskResults(props: DiskResultsProps)
// - @/components/DiskPurge    export function DiskPurge(props: DiskPurgeProps)
// - @/components/DiskReport   export function DiskReport(props: DiskReportProps)
// - @/components/PowerCleanView export function PowerCleanView(props: PowerCleanViewProps) 自含扫描+清除+完成态
// - @/components/MemoryView   export function MemoryView(props: MemoryViewProps) 自含实时内存+释放动画+前后对比
// - @/components/SafetyView   export function SafetyView(props: SafetyViewProps) 安全过滤+清理历史
//
// 共享玻璃原语（本批已创建，必须复用，不要自造卡片/按钮样式）：
// @/components/Glass 具名导出：
//   GlassCard({children,className?,onClick?})   毛玻璃卡片 rounded-[28px]
//   PageHeader({title,subtitle?,right?})        每页顶部大标题
//   RingGauge({pct,size?,stroke?,color?,children}) 环形仪表（中心放数字）
//   ProgressBar({pct,tone?:brand|flame|ok,className?})
//   PillButton({tone?:brand|flame|ok|ghost,children,onClick?,disabled?,className?}) 胶囊按钮
//
// 共享数据与工具来自 @/lib/cleaner：
// BRAND / DISK / CATEGORIES / EXCLUDED_DIRS / generateScanItems(mode) /
// generateMemorySnapshot() / buildSummary(items,sec,mode) / saveSummary() /
// formatMb() / categoryLabel() / loadHistory() / loadLastResult()
//
// 视觉 token（src/styles.css）：text-ink / text-ink-soft / brand 蓝 #0a59f0 /
// flame 橙红 #ff5c39 / ok 绿 #00a86b（含 -deep/-soft 变体）/ .tnum 等宽数字 /
// 动画类：animate-fade-up animate-pop animate-sweep animate-blink animate-pulse-flame
//         animate-view-in（视图转场） animate-boot-bar / animate-boot-out（开屏）
// 深浅色：html 挂 .dark 即整体切换（token 提亮 + 玻璃暗化，组件零改动）；
//         新组件请用 text-ink / bg-white/xx / border-white/xx 语义类，勿写死 #fff。
// ColorOS 系统层（@/components/ColorOsFx，外壳统一挂载，组件无需接入）：
//   usePointerGlow()  光随指针：卡片描边流光(--mx/--my) + 全屏柔光(--px/--py)
//   <VolumeSystem />  模拟物理音量键 + 玻璃音量 HUD（键盘 M 静音）
//   <ControlCenter /> 顶部把手下拉：亮度滑杆 / 深色模式 / 夜间护盾 / 动效开关
// 页面主列宽已由外壳限制为手机宽度（max-w-[560px]），组件按窄屏排版即可，
// 内部仍用响应式类适配；禁止再套一层页面级背景色，保持玻璃透出壁纸。
// ─────────────────────────────────────────────────────────────

/** 底部 Dock 视图 id */
export type ViewId = "home" | "disk" | "power" | "memory" | "safety";

/** 磁盘清理容器内部阶段 */
export type DiskPhase = "idle" | "scanning" | "preview" | "cleaning" | "report";

/** disk=快速扫描范围；power=强力清理（全部缓存一个不留） */
export type CleanMode = "disk" | "power";

export interface DiskInfo {
  totalGb: number;
  usedGb: number;
}

/** 垃圾类别元信息（大白话描述） */
export interface JunkCategory {
  id: string;
  label: string;
  blurb: string;
  /** true = 仅强力清理模式包含 */
  powerOnly: boolean;
}

export interface JunkItem {
  id: string;
  name: string;
  path: string;
  category: string;
  sizeMb: number;
  desc: string;
  powerOnly: boolean;
}

export interface CategoryStat {
  id: string;
  label: string;
  sizeMb: number;
  count: number;
}

/** 一次清理完成后的结果（报告页 + 历史记录） */
export interface CleanSummary {
  freedMb: number;
  itemCount: number;
  durationSec: number;
  stats: CategoryStat[];
  finishedAt: string;
  mode: CleanMode;
}

/** 内存占用进程（模拟） */
export interface MemProcess {
  id: string;
  name: string;
  kind: "app" | "system";
  usedMb: number;
  releasableMb: number;
}

export interface MemorySnapshot {
  totalMb: number;
  usedMb: number;
  processes: MemProcess[];
}

export interface MemoryReleaseResult {
  beforeMb: number;
  afterMb: number;
  freedMb: number;
  finishedAt: string;
}

/** 安全过滤机制：永久排除的个人目录 */
export interface ExcludedDir {
  name: string;
  path: string;
  reason: string;
}

// ── 组件 Props 契约 ──────────────────────────────────────────

export interface SideNavProps {
  view: ViewId;
  onNavigate: (v: ViewId) => void;
  diskFreeGb: number;
  memUsedPct: number;
}

export interface HomeViewProps {
  disk: DiskInfo;
  memUsedPct: number;
  lastClean: CleanSummary | null;
  onNavigate: (v: ViewId) => void;
}

export interface DiskCleanViewProps {
  disk: DiskInfo;
  onCleanDone: (summary: CleanSummary) => void;
}

export interface DiskScanRunProps {
  disk: DiskInfo;
  onDone: (items: JunkItem[]) => void;
  onCancel: () => void;
}

export interface DiskResultsProps {
  items: JunkItem[];
  disk: DiskInfo;
  onClean: (selected: JunkItem[]) => void;
  onBack: () => void;
}

export interface DiskPurgeProps {
  items: JunkItem[];
  onFinished: (summary: CleanSummary) => void;
}

export interface DiskReportProps {
  result: CleanSummary;
  disk: DiskInfo;
  onAgain: () => void;
  onHome: () => void;
}

export interface PowerCleanViewProps {
  disk: DiskInfo;
  onCleanDone: (summary: CleanSummary) => void;
}

export interface MemoryViewProps {
  onRelease: (result: MemoryReleaseResult) => void;
}

export interface SafetyViewProps {
  history: CleanSummary[];
}
