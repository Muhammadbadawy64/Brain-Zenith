"use client";

import { motion } from "framer-motion";
import { ArrowBigLeft, ArrowBigRight, X } from "lucide-react";
import { VennDemo } from "@/components/landing/venn";

const OLD_FRAMING = [
  "لازم تتخصص في حاجة واحدة «صح» قبل الثلاثين",
  "اختار نيش… ولو مش عارف، يبقى إنت مش ناضج",
  "الالتزام بمهمة واحدة = علامة نضج",
  "شغفاتك الكتير = تشتت للإرادة",
];

export function Shift() {
  return (
    <section id="shift" className="relative mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
      <div className="max-w-2xl">
        <span className="text-sm font-black text-emerald-300">التحول</span>
        <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">
          مش بتختار شغف واحد…
          <br />
          بتلاقي <span className="text-brain-gradient">نقطة التقاطع</span>
        </h2>
      </div>

      <div className="mt-12 grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6 }}
          className="glass-strong rounded-3xl p-6 sm:p-8"
        >
          <div className="mb-5 flex items-center gap-2 text-sm font-black text-zinc-500">
            <X className="size-4 text-rose-400" />
            الإطار القديم اللي دهّسك
          </div>
          <ul className="flex flex-col gap-4">
            {OLD_FRAMING.map((item, i) => (
              <motion.li
                key={item}
                initial={{ opacity: 1 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                className="relative text-lg font-bold text-zinc-500"
              >
                {item}
                <motion.span
                  aria-hidden
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.25 + i * 0.18, duration: 0.4, ease: "easeOut" }}
                  className="absolute inset-x-0 top-1/2 block h-0.5 origin-center -translate-y-1/2 bg-rose-500/80"
                />
              </motion.li>
            ))}
          </ul>
          <p className="mt-6 text-sm leading-relaxed text-zinc-500">
            كل «عيب» انت حاسس بيه هو في الحقيقة نقاط قوتك مش ضعفك، التنوع اللي عندك مش ضدك، ده ليك عشان تبدع بيه وتطلع حاجة مكنتش موجودة قبل كدا
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6 }}
        >
          <div className="mb-4 flex items-center justify-center gap-2 text-sm font-black text-zinc-300">
            <ArrowBigRight className="size-5 rtl:scale-x-[-1] text-violet-300" />
            الإطار الجديد: جرّب بنفسك
            <ArrowBigLeft className="size-5 rtl:scale-x-[-1] text-fuchsia-300" />
          </div>
          <VennDemo />
          <p className="mt-4 text-center text-xs leading-relaxed text-zinc-500">
            محرك الشغف في Brain Zenith بيتعلّم بالمثل: كل ما اهتماماتك قدّرتها بوقتك، التقاطع بيبان —
            وساعتها الرسالة هي اللي بتبدا تخطب فيك.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
