import type { Metadata, Viewport } from "next";
import { Tajawal, Inter } from "next/font/google";
import { Toaster } from "sonner";
import { BrainProvider } from "@/components/store";
import { AuthProvider } from "@/components/auth-provider";
import { ShellRouter } from "@/components/app-shell";
import { PWARegister } from "@/components/pwa-register";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import "./globals.css";

const tajawal = Tajawal({
  variable: "--font-tajawal",
  subsets: ["arabic", "latin"],
  weight: ["200", "300", "400", "500", "700", "800", "900"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0D0D12",
};

export const metadata: Metadata = {
  title: "Brain Zenith — نظام تشغيل شغفك",
  description:
    "نظام شخصي للمتعدد الشغف: يساعدك تكتشف تقاطع اهتماماتك، تحوّل مشاكلك لرسالة، وتبني شخصيتك خطوة بخطوة.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: [
      { url: "/apple-icon", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Brain Zenith",
  },
};


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${tajawal.variable} ${inter.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#0D0D12] font-sans text-zinc-100 selection:bg-fuchsia-500/30 selection:text-white">
        <DirectionProvider direction="rtl">
        <AuthProvider>
          <BrainProvider>
            <PWARegister />
            <ShellRouter>{children}</ShellRouter>
            <Toaster
              position="top-left"
              richColors
              closeButton
              toastOptions={{
                style: {
                  fontSize: "0.9rem",
                  fontFamily: "var(--font-tajawal)",
                },
              }}
            />
          </BrainProvider>
        </AuthProvider>
        </DirectionProvider>
      </body>
    </html>
  );
}
