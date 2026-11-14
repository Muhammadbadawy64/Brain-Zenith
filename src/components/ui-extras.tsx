"use client";

import confetti from "canvas-confetti";
import { ReactNode, useId, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function celebrate(kind: "solve" | "streak" | "message" = "solve") {
  const colors =
    kind === "solve"
      ? ["#8b5cf6", "#d946ef", "#fbbf24"]
      : kind === "streak"
        ? ["#fbbf24", "#f59e0b", "#34d399"]
        : ["#8b5cf6", "#22d3ee", "#f0abfc"];
  confetti({
    particleCount: 90,
    spread: 75,
    origin: { y: 0.6 },
    colors,
    disableForReducedMotion: true,
  });
}

export const ARABIC_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

export function fmtDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getDate()} ${ARABIC_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtDay(day: string): string {
  if (!day) return "";
  const d = day.includes("T") ? new Date(day) : new Date(day + "T00:00:00");
  if (isNaN(d.getTime())) return "";
  return `${d.getDate()} ${ARABIC_MONTHS[d.getMonth()]}`;
}

export function GlassCard({
  className,
  children,
  hover = false,
  onClick,
}: {
  className?: string;
  children: ReactNode;
  hover?: boolean;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cn("glass rounded-2xl p-5", hover && "card-hover", className)}
    >
      {children}
    </div>
  );
}

export function GradientButton({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      className={cn(
        "bg-brain-gradient text-white font-semibold border-transparent shadow-[0_8px_24px_-8px_rgba(217,70,239,0.6)] hover:opacity-90 hover:bg-none",
        className
      )}
      {...props}
    >
      {children}
    </Button>
  );
}

export function PageHeader({
  title,
  subtitle,
  icon,
  actions,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-4">
        {icon && (
          <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brain-gradient text-white shadow-[0_8px_24px_-8px_rgba(217,70,239,0.7)]">
            {icon}
          </div>
        )}
        <div>
          <motion.h1
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl font-extrabold sm:text-3xl"
          >
            {title}
          </motion.h1>
          {subtitle && (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="mt-1 max-w-xl text-sm text-zinc-400"
            >
              {subtitle}
            </motion.p>
          )}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionLabel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h3
      className={cn(
        "mb-3 text-sm font-bold tracking-wide text-zinc-300 flex items-center gap-2",
        className
      )}
    >
      {children}
    </h3>
  );
}

export function StatCard({
  icon,
  label,
  value,
  sub,
  accent = "violet",
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  accent?: "violet" | "fuchsia" | "amber" | "teal";
}) {
  const accents = {
    violet: "bg-violet-500/15 text-violet-300 border-violet-400/20",
    fuchsia: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/20",
    amber: "bg-amber-500/15 text-amber-300 border-amber-400/20",
    teal: "bg-cyan-500/15 text-cyan-300 border-cyan-400/20",
  };
  return (
    <GlassCard hover className="flex flex-col gap-3">
      <div className={cn("grid size-10 place-items-center rounded-xl border", accents[accent])}>
        {icon}
      </div>
      <div>
        <div className="font-feature-latin text-2xl font-extrabold tabular-nums text-white">
          {value}
        </div>
        <div className="text-[0.8rem] font-semibold text-zinc-400">{label}</div>
        {sub && <div className="mt-1 text-xs text-zinc-500">{sub}</div>}
      </div>
    </GlassCard>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  example,
  onLoadExample,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  example?: { label: string; text: string };
  onLoadExample?: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass flex flex-col items-center gap-4 rounded-2xl border-dashed p-10 text-center"
    >
      <div className="grid size-16 place-items-center rounded-2xl bg-brain-gradient/20 text-fuchsia-300 ring-1 ring-fuchsia-400/30">
        {icon}
      </div>
      <div>
        <h3 className="text-lg font-bold">{title}</h3>
        <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-zinc-400">
          {description}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {action}
        {example && onLoadExample && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onLoadExample();
              celebrate("message");
            }}
          >
            {example.label}
          </Button>
        )}
      </div>
    </motion.div>
  );
}

