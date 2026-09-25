"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { BrainCircuit, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Shared split layout for every auth page: form (right side in RTL) + a
// rotating motivational panel (left). The panel collapses on small screens.
// ---------------------------------------------------------------------------

const PANEL_QUOTES = [
  {
    text: "مش بتختار شغف واحد… بتلاقي نقطة التقاطع اللي شغفاتك كلها لازم تجتمع عندها.",
    from: "فلسفة Brain Zenith",
  },
  {
    text: "التخصص قرار فني؛ والخسارة إنك تختار حاجة واحدة بتموت اللي جواك.",
    from: "مبدأ بنك المشاكل",
  },
  {
    text: "كل بداية «مش مكمّلة» دي كانت محاولة تلقّي — مش فشل، مرحلة تلمس.",
    from: "الحضانة",
  },
  {
    text: "الرسالة مش نيش مستورد — انت اللي بتبني رسالتك بالأدلة اللي عشتها.",
    from: "غرفة الرسالة",
  },
  {
    text: "نقطة التقاطع بتظهر بس لما تفضّل عاطل — لحد ما تلاقيها بنفسك.",
    from: "محرك الشغف",
  },
];

export function AuthLogo({ subtitle = "نظام تشغيل شغفك" }: { subtitle?: string }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5">
      <div className="grid size-9 place-items-center rounded-xl bg-brain-gradient text-white shadow-[0_6px_18px_-6px_rgba(217,70,239,0.8)]">
        <BrainCircuit className="size-5" />
      </div>
      <div className="leading-tight">
        <div className="text-base font-black tracking-tight">
          Brain <span className="text-brain-gradient">Zenith</span>
        </div>
        <div className="text-[0.65rem] text-zinc-500">{subtitle}</div>
      </div>
    </Link>
  );
}

export function AuthSplit({ children }: { children: React.ReactNode }) {
  const [idx, setIdx] = useState(0);
  const quote = PANEL_QUOTES[idx];

  useEffect(() => {
    const t = window.setInterval(() => {
      setIdx((v) => (v + 1) % PANEL_QUOTES.length);
    }, 6000);
    return () => window.clearInterval(t);
  }, []);

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#0D0D12]">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 right-[10%] h-[420px] w-[420px] rounded-full bg-violet-600/25 blur-[130px] animate-blob" />
        <div
          className="absolute bottom-0 -left-24 h-[380px] w-[380px] rounded-full bg-fuchsia-600/20 blur-[130px] animate-blob"
          style={{ animationDelay: "-6s" }}
        />
      </div>

      <div className="mx-auto grid min-h-dvh w-full max-w-6xl grid-cols-1 lg:grid-cols-2">
        <main className="flex flex-col gap-6 px-4 py-8 sm:px-8 lg:py-10">
          <AuthLogo subtitle="سجل — وهنكمّل من هنا" />
          <div className="flex flex-1 items-center justify-center">{children}</div>
          <p className="text-center text-xs text-zinc-600 lg:text-start">
            <Link href="/" className="transition hover:text-fuchsia-300">
              → الرجوع لصفحة البداية
            </Link>
          </p>
        </main>

        <aside className="relative hidden overflow-hidden border-r border-white/5 bg-gradient-to-br from-violet-950/60 via-[#0D0D12] to-fuchsia-950/40 lg:flex lg:flex-col lg:justify-between lg:p-10">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-400">
            <ShieldCheck className="size-4 text-emerald-400" />
            بيانك محفوظ عندك — من غير سيرفر، من غير تتبع.
          </div>

          <div className="relative min-h-[300px]">
            <AnimatePresence mode="wait">
              <motion.blockquote
                key={idx}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -18 }}
                transition={{ duration: 0.4 }}
                className="relative"
              >
                <span className="absolute -top-7 right-0 font-feature-latin text-8xl leading-none text-fuchsia-500/20">
                  &ldquo;
                </span>
                <p className="max-w-md text-2xl font-black leading-relaxed">{quote.text}</p>
                <footer className="mt-4 text-sm font-bold text-fuchsia-300">— {quote.from}</footer>
              </motion.blockquote>
            </AnimatePresence>
          </div>

          <div className="flex gap-1.5">
            {PANEL_QUOTES.map((_, i) => (
              <button
                key={i}
                aria-label={`اقتباس ${i + 1}`}
                onClick={() => setIdx(i)}
                className={cn(
                  "h-1.5 w-6 rounded-full transition",
                  i === idx ? "bg-fuchsia-400" : "bg-white/15 hover:bg-white/30"
                )}
              />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Small form atoms shared across auth pages
// ---------------------------------------------------------------------------

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 px-1 text-xs font-bold text-rose-400">
      {message}
    </p>
  );
}

export function GoogleButton({
  loading,
  onClick,
  label = "أو كمّل بجوجل",
  hint,
}: {
  loading?: boolean;
  onClick: () => void;
  label?: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] text-sm font-bold text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.06] disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <svg aria-hidden viewBox="0 0 24 24" className="size-4">
            <path fill="#EA4335" d="M12 5.04c1.62 0 3.07.56 4.22 1.64l3.14-3.14C17.5 1.8 14.97.86 12 .86 7.31.86 3.22 3.6 1.28 7.6l3.67 2.85C6 7.63 8.77 5.04 12 5.04Z" />
            <path fill="#4285F4" d="M23.14 12.28c0-1.02-.09-2.01-.26-2.95H12v5.6h6.25c-.27 1.45-1.09 2.68-2.32 3.51l3.6 2.79c2.1-1.94 3.61-4.79 3.61-8.95Z" />
            <path fill="#FBBC05" d="M4.96 14.55A7.3 7.3 0 0 1 4.54 12c0-.89.15-1.75.42-2.55L1.29 6.6A11.9 11.9 0 0 0 .6 12c0 1.95.47 3.79 1.28 5.4l3.08-2.85Z" />
            <path fill="#34A853" d="M12 23.14c3.23 0 5.95-1.06 7.94-2.88l-3.61-2.79c-1 .67-2.3 1.06-4.33 1.06-3.23 0-6-2.59-6.64-6.01l-3.67 2.85C3.22 20.4 7.31 23.14 12 23.14Z" />
          </svg>
        )}
        {label}
      </button>
      {hint && <p className="text-center text-[0.65rem] text-zinc-500">{hint}</p>}
    </div>
  );
}

