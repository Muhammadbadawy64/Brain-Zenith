"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export function BrainMark({
  className,
  iconClassName,
}: {
  className?: string;
  iconClassName?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-xl bg-brain-gradient text-white shadow-[0_6px_18px_-6px_rgba(217,70,239,0.8)]",
        className
      )}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className={cn("size-5 overflow-visible", iconClassName)}>
        <motion.path
          d="M3 12 C7 6, 10 18, 14 12 S21 12 21 12"
          fill="none"
          stroke="white"
          strokeWidth="1.8"
          strokeLinecap="round"
          initial={{ pathLength: reduced ? 1 : 0, opacity: reduced ? 1 : 0.4 }}
          animate={{ pathLength: [0, 1, 1, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        />
        <circle cx="14" cy="12" r="2" fill="#fbbf24" />
      </svg>
    </span>
  );
}
