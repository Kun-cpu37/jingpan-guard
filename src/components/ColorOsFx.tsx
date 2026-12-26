// ColorOS 系统级交互特效（外壳挂载，全局生效）：
// 1. usePointerGlow()：监听全局 pointermove，把指针坐标写入 :root 的 --px/--py
//    （驱动 .pointer-glow 全屏跟随光晕），并写入指针所在 .glass-card 的 --mx/--my
//    （驱动卡片描边流光 + 内部柔光，样式见 src/styles.css「光随指针」区块）。
// 2. <VolumeSystem />：模拟手机右侧物理音量键（桌面宽屏右缘可见），点击或按
//    键盘 M 静音时，右侧滑出 ColorOS 风格玻璃音量 HUD，1.8 秒无操作自动隐退。
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Moon,
  Sparkles,
  Sun,
  SunMedium,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

/** 全局光随指针：rAF 节流的 pointermove → CSS 变量，移动端触摸同样生效 */
export function usePointerGlow() {
  useEffect(() => {
    let raf = 0;
    let lastCard: HTMLElement | null = null;
    const onMove = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const root = document.documentElement;
        root.style.setProperty("--px", `${e.clientX}px`);
        root.style.setProperty("--py", `${e.clientY}px`);
        const target = e.target as HTMLElement | null;
        const card = (target?.closest?.(".glass-card") as HTMLElement | null) ?? null;
        if (lastCard && lastCard !== card) {
          lastCard.style.removeProperty("--mx");
          lastCard.style.removeProperty("--my");
        }
        if (card) {
          const r = card.getBoundingClientRect();
          card.style.setProperty(
            "--mx",
            `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`,
          );
          card.style.setProperty(
            "--my",
            `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`,
          );
        }
        lastCard = card;
      });
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
}

/** 模拟物理音量键 + ColorOS 玻璃音量 HUD（自含状态，卸载自动清定时器） */
export function VolumeSystem() {
  const [volume, setVolume] = useState(60);
  const [muted, setMuted] = useState(false);
  const [visible, setVisible] = useState(false);
  const timer = useRef(0);

  const showHud = useCallback(() => {
    setVisible(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setVisible(false), 1800);
  }, []);

  const step = useCallback(
    (dir: 1 | -1) => {
      setMuted(false);
      setVolume((v) => Math.min(100, Math.max(0, v + dir * 5)));
      showHud();
    },
    [showHud],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "m" && e.key !== "M") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      setMuted((m) => !m);
      showHud();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showHud]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const level = muted ? 0 : volume;

  return (
    <>
      {/* 模拟手机右侧物理音量键（桌面宽屏右缘） */}
      <div className="fixed right-0 top-[24%] z-[85] hidden flex-col gap-2 lg:flex">
        <button
          type="button"
          aria-label="音量加"
          onClick={() => step(1)}
          className="h-14 w-[7px] rounded-l-full bg-ink/15 shadow-[inset_2px_0_4px_rgba(255,255,255,0.35)] transition-all duration-150 hover:bg-ink/30 active:translate-x-1"
        />
        <button
          type="button"
          aria-label="音量减"
          onClick={() => step(-1)}
          className="h-20 w-[7px] rounded-l-full bg-ink/15 shadow-[inset_2px_0_4px_rgba(255,255,255,0.35)] transition-all duration-150 hover:bg-ink/30 active:translate-x-1"
        />
      </div>

      {/* ColorOS 风格玻璃音量 HUD */}
      <div
        aria-hidden={!visible}
        className={cn(
          "fixed right-5 top-1/2 z-[90] -translate-y-1/2 transition-all duration-300 ease-out",
          visible ? "translate-x-0 opacity-100" : "pointer-events-none translate-x-8 opacity-0",
        )}
      >
        <div className="glass-card flex flex-col items-center gap-3 px-3.5 py-4">
          <button
            type="button"
            onClick={() => {
              setMuted((m) => !m);
              showHud();
            }}
            aria-label={muted ? "取消静音（M）" : "静音（M）"}
            className="grid h-7 w-7 place-items-center rounded-full text-ink/70 transition-all duration-200 hover:bg-white/40 active:scale-90"
          >
            {muted ? <VolumeX size={16} aria-hidden /> : <Volume2 size={16} aria-hidden />}
          </button>
          <div className="relative h-40 w-2.5 overflow-hidden rounded-full bg-white/35">
            <div
              className={cn(
                "absolute bottom-0 w-full rounded-full transition-all duration-200 ease-out",
                muted ? "bg-ink/25" : "bg-ink/75",
              )}
              style={{ height: `${level}%` }}
            />
          </div>
          <p className="tnum text-[11px] font-semibold text-ink/80">{level}</p>
        </div>
      </div>
    </>
  );
}

