"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  Compass,
  LayoutDashboard,
  Flame,
  Wand2,
  Puzzle,
  Target,
  TrendingUp,
  Sparkles,
  Clapperboard,
  BookOpen,
  BookMarked,
  BookText,
  Radar,
  Menu,
  BrainCircuit,
  X,
  LogIn,
  LogOut,
  ChevronUp,
  Loader2,
  Flower2,
  FlaskConical,
  CircleDot,
  Gem,
  Navigation,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useBrain } from "@/components/store";
import { useAuth, authInitials } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { clarityScore, clarityLevel } from "@/lib/derive";
import { Progress } from "@/components/ui/progress";

interface NavItem {
  href: string;
  label: string;
  en: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: { group: string; items: NavItem[] }[] = [
  {
    group: "نظرة عامة",
    items: [
      {
        href: "/app",
        label: "المركز",
        en: "Control Center",
          icon: LayoutDashboard,
        },
        { href: "/compass", label: "البوصلة (توهت؟)", en: "Lost?", icon: Compass },
    ],
  },
  {
    group: "الشغف والرسالة",
    items: [
      { href: "/passion", label: "محرك الشغف", en: "Passion Engine", icon: Flame },
      { href: "/incubator", label: "الحضانة", en: "Incubator", icon: Flower2 },
      { href: "/experiments", label: "المختبر", en: "Passion Lab", icon: FlaskConical },
      { href: "/message", label: "الرسالة", en: "The Message", icon: Wand2 },
      { href: "/problems", label: "بنك المشاكل", en: "Problem Bank", icon: Puzzle },
    ],
  },
  {
    group: "النمو",
    items: [
      { href: "/goals", label: "الأهداف", en: "Goals", icon: Target },
      { href: "/skills", label: "المهارات", en: "Skills", icon: TrendingUp },
      { href: "/persona", label: "التطور", en: "Persona", icon: Sparkles },
      { href: "/values", label: "لوحة القيم", en: "Values", icon: Gem },
      { href: "/wheel", label: "عجلة الحياة", en: "Life Wheel", icon: CircleDot },
      { href: "/review", label: "المراجعة الأسبوعية", en: "Weekly Review", icon: Radar },
      { href: "/journal", label: "اليوميات", en: "Journal", icon: BookText },
    ],
  },
  {
    group: "الإصدار",
    items: [
      { href: "/studio", label: "الاستوديو", en: "Brand Studio", icon: Clapperboard },
      { href: "/library", label: "المكتبة", en: "Library", icon: BookOpen },
      { href: "/books", label: "الكتب", en: "Reading List", icon: BookMarked },
      { href: "/profile", label: "الإعدادات", en: "Settings", icon: Settings },
    ],
  },
];

const MOBILE_PRIMARY = [
  { href: "/app", label: "المركز", icon: LayoutDashboard },
  { href: "/passion", label: "الشغف", icon: Flame },
  { href: "/message", label: "الرسالة", icon: Wand2 },
  { href: "/problems", label: "المشاكل", icon: Puzzle },
  { href: "/goals", label: "الأهداف", icon: Target },
];

const isAppRoot = (href: string) => href === "/app";

function GradientBlobs() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-32 right-[10%] h-[420px] w-[420px] rounded-full bg-violet-600/25 blur-[130px] animate-blob" />
      <div
        className="absolute top-1/3 -left-24 h-[380px] w-[380px] rounded-full bg-fuchsia-600/20 blur-[130px] animate-blob"
        style={{ animationDelay: "-6s" }}
      />
      <div
        className="absolute bottom-0 right-1/3 h-[320px] w-[320px] rounded-full bg-amber-500/10 blur-[140px] animate-blob"
        style={{ animationDelay: "-12s" }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(139,92,246,0.08),transparent_60%)]" />
    </div>
  );
}

