import type { Metadata } from "next";
import Link from "next/link";
import { AuthLogo } from "@/components/auth-shell";

export const metadata: Metadata = {
  title: "الخصوصية — Brain Zenith",
  description: "كيف نحمي بياناتك: بياناتك محفوظة بأمان على سيرفراتنا لتتمكن من الوصول لها من أي جهاز.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-2xl px-4 py-12 sm:px-6">
      <AuthLogo subtitle="الخصوصية" />
      <article className="mt-8 flex flex-col gap-4 text-sm leading-relaxed text-zinc-300">
        <h1 className="text-3xl font-black text-white">الخصوصية</h1>
        <p>
          Brain Zenith مبني على قاعدة واحدة: <b className="text-fuchsia-300">أمان وحماية بياناتك أولوية</b>.
        </p>
        <ul className="flex list-disc flex-col gap-2 ps-5 marker:text-fuchsia-400">
          <li>بياناتك محفوظة بشكل آمن على سيرفرات سحابية، عشان تقدر توصلها من أي جهاز في أي وقت.</li>
          <li>لا نستخدم كوكيز متعقبة ولا نبيع بياناتك لأي طرف تالت.</li>
          <li>تسجيل الدخول بيكون آمن ومحمي، وبياناتك الشخصية سرية تماماً.</li>
          <li>تقدر تطلب حذف أو تحميل حسابك وكل بياناتك في أي وقت.</li>
        </ul>
        <p>بصفتنا منصة بتنمو باستمرار، بنلتزم بتأمين وحماية شغفك ومحتواك.</p>
        <Link href="/" className="font-bold text-fuchsia-300 transition hover:text-fuchsia-200">
          → رجوع للصفحة
        </Link>
      </article>
    </div>
  );
}
