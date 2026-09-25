"use client";

import { motion } from "framer-motion";
import {
  Flame,
  FlaskConical,
  Puzzle,
  Flower2,
  Wand2,
  Clapperboard,
  Radar,
  TrendingUp,
} from "lucide-react";

const FEATURES = [
  {
    icon: Flame,
    title: "محرك الشغف",
    desc: "اهتماماتك تقدر قيمتها، وأقوى الربط بينها بيتولد تلقائيًا — ويبان قدامك النقطة الوحيدة.",
    g: "from-violet-500/25 to-violet-500/5 text-violet-300",
  },
  {
    icon: FlaskConical,
    title: "مختبر الشغف",
    desc: "جرّب أي فكرة 30 يوم بإطار، ووراها نقطة فحص بدل ما تدفنها في «هفكر في الموضوع».",
    g: "from-fuchsia-500/25 to-fuchsia-500/5 text-fuchsia-300",
  },
  {
    icon: Puzzle,
    title: "بنك المشاكل",
    desc: "كل معاناة بتسجلها بهدف واحد: تبقى مواد رسالتك الأخيرة… مش شكوى تُراكم.",
    g: "from-amber-500/25 to-amber-500/5 text-amber-300",
  },
  {
    icon: Flower2,
    title: "الحضانة",
    desc: "الأفكار المتوقفة مش بتتمسح — بتتبهدل وتتحفظ. وأي حاجة بتسخن ترجع تاني للحياة.",
    g: "from-emerald-500/25 to-emerald-500/5 text-emerald-300",
  },
  {
    icon: Wand2,
    title: "الرسالة",
    desc: "رسالتك بتتكتب بالأدلة: مشكلات محلولة، شهادات، دروس. مع كل نهضة بيبان شخصك اللي الناس تسمعه.",
    g: "from-sky-500/25 to-sky-500/5 text-sky-300",
  },
  {
    icon: Clapperboard,
    title: "الاستوديو",
    desc: "حوّل أي درس عندك لسكريبت محتوى جاهز، مع ميعاد نشر وسجل — بتحول عاطف إلى أول منتج.",
    g: "from-rose-500/25 to-rose-500/5 text-rose-300",
  },
  {
    icon: Radar,
    title: "المراجعة الأسبوعية",
    desc: "معاد ليك أسبوعيًا: نجاحات، مبّرات، ودروس تكتبها — عشان إيقاعك يعدّل نفسه أوتوماتيكي.",
    g: "from-slate-500/25 to-slate-500/5 text-slate-300",
  },
  {
    icon: TrendingUp,
    title: "مهارات مستدامة",
    desc: "مهاراتك العمرية (evergreen) معمورة ببراهين من تجاربك — عشان نقطة التقاطع تبان بجد مش في الكلام.",
    g: "from-lime-500/25 to-lime-500/5 text-lime-300",
  },
];

export function Features() {
  return (
    <section id="features" className="relative mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
      <div className="max-w-2xl">
        <span className="text-sm font-black text-violet-300">المميزات</span>
        <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">
          مش تطبيق... سيستم لتشغيل دماغ بتحب اكتر من حاجة وعاوزه تجربهم كلهم!
        </h2>
        <p className="mt-3 text-base leading-relaxed text-zinc-400">
          عشر وحدات في التطبيق، متكثّفة في الـ٨ اللي بتفرّق: من تشخيص الشغف وحتى توليد أول محتوى.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ delay: (i % 4) * 0.08 }}
            className="card-hover glass group rounded-2xl p-5"
          >
            <div className={`grid size-11 place-items-center rounded-xl bg-gradient-to-br ${f.g}`}>
              <f.icon className="size-5" />
            </div>
            <h3 className="mt-4 text-base font-black">{f.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">{f.desc}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
