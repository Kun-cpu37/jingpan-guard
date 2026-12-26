# 净盘卫士 · Windows 桌面壳（Electron）

> 把网页构建产物 `dist/` 装进原生窗口，打包成 **NSIS 安装版**（可自选安装到 D 盘、自动创建桌面快捷方式）或 **portable 绿色版**（双击即用、免安装）。
>
> ⚠️ 打包必须在 **你自己的 Windows 电脑** 上执行：开发沙箱只能构建网页产物，无法产出或运行 .exe。

## 方案 A：GitHub 云端自动打包（推荐，本机零环境）

代码推到 GitHub 后，在仓库 **Actions** 页运行 "Build Windows App"（产物在运行摘要底部 Artifacts），或直接推送 `v*` tag（如 `v3.0.1`）自动发布到 **Releases**。下载 `净盘卫士 Setup 3.0.1.exe` 双击安装 → 安装界面选 `D:\净盘卫士` → 桌面自动出现「净盘卫士」快捷方式。

## 方案 B：本机打包

### 前置要求（你的电脑上）

- Node.js ≥ 20（https://nodejs.org 下载 LTS 版）
- pnpm ≥ 9：`npm install -g pnpm`

## 打包步骤

在项目根目录（仓库克隆后的位置）依次执行：

```bash
# 1. 装依赖并构建网页产物（生成 dist/）
pnpm install
pnpm run build

# 2. 进入桌面壳，安装 Electron 与 electron-builder
cd desktop
pnpm install

# 3. 打包 Windows 版
pnpm run pack:win
```

产物出现在 `desktop/release/`：

| 文件 | 形态 | 说明 |
|------|------|------|
| `净盘卫士 Setup 3.0.1.exe` | NSIS 安装版 | 双击安装 → 安装界面可**自选目录（如 D:\净盘卫士）**→ 自动创建**桌面快捷方式**「净盘卫士」和开始菜单项，可在控制面板正常卸载 |
| `净盘卫士 3.0.1.exe` | portable 绿色版 | 免安装，双击直接运行，放哪个盘都行 |

## 国内网络 electron 下载慢？

打包前先设置镜像环境变量再执行第 3 步：

```powershell
$env:ELECTRON_MIRROR = "https://npmmirror.com/mirrors/electron/"
$env:ELECTRON_BUILDER_BINARIES_MIRROR = "https://npmmirror.com/mirrors/electron-builder-binaries/"
pnpm run pack:win
```

## 壳的工作方式

`main.cjs` 启动一个**只监听 127.0.0.1 随机端口**的静态服务加载 `dist/`，再开一个无边框菜单的窗口指向它；页面里的 GitHub / Issues 等外部链接一律交给系统默认浏览器打开。窗口内不注入任何 Node 能力（`nodeIntegration: false`），保持与网页版完全一致的演示边界——**不会读取、修改或删除任何真实文件**。

## 想让它真的清磁盘？

当前是界面演示。要变成真实清理，需要在 `main.cjs` 里通过 `ipcMain` 暴露受控的文件系统能力（扫描白名单目录、按清单删除、跳过 `EXCLUDED_DIRS`），并在渲染层把 `src/lib/cleaner.ts` 的模拟样本替换为 IPC 调用。这是 Roadmap 第一项，欢迎 PR。
