"use client";

import Link from "next/link";
import { BrainMark } from "@/components/landing/navbar";

export function Footer() {
  return (
    <footer className="mx-auto mt-16 w-full max-w-6xl px-4 pb-10 sm:px-6">
      <div className="flex flex-col items-center justify-between gap-6 border-t border-white/8 pt-8 md:flex-row">
        <div>
          <Link href="/" className="flex items-center gap-2.5">
            <BrainMark />
            <span className="text-base font-black">
              Brain <span className="text-brain-gradient">Zenith</span>
            </span>
          </Link>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-zinc-500">
            نظام تشغيل لدماغ متعدد الشغف: من التشخيص لإنشاء الرسالة.
          </p>
        </div>

        <nav className="flex items-center gap-6 text-xs font-bold text-zinc-400" aria-label="تذييل">
          <a href="#features" className="transition hover:text-white">
            المميزات
          </a>
          <a href="#how" className="transition hover:text-white">
            إزاي بيشتغل
          </a>
          <a href="#story" className="transition hover:text-white">
            القصة
          </a>
          <Link href="/privacy" className="transition hover:text-white">
            الخصوصية
          </Link>
          <Link href="/terms" className="transition hover:text-white">
            الشروط
          </Link>
        </nav>
      </div>

      <div className="mt-8 flex flex-col items-center justify-between gap-4 text-[0.7rem] text-zinc-600 md:flex-row">
        <span>© 2026 Brain Zenith — صُنع لمتعددي الشغف 💜</span>
        
        <div className="group relative cursor-default overflow-hidden rounded-full border border-white/5 bg-white/[0.02] px-4 py-1.5 font-black uppercase tracking-wider text-zinc-400 transition-all duration-300 hover:border-fuchsia-500/30 hover:text-fuchsia-300 hover:shadow-[0_0_15px_rgba(217,70,239,0.3)]">
          <span className="absolute inset-0 -translate-x-[150%] bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 ease-in-out group-hover:translate-x-[150%]" />
          بدوي - Badawy
        </div>

        <span>مفيش كوكيز، مفيش تتبع، مفيش إعلانات. وشوية أحلام.</span>
      </div>
    </footer>
  );
}
