"use client";

import { motion } from "framer-motion";
import { RotateCw, Layers, Scale, Radar } from "lucide-react";

const PAINS = [
  {
    icon: RotateCw,
    title: "بتبدأ حاجات كتير وما بتكملش",
    line: "بتروّح نهار وتفتح 5 تاب جديدة، والنتيجة صفر؟ أنت مش كسول — أنت جربان كتير من غير نظام بيلم الكلام.",
  },
  {
    icon: Layers,
    title: "الناس اللي حواليك متخصصين… وإنت لأ",
    line: "أصحابك «دكاترة حاجة واحدة» وإنت لسه بتلمس. دي مش نقصان — دي مرحلة قبل اللي واصلين له.",
  },
  {
    icon: Scale,
    title: "إحساس إنك نِصْفِ الكل",
    line: "«نصّ عربي ونص حاسوب»؟ ده مش عيب… ده ملف تعريف مختار للمستقبل — ومحتاج طريقة يتصل ببعضه.",
  },
  {
    icon: Radar,
    title: "FOMO من كل فرصة",
    line: "مفتوح قدامك كل دُرُب العالم فحاسس إنك غايب عن أهم خطوة؟ مفيش هيغبت… بس محتاج إشارة.",
  },
];

export function Pain() {
  return (
    <section id="pain" className="relative mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
      <div className="max-w-2xl">
        <span className="text-sm font-black text-fuchsia-300">واحنا عارفين إحساسك</span>
        <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">
          مش المشكلة فيك… المشكلة في نصيحة «اختار حاجة واحدة بس»
        </h2>
        <p className="mt-3 text-base leading-relaxed text-zinc-400">
          كل حاجة حواليك بتشير إنك متأخر… في الحقيقة عندك أساس مش معتادين عليه: قوّة مركّبة من اتجاهات
          كتير، محتاجة بس نظام يشغّلها قرار قرار.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PAINS.map((p, i) => (
          <motion.div
            key={p.title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ delay: i * 0.08 }}
            className="card-hover glass flex h-full flex-col rounded-2xl p-5"
          >
            <div className="grid size-11 place-items-center rounded-xl bg-rose-500/10 text-rose-300">
              <p.icon className="size-5" />
            </div>
            <h3 className="mt-4 text-base font-black">{p.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">{p.line}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
