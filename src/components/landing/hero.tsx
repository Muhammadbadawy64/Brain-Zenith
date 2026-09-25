"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, Flame, Wand2, Flower2 } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { cn } from "@/lib/utils";

// The Program is the hook: a wrong headline shows, gets struck through,
// then the real headline appears.
function useStrikeSequence(): "fake" | "struck" | "real" {
  const [stage, setStage] = useState<"fake" | "struck" | "real">("fake");
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const t1 = window.setTimeout(() => setStage("struck"), 1800);
    const t2 = window.setTimeout(() => setStage("real"), 3400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [reduced]);
  return reduced ? "real" : stage;
}

const NODES = [
  { x: 150, y: 130, r: 26, d: "0s", glow: true },
  { x: 300, y: 100, r: 20, d: "0.6s", glow: true },
  { x: 420, y: 170, r: 24, d: "1.2s", glow: true },
  { x: 250, y: 260, r: 18, d: "1.8s", glow: true },
  { x: 430, y: 300, r: 22, d: "0.3s", glow: true },
  { x: 130, y: 330, r: 20, d: "2.2s", glow: true },
  { x: 540, y: 240, r: 18, d: "1.5s", glow: false },
  { x: 70, y: 220, r: 16, d: "0.9s", glow: false },
  { x: 360, y: 380, r: 14, d: "2.6s", glow: false },
];

const EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 4],
  [0, 3],
  [3, 5],
  [4, 6],
  [5, 7],
  [6, 8],
  [4, 8],
  [1, 3],
];

function PassionGraph({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <svg
      viewBox="0 0 620 420"
      className={className}
      aria-hidden
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id="lgEdge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#d946ef" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {EDGES.map(([a, b], i) => (
        <line
          key={i}
          x1={NODES[a].x}
          y1={NODES[a].y}
          x2={NODES[b].x}
          y2={NODES[b].y}
          stroke="url(#lgEdge)"
          strokeWidth="1"
        />
      ))}
      {NODES.map((n, i) => (
        <g
          key={i}
          className="float-slow"
          style={{ animationDelay: n.d, transformOrigin: `${n.x}px ${n.y}px` }}
        >
          {n.glow && (
            <circle cx={n.x} cy={n.y} r={n.r + 12} fill="#d946ef" opacity="0.12" />
          )}
          <circle
            cx={n.x}
            cy={n.y}
            r={n.r}
            fill={n.glow ? "rgba(139,92,246,0.25)" : "rgba(255,255,255,0.06)"}
            stroke={n.glow ? "#d946ef" : "rgba(255,255,255,0.18)"}
            strokeWidth="1.5"
            style={reduced ? undefined : { animation: "pulse-glow 3s ease-in-out infinite", animationDelay: n.d }}
          />
        </g>
      ))}
      <text x={565} y={360} textAnchor="middle" fontSize="11" fill="rgba(255,255,255,0.4)">
        محرك الشغف — في الخلفية بيشتغل
      </text>
    </svg>
  );
}

