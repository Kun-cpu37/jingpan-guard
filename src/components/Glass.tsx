// 共享玻璃原语：ColorOS 风格的毛玻璃卡片 / 大标题 / 环形仪表 / 进度条 / 胶囊按钮
// 所有视图组件统一从这里取用，禁止各自再造卡片与按钮样式
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function GlassCard({
  children,
  className,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "glass-card",
        onClick &&
          "cursor-pointer transition-transform duration-200 ease-out active:scale-[0.985]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <header className="mb-4 flex items-end justify-between gap-3 px-1">
      <div className="min-w-0">
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-ink">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 truncate text-[13px] text-ink-soft">{subtitle}</p>
        )}
      </div>
      {right}
    </header>
  );
}

export function RingGauge({
  pct,
  size = 168,
  stroke = 14,
  color = "#0a59f0",
  children,
}: {
  pct: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, pct));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped / 100)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

export function ProgressBar({
  pct,
  tone = "brand",
  className,
}: {
  pct: number;
  tone?: "brand" | "flame" | "ok";
  className?: string;
}) {
  const bar =
    tone === "flame" ? "bg-flame" : tone === "ok" ? "bg-ok" : "bg-brand";
  return (
    <div
      className={cn(
        "h-2.5 w-full overflow-hidden rounded-full bg-white/50",
        className,
      )}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-500 ease-out", bar)}
        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
      />
    </div>
  );
}

const TONE_CLASS = {
  brand:
    "bg-brand text-white shadow-[0_10px_24px_-10px_rgba(10,89,240,0.7)] hover:bg-brand-deep",
  flame:
    "bg-gradient-to-r from-flame to-[#ff8a3d] text-white shadow-[0_10px_24px_-10px_rgba(255,92,57,0.75)] hover:from-flame-deep",
  ok: "bg-ok text-white hover:brightness-95",
  ghost: "bg-white/65 text-ink hover:bg-white/85",
} as const;

export function PillButton({
  tone = "brand",
  children,
  onClick,
  disabled,
  className,
}: {
  tone?: keyof typeof TONE_CLASS;
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-semibold transition-all duration-200 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
        TONE_CLASS[tone],
        className,
      )}
    >
      {children}
    </button>
  );
}
