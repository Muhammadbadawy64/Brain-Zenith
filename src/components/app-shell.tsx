"use client";

import { getUserLevelInfo } from "@/lib/gamification";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState, useEffect } from "react";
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
  X,
  LogIn,
  LogOut,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Flower2,
  FlaskConical,
  CircleDot,
  Gem,
  CalendarDays,
  CalendarClock,
  Settings,
  Bell,
  Sun,
  Info,
  Lightbulb,
  AlertTriangle,
  MousePointerClick,
  Clock,
  ListTodo,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BrainMark } from "@/components/logo";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { useBrain } from "@/components/store";
import { useAuth, authInitials } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { clarityScore, clarityLevel } from "@/lib/derive";
import { Progress } from "@/components/ui/progress";
import { fmtDay } from "@/components/ui-extras";
import { AppNotificationType } from "@/lib/types";
import { NotificationEngine } from "@/components/notification-engine";
import { TodayBriefDialog } from "@/components/today-brief-dialog";
import { StreakDialog } from "@/components/streak-dialog";
import { ZenithLevelsDialog } from "@/components/levels-dialog";
import { calculateStreak } from "@/lib/streak";
import { TierBadgeIcon } from "@/components/tier-icon";
import { BRIEF_ACTION } from "@/lib/reminders";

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
      { href: "/experiments", label: "المختبر", en: "Passion Lab", icon: FlaskConical },
      { href: "/incubator", label: "الحضانة", en: "Incubator", icon: Flower2 },
      { href: "/message", label: "الرسالة", en: "The Message", icon: Wand2 },
    ],
  },
  {
    group: "النمو",
    items: [
      { href: "/persona", label: "التطور", en: "Persona", icon: Sparkles },
      { href: "/problems", label: "بنك المشاكل", en: "Problem Bank", icon: Puzzle },
      { href: "/goals", label: "الأهداف", en: "Goals", icon: Target },
      { href: "/priorities", label: "أولوياتي", en: "Priorities", icon: ListTodo },
      { href: "/skills", label: "المهارات", en: "Skills", icon: TrendingUp },
      { href: "/planner", label: "مخطط الدراسة", en: "Study Planner", icon: CalendarDays },
      { href: "/schedule", label: "الجدول الأسبوعي", en: "Weekly Schedule", icon: CalendarClock },
      { href: "/wheel", label: "عجلة الحياة", en: "Life Wheel", icon: CircleDot },
      { href: "/values", label: "لوحة القيم", en: "Values", icon: Gem },
      { href: "/journal", label: "اليوميات", en: "Journal", icon: BookText },
      { href: "/review", label: "المراجعة الأسبوعية", en: "Weekly Review", icon: Radar },
      { href: "/streak", label: "الاستمرارية والشعلة", en: "Consistency & Streak", icon: Flame },
    ],
  },
  {
    group: "الإصدار",
    items: [
      { href: "/library", label: "المكتبة", en: "Library", icon: BookOpen },
      { href: "/studio", label: "الاستوديو", en: "Brand Studio", icon: Clapperboard },
      { href: "/books", label: "الكتب", en: "Reading List", icon: BookMarked },
      { href: "/profile", label: "الإعدادات", en: "Settings", icon: Settings },
    ],
  },
];

const MOBILE_PRIMARY = [
  { href: "/app", label: "المركز", icon: LayoutDashboard },
  { href: "/schedule", label: "الجدول", icon: CalendarClock },
  { href: "/priorities", label: "الأولويات", icon: ListTodo },
  { href: "/passion", label: "الشغف", icon: Flame },
  { href: "/profile", label: "المزيد", icon: Settings },
];

const isAppRoot = (href: string) => href === "/app";

