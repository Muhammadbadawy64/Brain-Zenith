import type { Metadata } from "next";
import Link from "next/link";
import { AuthLogo } from "@/components/auth-shell";

export const metadata: Metadata = {
  title: "الشروط — Brain Zenith",
  description: "شروط استخدام Brain Zenith: مجاني، بلا قيود مصمّمة تقيفك، وبتواصل واضح.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-2xl px-4 py-12 sm:px-6">
      <AuthLogo subtitle="الشروط" />
      <article className="mt-8 flex flex-col gap-4 text-sm leading-relaxed text-zinc-300">
        <h1 className="text-3xl font-black text-white">الشروط</h1>
        <p>
          باستخدامك Brain Zenith فأنت توافق على البساطة: النسخة الحالية مجانية بالكامل وبلا إعلانات،
          وكل أدواتك العشرين متاحة من اليوم الأول.
        </p>
        <ul className="flex list-disc flex-col gap-2 ps-5 marker:text-fuchsia-400">
          <li>الموقع يُقدّم كنسخة تجريبية (Beta) — بنحاول نوفر أفضل خدمة، بس ممكن يحصل أي توقف مؤقت للسيرفرات أو تحديثات.</li>
          <li>بياناتك بتترفع على سيرفرات سحابية آمنة عشان تقدر توصلها بسهولة.</li>
          <li>لا توجد رسوم خفيّة — لو ضفنا نسخة Pro في المستقبل، هنقولها صراحة وبشفافية.</li>
          <li>تصدير بياناتك (Export) وإلغاء حسابك متاح دايماً لأن محتواك ملكك بالكامل.</li>
        </ul>
        <Link href="/" className="font-bold text-fuchsia-300 transition hover:text-fuchsia-200">
          → رجوع للصفحة
        </Link>
      </article>
    </div>
  );
}
