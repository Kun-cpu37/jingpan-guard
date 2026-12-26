# AGENTS.md · 净盘卫士

## 依赖（平台默认之外的引入）

- `next-themes`：模板内置，管理 `.dark` 类切换。本项目 `__root.tsx` 中 **刻意不启用 enableSystem**，默认锁定浅色玻璃（用户明确要求），深色仅由「外观」卡 / 控制中心 / `?theme=dark` 手动触发，偏好存 `localStorage(meoo-theme)`。
- `lucide-react`、`sonner`、`tw-animate-css`：模板内置，无额外安装。

## 架构要点

- 全局状态提升在 `src/routes/index.tsx`（外壳）：view/disk/memUsedPct/history；`?view=` 与 `?theme=` 支持 URL 直达。
- ColorOS 系统层集中在 `src/components/ColorOsFx.tsx`（光随指针 hook、音量键 HUD、控制中心），由外壳统一挂载，业务组件零接入。
- 问候弹窗链在 `src/components/GreetingDialogs.tsx`：开屏结束（`ready=booted`）→ 欢迎大框（「留 言」按钮跳 `REPO_URL/issues`，不在应用内输入）→ 点确定约 0.9s 后右下角 GitHub 点星卡。
- **GitHub 仓库地址单点**在 `src/lib/cleaner.ts` 的 `REPO_URL`（已指向 `github.com/Kun-cpu37/jingpan-guard`），欢迎框「留 言」（跳 `/issues`）与点星卡同源引用，改仓库只动这一行。
- `desktop/` 是 Electron 桌面壳源码（main.cjs + electron-builder 配置），**沙箱内不打包不验证**，由用户在 Windows 本地按 desktop/README.md 产出 NSIS 安装版/绿色版；勿在沙箱安装 electron 依赖。
- `.github/workflows/build-windows.yml`：推 `v*` tag 自动在 GitHub Windows 服务器打包并发 Releases（手动 workflow_dispatch 走 Artifacts）；沙箱无 git/wine，发布链路只能指引用户/云端完成。
- 深浅色适配**不逐组件写 dark: 类**，而是在 `src/styles.css`「深色玻璃」区块统一重映射语义 token 与 `.bg-white/xx`、`.border-white/xx`（带 `!important`）。新增组件请继续用这些语义类。

## Lessons

- `element.closest(".glass-card")` 返回 `Element`，写 CSS 变量前必须断言为 `HTMLElement`，否则 tsc 报 TS2339。
- Tailwind v4 中 `sm:lg:xxx` 这类变体叠加是无效类，不会生成任何 CSS（曾致 HomeView 右栏挤错列），跨断点定位直接写 `lg:`。
- 开屏动画（约 1.8s）会遮挡截图首帧：自动化截图需 `--settle ≥ 2600` 才能拍到主界面；欢迎大框在开屏后约 2s 出现且驻留到点确定，`--settle 3000` 恰好可验收。
- 预览 iframe 截图通道（默认）可能不切换视口导致宽屏拍成窄列，宽屏验收一律加 `--source browser`。
