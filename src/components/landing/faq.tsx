"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "أنا مش متأكد إني متعدد شغف وإلا مشتت؟",
    a: "الفرق بسيط: المتشتت «ميقدّرش يختار»، ومتعدد الشغف «مش عايز يختار غلط». Brain Zenith مش بيحكم عليك — بيسألك: لو كان عندك وقت ومال بلا حدود، كنت هتعمل إيه؟ إجابتك هي قائمة اهتماماتك الحقيقية… والباقي بنظّمه.",
  },
  {
    q: "إزاي ده مختلف عن Notion؟",
    a: "Notion بيديك صفحة فاضية، وبعدين هو عليك تبني النظام. Brain Zenith بيديك النظام جاهز بيتكلم معاك: بيسجّل مشاكلك، بيرتّب شغفاتك، بيطلّع نقطة التقاطع وبيجمع أدلة رسالتك — إنت بس بترد على أسئلته. صفحة فاضية مش أداة تفكير.",
  },
  {
    q: "طيب لو سيبت المنصة؟",
    a: "مفيش قفل عشان ترجع! بياناتك كاملة محفوظة على جهازك، وفي أي وقت تقدر تصدّرها (export) وتاخدها معاك. أنت مش بتبني قفص — أنت بتبني أرشيف.",
  },
  {
    q: "هل في إعلانات؟",
    a: "لأ. الصفحة المجانية شغالة بكل أدواتها، والإعلانات معندهاش مكان في تجربة بتبني بيها رسالتك. لو في يوم هنحتاج فلوس بنطلبها صراحة — مش بنبيع وقتك.",
  },
  {
    q: "هنضيف المجتمع فين؟",
    a: "المرحلة اللي جاية: حلقة متعددين الشغف تتبادل فيها تجاربك وتلاقي ناس فاهمين حوارك من غير ما تفشّرهم. بس الأول: اشغل أنت نفسك على الـ10 حاجات، وبعدين تعالي نقف جنب بعض.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="relative mx-auto w-full max-w-3xl scroll-mt-20 px-4 py-24 sm:px-6">
      <div className="text-center">
        <span className="text-sm font-black text-zinc-400">الفا</span>
        <h2 className="mt-2 text-3xl font-black sm:text-4xl">أسئلة عندك؟ سؤالنا جاهز</h2>
      </div>

      <div className="mt-12 flex flex-col gap-3">
        {FAQS.map((f, i) => {
          const isOpen = open === i;
          return (
            <div
              key={i}
              className={cn(
                "glass overflow-hidden rounded-2xl transition",
                isOpen && "border-fuchsia-400/25"
              )}
            >
              <button
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                aria-controls={`faq-${i}`}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-start"
              >
                <span className="text-sm font-black sm:text-base">{f.q}</span>
                <motion.span
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  className={cn("shrink-0", isOpen ? "text-fuchsia-300" : "text-zinc-500")}
                >
                  <ChevronDown className="size-5" />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={`faq-${i}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <p className="px-5 pb-5 text-sm leading-relaxed text-zinc-400">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
