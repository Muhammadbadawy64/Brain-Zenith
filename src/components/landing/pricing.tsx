"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Gift, Crown } from "lucide-react";

import { useAuth } from "@/components/auth-provider";

const FREE_FEATURES = [
  "الأكواد العشرة كاملة — مش نسخة تجريبية",
  "بنك المشاكل + محرك الشغف + الرسالة",
  "مختبر التجارب 30 يوم للحضانة",
  "المراجعة الأسبوعية + عجلة الحياة",
  "بياناتك كلها على جهازك — من غير سيرفر",
  "تصدير بياناتك في أي وقت (export)",
];

export function Pricing() {
  const { user } = useAuth();

  return (
    <section id="pricing" className="relative mx-auto w-full max-w-5xl scroll-mt-20 px-4 py-24 sm:px-6">
      <div className="text-center">
        <span className="text-sm font-black text-emerald-300">التسعيرة</span>
        <h2 className="mt-2 text-3xl font-black sm:text-4xl">كلمتين واضحين: مجاني. فعلًا.</h2>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-5">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative overflow-hidden rounded-3xl border border-fuchsia-400/30 bg-fuchsia-500/[0.06] p-8 lg:col-span-3"
        >
          <div className="absolute -top-16 left-1/2 h-40 w-72 -translate-x-1/2 rounded-full bg-fuchsia-500/25 blur-3xl" />
          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-black text-emerald-300">
                <Gift className="size-3.5" />
                الخطة المجانية
              </span>
              <span className="font-feature-latin text-[0.65rem] font-bold text-zinc-500">FREE FOREVER</span>
            </div>

            <div className="mt-5">
              <span className="text-5xl font-black">0 ج.م</span>
              <span className="ms-2 text-sm text-zinc-400">دائمًا — من غير بطاقة</span>
            </div>

            <ul className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm font-bold text-zinc-200">
                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                  {f}
                </li>
              ))}
            </ul>

            <div className="mt-8">
              <Link
                href={user ? "/app" : "/signup"}
                className="inline-flex items-center justify-center rounded-2xl bg-amber-400 px-8 py-3.5 text-base font-black text-[#0D0D12] shadow-[0_10px_30px_-10px_rgba(251,191,36,0.9)] transition hover:-translate-y-0.5"
              >
                {user ? "افتح التطبيق" : "سجّل دلوقتي"}
              </Link>
              <p className="mt-3 text-xs text-zinc-500">٣ ثواني — من غير تحميلات، من غير ألعاب.</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="flex flex-col gap-4 rounded-3xl border border-white/8 bg-white/[0.02] p-8 opacity-70 saturate-50 lg:col-span-2"
        >
          <div className="flex items-center gap-2 text-zinc-300">
            <Crown className="size-5 text-amber-300/70" />
            <span className="text-lg font-black">Pro</span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[0.65rem] font-black text-zinc-300">
              قريبًا
            </span>
          </div>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm font-bold text-zinc-400">
            <li>مزامنة سحابية وتكرار آلي بين أجهزتك</li>
            <li>تحليلات واقتراحات ذكية (AI insights) لرسالتك</li>
            <li>أدوار متعددة وتفصيلة تقارير أعمق</li>
            <li>مقابل بسيط، مش دهب — وبنخبرك الأول</li>
          </ul>
          <div className="mt-auto pt-4 text-xs text-zinc-600">
            مش هنقعد نضايقك بالإعلانات عشان يلا. احنا صادقين.
          </div>
        </motion.div>
      </div>
    </section>
  );
}