export function Divider({ label = "أو" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-[0.65rem] font-bold text-zinc-500">
      <span className="h-px flex-1 bg-white/10" />
      {label}
      <span className="h-px flex-1 bg-white/10" />
    </div>
  );
}

export function PasswordField({
  inputProps,
  value,
  error,
  label = "كلمة السر",
  placeholder = "••••••••",
  id = "password",
  autoComplete = "current-password",
  showMeter = true,
}: {
  id?: string;
  label?: string;
  placeholder?: string;
  autoComplete?: string;
  error?: string;
  showMeter?: boolean;
  inputProps: React.InputHTMLAttributes<HTMLInputElement>;
  value: string;
}) {
  const [show, setShow] = useState(false);
  const strength = passwordStrength(value);

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
        {label}
      </label>
      <div className="relative">
        <input
          {...inputProps}
          id={id}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          className={cn(
            "h-11 w-full rounded-xl border bg-white/[0.04] px-3.5 pe-11 text-sm transition focus:outline-none focus-visible:ring-2",
            error ? "border-rose-500/60 focus-visible:ring-rose-400/40" : "border-white/10 focus-visible:ring-fuchsia-400/50"
          )}
        />
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "إخفاء كلمة السر" : "إظهار كلمة السر"}
          className="absolute end-2.5 top-1/2 -translate-y-1/2 grid size-8 place-items-center rounded-lg text-zinc-500 transition hover:text-zinc-300"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {showMeter && value.length > 0 && (
        <div className="mt-2">
          <div className="flex gap-1.5" aria-hidden>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={cn(
                  "h-1 flex-1 rounded-full transition",
                  strength.level >= i + 1 ? strength.bar : "bg-white/10"
                )}
              />
            ))}
          </div>
          <div className="mt-1 text-[0.65rem] font-bold text-zinc-500">{strength.label}</div>
        </div>
      )}
      <FieldError message={error} />
    </div>
  );
}

// ------ password strength -------------------------------------------------

export function passwordStrength(value: string): { score: number; level: number; label: string; bar: string } {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1;
  if (!value) score = 0;
  const labels = ["", "ضعيفة", "كويسة", "قوية"];
  const bars = ["", "bg-rose-500", "bg-amber-400", "bg-emerald-500"];
  return { score, level: Math.min(score, 3), label: labels[Math.min(score, 3)], bar: bars[Math.min(score, 3)] };
}
