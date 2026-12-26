# 净盘卫士 · 强力清理版

> 深度清扫，一个不留 —— 一个 ColorOS 玻璃质感的 C 盘清理**界面演示应用**。
> 面向担心误删个人文件的普通电脑用户：强力清缓存，但绝不碰你的文档、图片、视频。

⚠️ **重要声明**：本项目是纯前端界面演示。浏览器无法访问真实磁盘与内存，所有扫描结果、
垃圾清单、进程占用均为内置模拟样本，清理过程为动画演示，**不会读取、修改或删除任何真实文件**。

## 功能一览

| 模块 | 说明 |
|------|------|
| 🏠 总览首页 | 存储环形仪表、空间告急提示、内存速览、上次清理战报、功能磁贴 |
| 🧹 磁盘清理 | 扫描 → 预览勾选 → 执行 → 报告完整流程；18 项 / 6 类公认安全的垃圾（临时文件、缓存、日志、安装包残留、更新遗留、缩略图） |
| 🔥 强力清理 | 一键到底：深度扫描 42 项 / 12 类缓存残留（追加回收站积压、浏览器痕迹、系统深层缓存、更新分发缓存、常用软件缓存、故障转储），扫描完自动全量清除并出战报 |
| 🧠 内存清理 | 每 1.5 秒实时采样 14 个进程的模拟占用，一键释放带清理动画，展示释放前后对比与占用排行 |
| 🛡️ 安全防护 | 永久排除名单（文档/图片/视频/音乐/桌面/下载 6 个个人目录），清理原则说明 + 本地持久化的历史清理记录 |
| 📄 清理报告 | 释放总量英雄卡、C 盘前后占用对比、分类明细，结果写入历史记录并刷新全局磁盘余量 |

## 界面与响应式

- **视觉**：ColorOS 风格玻璃拟态 —— 渐变壁纸 + 漂浮光斑、`backdrop-filter` 毛玻璃大圆角卡片、胶囊按钮、火焰渐变数字。
- **光随指针**：鼠标/手指移到哪，光就亮到哪 —— 卡片描边流光 + 内部柔光 + 全屏跟随光晕（rAF 节流，`prefers-reduced-motion` 下自动关闭）。
- **系统级交互**：品牌开屏启动动画、视图切换转场、模拟右侧物理音量键与 ColorOS 玻璃音量 HUD（键盘 `M` 静音）、顶部下拉控制中心（屏幕亮度滑杆 / 深色模式 / 夜间护盾 / 全局动效开关）。
- **开机问候**：开屏结束弹出欢迎大框，「留 言」按钮直达 GitHub 仓库 Issues（反馈缺点 / 新功能建议），点「确 定」后右下角浮出可关闭的 GitHub 点星提醒卡；`?greet=star` 可直达点星卡。仓库地址单点在 `src/lib/cleaner.ts` 的 `REPO_URL`。
- **深色玻璃**：一键切换 ColorOS 暗色质感（`next-themes` 挂 `.dark`，语义 token 与玻璃样式在 `src/styles.css` 集中适配，组件零改动生效），偏好持久化。
- **桌面端（≥1024px）**：左侧玻璃导航（品牌区 + 5 导航项 + 存储/内存迷你仪表）+ 右侧宽屏多栏内容区，各视图均为双栏排版，充分利用横向空间。
- **手机端**：自动回落竖屏窄列 + 模拟状态栏 + 底部悬浮玻璃 Dock。
- **直达路由**：支持 `?view=home|disk|power|memory|safety` 地址直达任一视图，便于分享。
- 尊重 `prefers-reduced-motion`，动效可被系统设置关闭。

## 技术栈

- React 19 + TypeScript（strict）
- Vite 7 + TanStack Router（文件路由）
- Tailwind CSS v4（`@theme` 设计令牌）+ shadcn/ui 预置组件
- lucide-react 图标、sonner 通知
- 无后端、零外部请求；历史记录使用 `localStorage`（键：`jingpan-history-v3` / `jingpan-last-v3`）