/** ColorOS 控制中心：顶部下拉把手打开玻璃面板（亮度滑杆/深色模式/夜间护盾/全局动效开关） */
export function ControlCenter() {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const [open, setOpen] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [nightShield, setNightShield] = useState(false);
  const [motion, setMotion] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("no-anim", !motion);
    return () => root.classList.remove("no-anim");
  }, [motion]);

  return (
    <>
      {/* 下拉把手（模拟 ColorOS 顶部下滑手势） */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="打开控制中心"
        className="fixed left-1/2 top-1 z-[95] h-2.5 w-16 -translate-x-1/2 rounded-full bg-ink/15 transition-all duration-200 hover:bg-ink/30 active:scale-95"
      />

      <div
        className={cn(
          "fixed inset-0 z-[92] bg-black/25 backdrop-blur-[2px] transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => setOpen(false)}
      />
      <section
        aria-label="控制中心"
        className={cn(
          "fixed left-1/2 top-3 z-[93] w-[min(92vw,380px)] -translate-x-1/2 transition-all duration-300 ease-out",
          open ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-[130%] opacity-0",
        )}
      >
        <div className="glass-card space-y-4 p-5">
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-bold text-ink">控制中心</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="关闭控制中心"
              className="grid h-7 w-7 place-items-center rounded-full bg-white/55 text-ink/60 transition hover:bg-white/80 active:scale-90"
            >
              <X size={14} aria-hidden />
            </button>
          </div>

          {/* 屏幕亮度 */}
          <div className="rounded-[20px] bg-white/50 p-3.5">
            <div className="flex items-center gap-2 text-[12px] font-medium text-ink/80">
              <Sun size={14} aria-hidden />
              屏幕亮度
              <span className="tnum ml-auto text-[11.5px] text-ink-soft">{brightness}%</span>
            </div>
            <input
              type="range"
              min={40}
              max={100}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              aria-label="屏幕亮度"
              className="mt-2.5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/70 accent-brand"
            />
          </div>

          {/* 快捷磁贴 */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => setTheme(dark ? "light" : "dark")}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-[18px] px-2 py-3 text-[11.5px] font-semibold transition-all duration-200 active:scale-95",
                dark ? "bg-brand text-white" : "bg-white/55 text-ink/75 hover:bg-white/80",
              )}
            >
              <Moon size={17} aria-hidden />
              深色模式
            </button>
            <button
              type="button"
              onClick={() => setNightShield((v) => !v)}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-[18px] px-2 py-3 text-[11.5px] font-semibold transition-all duration-200 active:scale-95",
                nightShield ? "bg-[#ff8a3c] text-white" : "bg-white/55 text-ink/75 hover:bg-white/80",
              )}
            >
              <SunMedium size={17} aria-hidden />
              夜间护盾
            </button>
            <button
              type="button"
              onClick={() => setMotion((v) => !v)}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-[18px] px-2 py-3 text-[11.5px] font-semibold transition-all duration-200 active:scale-95",
                motion ? "bg-ok text-white" : "bg-white/55 text-ink/75 hover:bg-white/80",
              )}
            >
              <Sparkles size={17} aria-hidden />
              动效
            </button>
          </div>

          <p className="text-[11px] leading-relaxed text-ink-soft">
            提示：右侧边缘有模拟音量键，按 M 键可静音；鼠标移到哪，光就亮到哪。
          </p>
        </div>
      </section>

      {/* 亮度压暗层 + 夜间护盾暖色层（不拦截任何点击） */}
      {brightness < 100 && (
        <div
          className="pointer-events-none fixed inset-0 z-[88] bg-black transition-opacity duration-200"
          style={{ opacity: ((100 - brightness) / 100) * 0.55 }}
        />
      )}
      {nightShield && (
        <div className="pointer-events-none fixed inset-0 z-[87] bg-[#ffb066] opacity-20 mix-blend-multiply" />
      )}
    </>
  );
}
