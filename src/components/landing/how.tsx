"use client";

import { motion } from "framer-motion";
import { StickyNote, FlaskConical, Network, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    n: "①",
    icon: StickyNote,
    title: "سجّل مشاكلك",
    en: "Problem Bank",
    desc: "بنك المشاكل: كل مشكلة بتعدّي بيها بتحوّل خامة لرسالتك. مش دليل على الكسل — دي محتويات وبراهين.",
    mock: (
      <div className="flex flex-col gap-1.5">
        {[
          "«بدأت 10 حاجات وما كمّلتش»",
          "«خايف أفوت الفرصة الصح»",
          "«مش عارف اخصص وقت»",
        ].map((p) => (
          <div key={p} className="rounded-lg border border-white/8 bg-white/[0.03] px-3 py-1.5 text-[0.65rem] font-bold text-zinc-300">
            {p}
          </div>
        ))}
        <div className="mt-1 rounded-lg border border-emerald-400/25 bg-emerald-500/[0.07] px-3 py-1.5 text-[0.65rem] font-bold text-emerald-300">
          ✓ +دليل: «اتصلت بمدرب…»
        </div>
      </div>
    ),
  },
  {
    n: "②",
    icon: FlaskConical,
    title: "جرّب شغفك في المختبر",
    en: "Passion Lab",
    desc: "تجربة 30 يوم بدل القرارات الكبيرة. بخط زمني ونقاط فحص — يا تتثبّت، يا تتخرّج، يا تتخلى.",
    mock: (
      <div>
        <div className="mb-2 flex items-center justify-between text-[0.65rem] font-bold text-zinc-400">
          <span>كتابة × تصميم</span>
          <span className="font-feature-latin">Day 7/30</span>
        </div>
        <div className="flex gap-1">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <span
              key={i}
              className={cn("h-2 flex-1 rounded-full", i < 7 ? "bg-brain-gradient" : "bg-white/10")}
            />
          ))}
        </div>
        <div className="mt-2 rounded-lg border border-amber-400/25 bg-amber-500/[0.07] px-2.5 py-1 text-[0.65rem] font-bold text-amber-300">
          نقطة فحص: «روايتك جاية من التجربة، مش من العقل»
        </div>
      </div>
    ),
  },
  {
    n: "③",
    icon: Network,
    title: "لاقي نقطة تقاطعك",
    en: "Intersection",
    desc: "محرك الشغف يربط اهتماماتك بمهاراتك، وأقوى رابطة هي «الرسالة اللي مستنياك».",
    mock: (
      <svg viewBox="0 0 200 90" className="w-full" aria-hidden>
        <circle cx="55" cy="45" r="28" fill="rgba(139,92,246,0.22)" stroke="#8b5cf6" strokeWidth="1.5" />
        <text x="55" y="49" textAnchor="middle" fontSize="8" fill="#c4b5fd">كتابة</text>
        <circle cx="110" cy="35" r="26" fill="rgba(217,70,239,0.22)" stroke="#d946ef" strokeWidth="1.5" />
        <text x="110" y="39" textAnchor="middle" fontSize="8" fill="#f0abfc">برمجة</text>
        <circle cx="120" cy="70" r="24" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" strokeWidth="1.5" />
        <text x="120" y="74" textAnchor="middle" fontSize="8" fill="#fde68a">تعليم</text>
        <circle cx="92" cy="52" r="12" fill="rgba(217,70,239,0.5)" />
        <text x="92" y="56" textAnchor="middle" fontSize="7" fill="white" fontWeight="700">★</text>
      </svg>
    ),
  },
  {
    n: "④",
    icon: ShieldCheck,
    title: "ابني رسالتك بالأدلة",
    en: "Message",
    desc: "رسالتك مش شعار… دي «أنا عملت كده وعاشت». كل دليل بيتجمع في غرفة الرسالة.",
    mock: (
      <div className="flex flex-col gap-1.5">
        <div className="rounded-lg border border-fuchsia-400/25 bg-fuchsia-500/[0.07] px-3 py-1.5 text-[0.65rem] font-black text-fuchsia-200">
          «أنا بالضياع… لكل متشتت»
        </div>
        {["دليل: حلّيت مشكلة في ظرف أسبوع", "شهادة: كتاب قرأته حدّد اتجاهي", "درس: أقل أسبوع عملت فيه"].map((e) => (
          <div key={e} className="flex items-center gap-1.5 px-1 text-[0.62rem] font-bold text-zinc-400">
            <span className="text-emerald-400">●</span>
            {e}
          </div>
        ))}
      </div>
    ),
  },
];

export function How() {
  return (
    <section id="how" className="relative scroll-mt-20 border-y border-white/5 bg-white/[0.015] py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <span className="text-sm font-black text-amber-300">إزاي بيشتغل</span>
          <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">
            مش منهج بيراكم ليك… نظام بيلمّ تشتتك ويرتبه
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ delay: i * 0.1 }}
              className="card-hover glass relative overflow-hidden rounded-3xl p-6"
            >
              <span className="pointer-events-none absolute -top-3 left-4 select-none font-feature-latin text-7xl font-black text-white/[0.05]">
                {i + 1}
              </span>
              <div className="flex items-center gap-3">
                <div className="grid size-11 place-items-center rounded-xl bg-brain-gradient text-white">
                  <s.icon className="size-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black">{s.title}</h3>
                  <span className="font-feature-latin text-[0.65rem] text-zinc-500">{s.en}</span>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">{s.desc}</p>
              <div className="mt-4 rounded-2xl border border-white/5 bg-[#0d0d12]/50 p-3">{s.mock}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
