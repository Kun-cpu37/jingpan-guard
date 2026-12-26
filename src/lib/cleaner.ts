// 净盘卫士 · 强力清理版：品牌、模拟数据（磁盘垃圾 42 项 / 内存进程）、工具函数（无 JSX）
import type {
  CategoryStat,
  CleanMode,
  CleanSummary,
  DiskInfo,
  ExcludedDir,
  JunkCategory,
  JunkItem,
  MemProcess,
  MemorySnapshot,
} from "@/types";

export const BRAND = {
  name: "净盘卫士",
  edition: "强力清理版",
  version: "v3.0.1",
  slogan: "深度清扫，一个不留",
};

export const DISK: DiskInfo = { totalGb: 237, usedGb: 214 };

export const CATEGORIES: JunkCategory[] = [
  { id: "temp", label: "系统临时碎片", blurb: "软件和系统工作时留下的残渣，程序关掉后就没用了", powerOnly: false },
  { id: "cache", label: "浏览器与软件缓存", blurb: "为了打开更快留下的副本，删掉后会自动重新生成", powerOnly: false },
  { id: "log", label: "系统错误日志", blurb: "记录故障的文本文件，普通用户永远用不到", powerOnly: false },
  { id: "installer", label: "安装包残留", blurb: "装完软件后忘记删除的安装包和解压残留", powerOnly: false },
  { id: "update", label: "更新遗留文件", blurb: "系统更新完成后留下的旧版本备份", powerOnly: false },
  { id: "thumb", label: "缩略图缓存", blurb: "文件夹预览小图的缓存，删掉后浏览时会自动重建", powerOnly: false },
  { id: "recycle", label: "回收站积压", blurb: "早就删掉却一直占着磁盘的文件，清空即释放", powerOnly: true },
  { id: "browser", label: "浏览器痕迹", blurb: "历史记录、Cookie 与下载残片，清掉更清爽", powerOnly: true },
  { id: "syscache", label: "系统深层缓存", blurb: "着色器、字体、图标等系统级缓存，重建零成本", powerOnly: true },
  { id: "delivery", label: "更新分发缓存", blurb: "Windows 更新下载的补丁包缓存，装完即垃圾", powerOnly: true },
  { id: "appcache", label: "常用软件缓存", blurb: "聊天、视频、网盘软件囤积的在线内容副本", powerOnly: true },
  { id: "crash", label: "故障转储档案", blurb: "崩溃时写给工程师看的记录，日常毫无用处", powerOnly: true },
];