## 快速开始

```bash
pnpm install
pnpm run dev      # 本地开发
pnpm run build    # 类型检查 + 生产构建（产物在 dist/）
```

部署任意静态托管（GitHub Pages / Vercel / Netlify / Nginx）均可，`dist/` 即完整产物。

## 项目结构

```
src/
├── routes/index.tsx        # 应用外壳：壁纸/状态栏/左侧导航/Dock/全局状态提升
├── types/index.ts          # 共享契约：数据类型 + 全部组件 Props
├── lib/cleaner.ts          # 品牌、模拟数据（磁盘 42 项 / 内存 14 进程）、汇总与持久化
├── components/
│   ├── Glass.tsx           # 玻璃原语：卡片/大标题/环形仪表/进度条/胶囊按钮
│   ├── ColorOsFx.tsx       # ColorOS 系统层：光随指针/音量键 HUD/控制中心
│   ├── SideNav.tsx         # 桌面左侧导航（仅 lg+ 渲染，含深浅色切换）
│   ├── HomeView.tsx        # 总览首页
│   ├── DiskCleanView.tsx   # 磁盘清理状态机容器（idle→scanning→preview→cleaning→report）
│   ├── DiskScanRun.tsx     # 扫描过程（逐条揭示 + 分类阶段 + 发现日志）
│   ├── DiskResults.tsx     # 清理预览（分组折叠勾选 + 汇总操作）
│   ├── DiskPurge.tsx       # 删除执行（逐项动画 + 实时释放量）
│   ├── DiskReport.tsx      # 清理报告（前后对比 + 分类明细）
│   ├── PowerCleanView.tsx  # 强力清理（自含四态机，一键到底）
│   ├── MemoryView.tsx      # 内存清理（实时采样 + 一键释放 + 前后对比）
│   └── SafetyView.tsx      # 安全防护（排除名单 + 历史记录）
└── styles.css              # Tailwind 入口 + 主题令牌 + 玻璃/动画工具类

desktop/                    # Electron 桌面壳（在你自己的 Windows 电脑上打包出 .exe）
├── main.cjs                # 主进程：本地回环静态服务加载 dist/，外链交系统浏览器
├── package.json            # electron-builder：NSIS 安装版（可选 D 盘 + 桌面快捷方式）+ 绿色版
└── README.md               # 打包步骤
```

## 打包成 Windows 桌面应用

仓库自带 Electron 壳：在你的电脑上 `pnpm run build` 后进入 `desktop/` 执行 `pnpm install && pnpm run pack:win`，即可在 `desktop/release/` 得到 **NSIS 安装版**（自选安装目录如 D 盘、自动创建桌面快捷方式）与 **portable 绿色版**。完整步骤见 [desktop/README.md](desktop/README.md)。

**不想本机装环境？** 仓库已内置 GitHub Actions 工作流（`.github/workflows/build-windows.yml`）：代码推上 GitHub 后，在仓库 Actions 页手动运行 "Build Windows App"，或推送 `v3.0.1` 这样的 tag —— GitHub 的 Windows 服务器自动打包，安装包直接发布到 Releases，浏览器下载双击安装即可。

## 设计令牌

| 令牌 | 值 | 用途 |
|------|----|------|
| `--color-ink` | `#1c1e24` | 主文字 |
| `--color-brand` | `#0a59f0` | 品牌蓝（快速/常规操作） |
| `--color-flame` | `#ff5c39` | 火焰橙（强力清理/告急） |
| `--color-ok` | `#00a86b` | 安全绿（完成/可用） |

## Roadmap（欢迎 PR）

- [ ] 桌面壳接入真实文件系统权限（ipcMain 受控扫描/删除），按清单执行真实清理（Electron 壳与打包流程已提供）
- [ ] 深色玻璃主题
- [ ] 视图切换滑动转场
- [ ] 定期清理提醒（Notification API）

## License

MIT
