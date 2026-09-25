"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Menu, X, BrainCircuit } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "#features", label: "المميزات", en: "Features" },
  { href: "#how", label: "إزاي بيشتغل", en: "How" },
  { href: "#story", label: "القصة", en: "Story" },
];

export function BrainMark({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  return (
    <span
      className={cn("grid size-9 place-items-center rounded-xl bg-brain-gradient text-white shadow-[0_6px_18px_-6px_rgba(217,70,239,0.8)]", className)}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-5">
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

export function LandingNavbar() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled || open
          ? "border-b border-white/10 bg-[#0d0d12]/75 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      )}
    >
      <nav className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6" aria-label="الرئيسية">
        <Link href="/" className="flex items-center gap-2.5">
          <BrainMark />
          <span className="text-lg font-black tracking-tight">
            Brain <span className="text-brain-gradient">Zenith</span>
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-lg px-3 py-2 text-sm font-bold text-zinc-300 transition hover:bg-white/5 hover:text-white"
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {!user && (
            <Link
              href="/login"
              className="hidden px-4 py-2.5 text-sm font-bold text-zinc-300 transition hover:text-white sm:inline-flex"
            >
              تسجيل الدخول
            </Link>
          )}
          <Link
            href={user ? "/app" : "/signup"}
            className={cn(
              "hidden items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-black transition sm:inline-flex",
              user
                ? "border border-white/15 bg-white/[0.05] text-zinc-200 hover:border-fuchsia-400/40"
                : "bg-amber-400 text-[#0D0D12] shadow-[0_8px_24px_-10px_rgba(251,191,36,0.9)]"
            )}
          >
            {user ? "افتح التطبيق" : "ابدأ مجانًا"}
          </Link>

          <button
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
            className="grid size-10 place-items-center rounded-xl border border-white/10 text-zinc-200 md:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-white/10 bg-[#0d0d12]/90 px-4 py-4 backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-1">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-bold text-zinc-200 transition hover:bg-white/5"
              >
                {l.label}
              </a>
            ))}
            {!user && (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="mt-2 rounded-xl border border-white/10 px-4 py-3 text-center text-sm font-bold text-zinc-300"
              >
                تسجيل الدخول
              </Link>
            )}
            <Link
              href={user ? "/app" : "/signup"}
              onClick={() => setOpen(false)}
              className="mt-2 rounded-xl bg-amber-400 px-4 py-3 text-center text-sm font-black text-[#0D0D12]"
            >
              {user ? "افتح التطبيق" : "ابدأ مجانًا"}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
