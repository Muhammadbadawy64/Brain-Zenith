"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

type CircleId = "a" | "b" | "c";

const META: Record<CircleId, { label: string; base: [number, number]; color: string; tint: string }> = {
  a: { label: "اهتماماتك", base: [0.34, 0.34], color: "#8b5cf6", tint: "rgba(139,92,246," },
  b: { label: "مهاراتك", base: [0.66, 0.34], color: "#d946ef", tint: "rgba(217,70,239," },
  c: { label: "العالم محتاجها", base: [0.5, 0.66], color: "#fbbf24", tint: "rgba(251,191,36," },
};

const SCATTER: Record<CircleId, { x: number; y: number }> = {
  a: { x: -0.33, y: -0.33 },
  b: { x: 0.33, y: -0.33 },
  c: { x: 0, y: 0.33 },
};

export function VennDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0);
  const [mode, setMode] = useState<"drag" | "tap">("drag");
  const [offsets, setOffsets] = useState<Record<CircleId, { x: number; y: number }>>({
    a: { x: -18, y: 10 },
    b: { x: 18, y: 10 },
    c: { x: 0, y: 8 },
  });
  const [on, setOn] = useState<Record<CircleId, boolean>>({ a: true, b: true, c: true });
  const dragRef = useRef<{ id: CircleId; px: number; py: number; ox: number; oy: number } | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => setSize(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const mq = window.matchMedia("(hover: none)");
    setMode(mq.matches ? "tap" : "drag");
    const onMq = (e: MediaQueryListEvent) => setMode(e.matches ? "tap" : "drag");
    mq.addEventListener?.("change", onMq);
    return () => {
      ro.disconnect();
      mq.removeEventListener?.("change", onMq);
    };
  }, []);

  const clamp = (v: number, lim: number) => Math.max(-lim, Math.min(lim, v));
  const lim = size * 0.34 || 80;

  const startDrag = (id: CircleId) => (e: React.PointerEvent) => {
    if (mode !== "drag") return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { id, px: e.clientX, py: e.clientY, ox: offsets[id].x, oy: offsets[id].y };
  };

  const moveDrag = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || mode !== "drag") return;
    const dx = e.clientX - d.px + d.ox;
    const dy = e.clientY - d.py + d.oy;
    setOffsets((prev) => ({
      ...prev,
      [d.id]: { x: clamp(dx, lim), y: clamp(dy, lim) },
    }));
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const toggle = (id: CircleId) => {
    if (mode !== "tap") return;
    setOn((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      setOffsets((o) => ({
        ...o,
        [id]: next[id] ? { x: 0, y: 0 } : { x: SCATTER[id].x * lim, y: SCATTER[id].y * lim },
      }));
      return next;
    });
  };

  const r = size * 0.38 || 150;
  const centers: Record<CircleId, { x: number; y: number }> = {
    a: { x: size * META.a.base[0] + offsets.a.x, y: size * META.a.base[1] + offsets.a.y },
    b: { x: size * META.b.base[0] + offsets.b.x, y: size * META.b.base[1] + offsets.b.y },
    c: { x: size * META.c.base[0] + offsets.c.x, y: size * META.c.base[1] + offsets.c.y },
  };
  const dist = (p: CircleId, q: CircleId) =>
    Math.hypot(centers[p].x - centers[q].x, centers[p].y - centers[q].y);
  const litPair = (p: CircleId, q: CircleId) => dist(p, q) < r * 1.85;
  const ab = litPair("a", "b");
  const ac = litPair("a", "c");
  const bc = litPair("b", "c");
  const triple = ab && ac && bc;
  const cx = (centers.a.x + centers.b.x + centers.c.x) / 3;
  const cy = (centers.a.y + centers.b.y + centers.c.y) / 3;

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={containerRef}
        className="relative mx-auto aspect-square w-full max-w-[460px] touch-none select-none rounded-3xl border border-white/5 bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.08),transparent_70%)]"
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {(Object.keys(META) as CircleId[]).map((id) => {
          const m = META[id];
          const lit = id === "a" ? ab : id === "b" ? bc : ac;
          return (
            <motion.div
              key={id}
              onPointerDown={startDrag(id)}
              onClick={() => toggle(id)}
              animate={{ x: offsets[id].x, y: offsets[id].y }}
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 28 }}
              className={cn(
                "absolute flex items-center justify-center rounded-full border-2 text-center",
                mode === "drag" && "cursor-grab active:cursor-grabbing",
                mode === "tap" && "cursor-pointer"
              )}
              style={{
                left: size ? `${m.base[0] * 100 - 38}%` : `${31}%`,
                top: size ? `${m.base[1] * 100 - 38}%` : `${31}%`,
                width: size ? "76%" : "72%",
                height: size ? "76%" : "72%",
                background: `${m.tint}${on[id] ? 0.20 : 0.07})`,
                borderColor: lit ? m.color : `${m.tint}0.6)`,
                boxShadow: lit ? `0 0 34px ${m.tint}0.55)` : "none",
                transform: size ? undefined : "translate(-5%, -10%)",
              }}
            >
              <span className="pointer-events-none px-2 text-[0.7rem] font-black sm:text-sm" style={{ color: m.color }}>
                {m.label}
              </span>
            </motion.div>
          );
        })}

        {size > 0 && (
          <motion.div
            animate={{
              x: cx - 58,
              y: cy - 20,
              opacity: triple ? 1 : 0,
              scale: triple ? 1 : 0.8,
            }}
            style={{ left: 0, top: 0 }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 200, damping: 22 }}
            className="pointer-events-none absolute z-10 w-[116px]"
            aria-hidden={!triple}
          >
            <div className="rounded-full bg-brain-gradient px-3 py-1.5 text-center text-[0.68rem] font-black text-white shadow-[0_0_30px_rgba(217,70,239,0.8)]">
              <Lightbulb className="mx-auto size-3.5" />
              نقطة التقاطع
            </div>
          </motion.div>
        )}

        {triple && size > 0 && (
          <div aria-hidden className="pointer-events-none absolute inset-0 rounded-3xl border border-fuchsia-400/30 bg-fuchsia-500/[0.04]" />
        )}
      </div>

      <div className="text-center text-xs font-bold text-zinc-500">
        {mode === "drag" ? (
          <>اسحب الدوائر فوق بعض — وشوف نقطة التقاطع بتولّع ✨</>
        ) : (
          <>اضغط على الدوائر عشان تشغّلها وتوالد نقطة التقاطع 👆</>
        )}
      </div>
    </div>
  );
}
