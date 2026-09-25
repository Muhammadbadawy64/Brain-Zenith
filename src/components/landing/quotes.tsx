"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { cn } from "@/lib/utils";

const PEOPLE = [
  {
    name: "Elon Musk",
    tag: "مؤسس SpaceX × Tesla",
    face: "🚀",
    gradient: "from-rose-500 to-orange-400",
    quote: "اشتغلت في تسعين ساعة أسبوع حلزوني… صناعة صواريخ وصناعة سيارات في نفس الوقت.",
    lesson: "التوزيع القسري على أكتر من فرع مش ضعف — دي طاقة مضروبة لما تقدَّرها بوقت وقرار.",
  },
  {
    name: "Ali Abdaal",
    tag: "دكتور × صانع محتوى × منتج",
    face: "🎯",
    gradient: "from-sky-500 to-blue-600",
    quote: "You don't pick a niche — you are a niche. مش بتختار نيش… انت النيش.",
    lesson: "الرسالة المتحرّكة مش هتلاقي نفسك في «صفحة واحدة» — بتتبني من كل اللي أنت قدّامك.",
  },
  {
    name: "Dan Koe",
    tag: "كاتب × مستقل",
    face: "🧠",
    gradient: "from-violet-500 to-fuchsia-600",
    quote: "اللي عنده مشكلة بيحلّها بشغف معتز بيه… وكل شغف بتتعلمه بيضيف طبقة في شخصيتك الإبداعية.",
    lesson: "رصيد تجاربك المتنوع = المنتج نفسه. انت مش بترمي حجارة — بتبني جبل.",
  },
  {
    name: "Alex Hormozi",
    tag: "مستثمر × كاتب",
    face: "📈",
    gradient: "from-emerald-500 to-teal-600",
    quote: "المعرفة اللي عشت فيها بتتعيد بأشكال كتير — محتواك مش بيخرج من نيش واحد.",
    lesson: "كل معرفة اتعلمتها فيها خيط يمكن استخدامه في تمانية لحظات مختلفة — دي قيمة مش ضوضاء.",
  },
  {
    name: "أحمد الغندور",
    tag: "الراديو × المحتوى العربي",
    face: "🎙️",
    gradient: "from-amber-500 to-yellow-500",
    quote: "التجربة بتعلّمك نعم… بس بتعلّمك كمان تسأل: إحنا ليه بنعمل كده أساسًا؟ وده اللي بيحرّكك.",
    lesson: "التنوّع من غير نظام = حركة؛ التنوّع بنظام = احتراف. الفرق مش في الشغف، الفرق في التنظيم.",
  },
  {
    name: "صلاح سالم",
    tag: "متحدث × رائد أفكار",
    face: "🎤",
    gradient: "from-indigo-500 to-purple-600",
    quote: "اللي فاهم في أكتر من مجال بيكتشف إن أحسن الحلول جاية من تقاطع المجالات… مش من جرف واحد.",
    lesson: "الأنسان المتعدد الاهتمام مش «محتار» — ده «مفتاح» بيتلم نفسه وقت ما النظام يساعده.",
  },
];

export function Quotes() {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  const p = PEOPLE[idx];

  useEffect(() => {
    if (reduced || paused) return;
    const t = window.setInterval(() => setIdx((v) => (v + 1) % PEOPLE.length), 6500);
    return () => window.clearInterval(t);
  }, [paused, reduced]);

  return (
    <section id="story" className="relative scroll-mt-20 border-y border-white/5 bg-white/[0.015] py-24">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6">
        <div className="text-center">
          <span className="text-sm font-black text-sky-300">القصة</span>
          <h2 className="mt-2 text-3xl font-black sm:text-4xl">
            ناس عاشت نفس الرحلة
          </h2>
          <p className="mt-3 text-base text-zinc-400">
            مش شهادات مفخخة من زبون… ناس حقيقية طلعت من قلب نفس الأزمة.
          </p>
        </div>

        <div
          className="relative mt-12"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="glass-strong relative min-h-[280px] overflow-hidden rounded-3xl p-6 sm:p-10">
            <Quote className="absolute -top-2 right-4 size-16 text-white/[0.06]" />
            <div className="flex flex-col items-center gap-5 text-center">
              <div
                className={cn(
                  "grid size-20 place-items-center rounded-2xl bg-gradient-to-br text-4xl shadow-xl",
                  p.gradient
                )}
                aria-hidden
              >
                {p.face}
              </div>
              <div>
                <div className="text-xl font-black">{p.name}</div>
                <div className="mt-0.5 text-xs font-bold text-zinc-500">{p.tag}</div>
              </div>

              <AnimatePresence mode="wait">
                <motion.figure
                  key={idx}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.35 }}
                  className="flex flex-col items-center gap-4"
                >
                  <blockquote className="max-w-2xl text-lg font-bold leading-relaxed text-zinc-100 sm:text-xl">
                    «{p.quote}»
                  </blockquote>
                  <figcaption className="rounded-full bg-white/[0.04] px-4 py-1.5 text-xs font-bold text-zinc-400">
                      الدرس اللي بيوصله: {p.lesson}
                    </figcaption>
                </motion.figure>
              </AnimatePresence>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              onClick={() => setIdx((v) => (v - 1 + PEOPLE.length) % PEOPLE.length)}
              aria-label="السابق"
              className="grid size-10 place-items-center rounded-full border border-white/10 text-zinc-300 transition hover:border-fuchsia-400/40"
            >
              <ChevronRight className="size-4 rtl:-scale-x-100" />
            </button>
            <div className="flex gap-1.5">
              {PEOPLE.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setIdx(i)}
                  aria-label={`عرض رقم ${i + 1}`}
                  className={cn(
                    "size-2 rounded-full transition",
                    i === idx ? "w-5 bg-brain-gradient" : "bg-white/15 hover:bg-white/30"
                  )}
                />
              ))}
            </div>
            <button
              onClick={() => setIdx((v) => (v + 1) % PEOPLE.length)}
              aria-label="التالي"
              className="grid size-10 place-items-center rounded-full border border-white/10 text-zinc-300 transition hover:border-fuchsia-400/40"
            >
              <ChevronLeft className="size-4 rtl:-scale-x-100" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