export function Hero() {
  const stage = useStrikeSequence();
  const showReal = stage === "real";
  const { user } = useAuth();

  return (
    <section className="relative flex min-h-svh items-center justify-center overflow-hidden pt-20">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 right-[-10%] h-[480px] w-[480px] rounded-full bg-violet-600/25 blur-[140px] animate-blob" />
        <div
          className="absolute top-1/3 left-[-12%] h-[420px] w-[420px] rounded-full bg-fuchsia-600/20 blur-[140px] animate-blob"
          style={{ animationDelay: "-6s" }}
        />
        <div className="absolute bottom-0 left-1/3 h-[320px] w-[320px] rounded-full bg-amber-500/10 blur-[140px] animate-blob" style={{ animationDelay: "-12s" }} />
      </div>

      <PassionGraph className="absolute inset-0 h-full w-full opacity-60 [mask-image:radial-gradient(60%_60%_at_50%_45%,black,transparent)]" />

      <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="text-center lg:text-start">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-fuchsia-400/25 bg-fuchsia-500/10 px-3 py-1.5 text-xs font-bold text-fuchsia-200">
            <Flower2 className="size-3.5" />
            نظام للمتعدد شغف — مش وصفة «حوّل نفسك»
          </div>

          <h1 className="text-4xl font-black leading-[1.15] sm:text-5xl lg:text-6xl" id="main-headline">
            {!showReal && (
              <motion.span
                key="fake"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: stage === "fake" ? 1 : 0.35, y: 0 }}
                transition={{ duration: 0.5 }}
                className="relative inline-block text-zinc-300"
              >
                اختار حاجة واحدة بس
                {stage === "struck" && (
                  <motion.span
                    aria-hidden
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.55, ease: "easeOut" }}
                    className="absolute inset-x-0 top-1/2 block h-[6px] origin-center -translate-y-1/2 rounded-full bg-rose-500"
                  />
                )}
              </motion.span>
            )}
            {showReal && (
              <motion.div
                key="real"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              >
                تعدد الشغف اللي عندك <span className="text-brain-gradient">مش غلطة!</span>
              </motion.div>
            )}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: showReal ? 0.35 : 0.4, duration: 0.6 }}
            className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg lg:mx-0"
          >
            Brain Zenith سيستم بيساعدك كمتعدد الشغف: بيحول تشتتك لرسالة واضحه ليك ومن مشاكلك انك تكون الرسالة دي — من غير ما تفني نفسك في اختيار واحد وهو التخصص.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: showReal ? 0.55 : 0.65 }}
            className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:justify-start"
          >
            <Link
              href={user ? "/app" : "/signup"}
              className="group relative inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-7 py-3.5 text-base font-black text-[#0D0D12] shadow-[0_10px_30px_-10px_rgba(251,191,36,0.9)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_36px_-10px_rgba(251,191,36,1)]"
            >
              <motion.span
                aria-hidden
                className="absolute inset-0 rounded-2xl bg-amber-300/50 blur-md"
                animate={{ opacity: [0.5, 0.9, 0.5] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              />
              <span className="relative">{user ? "افتح التطبيق" : "ابدأ مجانًا — من غير بطاقة"}</span>
            </Link>
            <a
              href="#how"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-7 py-3.5 text-base font-bold text-zinc-200 transition hover:border-fuchsia-400/40 hover:text-white"
            >
              شوف إزاي بيشتغل
              <ArrowDown className="size-4" />
            </a>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="mt-6 text-xs text-zinc-600"
          >
            مجاني تمامًا دلوقتي - الحق فرصتك!
          </motion.p>
        </div>

        <div className="relative hidden h-[420px] lg:block" aria-hidden>
          <FloatingCard
            className="left-0 top-6 w-44"
            delay={0.8}
            icon={<Wand2 className="size-4 text-fuchsia-300" />}
            title="دليل الرسالة"
            body='«أنا بساعد المتشتت يلاقي تقاطعه» — +3 براهين'
          />
          <FloatingCard
            className="right-0 top-0 w-48"
            delay={1.4}
            icon={<Flame className="size-4 text-amber-300" />}
            title="تجربة المختبر #12"
            body="كتابة × تصميم × برمجة — يوم 7/30"
          />
          <FloatingCard
            className="bottom-8 right-6 w-48"
            delay={2}
            icon={<Flower2 className="size-4 text-emerald-300" />}
            title="الحضانة"
            body="«تسجيل صوتي قصير» بيخبّز… دفء: حار"
          />
          <div className="absolute inset-x-10 bottom-0 h-40 origin-bottom rounded-[50%] bg-fuchsia-500/10 blur-2xl" />
        </div>
      </div>
    </section>
  );
}

function FloatingCard({
  className,
  icon,
  title,
  body,
  delay,
}: {
  className?: string;
  icon: React.ReactNode;
  title: string;
  body: string;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.7 }}
      className={cn("absolute glass rounded-2xl p-4 shadow-xl", className)}
    >
      <div className="flex items-center gap-2 text-sm font-black">
        {icon}
        {title}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-zinc-400">{body}</p>
    </motion.div>
  );
}