function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <div className="grid size-9 place-items-center rounded-xl bg-brain-gradient text-white shadow-[0_6px_18px_-6px_rgba(217,70,239,0.8)]">
        <BrainCircuit className="size-5" />
      </div>
      <div className="leading-tight">
        <div className="text-base font-black tracking-tight">
          Brain <span className="text-brain-gradient">Zenith</span>
        </div>
        <div className="text-[0.65rem] text-zinc-500">نظام تشغيل شغفك</div>
      </div>
    </Link>
  );
}

function ClarityMeter() {
  const { state } = useBrain();
  const score = useMemo(() => clarityScore(state), [state]);
  const level = clarityLevel(score);
  return (
    <Link
      href="/message"
      className="block rounded-xl border border-white/8 bg-white/[0.03] p-3 transition hover:border-violet-400/30"
    >
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-zinc-300">وضوح الرسالة</span>
        <span className="font-feature-latin font-extrabold tabular-nums text-fuchsia-300">
          {score}
        </span>
      </div>
      <Progress value={score} className="mt-2 h-1.5 bg-white/10" />
      <div className="mt-1.5 truncate text-[0.65rem] text-zinc-500">{level.label}</div>
    </Link>
  );
}

function UserMenu() {
  const { user, signOut, pending } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  if (!user) {
    return (
      <Link
        href="/login"
        className="flex items-center gap-2 rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 py-2.5 text-xs font-bold text-fuchsia-200 transition hover:border-violet-400/50"
      >
        <LogIn className="size-4" />
        تسجيل الدخول
      </Link>
    );
  }

  return (
    <>
      <div className="relative">
        <button
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          className="flex w-full items-center gap-2.5 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5 text-start transition hover:border-violet-400/30"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brain-gradient text-xs font-black text-white">
            {authInitials(user.name)}
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-xs font-bold text-zinc-200">{user.name}</span>
            <span dir="ltr" className="block truncate font-feature-latin text-end text-[0.6rem] text-zinc-500">
              {user.email}
            </span>
          </span>
          {pending ? (
            <Loader2 className="size-4 animate-spin text-zinc-500" />
          ) : (
            <ChevronUp className={cn("size-4 text-zinc-500 transition", !open && "rotate-180")} />
          )}
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="absolute bottom-full right-0 z-50 mb-2 w-full overflow-hidden rounded-xl border border-white/10 bg-[#17171f] p-1 shadow-2xl"
            >
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-xs font-bold text-zinc-300 transition hover:bg-white/[0.06]"
              >
                <span className="grid size-4 place-items-center">⚙️</span>
                الإعدادات والبروفايل
              </Link>
              <button
                onClick={() => {
                  setOpen(false);
                  setConfirm(true);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-xs font-bold text-rose-300 transition hover:bg-rose-500/10"
              >
                <LogOut className="size-4" />
                تسجيل الخروج
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="max-w-sm">
          <DialogTitle>تسجيل الخروج؟</DialogTitle>
          <p className="text-sm leading-relaxed text-zinc-400">
            كل بياناتك لسه محفوظة في المتصفح — مش هتتضيع. بس محتاجين نتأكد إنك جاي تاني قريب؟ 💜
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              لسه هكمل
            </Button>
            <Button
              variant="destructive"
              disabled={signingOut}
              onClick={async () => {
                setSigningOut(true);
                await signOut();
                setConfirm(false);
                setSigningOut(false);
                toast("نشوفك تاني قريب 💜");
                router.replace("/");
              }}
            >
              {signingOut && <Loader2 className="size-4 animate-spin" />}
              خروج
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { state } = useBrain();
  return (
    <nav className="flex flex-col gap-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.group}>
          <div className="px-3 pb-1.5 text-[0.65rem] font-bold tracking-wider text-zinc-600">
            {group.group}
          </div>
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const active = isAppRoot(item.href) ? pathname.startsWith(item.href) : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                    active
                      ? "bg-sidebar-accent font-bold text-white"
                      : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-lg bg-brain-gradient/25 ring-1 ring-inset ring-violet-400/25"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    />
                  )}
                  <Icon
                    className={cn(
                      "relative size-[1.05rem] transition",
                      active ? "text-fuchsia-300" : "text-zinc-500 group-hover:text-zinc-300"
                    )}
                  />
                  <span className="relative">
                    {item.label}
                  </span>
                  <span
                    dir="ltr"
                    className="relative ms-auto font-feature-latin text-[0.6rem] font-medium text-zinc-600 group-hover:text-zinc-500"
                  >
                    {item.en}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  return (
    <TooltipProvider>
      <GradientBlobs />
      <div className="mx-auto flex min-h-dvh w-full max-w-7xl">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-4 overflow-y-auto border-l border-white/5 bg-sidebar/60 px-3 py-5 lg:flex">
          <div className="px-1">
            <Logo href="/app" />
          </div>
          <NavLinks />
          <div className="mt-auto space-y-3 pt-4">
            <ClarityMeter />
            <UserMenu />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/5 bg-[#0d0d12]/70 px-4 py-3 backdrop-blur-xl lg:hidden">
            <Logo href="/app" />
            <button
              onClick={() => setMenuOpen(true)}
              aria-label="القائمة"
              className="grid size-9 place-items-center rounded-lg border border-white/10 text-zinc-300"
            >
              <Menu className="size-5" />
            </button>
          </header>

          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-10">
            {children}
          </main>

          <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-[#0d0d12]/85 backdrop-blur-xl lg:hidden">
            <div className="flex overflow-x-auto no-scrollbar">
              {MOBILE_PRIMARY.map((item) => {
const active = isAppRoot(item.href)
          ? pathname.startsWith(item.href)
          : pathname.startsWith(item.href);
        const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex min-w-16 flex-1 flex-col items-center gap-1 px-2 py-2 text-[0.6rem] font-bold transition",
                      active ? "text-fuchsia-300" : "text-zinc-500"
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-8 place-items-center rounded-lg transition",
                        active && "bg-brain-gradient/25 ring-1 ring-fuchsia-400/30"
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
            <DialogContent className="top-4 max-w-sm translate-y-0" showCloseButton={false}>
              <DialogTitle className="sr-only">قائمة التنقل</DialogTitle>
              <div className="flex items-center justify-between">
                <Logo />
                <button
                  onClick={() => setMenuOpen(false)}
                  aria-label="إغلاق"
                  className="grid size-8 place-items-center rounded-lg text-zinc-400 hover:bg-white/5"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="mt-4 overflow-y-auto">
                <NavLinks onNavigate={() => setMenuOpen(false)} />
              </div>
              <div className="mt-5">
                <ClarityMeter />
              </div>
              <div className="mt-3">
                <UserMenu />
              </div>
            </DialogContent>
          </Dialog>
        )}
      </AnimatePresence>
    </TooltipProvider>
  );
}

const PUBLIC_PATHS = [
  "/",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/privacy",
  "/terms",
];

const APP_PATHS = [
  "/app",
    "/compass",
  "/passion",
  "/message",
  "/problems",
  "/goals",
  "/skills",
  "/persona",
  "/values",
  "/wheel",
  "/incubator",
  "/experiments",
  "/review",
  "/studio",
  "/library",
  "/books",
  "/profile",
];

export function ShellRouter({ children }: { children: React.ReactNode }) {
  const { user, pending } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const isApp =
    !isPublic && APP_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const isOnboarding = pathname.startsWith("/onboarding");

  if (pending) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0D0D12]">
        <div className="grid size-14 animate-pulse-glow place-items-center rounded-2xl bg-brain-gradient text-white shadow-[0_10px_30px_-8px_rgba(217,70,239,0.8)]">
          <BrainCircuit className="size-7" />
        </div>
      </div>
    );
  }

  if (isOnboarding) {
    if (!user) {
      router.replace("/login?next=%2Fonboarding");
      return null;
    }
    return <>{children}</>;
  }

  if (isApp) {
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return null;
    }
    if (!user.onboardingCompleted) {
      router.replace("/onboarding");
      return null;
    }
    return <AppShell>{children}</AppShell>;
  }

  // Landing, auth pages, privacy/terms.
  return <>{children}</>;
}