function GradientBlobs() {
  return (
    <div aria-hidden className="no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden">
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

const NOTIFICATION_ICONS: Record<
  AppNotificationType,
  React.ComponentType<{ className?: string }>
> = {
  idea: Lightbulb,
  warning: AlertTriangle,
  streak: Flame,
  system: Info,
  action: MousePointerClick,
};

const NOTIFICATION_STYLE: Record<AppNotificationType, string> = {
  idea: "bg-amber-500/15 text-amber-300",
  warning: "bg-rose-500/15 text-rose-300",
  streak: "bg-orange-500/15 text-orange-300",
  system: "bg-violet-500/15 text-violet-300",
  action: "bg-sky-500/15 text-sky-300",
};

function NotificationBell({ className, onOpenBrief }: { className?: string; onOpenBrief?: () => void }) {
  const { state, actions } = useBrain();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const unread = useMemo(
    () => (state.notifications ?? []).filter((n) => !n.read).length,
    [state.notifications]
  );
  const notifications = useMemo(
    () => [...(state.notifications ?? [])].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    [state.notifications]
  );

  const dayLabel = (iso: string) => {
    const day = iso.slice(0, 10);
    const d = new Date(day + "T00:00:00");
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.round((startToday.getTime() - d.getTime()) / 86400000);
    if (Number.isNaN(diff)) return fmtDay(iso);
    if (diff <= 0) return "اليوم";
    if (diff === 1) return "أمس";
    return fmtDay(iso);
  };

  const formatNotificationTime = (iso: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";

    const hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, "0");
    const period = hours >= 12 ? "م" : "ص";
    const displayHours = hours % 12 || 12;
    const timeStr = `${displayHours}:${minutes} ${period}`;

    const monthNames = [
      "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
      "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
    ];
    const dateStr = `${d.getDate()} ${monthNames[d.getMonth()]}`;

    return `${dateStr} · ${timeStr}`;
  };

  return (
    <div className={cn("relative", className)}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="الإشعارات"
        className="relative grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-300 transition hover:border-violet-400/30 hover:text-fuchsia-200"
      >
        <Bell className="size-4" />
        {unread > 0 && (
          <span className="absolute -end-1.5 -top-1.5 grid min-w-[18px] place-items-center rounded-full bg-brain-gradient px-1 py-0.5 font-feature-latin text-[0.6rem] font-black tabular-nums leading-none text-white ring-2 ring-[#0d0d12]">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-x-3 top-16 z-[999] sm:absolute sm:inset-auto sm:top-full sm:left-0 sm:mt-2 sm:w-[380px] rounded-2xl border border-white/15 bg-[#12121a] shadow-[0_12px_45px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
            >
              {/* Pointer Caret aligning right underneath the bell icon */}
              <div className="hidden sm:block pointer-events-none absolute -top-1.5 left-3.5 size-3 rotate-45 border-t border-l border-white/15 bg-[#12121a]" />

              <div className="overflow-hidden rounded-2xl">
                <div className="flex items-center justify-between border-b border-white/5 px-3 py-2.5">
                  <span className="text-sm font-black">الإشعارات</span>
                  <div className="flex items-center gap-2">
                    {unread > 0 && (
                      <button
                        onClick={() => actions.markAllAsRead()}
                        className="text-[0.62rem] font-bold text-violet-300 transition hover:text-violet-200"
                      >
                        قرأت الكل ✓
                      </button>
                    )}
                    <button
                      onClick={() => setOpen(false)}
                      aria-label="إغلاق"
                      className="grid size-6 place-items-center rounded-md text-zinc-500 transition hover:bg-white/5 hover:text-zinc-200"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                </div>

                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                    <span className="grid size-10 place-items-center rounded-full bg-white/5 text-zinc-500">
                      <Bell className="size-4" />
                    </span>
                    <span className="text-sm font-bold text-zinc-300">لا توجد إشعارات جديدة</span>
                    <span className="text-[0.65rem] text-zinc-500">
                      هيوصلك هنا تذكير بالأهداف واليوميات والمراجعة والنشر — وتقدر تفعّل إشعارات الجهاز من الإعدادات.
                    </span>
                  </div>
                ) : (
                  <ul className="thin-scrollbar max-h-80 overflow-y-auto">
                    {notifications.map((n, i) => {
                      const showDate =
                        i === 0 || notifications[i - 1].createdAt.slice(0, 10) !== n.createdAt.slice(0, 10);
                      const Icon = NOTIFICATION_ICONS[n.type];
                      const style = NOTIFICATION_STYLE[n.type];
                      return (
                        <li key={n.id}>
                          {showDate && (
                            <div className="px-3 pb-1 pt-2.5 text-[0.6rem] font-bold text-zinc-600">
                              {dayLabel(n.createdAt)}
                            </div>
                          )}
                          <button
                            onClick={() => {
                              if (!n.read) actions.markAsRead(n.id);
                              if (n.actionUrl === BRIEF_ACTION) {
                                setOpen(false);
                                onOpenBrief?.();
                              } else if (n.actionUrl) {
                                setOpen(false);
                                router.push(n.actionUrl);
                              }
                            }}
                            className={cn(
                              "flex w-full items-start gap-2.5 px-3 py-2.5 text-start transition hover:bg-white/[0.04]",
                              !n.read && "bg-white/5"
                            )}
                          >
                            <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg", style)}>
                              <Icon className="size-3.5" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <span className="block text-xs font-bold leading-snug text-zinc-200">{n.title}</span>
                                <span className="shrink-0 flex items-center gap-1 font-mono text-[0.62rem] text-zinc-400 bg-white/[0.04] px-1.5 py-0.5 rounded">
                                  <Clock className="size-2.5 text-zinc-400" />
                                  <span>{formatNotificationTime(n.createdAt)}</span>
                                </span>
                              </div>
                              <span className="mt-1 block text-[0.68rem] leading-relaxed text-zinc-400">
                                {n.message}
                              </span>
                            </span>
                            {!n.read && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-fuchsia-400" />}
                            <span
                              role="button"
                              tabIndex={0}
                              aria-label="حذف الإشعار"
                              onClick={(e) => {
                                e.stopPropagation();
                                actions.deleteNotification(n.id);
                              }}
                              className="grid size-6 shrink-0 place-items-center rounded-md text-zinc-600 transition hover:bg-white/5 hover:text-rose-300"
                            >
                              <X className="size-3" />
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="flex items-center justify-between border-t border-white/5 px-3 py-2">
                  <span className="text-[0.6rem] text-zinc-600">{notifications.length} إشعار متاح</span>
                  <button
                    onClick={() => actions.clearOldNotifications()}
                    className="text-[0.6rem] font-bold text-zinc-600 transition hover:text-zinc-300"
                  >
                    مسح ما قبل 30 يوم
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}



function LevelBadgePill({ className, onClick }: { className?: string; onClick?: () => void }) {
  const { state } = useBrain();
  const levelInfo = useMemo(() => getUserLevelInfo(state.xp || 0), [state.xp]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="المستوى والنقاط"
      title={`المستوى ${levelInfo.level}: ${levelInfo.title} (${levelInfo.currentXp} XP) · ${levelInfo.xpToNext > 0 ? `فاضل ${levelInfo.xpToNext} نقطة على المستوى القادم!` : "أعلى رتبة!"} (اضغط لعرض دليل المستويات)`}
      className={cn(
        "hidden sm:flex items-center gap-1.5 h-9 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 transition hover:border-purple-400 hover:bg-purple-500/20 cursor-pointer select-none shrink-0",
        className
      )}
    >
      <span className="text-sm select-none">{levelInfo.badge}</span>
      <div className="flex flex-col text-right leading-tight min-w-16">
        <div className="flex items-center justify-between gap-1 text-[0.62rem] font-black text-purple-200">
          <span>{levelInfo.title}</span>
          <span className="font-mono text-[0.58rem] text-amber-300 font-feature-latin">L{levelInfo.level}</span>
        </div>
        <div className="w-full h-1 bg-black/40 rounded-full overflow-hidden mt-0.5 border border-white/5">
          <div
            className="h-full bg-gradient-to-r from-purple-500 to-amber-400 rounded-full transition-all duration-300"
            style={{ width: `${levelInfo.progressPercent}%` }}
          />
        </div>
      </div>
    </button>
  );
}

const TIER_BUTTON_STYLES: Record<
  number,
  {
    border: string;
    bg: string;
    text: string;
    shadow: string;
    hoverBorder: string;
    hoverText: string;
  }
> = {
  0: {
    border: "border-white/10",
    bg: "bg-white/[0.03]",
    text: "text-zinc-500",
    shadow: "",
    hoverBorder: "hover:border-white/20",
    hoverText: "hover:text-zinc-300",
  },
  1: {
    border: "border-amber-500/40",
    bg: "bg-amber-500/15",
    text: "text-amber-300",
    shadow: "shadow-[0_0_15px_rgba(245,158,11,0.25)]",
    hoverBorder: "hover:border-amber-400",
    hoverText: "hover:text-amber-200",
  },
  2: {
    border: "border-cyan-500/40",
    bg: "bg-cyan-500/15",
    text: "text-cyan-300",
    shadow: "shadow-[0_0_15px_rgba(6,182,212,0.3)]",
    hoverBorder: "hover:border-cyan-400",
    hoverText: "hover:text-cyan-200",
  },
  3: {
    border: "border-purple-500/40",
    bg: "bg-purple-500/15",
    text: "text-purple-300",
    shadow: "shadow-[0_0_18px_rgba(168,85,247,0.3)]",
    hoverBorder: "hover:border-purple-400",
    hoverText: "hover:text-purple-200",
  },
  4: {
    border: "border-yellow-500/50",
    bg: "bg-gradient-to-r from-yellow-500/15 to-amber-500/20",
    text: "text-yellow-300",
    shadow: "shadow-[0_0_20px_rgba(234,179,8,0.35)]",
    hoverBorder: "hover:border-yellow-400",
    hoverText: "hover:text-yellow-200",
  },
  5: {
    border: "border-teal-400/50",
    bg: "bg-gradient-to-r from-emerald-500/15 via-cyan-500/15 to-teal-500/15",
    text: "text-teal-200",
    shadow: "shadow-[0_0_22px_rgba(45,212,191,0.35)]",
    hoverBorder: "hover:border-teal-300",
    hoverText: "hover:text-white",
  },
};

function StreakButton({ className, onClick }: { className?: string; onClick: () => void }) {
  const { state } = useBrain();
  const streak = useMemo(() => calculateStreak(state), [state]);
  const { isAchievedToday, currentStreak, tier } = streak;

  const activeStyle = isAchievedToday
    ? TIER_BUTTON_STYLES[tier.level] || TIER_BUTTON_STYLES[1]
    : null;

  return (
    <button
      onClick={onClick}
      aria-label="شعلة الاستمرارية"
      title={
        isAchievedToday
          ? `شعلتك مشتعلة (${tier.name})! استمرارية ${currentStreak} يوم`
          : currentStreak > 0
          ? `الشعلة مطفية اليوم — استمرارية ${currentStreak} يوم سابقة بانتظارك`
          : "ابدأ شعلتك اليومية"
      }
      className={cn(
        "relative flex h-9 items-center gap-1.5 rounded-lg border px-2.5 transition shrink-0 cursor-pointer",
        isAchievedToday && activeStyle
          ? cn(
              activeStyle.border,
              activeStyle.bg,
              activeStyle.text,
              activeStyle.shadow,
              activeStyle.hoverBorder,
              activeStyle.hoverText
            )
          : "border-white/10 bg-white/[0.03] text-zinc-500 hover:border-white/20 hover:text-zinc-300",
        className
      )}
    >
      {isAchievedToday ? (
        <TierBadgeIcon level={tier.level} size="sm" />
      ) : (
        <Flame
          className={cn(
            "size-4 transition-transform text-zinc-500",
            currentStreak > 0 && "text-zinc-400"
          )}
        />
      )}
      <span className="font-mono text-xs font-black tabular-nums">
        {currentStreak}
      </span>
      {!isAchievedToday && currentStreak > 0 && (
        <span className="absolute -top-1 -right-1 size-2 rounded-full bg-amber-500 animate-ping" />
      )}
    </button>
  );
}

function BriefButton({ className, onClick }: { className?: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="موجز اليوم"
      title="موجز اليوم"
      className={cn(
        "relative grid size-9 shrink-0 place-items-center rounded-lg border border-amber-400/20 bg-amber-500/10 text-amber-300 transition hover:border-amber-400/40 hover:text-amber-200",
        className
      )}
    >
      <Sun className="size-4" />
    </button>
  );
}

function Logo({ href = "/", collapsed = false }: { href?: string; collapsed?: boolean }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5", collapsed && "justify-center")}>
      <BrainMark />
      {!collapsed && (
        <div className="leading-tight">
          <div className="text-base font-black tracking-tight">
            Brain <span className="text-brain-gradient">Zenith</span>
          </div>
          <div className="text-[0.65rem] text-zinc-500">نظام تشغيل شغفك</div>
        </div>
      )}
    </Link>
  );
}


function ClarityBarPill() {
  const { state } = useBrain();
  const score = useMemo(() => clarityScore(state), [state]);
  const level = clarityLevel(score);

  return (
    <Link
      href="/message"
      title={`وضوح الرسالة: ${score}% · ${level.label}`}
      className="hidden sm:flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 h-9 transition hover:border-violet-400/40 hover:bg-white/[0.05]"
    >
      <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-300">
        <Sparkles className="size-3.5 text-fuchsia-400" />
        <span className="text-[0.68rem] text-zinc-400 hidden md:inline">الوضوح:</span>
        <span className="font-feature-latin font-extrabold text-fuchsia-300 tabular-nums">
          {score}%
        </span>
      </div>
      <div className="h-1.5 w-10 overflow-hidden rounded-full bg-white/10 hidden md:block">
        <div
          className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-all duration-500"
          style={{ width: `${score}%` }}
        />
      </div>
    </Link>
  );
}

function ClarityMeter({ collapsed = false }: { collapsed?: boolean }) {
  const { state } = useBrain();
  const score = useMemo(() => clarityScore(state), [state]);
  const level = clarityLevel(score);

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Link
              href="/message"
              title={level.label}
              className="grid size-12 place-items-center rounded-xl border border-white/8 bg-white/[0.03] transition hover:border-violet-400/30"
            >
              <span className="font-feature-latin text-sm font-extrabold tabular-nums text-fuchsia-300">
                {score}
              </span>
            </Link>
          }
        />
        <TooltipContent side="right" sideOffset={10}>
          وضوح الرسالة · {level.label}
        </TooltipContent>
      </Tooltip>
    );
  }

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

function UserMenu({ collapsed = false, variant = "sidebar" }: { collapsed?: boolean; variant?: "sidebar" | "topbar" }) {
  const { user, signOut, pending } = useAuth();
  const { state } = useBrain();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  if (!user) {
    return (
      <Link
        href="/login"
        title="تسجيل الدخول"
        className={cn(
          "flex items-center gap-2 rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 py-2 text-xs font-bold text-fuchsia-200 transition hover:border-violet-400/50",
          variant === "topbar" ? "h-9 px-2.5 py-0" : collapsed ? "justify-center px-0" : "w-full"
        )}
      >
        <LogIn className="size-4" />
        {variant !== "topbar" && !collapsed && "تسجيل الدخول"}
      </Link>
    );
  }

  const displayName = state?.user?.name || user.name;
  const avatar = state?.user?.avatarUrl || user.avatarUrl;

  return (
    <>
      <div className="relative" style={{ width: variant === "topbar" ? undefined : collapsed ? "100%" : undefined }}>
        <button
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          title={displayName || "حسابك الشخصي"}
          className={cn(
            "flex items-center text-start transition",
            variant === "topbar"
              ? "size-9 shrink-0 place-items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] p-0.5 hover:border-violet-400/50 hover:bg-white/[0.06] cursor-pointer"
              : collapsed
              ? "w-full justify-center px-0 gap-2.5 rounded-xl border border-white/8 bg-white/[0.03] py-2.5 hover:border-violet-400/30"
              : "w-full gap-2.5 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5 hover:border-violet-400/30"
          )}
        >
          {avatar ? (
            <img
              src={avatar}
              alt={displayName}
              className={cn(
                "shrink-0 object-cover",
                variant === "topbar"
                  ? "size-[30px] rounded-[6px] ring-1 ring-violet-400/30"
                  : "size-8 rounded-lg ring-1 ring-white/10"
              )}
            />
          ) : (
            <span className={cn(
              "grid shrink-0 place-items-center bg-brain-gradient font-black text-white",
              variant === "topbar" ? "size-[30px] rounded-[6px] text-xs" : "size-8 rounded-lg text-xs"
            )}>
              {authInitials(displayName)}
            </span>
          )}

          {variant !== "topbar" && !collapsed && (
            <>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-xs font-bold text-zinc-200">{displayName}</span>
                <span dir="ltr" className="block truncate font-feature-latin text-end text-[0.6rem] text-zinc-500">
                  {user.email}
                </span>
              </span>
              {pending ? (
                <Loader2 className="size-4 animate-spin text-zinc-500" />
              ) : (
                <ChevronUp className={cn("size-4 text-zinc-500 transition", !open && "rotate-180")} />
              )}
            </>
          )}
        </button>

        <AnimatePresence>
          {open && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-40"
                onClick={() => setOpen(false)}
              />
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className={cn(
                  "absolute z-50 overflow-hidden rounded-xl border border-white/10 bg-[#17171f] p-1 shadow-2xl backdrop-blur-xl",
                  variant === "topbar"
                    ? "top-full left-0 mt-2 w-56"
                    : collapsed
                    ? "bottom-full right-0 mb-2 w-56"
                    : "bottom-full right-0 mb-2 w-full"
                )}
              >
                {variant === "topbar" && (
                  <div className="px-3 py-2 border-b border-white/5 mb-1">
                    <div className="text-xs font-bold text-zinc-200 truncate">{displayName}</div>
                    <div dir="ltr" className="text-[0.62rem] text-zinc-500 font-feature-latin truncate">
                      {user.email}
                    </div>
                  </div>
                )}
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
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-xs font-bold text-rose-300 transition hover:bg-rose-500/10 cursor-pointer"
                >
                  <LogOut className="size-4" />
                  تسجيل الخروج
                </button>
              </motion.div>
            </>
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

function NavLinks({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { state } = useBrain();

  const isEnabled = (href: string) => {
    const key = href.slice(1);
    if (!state.settings?.sections) return true;
    if (state.settings.sections[key] === false) return false;
    return true;
  };

  const [customNavOrder, setCustomNavOrder] = useState<Record<string, string[]> | null>(null);

  useEffect(() => {
    const loadOrder = () => {
      try {
        const saved = localStorage.getItem("bz_nav_custom_order");
        if (saved) setCustomNavOrder(JSON.parse(saved));
        else setCustomNavOrder(null);
      } catch {
        setCustomNavOrder(null);
      }
    };
    loadOrder();
    window.addEventListener("bz:nav-order-changed", loadOrder);
    window.addEventListener("storage", loadOrder);
    return () => {
      window.removeEventListener("bz:nav-order-changed", loadOrder);
      window.removeEventListener("storage", loadOrder);
    };
  }, []);

  const visibleGroups = useMemo(() => {
    return NAV_GROUPS.map((g) => {
      let items = g.items.filter((i) => isEnabled(i.href) || i.href === "/app" || i.href === "/profile");
      if (customNavOrder && customNavOrder[g.group]) {
        const order = customNavOrder[g.group];
        items = [...items].sort((a, b) => {
          const idxA = order.indexOf(a.href);
          const idxB = order.indexOf(b.href);
          if (idxA === -1 && idxB === -1) return 0;
          if (idxA === -1) return 1;
          if (idxB === -1) return -1;
          return idxA - idxB;
        });
      }
      return { ...g, items };
    }).filter((g) => g.items.length > 0);
  }, [customNavOrder, state.settings?.sections]);

  return (
    <nav className="flex flex-col gap-5">
      {visibleGroups.map((group) => (
        <div key={group.group} className={cn(collapsed && "grid place-items-center")}>
          {!collapsed && (
            <div className="px-3 pb-1.5 text-[0.65rem] font-bold tracking-wider text-zinc-600">
              {group.group}
            </div>
          )}
          <div className={cn("space-y-0.5", collapsed && "flex flex-col items-center gap-2")}>
            {group.items.map((item) => {
              const active = isAppRoot(item.href) ? pathname.startsWith(item.href) : pathname.startsWith(item.href);
              const Icon = item.icon;
              const link = (
                <Link key={item.href} href={item.href} onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                    collapsed && "size-10 justify-center p-0",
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
                  {!collapsed && <span className="relative">{item.label}</span>}
                  {!collapsed && (
                    <span
                      dir="ltr"
                      className="relative ms-auto font-feature-latin text-[0.6rem] font-medium text-zinc-600 group-hover:text-zinc-500"
                    >
                      {item.en}
                    </span>
                  )}
                </Link>
              );
              return collapsed ? (
                <Tooltip key={item.href}>
                  <TooltipTrigger render={link} />
                  <TooltipContent side="right" sideOffset={10}>
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              ) : (
                link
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
  const [streakOpen, setStreakOpen] = useState(false);
  const [levelsOpen, setLevelsOpen] = useState(false);
  const [briefOpen, setBriefOpen] = useState(
    () => typeof window !== "undefined" && window.location.search.includes("brief=1")
  );
  const pathname = usePathname();
  const { state } = useBrain();

  useEffect(() => {
    const openBrief = () => setBriefOpen(true);
    window.addEventListener("brain:open-brief", openBrief);
    if (window.location.search.includes("brief=1")) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete("brief");
        window.history.replaceState({}, "", url.pathname + url.search + url.hash);
      } catch {
        /* ignore */
      }
    }
    return () => window.removeEventListener("brain:open-brief", openBrief);
  }, []);

  const isEnabled = (href: string) => {
    const key = href.slice(1);
    if (!state.settings?.sections) return true;
    if (state.settings.sections[key] === false) return false;
    return true;
  };

  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = window.localStorage.getItem("brainos.sidebar.collapsed");
      if (saved !== null) return saved === "1";
    } catch {
      /* ignore */
    }
    return window.innerWidth < 1280;
  });

  const toggleCollapsed = () => {
    setCollapsed((v) => {
      const next = !v;
      try {
        window.localStorage.setItem("brainos.sidebar.collapsed", next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  return (
    <TooltipProvider>
      <NotificationEngine />
      <GradientBlobs />
      <div className="mx-auto flex min-h-dvh w-full max-w-7xl 2xl:max-w-[1536px] print:max-w-none print:w-full print:block print:m-0 print:p-0">
        <aside
          className={cn(
            "sticky top-0 z-50 hidden h-dvh shrink-0 flex-col gap-4 overflow-y-auto no-scrollbar border-l border-white/5 bg-sidebar/60 px-3 py-5 transition-all duration-300 ease-in-out lg:flex print:hidden",
            collapsed ? "w-[88px]" : "w-64"
          )}
        >
          <div className={cn("flex items-center", collapsed ? "flex-col justify-center gap-2" : "justify-between px-1")}>
            <Logo href="/app" collapsed={collapsed} />
            <button
              onClick={toggleCollapsed}
              aria-label={collapsed ? "وسّع القائمة" : "اطوي القائمة"}
              title={collapsed ? "وسّع القائمة" : "اطوي القائمة"}
              className="grid size-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-400 transition hover:border-violet-400/30 hover:text-white"
            >
              {collapsed ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
            </button>
          </div>
          <NavLinks collapsed={collapsed} />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col print:w-full print:block">
          {/* Executive Unified Top Bar Header for Both Desktop & Mobile */}
          <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/5 bg-[#0d0d12]/80 px-4 sm:px-6 backdrop-blur-xl print:hidden">
            {/* Start (Right in RTL): Mobile Menu Button & Platform Info */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMenuOpen(true)}
                aria-label="القائمة"
                className="grid size-9 place-items-center rounded-lg border border-white/10 text-zinc-300 lg:hidden hover:bg-white/5"
              >
                <Menu className="size-5" />
              </button>

              <div className="lg:hidden">
                <Logo href="/app" />
              </div>

              {/* Desktop breadcrumb */}
              <div className="hidden lg:flex items-center gap-2 text-xs text-zinc-400">
                <span className="size-1.5 rounded-full bg-emerald-400/80 animate-pulse" />
                <span className="font-bold text-zinc-300">
                  {NAV_GROUPS.flatMap((g) => g.items).find((i) =>
                    i.href === "/app" ? pathname === i.href : pathname.startsWith(i.href)
                  )?.label || "المنصة"}
                </span>
              </div>
            </div>

            {/* End (Left in RTL): Executive Widgets Bar */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <ClarityBarPill />
              <LevelBadgePill onClick={() => setLevelsOpen(true)} />
              <StreakButton onClick={() => setStreakOpen(true)} />
              <BriefButton onClick={() => setBriefOpen(true)} />
              <NotificationBell onOpenBrief={() => setBriefOpen(true)} />
              <UserMenu variant="topbar" />
            </div>
          </header>

          <main
            className={cn(
              "mx-auto w-full flex-1 px-3 sm:px-6 py-4 sm:py-6 pb-28 sm:pb-24 lg:pb-10 print:max-w-none print:w-full print:p-0 print:m-0",
              pathname === "/schedule"
                ? "max-w-7xl 2xl:max-w-[1700px] px-2 sm:px-4"
                : "max-w-5xl xl:max-w-6xl"
            )}
          >
            {children}
          </main>

          <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0d0d12]/95 backdrop-blur-2xl lg:hidden pb-[max(6px,env(safe-area-inset-bottom))] shadow-2xl print:hidden">
            <div className="flex overflow-x-auto no-scrollbar">
              {(() => {
                let items = MOBILE_PRIMARY.filter(i => isEnabled(i.href) || i.href === '/app' || i.href === '/profile');
                let currentItem = null;
                for (const g of NAV_GROUPS) {
                  for (const i of g.items) {
                    const isActive = isAppRoot(i.href) ? pathname === i.href : pathname.startsWith(i.href);
                    if (isActive) {
                      currentItem = i;
                      break;
                    }
                  }
                  if (currentItem) break;
                }
                if (currentItem && !items.some(i => i.href === currentItem.href)) {
                  if (items.length >= 5) items.pop();
                  let shortLabel = currentItem.label;
                  if (shortLabel.includes("(")) shortLabel = shortLabel.split("(")[0].trim();
                  else if (shortLabel.split(" ").length > 1) shortLabel = shortLabel.split(" ")[0];
                  
                  items.push({
                    href: currentItem.href,
                    label: shortLabel,
                    icon: currentItem.icon as any,
                  });
                }
                return items;
              })().map((item) => {
                const active = isAppRoot(item.href) ? pathname === item.href : pathname.startsWith(item.href);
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
            <DialogContent className="top-4 bottom-4 flex max-h-[90dvh] max-w-sm translate-y-0 flex-col p-4" showCloseButton={false}>
              <DialogTitle className="sr-only">قائمة التنقل</DialogTitle>
              <div className="flex shrink-0 items-center justify-between pb-2">
                <Logo />
                <button
                  onClick={() => setMenuOpen(false)}
                  aria-label="إغلاق"
                  className="grid size-8 place-items-center rounded-lg text-zinc-400 hover:bg-white/5"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="mt-2 flex-1 overflow-y-auto pr-1 thin-scrollbar">
                <NavLinks onNavigate={() => setMenuOpen(false)} />
              </div>
              <div className="mt-4 shrink-0 border-t border-white/5 pt-3">
                <UserMenu />
              </div>
            </DialogContent>
          </Dialog>
        )}
      </AnimatePresence>

      <StreakDialog open={streakOpen} onOpenChange={setStreakOpen} />
      <ZenithLevelsDialog open={levelsOpen} onOpenChange={setLevelsOpen} />
      <TodayBriefDialog open={briefOpen} onOpenChange={setBriefOpen} />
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
  "/priorities",
  "/schedule",
  "/planner",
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
  "/streak",
];

export function ShellRouter({ children }: { children: React.ReactNode }) {
  const { user, pending } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const isApp =
    !isPublic && APP_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const isOnboarding = pathname.startsWith("/onboarding");

  const isAuthOrLanding = pathname === "/" || pathname === "/login" || pathname === "/signup";
  const isLandingPreview =
    typeof window !== "undefined" &&
    (window.location.search.includes("landing=1") || window.location.search.includes("preview=1"));

  useEffect(() => {
    if (pending) return;
    if (isOnboarding && !user) {
      router.replace("/login?next=%2Fonboarding");
    } else if (isApp && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    } else if (isApp && user && !user.onboardingCompleted) {
      router.replace("/onboarding");
    } else if (isAuthOrLanding && user && !isLandingPreview) {
      const target = user.onboardingCompleted ? "/app" : "/onboarding";
      router.replace(target);
    }
  }, [pending, user, isApp, isOnboarding, isAuthOrLanding, isLandingPreview, pathname, router]);

  if (pending || (isAuthOrLanding && user && !isLandingPreview)) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#0D0D12]">
        <div className="relative animate-pulse-glow">
          <BrainMark
            className="size-16 rounded-2xl shadow-[0_10px_35px_-8px_rgba(217,70,239,0.9)]"
            iconClassName="size-9"
          />
        </div>
        <div className="flex items-center gap-1.5 text-xs font-black tracking-tight text-zinc-400">
          <span>Brain</span>
          <span className="text-brain-gradient">Zenith</span>
        </div>
      </div>
    );
  }

  if (isOnboarding) {
    if (!user) return null;
    return <>{children}</>;
  }

  if (isApp) {
    if (!user || !user.onboardingCompleted) return null;
    return <AppShell>{children}</AppShell>;
  }

  // Landing, auth pages, privacy/terms.
  return <>{children}</>;
}