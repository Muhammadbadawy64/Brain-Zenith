import type { Metadata } from "next";
import { Landing } from "@/components/landing/landing";

export const metadata: Metadata = {
  title: "Brain Zenith — كل شغفانك… مش غلطة",
  description:
    "نظام تشغيل لحياة متعدد الشغف: بيحوّل تشتتك لرسالة، ومشاكلك لخامة رسالتك — من غير ما تفني نفسك اختيار واحد بس. مجاني، بياناتك على جهازك.",
  openGraph: {
    title: "Brain Zenith — نظام تشغيل شغفك",
    description:
      "للمتعدد الشغف: سجّل مشاكلك، جرّب شغفك في المختبر، لاقي نقطة تقاطعك، وابني رسالتك بالأدلة.",
    locale: "ar_EG",
    type: "website",
    siteName: "Brain Zenith",
  },
  twitter: {
    card: "summary_large_image",
    title: "Brain Zenith — كل شغفانك… مش غلطة",
    description: "بيحوّل تشتتك لرسالة، ومشاكلك لخامة رسالتك.",
  },
};

export default function Home() {
  return <Landing />;
}