export function Sparkline({
  data,
  height = 48,
  stroke = "#d946ef",
}: {
  data: number[];
  height?: number;
  stroke?: string;
}) {
  const width = 160;
  if (!data.length) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - 4 - ((v - min) / range) * (height - 10);
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img">
      <polyline
        points={pts}
        fill="none"
        stroke={stroke}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon
        points={`0,${height} ${pts} ${width},${height}`}
        fill={`url(#spline-${stroke.replace("#", "")})`}
        opacity={0.15}
      />
      <defs>
        <linearGradient id={`spline-${stroke.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} />
          <stop offset="100%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function ProgressRing({
  value,
  size = 120,
  strokeWidth = 10,
  label,
  color,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  color?: string;
}) {
  const gradId = useId().replace(/:/g, "");
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color ?? `url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700"
        />
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#d946ef" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <div className="font-feature-latin text-2xl font-extrabold tabular-nums text-white">
          {value}
        </div>
        {label && <div className="text-[0.65rem] text-zinc-400">{label}</div>}
      </div>
    </div>
  );
}

export function TagInput({
  value,
  onChange,
  placeholder,
  suggestions,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  suggestions?: string[];
}) {
  const [inputVal, setInputVal] = useState("");

  const addTag = (text?: string) => {
    const t = (text ?? inputVal).trim();
    if (t && !value.includes(t)) {
      onChange([...value, t]);
    }
    setInputVal("");
  };

  return (
    <div className="flex flex-col gap-2 w-full">
      <div className="flex flex-wrap items-center gap-2">
        <AnimatePresence initial={false}>
          {value.map((tag) => (
            <motion.div
              key={tag}
              layout
              className="max-w-full min-w-0"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
            >
              <div className="flex items-start gap-2 py-1.5 px-3 rounded-xl text-xs bg-white/10 text-zinc-200 border border-white/10 max-w-full break-words leading-relaxed text-right min-w-0">
                <span className="flex-1 whitespace-pre-wrap break-words leading-relaxed min-w-0">{tag}</span>
                <button
                  type="button"
                  aria-label={`حذف ${tag}`}
                  className="text-zinc-400 hover:text-rose-400 ms-1 shrink-0 mt-0.5 cursor-pointer p-0.5 rounded transition"
                  onClick={() => onChange(value.filter((t) => t !== tag))}
                >
                  ✕
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        <div className="flex items-center gap-1.5 flex-1 min-w-44">
          <input
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            className="h-8 flex-1 rounded-lg border border-white/10 bg-black/40 px-2.5 text-xs text-white placeholder:text-zinc-500 outline-none transition focus:border-violet-400/60 focus:bg-white/5"
            placeholder={placeholder ?? "اكتب الصفة واضغط إضافة..."}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTag();
              }
            }}
          />
          <button
            type="button"
            onClick={() => addTag()}
            disabled={!inputVal.trim()}
            className="h-8 px-2.5 rounded-lg border border-violet-500/30 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25 disabled:opacity-40 disabled:pointer-events-none text-xs font-bold transition shrink-0 flex items-center gap-1"
          >
            <span>+ إضافة</span>
          </button>
        </div>
      </div>

      {suggestions && suggestions.filter((s) => !value.includes(s)).length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 w-full pt-0.5">
          <span className="text-[0.62rem] text-zinc-500 font-bold">مقترحات:</span>
          {suggestions
            .filter((s) => !value.includes(s))
            .slice(0, 8)
            .map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => addTag(s)}
                className="rounded-full border border-white/10 bg-white/[0.02] px-2 py-0.5 text-[0.62rem] text-zinc-400 transition hover:border-violet-400/40 hover:text-violet-200 hover:bg-violet-500/10"
              >
                + {s}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

export function Timeline({
  items,
  onDelete,
}: {
  items: { id: string; date: string; title: string; kind?: string }[];
  onDelete?: (id: string) => void;
}) {
  if (!items.length) return null;
  const kcolors: Record<string, string> = {
    first: "bg-violet-400",
    milestone: "bg-fuchsia-400",
    content: "bg-amber-400",
    habit: "bg-teal-400",
    other: "bg-zinc-400",
  };
  return (
    <div className="relative flex flex-col gap-4">
      <div className="absolute right-[7px] top-2 bottom-2 w-px bg-white/10" />
      {items.map((item) => (
        <div key={item.id} className="relative flex items-start gap-4 pr-1">
          <span
            className={cn(
              "relative z-10 mt-1.5 size-4 rounded-full ring-4 ring-[#0d0d12]",
              kcolors[item.kind ?? "other"] ?? "bg-zinc-400"
            )}
          />
          <div className="flex-1">
            <div className="text-sm font-semibold">{item.title}</div>
            <div className="font-feature-latin text-xs text-zinc-500">{fmtDate(item.date)}</div>
          </div>
          {onDelete && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="حذف"
              onClick={() => onDelete(item.id)}
              className="text-zinc-600 hover:text-rose-400"
            >
              <TrashIcon />
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}

export function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z" strokeLinecap="round" />
    </svg>
  );
}

export function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
    </svg>
  );
}
