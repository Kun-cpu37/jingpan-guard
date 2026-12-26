// 净盘卫士 · Electron 桌面壳主进程
// ⚠️ 本文件在沙箱里只作为源码交付，无法在这里打包出 .exe；
//    请在你自己的 Windows 电脑上按 README「打包成 Windows 桌面安装包」一节执行。
// 职责：起一个仅监听 127.0.0.1 的静态服务加载 dist/ 构建产物，
//      开一个无边框菜单栏的玻璃色窗口；GitHub 等外部链接一律交给系统默认浏览器。
const { app, BrowserWindow, shell } = require("electron");
const http = require("http");
const fs = require("fs");
const path = require("path");

// 开发态取仓库根 dist/；electron-builder 打包后 dist/ 随 extraResources 进 resources/dist
const DIST = app.isPackaged
  ? path.join(process.resourcesPath, "dist")
  : path.join(__dirname, "..", "dist");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".json": "application/json",
};

function createServer() {
  return http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0].split("#")[0]);
    let file = path.normalize(path.join(DIST, urlPath === "/" ? "index.html" : urlPath));
    // 目录穿越防护：只允许读 DIST 内的文件
    if (!file.startsWith(DIST)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      file = path.join(DIST, "index.html"); // SPA 兜底
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
}

function createWindow(server) {
  server.listen(0, "127.0.0.1", () => {
    const port = server.address().port;
    const win = new BrowserWindow({
      width: 1280,
      height: 820,
      minWidth: 960,
      minHeight: 640,
      backgroundColor: "#eef2fb",
      autoHideMenuBar: true,
      title: "净盘卫士 · 强力清理版",
      webPreferences: { contextIsolation: true, nodeIntegration: false },
    });
    // 应用内点击 GitHub / Issues 链接 → 系统默认浏览器打开，窗口内只跑本地页面
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith("http://127.0.0.1") || url.startsWith("http://localhost")) {
        return { action: "allow" };
      }
      shell.openExternal(url);
      return { action: "deny" };
    });
    win.loadURL(`http://127.0.0.1:${port}/`);
  });
}

app.whenReady().then(() => createWindow(createServer()));
app.on("window-all-closed", () => app.quit());