export function categoryLabel(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

const rnd = (min: number, max: number) => Math.round(min + Math.random() * (max - min));

type Template = Omit<JunkItem, "id" | "sizeMb"> & { min: number; max: number };

// ── 快速扫描范围（6 类） ────────────────────────────────────
const BASE_ITEMS: Template[] = [
  { name: "Windows 临时文件夹", path: "C:\\Windows\\Temp", category: "temp", desc: "系统和软件运行时的临时残渣，重启后大多已失效", powerOnly: false, min: 1600, max: 2400 },
  { name: "用户临时文件", path: "C:\\Users\\你\\AppData\\Local\\Temp", category: "temp", desc: "各类程序留下的临时碎片，可以整体清空", powerOnly: false, min: 2800, max: 4200 },
  { name: "系统崩溃转储文件", path: "C:\\Windows\\Minidump", category: "temp", desc: "故障时生成的诊断快照，看完即可删除", powerOnly: false, min: 320, max: 760 },
  { name: "内存诊断报告", path: "C:\\Windows\\MEMORY.DMP", category: "temp", desc: "一次性诊断文件，占地方且用不到", powerOnly: false, min: 900, max: 1600 },
  { name: "Chrome 网页缓存", path: "C:\\Users\\你\\AppData\\Local\\Google\\Chrome\\Cache", category: "cache", desc: "看过的网页副本，删后浏览时自动重建", powerOnly: false, min: 1800, max: 3000 },
  { name: "Edge 网页缓存", path: "C:\\Users\\你\\AppData\\Local\\Microsoft\\Edge\\Cache", category: "cache", desc: "浏览器留下的网页副本，不影响收藏夹和密码", powerOnly: false, min: 1200, max: 2200 },
  { name: "微信文件缓存", path: "C:\\Users\\你\\AppData\\Roaming\\Tencent\\WeChat\\RadiumWMPF", category: "cache", desc: "聊天时看过的图片视频预览副本（聊天记录不受影响）", powerOnly: false, min: 800, max: 1500 },
  { name: "音乐软件缓存", path: "C:\\Users\\你\\AppData\\Local\\MusicApp\\Cache", category: "cache", desc: "在线试听留下的音频副本，想听可重新加载", powerOnly: false, min: 500, max: 1000 },
  { name: "Windows 更新日志", path: "C:\\Windows\\Logs\\CBS", category: "log", desc: "更新过程的流水记录，纯排障用途", powerOnly: false, min: 280, max: 560 },
  { name: "错误报告存档", path: "C:\\ProgramData\\Microsoft\\Windows\\WER", category: "log", desc: "程序闪退时生成的报告文件，可安全清除", powerOnly: false, min: 400, max: 800 },
  { name: "事件查看器备份", path: "C:\\Windows\\System32\\winevt\\Logs", category: "log", desc: "系统运行流水账备份，占用稳定增长", powerOnly: false, min: 150, max: 320 },
  { name: "已完成安装包缓存", path: "C:\\ProgramData\\Package Cache", category: "installer", desc: "装完软件后留下的安装源副本", powerOnly: false, min: 1500, max: 2600 },
  { name: "解压残留文件夹", path: "C:\\Users\\你\\AppData\\Local\\Temp\\Rar$*", category: "installer", desc: "压缩包打开后忘记清理的解压副本", powerOnly: false, min: 300, max: 700 },
  { name: "旧版安装程序", path: "C:\\Users\\你\\AppData\\Local\\Update\\OldVersions", category: "installer", desc: "软件升级后留下的上一个版本安装包", powerOnly: false, min: 600, max: 1200 },
  { name: "系统更新组件备份", path: "C:\\Windows\\WinSxS", category: "update", desc: "更新完成后的旧组件备份，官方支持安全清理", powerOnly: false, min: 3600, max: 5200 },
  { name: "驱动更新旧版本", path: "C:\\Windows\\System32\\DriverStore", category: "update", desc: "硬件驱动升级后留下的旧驱动副本", powerOnly: false, min: 1100, max: 1900 },
  { name: "资源管理器缩略图缓存", path: "C:\\Users\\你\\AppData\\Local\\Microsoft\\Windows\\Explorer", category: "thumb", desc: "文件夹里图片预览小图的缓存数据库", powerOnly: false, min: 220, max: 460 },
  { name: "媒体软件预览缓存", path: "C:\\Users\\你\\AppData\\Local\\Media\\Preview", category: "thumb", desc: "视频封面预览图缓存，浏览时自动重建", powerOnly: false, min: 140, max: 320 },
];

// ── 强力清理追加范围（6 类，一个不留） ──────────────────────
const POWER_ITEMS: Template[] = [
  { name: "回收站积压文件", path: "C:\\$Recycle.Bin", category: "recycle", desc: "删除后一直占着磁盘的文件，清空即彻底释放", powerOnly: true, min: 2100, max: 3400 },
  { name: "Chrome 历史记录与 Cookie", path: "C:\\Users\\你\\AppData\\Local\\Google\\Chrome\\Default", category: "browser", desc: "浏览痕迹与站点小记录（收藏夹和密码不动）", powerOnly: true, min: 180, max: 420 },
  { name: "Edge 浏览痕迹", path: "C:\\Users\\你\\AppData\\Local\\Microsoft\\Edge\\Default", category: "browser", desc: "历史记录、Cookie 与表单填充缓存", powerOnly: true, min: 120, max: 300 },
  { name: "未完成下载残片", path: "C:\\Users\\你\\Downloads\\*.crdownload", category: "browser", desc: "下载中断留下的半截文件，纯垃圾", powerOnly: true, min: 300, max: 900 },
  { name: "DirectX 着色器缓存", path: "C:\\Users\\你\\AppData\\Local\\D3DSCache", category: "syscache", desc: "游戏与图形渲染的编译缓存，用时自动重建", powerOnly: true, min: 400, max: 900 },
  { name: "字体与图标缓存", path: "C:\\Windows\\ServiceProfiles\\LocalService", category: "syscache", desc: "系统字体/图标加速缓存，重建零成本", powerOnly: true, min: 110, max: 260 },
  { name: ".NET 原生映像缓存", path: "C:\\Windows\\Microsoft.NET\\NativeImages", category: "syscache", desc: "旧版本 .NET 程序的预编译副本", powerOnly: true, min: 300, max: 700 },
  { name: "DNS 解析缓存", path: "系统内存 · ipconfig /flushdns", category: "syscache", desc: "网址解析记录缓存，刷新还能解决打不开网页", powerOnly: true, min: 40, max: 90 },
  { name: "预读取文件积压", path: "C:\\Windows\\Prefetch", category: "syscache", desc: "程序启动加速记录，陈旧条目早已失效", powerOnly: true, min: 280, max: 600 },
  { name: "Windows 更新下载缓存", path: "C:\\Windows\\SoftwareDistribution\\Download", category: "delivery", desc: "更新补丁下载包，装完即垃圾，强清头号金矿", powerOnly: true, min: 2500, max: 4600 },
  { name: "传递优化缓存", path: "C:\\Windows\\ServiceProfiles\\NetworkService\\DeliveryOptimization", category: "delivery", desc: "分享给其他电脑的更新碎片", powerOnly: true, min: 800, max: 1800 },
  { name: "系统升级临时文件", path: "C:\\$WINDOWS.~BT", category: "delivery", desc: "大版本升级留下的临时副本，升级完成即无用", powerOnly: true, min: 1500, max: 3000 },
  { name: "旧版补丁缓存", path: "C:\\Windows\\Installer\\$PatchCache$", category: "delivery", desc: "补丁替换后遗留的旧版文件", powerOnly: true, min: 400, max: 900 },
  { name: "微信视频缓存", path: "C:\\Users\\你\\Documents\\WeChat Files\\AppData\\Cache", category: "appcache", desc: "朋友圈与聊天看过的视频副本（原文件不受影响）", powerOnly: true, min: 1500, max: 3000 },
  { name: "QQ 图片缓存", path: "C:\\Users\\你\\Documents\\Tencent Files\\Image", category: "appcache", desc: "聊天看过的图片缩略副本", powerOnly: true, min: 600, max: 1400 },
  { name: "钉钉文件缓存", path: "C:\\Users\\你\\AppData\\Roaming\\DingTalk\\cache", category: "appcache", desc: "传输过的文档预览缓存", powerOnly: true, min: 400, max: 900 },
  { name: "腾讯视频播放缓存", path: "C:\\Users\\你\\AppData\\Local\\QQLive\\Cache", category: "appcache", desc: "看过的剧集离线加速副本", powerOnly: true, min: 1200, max: 2600 },
  { name: "网易云音乐歌曲缓存", path: "C:\\Users\\你\\AppData\\Local\\NetEase\\CloudMusic\\Cache", category: "appcache", desc: "在线听歌留下的音频副本", powerOnly: true, min: 500, max: 1200 },
  { name: "百度网盘临时缓存", path: "C:\\Users\\你\\AppData\\Roaming\\BaiduYunGuanjia\\cache", category: "appcache", desc: "预览与传输产生的临时分片", powerOnly: true, min: 400, max: 1000 },
  { name: "Steam 下载缓存", path: "C:\\Program Files (x86)\\Steam\\appcache", category: "appcache", desc: "游戏更新的中转下载碎片", powerOnly: true, min: 700, max: 1600 },
  { name: "OneDrive 同步临时件", path: "C:\\Users\\你\\AppData\\Local\\Microsoft\\OneDrive\\Temp", category: "appcache", desc: "云盘同步过程中的临时副本", powerOnly: true, min: 200, max: 500 },
  { name: "错误报告队列", path: "C:\\ProgramData\\Microsoft\\Windows\\WER\\ReportQueue", category: "crash", desc: "排队待发送的故障报告，发不发一个样", powerOnly: true, min: 150, max: 400 },
  { name: "内核故障快照", path: "C:\\Windows\\LiveKernelReports", category: "crash", desc: "系统内核留档的转储文件，仅工程师用", powerOnly: true, min: 300, max: 700 },
  { name: "应用崩溃存档", path: "C:\\Users\\你\\AppData\\Local\\CrashDumps", category: "crash", desc: "各软件闪退时留下的现场快照", powerOnly: true, min: 250, max: 600 },
];

const ALL_TEMPLATES = [...BASE_ITEMS, ...POWER_ITEMS];

/** 生成一轮模拟扫描结果；power 模式包含全部 42 项 */
export function generateScanItems(mode: CleanMode): JunkItem[] {
  const pool = mode === "power" ? ALL_TEMPLATES : BASE_ITEMS;
  return pool.map((t, i) => ({
    id: `${mode}-${i}`,
    name: t.name,
    path: t.path,
    category: t.category,
    sizeMb: rnd(t.min, t.max),
    desc: t.desc,
    powerOnly: t.powerOnly,
  }));
}

// ── 内存清理（模拟 16 GB 机器） ─────────────────────────────
const MEM_TOTAL_MB = 16384;

interface MemTemplate extends Omit<MemProcess, "usedMb" | "releasableMb"> {
  base: number;
  jitter: number;
  ratio: number;
}

const MEM_TEMPLATES: MemTemplate[] = [
  { id: "chrome", name: "Chrome 浏览器（多进程）", kind: "app", base: 3180, jitter: 420, ratio: 0.55 },
  { id: "wechat", name: "微信", kind: "app", base: 960, jitter: 160, ratio: 0.42 },
  { id: "dingtalk", name: "钉钉", kind: "app", base: 720, jitter: 120, ratio: 0.38 },
  { id: "qq", name: "QQ", kind: "app", base: 560, jitter: 100, ratio: 0.4 },
  { id: "video", name: "腾讯视频", kind: "app", base: 640, jitter: 140, ratio: 0.5 },
  { id: "music", name: "网易云音乐", kind: "app", base: 420, jitter: 80, ratio: 0.45 },
  { id: "wps", name: "WPS Office", kind: "app", base: 480, jitter: 90, ratio: 0.35 },
  { id: "steam", name: "Steam", kind: "app", base: 350, jitter: 70, ratio: 0.5 },
  { id: "webview2", name: "WebView2 运行库", kind: "system", base: 540, jitter: 90, ratio: 0.45 },
  { id: "searchidx", name: "Windows 搜索索引", kind: "system", base: 320, jitter: 70, ratio: 0.7 },
  { id: "sysmain", name: "SysMain 预取服务", kind: "system", base: 460, jitter: 80, ratio: 0.72 },
  { id: "defender", name: "Defender 后台扫描", kind: "system", base: 280, jitter: 60, ratio: 0.6 },
  { id: "explorer", name: "资源管理器", kind: "system", base: 210, jitter: 40, ratio: 0.28 },
  { id: "clip", name: "剪贴板与窗口服务", kind: "system", base: 90, jitter: 25, ratio: 0.6 },
];

/** 生成一次内存快照（带随机浮动，模拟实时占用） */
export function generateMemorySnapshot(): MemorySnapshot {
  const processes: MemProcess[] = MEM_TEMPLATES.map((t) => {
    const usedMb = Math.round(t.base + (Math.random() - 0.5) * 2 * t.jitter);
    return {
      id: t.id,
      name: t.name,
      kind: t.kind,
      usedMb,
      releasableMb: Math.round(usedMb * t.ratio),
    };
  });
  const procTotal = processes.reduce((s, p) => s + p.usedMb, 0);
  return {
    totalMb: MEM_TOTAL_MB,
    usedMb: procTotal + rnd(2300, 2700), // 系统内核与其他保留
    processes,
  };
}

export function formatMb(mb: number): string {
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`;
  return `${Math.round(mb)} MB`;
}

/** 根据被清除的项构建清理结果 */
export function buildSummary(
  selected: JunkItem[],
  durationSec: number,
  mode: CleanMode,
): CleanSummary {
  const map = new Map<string, CategoryStat>();
  for (const item of selected) {
    const cur = map.get(item.category);
    if (cur) {
      cur.sizeMb += item.sizeMb;
      cur.count += 1;
    } else {
      map.set(item.category, {
        id: item.category,
        label: categoryLabel(item.category),
        sizeMb: item.sizeMb,
        count: 1,
      });
    }
  }
  return {
    freedMb: selected.reduce((s, i) => s + i.sizeMb, 0),
    itemCount: selected.length,
    durationSec,
    stats: [...map.values()].sort((a, b) => b.sizeMb - a.sizeMb),
    finishedAt: new Date().toISOString(),
    mode,
  };
}

// ── 持久化（localStorage） ──────────────────────────────────
const HISTORY_KEY = "jingpan-history-v3";
const LAST_KEY = "jingpan-last-v3";

export function saveSummary(s: CleanSummary): void {
  try {
    localStorage.setItem(LAST_KEY, JSON.stringify(s));
    const list = loadHistory();
    list.unshift(s);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 12)));
  } catch {
    // 隐私模式等场景忽略
  }
}

export function loadLastResult(): CleanSummary | null {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    return raw ? (JSON.parse(raw) as CleanSummary) : null;
  } catch {
    return null;
  }
}

export function loadHistory(): CleanSummary[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as CleanSummary[]) : [];
  } catch {
    return [];
  }
}

/** 安全过滤机制：这些目录一律跳过，绝不扫描、绝不删除 */
export const EXCLUDED_DIRS: ExcludedDir[] = [
  { name: "文档", path: "C:\\Users\\你\\Documents", reason: "工作文件、笔记、合同都在这里面" },
  { name: "图片", path: "C:\\Users\\你\\Pictures", reason: "照片和截图属于你，永远不扫描" },
  { name: "视频", path: "C:\\Users\\你\\Videos", reason: "家庭录像与收藏视频完整保留" },
  { name: "音乐", path: "C:\\Users\\你\\Music", reason: "收藏的歌曲不会被当成缓存清理" },
  { name: "桌面", path: "C:\\Users\\你\\Desktop", reason: "桌面上放的文件一律跳过" },
  { name: "下载", path: "C:\\Users\\你\\Downloads", reason: "你自己下载的文件由你决定去留（仅清除下载残片）" },
];

// ── GitHub 开源仓库（单点地址：欢迎框「留言」跳 Issues + 点星卡跳仓库，发布后只改这一处）──
export const REPO_URL = "https://github.com/Kun-cpu37/jingpan-guard";
