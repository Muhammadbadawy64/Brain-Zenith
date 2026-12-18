"use client";
import { DeviceNotificationSettings } from "@/components/device-notification-settings";
import { DigestSettings } from "@/components/digest-settings";
import Link from "next/link";
import { LevelsCard } from "@/components/levels-dialog";
import { PasswordSetupCard } from "@/components/password-setup-card";
import { DeviceSessionsCard } from "@/components/device-sessions-card";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CalendarDays,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Download,
  Flame,
  LogOut,
  Mail,
  Monitor,
  Puzzle,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Target,
  Trash2,
  User,
  Bell,
  type LucideIcon,
  LayoutDashboard,
  Compass,
  Flower2,
  FlaskConical,
  Wand2,
  TrendingUp,
  Gem,
  CircleDot,
  Radar,
  BookText,
  Clapperboard,
  BookMarked,
  Cloud,
  RefreshCw,
  Loader2,
  ListTodo,
  Camera,
  Upload,
  Image as ImageIcon,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { useAuth } from "@/components/auth-provider";
import { GlassCard, PageHeader, GradientButton, celebrate } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/confirm";
import { getDbKey } from "@/lib/db";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

const PRESET_AVATARS = [
  { id: "p1", name: "المستكشف", url: "https://api.dicebear.com/7.x/notionists/svg?seed=Explorer&backgroundColor=b6e3f4" },
  { id: "p2", name: "المبدع", url: "https://api.dicebear.com/7.x/notionists/svg?seed=Creator&backgroundColor=c0aede" },
  { id: "p3", name: "المبرمج", url: "https://api.dicebear.com/7.x/bottts/svg?seed=Coder&backgroundColor=ffd5dc" },
  { id: "p4", name: "الفنان", url: "https://api.dicebear.com/7.x/adventurer/svg?seed=Artist&backgroundColor=d1d4f9" },
  { id: "p5", name: "القائد", url: "https://api.dicebear.com/7.x/lorelei/svg?seed=Leader&backgroundColor=ffdfbf" },
  { id: "p6", name: "الحكيم", url: "https://api.dicebear.com/7.x/micah/svg?seed=Sage&backgroundColor=c0aede" },
];

function compressImageToDataUrl(file: File, maxWidth = 256, maxHeight = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let { width, height } = img;
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas context unavailable"));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        try {
          const dataUrl = canvas.toDataURL("image/webp", 0.82);
          resolve(dataUrl);
        } catch {
          const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
          resolve(dataUrl);
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfilePage() {
  const { state, actions, syncStatus, syncNow } = useBrain();
  const { user: authUser, signOut, updateProfile } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<"profile" | "levels" | "account" | "features" | "data">("profile");
  const [isSyncingManual, setIsSyncingManual] = useState(false);

  // Profile
  const [name, setName] = useState(state.user.name);
  const [currentPersona, setCurrentPersona] = useState(state.user.currentPersona.text);
  const [targetPersona, setTargetPersona] = useState(state.user.targetPersona.text);
  const [nameSaved, setNameSaved] = useState(false);

  // Data actions
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmSignout, setConfirmSignout] = useState(false);
  const [showDangerZone, setShowDangerZone] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const currentAvatar = state.user.avatarUrl || authUser?.avatarUrl || "";

  // Section Ordering & Customization
  const [customNavOrder, setCustomNavOrder] = useState<Record<string, string[]>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem("bz_nav_custom_order");
      if (saved) setCustomNavOrder(JSON.parse(saved));
    } catch {}
  }, []);

  const handleMoveSection = (groupName: string, itemHref: string, direction: "up" | "down", currentHrefs: string[]) => {
    const list = [...currentHrefs];
    const idx = list.indexOf(itemHref);
    if (idx === -1) return;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;

    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);

    const nextOrder = { ...customNavOrder, [groupName]: list };
    setCustomNavOrder(nextOrder);
    try {
      localStorage.setItem("bz_nav_custom_order", JSON.stringify(nextOrder));
      window.dispatchEvent(new Event("bz:nav-order-changed"));
    } catch {}
    toast.success("تم تحديث ترتيب القسم في القائمة الجانبية بنجاح ⚡");
  };

  const handleResetSectionOrder = () => {
    setCustomNavOrder({});
    try {
      localStorage.removeItem("bz_nav_custom_order");
      window.dispatchEvent(new Event("bz:nav-order-changed"));
    } catch {}
    toast.success("تمت استعادة الترتيب الافتراضي لجميع الأقسام بنجاح! ✨");
  };

  const saveProfile = async () => {
    const trimmedName = name.trim();
    actions.updateUser({ name: trimmedName });
    actions.updatePersona("current", { text: currentPersona });
    actions.updatePersona("target", { text: targetPersona });

    if (authUser && trimmedName) {
      try {
        await updateProfile({ name: trimmedName });
      } catch (err) {
        console.warn("Failed to update auth name:", err);
      }
    }

    try {
      await syncNow();
    } catch {}

    setNameSaved(true);
    toast.success("تم حفظ البيانات وتحديث اسمك بنجاح! ✨");
    celebrate("message");
    setTimeout(() => setNameSaved(false), 2500);
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("يرجى اختيار ملف صورة صالح (PNG, JPG, WebP)");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("حجم الصورة كبير جداً، يرجى اختيار صورة أصغر من 10MB");
      return;
    }

    try {
      setAvatarLoading(true);
      const dataUrl = await compressImageToDataUrl(file, 256, 256);
      actions.updateUser({ avatarUrl: dataUrl });
      if (authUser) {
        await updateProfile({ avatarUrl: dataUrl });
      }
      await syncNow();
      toast.success("تم تحديث صورتك الشخصية بنجاح! 📸✨");
      celebrate("streak");
    } catch {
      toast.error("حدث خطأ أثناء معالجة الصورة، يرجى المحاولة مرة أخرى.");
    } finally {
      setAvatarLoading(false);
      if (e.target) e.target.value = "";
    }
  };

  const handleRemoveAvatar = async () => {
    actions.updateUser({ avatarUrl: "" });
    if (authUser) {
      await updateProfile({ avatarUrl: "" });
    }
    await syncNow();
    toast.info("تمت إزالة الصورة الشخصية والعودة للافتراضي.");
  };

  const handleSelectPresetAvatar = async (presetUrl: string) => {
    actions.updateUser({ avatarUrl: presetUrl });
    if (authUser) {
      await updateProfile({ avatarUrl: presetUrl });
    }
    await syncNow();
    toast.success("تم اختيار الصورة الرمزية بنجاح! 🎨");
    celebrate("solve");
  };

  const handleManualSync = async () => {
    if (!authUser) {
      toast.info("سجّل الدخول أولاً لتفعيل المزامنة السحابية.");
      return;
    }
    try {
      setIsSyncingManual(true);
      await syncNow();
      toast.success("تمت المزامنة السحابية بنجاح! ☁️✨");
      celebrate("solve");
    } catch {
      toast.error("تعذر إتمام المزامنة السحابية، يرجى التحقق من اتصال الإنترنت.");
    } finally {
      setIsSyncingManual(false);
    }
  };

  const clearAllData = async () => {
    window.localStorage.removeItem(getDbKey(authUser?.id));
    if (authUser) {
      const sb = createClient();
      if (sb) await sb.from("user_states").delete().eq("user_id", authUser.id);
      await updateProfile({ onboardingCompleted: false });
    }
    window.location.href = "/";
  };

  const stats: {
    label: string;
    value: number;
    icon: LucideIcon;
    color: string;
    chip: string;
  }[] = [
    {
      label: "شغف / اهتمام",
      value: state.interests.length,
      icon: Flame,
      color: "text-amber-300",
      chip: "bg-amber-500/10 text-amber-300 border-amber-400/20",
    },
    {
      label: "مهارة",
      value: state.skills.length,
      icon: Sparkles,
      color: "text-cyan-300",
      chip: "bg-cyan-500/10 text-cyan-300 border-cyan-400/20",
    },
    {
      label: "مشكلة",
      value: state.problems.length,
      icon: Puzzle,
      color: "text-emerald-300",
      chip: "bg-emerald-500/10 text-emerald-300 border-emerald-400/20",
    },
    {
      label: "ملاحظة",
      value: state.notes.length,
      icon: StickyNote,
      color: "text-amber-300",
      chip: "bg-amber-500/10 text-amber-300 border-amber-400/20",
    },
    {
      label: "هدف",
      value: state.goals.length,
      icon: Target,
      color: "text-fuchsia-300",
      chip: "bg-fuchsia-500/10 text-fuchsia-300 border-fuchsia-400/20",
    },
    {
      label: "كتاب",
      value: (state.books || []).length,
      icon: BookOpen,
      color: "text-sky-300",
      chip: "bg-sky-500/10 text-sky-300 border-sky-400/20",
    },
  ];

  const TABS = [
    { key: "profile" as const, label: "البروفايل", icon: User },
    { key: "levels" as const, label: "المستويات والـ XP", icon: Flame },
    { key: "account" as const, label: "الحساب", icon: ShieldCheck },
    { key: "features" as const, label: "الأقسام", icon: LayoutDashboard },
    { key: "data" as const, label: "المزامنة السحابية", icon: Cloud },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-5 sm:py-8">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Dedicated Settings Sidebar (Main platform sidebar is hidden here for focus) */}
        <aside className="w-full lg:w-64 lg:sticky lg:top-6 shrink-0 flex flex-col gap-4">
          <Link
            href="/app"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-bold text-zinc-300 transition hover:border-violet-400/40 hover:bg-white/[0.06] hover:text-white"
          >
            <ArrowRight className="size-3.5" />
            <span>العودة إلى المنصة</span>
          </Link>

          <div className="rounded-2xl border border-white/10 bg-[#111019]/80 p-3 flex flex-col gap-2">
            <div className="flex items-center gap-2.5 px-2 pb-2 border-b border-white/5">
              {currentAvatar ? (
                <img src={currentAvatar} alt="Avatar" className="size-9 rounded-lg object-cover ring-1 ring-violet-500/30" />
              ) : (
                <span className="grid size-9 place-items-center rounded-lg bg-brain-gradient text-xs font-black text-white">
                  {state.user.name ? state.user.name.slice(0, 2) : "BZ"}
                </span>
              )}
              <div className="min-w-0">
                <div className="truncate text-xs font-black text-zinc-100">{state.user.name || "الإعدادات"}</div>
                <div className="truncate text-[0.62rem] text-zinc-500 font-feature-latin">{authUser?.email || "زائر"}</div>
              </div>
            </div>

            <nav className="flex lg:flex-col gap-1 overflow-x-auto no-scrollbar">
              {TABS.map((t) => {
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition whitespace-nowrap cursor-pointer text-start",
                      active
                        ? "bg-violet-500/20 text-white border border-violet-400/30 shadow-sm"
                        : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200 border border-transparent"
                    )}
                  >
                    <t.icon className={cn("size-4 shrink-0", active ? "text-violet-300" : "text-zinc-500")} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Focused Settings Content Panel */}
        <div className="flex-1 min-w-0 w-full flex flex-col gap-6">
          <PageHeader
            icon={<User className="size-6" />}
            title="الإعدادات والبروفايل"
            subtitle="مساحة هادئة لضبط حسابك وإشعاراتك وأجهزتك بدون تشتيت."
          />

      {/* Identity card */}
      <GlassCard className="relative flex flex-col gap-4 overflow-hidden p-5">
        <div className="pointer-events-none absolute -top-14 -end-14 size-44 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
          <div className="relative size-20 shrink-0 group">
            <div className="absolute -inset-1 rounded-2xl bg-brain-gradient opacity-80 blur-md group-hover:opacity-100 transition" />
            {currentAvatar ? (
              <img
                src={currentAvatar}
                alt={state.user.name || "User"}
                className="relative size-20 rounded-2xl object-cover ring-2 ring-violet-400/40 shadow-lg"
              />
            ) : (
              <span className="relative grid size-20 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 text-2xl font-black text-white shadow-lg">
                {state.user.name ? state.user.name.slice(0, 2) : "BZ"}
              </span>
            )}

            {/* Quick Upload Button Overlay */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={avatarLoading}
              className="absolute -bottom-1.5 -left-1.5 size-7 rounded-full bg-violet-600 hover:bg-violet-500 border border-white/20 text-white grid place-items-center shadow-md transition cursor-pointer"
              title="رفع أو تغيير الصورة الشخصية"
            >
              {avatarLoading ? (
                <Loader2 className="size-3.5 animate-spin text-white" />
              ) : (
                <Camera className="size-3.5 text-white" />
              )}
            </button>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-xl font-black text-zinc-100">
                {state.user.name || "بدون اسم"}
              </span>
              {authUser && (
                <Badge
                  variant="outline"
                  className="bg-emerald-500/10 border-emerald-400/20 text-emerald-300 text-[0.6rem]"
                >
                  <CheckCircle2 className="size-3 me-1" />
                  حساب مفعّل
                </Badge>
              )}
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-400">
              <Mail className="size-3.5 shrink-0 text-zinc-500" />
              <span className="truncate font-feature-latin">{authUser?.email || "زائر — البيانات محفوظة محلياً"}</span>
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500">
              <CalendarDays className="size-3.5 shrink-0 text-zinc-600" />
              عضو من {state.user.createdAt.slice(0, 10)}
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <GlassCard
            key={s.label}
            hover
            className="group flex items-center gap-3 p-3 transition-transform sm:p-4"
          >
            <span
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-xl border transition-transform duration-200 group-hover:scale-110",
                s.chip
              )}
            >
              <s.icon className="size-4" />
            </span>
            <div className="min-w-0">
              <div className={cn("text-lg font-black leading-tight", s.color)}>{s.value}</div>
              <div className="truncate text-[0.65rem] text-zinc-500">{s.label}</div>
            </div>
          </GlassCard>
        ))}
      </div>



      {/* Profile Tab */}
      {tab === "profile" && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-4"
        >
          <GlassCard className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-violet-500/15 text-violet-300">
                <User className="size-4" />
              </span>
              <span className="font-black">البيانات الشخصية</span>
            </div>
            <div className="h-px bg-white/5" />
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-sm font-semibold text-zinc-300">
                <User className="size-3.5 text-violet-400" />
                الاسم
              </Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسمك الكامل"
                className="bg-white/[0.03] border-white/10 focus-visible:border-violet-500/50"
              />
            </div>

            {/* Avatar / Profile Picture */}
            <div className="space-y-3 pt-2 border-t border-white/5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleAvatarFile}
                className="hidden"
              />

              <Label className="flex items-center gap-1.5 text-sm font-semibold text-zinc-300">
                <Camera className="size-3.5 text-violet-400" />
                <span>الصورة الشخصية (الهوية)</span>
              </Label>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 rounded-xl border border-white/5 bg-white/[0.01]">
                <div className="flex items-center gap-3">
                  <div className="relative size-14 shrink-0">
                    {currentAvatar ? (
                      <img
                        src={currentAvatar}
                        alt="Preview"
                        className="size-14 rounded-xl object-cover ring-2 ring-violet-500/30"
                      />
                    ) : (
                      <div className="size-14 rounded-xl bg-brain-gradient text-white font-black grid place-items-center text-lg">
                        {state.user.name ? state.user.name.slice(0, 2) : "BZ"}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col text-xs">
                    <span className="font-bold text-zinc-200">
                      {currentAvatar ? "صورة مخصصة نشطة" : "أحرف الاسم الافتراضية"}
                    </span>
                    <span className="text-[0.65rem] text-zinc-500">
                      تظهر صورتك في شريط التنقل ولوحة التحكم
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={avatarLoading}
                    className="flex-1 sm:flex-none text-xs gap-1.5 border-violet-500/30 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20"
                  >
                    {avatarLoading ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Upload className="size-3.5" />
                    )}
                    <span>رفع صورة من جهازك</span>
                  </Button>

                  {currentAvatar && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoveAvatar}
                      className="text-xs text-rose-300 hover:text-rose-200 hover:bg-rose-500/10"
                      title="إزالة الصورة والعودة للافتراضي"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Presets */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[0.68rem] text-zinc-400 font-medium block">
                  أو اختر صورة رمزية سريعة (مجانية وفورية):
                </span>
                <div className="flex items-center gap-2 overflow-x-auto thin-scrollbar pb-1">
                  {PRESET_AVATARS.map((p) => {
                    const isSelected = currentAvatar === p.url;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectPresetAvatar(p.url)}
                        className={cn(
                          "relative size-10 rounded-xl overflow-hidden border-2 transition-all shrink-0 hover:scale-105 cursor-pointer bg-white/5",
                          isSelected
                            ? "border-violet-400 ring-2 ring-violet-400/50 scale-105 shadow-md shadow-violet-950/40"
                            : "border-white/10 hover:border-violet-400/40 opacity-80 hover:opacity-100"
                        )}
                        title={p.name}
                      >
                        <img src={p.url} alt={p.name} className="size-full object-cover" />
                        {isSelected && (
                          <div className="absolute inset-0 bg-violet-600/20 flex items-center justify-center">
                            <span className="text-[0.6rem] text-white font-black">✓</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-fuchsia-500/15 text-fuchsia-300">
                <Sparkles className="size-4" />
              </span>
              <span className="font-black">البيرسونا — من أنت ولبين رايح</span>
            </div>
            <div className="h-px bg-white/5" />

            <div className="space-y-1.5">
              <Label className="flex items-center gap-2 text-sm font-semibold text-zinc-300">
                <span className="size-2 rounded-full bg-violet-400" />
                أنا دلوقتي (البيرسونا الحالية)
              </Label>
              <Textarea
                rows={3}
                value={currentPersona}
                onChange={(e) => setCurrentPersona(e.target.value)}
                placeholder="صف نفسك دلوقتي في جملة أو اتنين..."
                className="bg-white/[0.03] border-white/10 focus-visible:border-violet-500/50 resize-none"
              />
              <p className="text-end font-feature-latin text-[0.6rem] text-zinc-600">
                {currentPersona.length} حرف
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="flex items-center gap-2 text-sm font-semibold text-zinc-300">
                <span className="size-2 rounded-full bg-fuchsia-400" />
                عايز أبقى (البيرسونا المستهدفة)
              </Label>
              <Textarea
                rows={3}
                value={targetPersona}
                onChange={(e) => setTargetPersona(e.target.value)}
                placeholder="مين الشخص اللي عايز تبقاه..."
                className="bg-white/[0.03] border-white/10 focus-visible:border-fuchsia-500/50 resize-none"
              />
              <p className="text-end font-feature-latin text-[0.6rem] text-zinc-600">
                {targetPersona.length} حرف
              </p>
            </div>

            <div className="flex justify-end pt-1">
              <GradientButton onClick={saveProfile} className="w-full gap-2 px-8 sm:w-auto">
                <Save className="size-4" />
                {nameSaved ? "تم الحفظ بنجاح ✓" : "حفظ التغييرات"}
              </GradientButton>
            </div>
          </GlassCard>
        </motion.div>
      )}

            {/* Levels & Gamification Tab */}
      {tab === "levels" && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-4"
        >
          <GlassCard className="p-5">
            <LevelsCard />
          </GlassCard>
        </motion.div>
      )}

      {/* Account Tab */}
      {tab === "account" && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start"
        >
          {/* Column 1: Account, Password & Device Sessions */}
          <div className="flex flex-col gap-4">
            <GlassCard className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-lg bg-fuchsia-500/15 text-fuchsia-300">
                  <ShieldCheck className="size-4" />
                </span>
                <span className="font-black">معلومات الحساب</span>
              </div>
              <div className="h-px bg-white/5" />

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5 text-zinc-400">
                      <Mail className="size-3.5" />
                    </span>
                    <span className="text-sm text-zinc-400">البريد الإلكتروني</span>
                  </div>
                  <span className="truncate font-feature-latin text-xs font-bold text-zinc-200">
                    {authUser?.email || "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5 text-zinc-400">
                      <ShieldCheck className="size-3.5" />
                    </span>
                    <span className="text-sm text-zinc-400">نوع الحساب</span>
                  </div>
                  <Badge variant="outline" className="bg-violet-500/10 text-violet-200">
                    {authUser ? "مشترك" : "زائر"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5 text-zinc-400">
                      <CalendarDays className="size-3.5" />
                    </span>
                    <span className="text-sm text-zinc-400">تاريخ الإنشاء</span>
                  </div>
                  <span className="font-feature-latin text-xs text-zinc-500">
                    {state.user.createdAt.slice(0, 10)}
                  </span>
                </div>
              </div>
            </GlassCard>

            <PasswordSetupCard />
            <DeviceSessionsCard onSignOutClick={() => setConfirmSignout(true)} />
          </div>

          {/* Column 2: Notifications & Smart Digest */}
          <div className="flex flex-col gap-4">
            <GlassCard className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-lg bg-violet-500/15 text-violet-300">
                  <Bell className="size-4" />
                </span>
                <span className="font-black">تفضيلات الإشعارات</span>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5 text-zinc-400">
                    <Bell className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-zinc-200">الإشعارات</div>
                    <div className="text-xs text-zinc-500">تنبيهات الإنجازات والنشر والمراجعات</div>
                  </div>
                </div>
                <Switch
                  checked={state.settings?.enableNotifications ?? true}
                  onCheckedChange={(v) => actions.setSettings({ enableNotifications: !!v })}
                />
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5 text-zinc-400">
                    <Sparkles className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-zinc-200">تنبيهات ذكية</div>
                    <div className="text-xs text-zinc-500">مقترحات تشجيعية تعتمد على سياق دماغك</div>
                  </div>
                </div>
                <Switch
                  checked={state.settings?.enableSmartNudges ?? true}
                  onCheckedChange={(v) => actions.setSettings({ enableSmartNudges: !!v })}
                />
              </div>
              <DeviceNotificationSettings />
              <div className="h-px bg-white/5" />
              <DigestSettings />
            </GlassCard>
          </div>
        </motion.div>
      )}

      {/* Features & Navigation Tab */}
      {tab === "features" && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-6"
        >
          <GlassCard className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-lg bg-sky-500/15 text-sky-300">
                  <LayoutDashboard className="size-4" />
                </span>
                <div>
                  <div className="font-black text-white">ترتيب الأقسام وتخصيص القائمة الجانبية</div>
                  <div className="text-[0.68rem] text-zinc-400">
                    رتب الأقسام بالأسهم (↑ ↓) لتناسب روتينك، أو عطل أي قسم لا تحتاجه حالياً للتركيز وتقليل التشتت.
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetSectionOrder}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-bold text-zinc-300 hover:text-white transition cursor-pointer self-start sm:self-auto shrink-0"
              >
                <RotateCcw className="size-3 text-sky-400" />
                <span>استعادة الترتيب الافتراضي</span>
              </button>
            </div>

            <div className="h-px bg-white/5" />

            {/* Groups */}
            <div className="flex flex-col gap-6">
              {[
                {
                  group: "نظرة عامة",
                  color: "text-sky-300",
                  badge: "bg-sky-500/15 border-sky-500/30 text-sky-300",
                  items: [
                    { id: "app", href: "/app", name: "المركز", desc: "لوحة التحكم الرئيسية والمؤشرات", icon: LayoutDashboard },
                    { id: "compass", href: "/compass", name: "البوصلة", desc: "خطة تركيزك وتوجيهك عند التشتت", icon: Compass },
                  ],
                },
                {
                  group: "الشغف والرسالة",
                  color: "text-amber-300",
                  badge: "bg-amber-500/15 border-amber-500/30 text-amber-300",
                  items: [
                    { id: "passion", href: "/passion", name: "محرك الشغف", desc: "اكتشاف اهتماماتك ومساراتك", icon: Flame },
                    { id: "experiments", href: "/experiments", name: "المختبر", desc: "تجارب ومشاريع استكشاف الشغف", icon: FlaskConical },
                    { id: "incubator", href: "/incubator", name: "الحضانة", desc: "تنمية أفكارك ومشروعاتك", icon: Flower2 },
                    { id: "message", href: "/message", name: "الرسالة", desc: "جدار الأدلة وبناء الرسالة", icon: Wand2 },
                  ],
                },
                {
                  group: "النمو",
                  color: "text-violet-300",
                  badge: "bg-violet-500/15 border-violet-500/30 text-violet-300",
                  items: [
                    { id: "persona", href: "/persona", name: "التطور", desc: "نسختك الحالية والمستهدفة وعادات البيرسونا", icon: Sparkles },
                    { id: "problems", href: "/problems", name: "بنك المشاكل", desc: "حل المشكلات والتحديات الحقيقية", icon: Puzzle },
                    { id: "goals", href: "/goals", name: "الأهداف", desc: "أهدافك الاستراتيجية وتتبعها", icon: Target },
                    { id: "priorities", href: "/priorities", name: "أولوياتي", desc: "ترتيب أولويات وإيقاع اليوم والأسبوع", icon: ListTodo },
                    { id: "skills", href: "/skills", name: "المهارات", desc: "تطور مهاراتك وشجرة الكفاءات", icon: TrendingUp },
                    { id: "planner", href: "/planner", name: "مخطط الدراسة", desc: "الكورسات والدروس والتقويم الدراسي", icon: CalendarDays },
                    { id: "schedule", href: "/schedule", name: "الجدول الأسبوعي", desc: "تخطيط البلوكات الزمنية وميزان الطاقة", icon: CalendarClock },
                    { id: "wheel", href: "/wheel", name: "عجلة الحياة", desc: "توازن وتقييم أبعاد حياتك", icon: CircleDot },
                    { id: "values", href: "/values", name: "لوحة القيم", desc: "مبادئك وقيمك الحاكمة", icon: Gem },
                    { id: "journal", href: "/journal", name: "اليوميات", desc: "تأملاتك وتدوينك اليومي", icon: BookText },
                    { id: "review", href: "/review", name: "المراجعة الأسبوعية", desc: "تصفية ذهنك وتقييم أسبوعك", icon: Radar },
                    { id: "streak", href: "/streak", name: "الاستمرارية والشعلة", desc: "شعلة العادات وسجل الإنجاز والـ XP", icon: Flame },
                  ],
                },
                {
                  group: "الإصدار",
                  color: "text-emerald-300",
                  badge: "bg-emerald-500/15 border-emerald-500/30 text-emerald-300",
                  items: [
                    { id: "library", href: "/library", name: "المكتبة", desc: "محتواك ومصادرك المعرفية", icon: BookOpen },
                    { id: "studio", href: "/studio", name: "الاستوديو", desc: "صناعة المحتوى وهوية البراند", icon: Clapperboard },
                    { id: "books", href: "/books", name: "الكتب", desc: "قائمة الكتب ومعدل القراءة", icon: BookMarked },
                  ],
                },
              ].map((g) => {
                const orderedHrefs = customNavOrder[g.group] || g.items.map((i) => i.href);
                const sortedItems = [...g.items].sort((a, b) => {
                  const idxA = orderedHrefs.indexOf(a.href);
                  const idxB = orderedHrefs.indexOf(b.href);
                  if (idxA === -1 && idxB === -1) return 0;
                  if (idxA === -1) return 1;
                  if (idxB === -1) return -1;
                  return idxA - idxB;
                });

                return (
                  <div key={g.group} className="flex flex-col gap-2.5">
                    <div className="flex items-center gap-2">
                      <span className={cn("text-xs font-black px-2 py-0.5 rounded-full border", g.badge)}>
                        {g.group}
                      </span>
                      <span className="text-[0.62rem] text-zinc-500">({sortedItems.length} أقسام)</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {sortedItems.map((sec, idx) => {
                        const isApp = sec.id === "app";
                        const isEnabled = isApp || state.settings?.sections?.[sec.id] !== false;
                        const canMoveUp = idx > 0;
                        const canMoveDown = idx < sortedItems.length - 1;

                        return (
                          <div
                            key={sec.id}
                            className={cn(
                              "flex items-center justify-between gap-2.5 rounded-xl border p-2.5 transition",
                              isEnabled
                                ? "border-white/10 bg-white/[0.02] hover:bg-white/[0.04]"
                                : "border-white/5 bg-black/40 opacity-60"
                            )}
                          >
                            {/* Reorder Buttons (Up & Down) */}
                            <div className="flex flex-col gap-0.5 shrink-0">
                              <button
                                type="button"
                                disabled={!canMoveUp}
                                onClick={() => handleMoveSection(g.group, sec.href, "up", orderedHrefs)}
                                className={cn(
                                  "size-5 rounded flex items-center justify-center transition",
                                  canMoveUp
                                    ? "text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                                    : "text-zinc-700 cursor-not-allowed opacity-30"
                                )}
                                title="تحريك لأعلى"
                              >
                                <ArrowUp className="size-3" />
                              </button>
                              <button
                                type="button"
                                disabled={!canMoveDown}
                                onClick={() => handleMoveSection(g.group, sec.href, "down", orderedHrefs)}
                                className={cn(
                                  "size-5 rounded flex items-center justify-center transition",
                                  canMoveDown
                                    ? "text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                                    : "text-zinc-700 cursor-not-allowed opacity-30"
                                )}
                                title="تحريك لأسفل"
                              >
                                <ArrowDown className="size-3" />
                              </button>
                            </div>

                            <div className="flex min-w-0 items-center gap-2.5 flex-1">
                              <span
                                className={cn(
                                  "grid size-8 shrink-0 place-items-center rounded-lg transition",
                                  isEnabled ? "bg-white/5 text-sky-300 border border-white/10" : "bg-white/[0.02] text-zinc-600"
                                )}
                              >
                                <sec.icon className="size-4" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className={cn("text-xs font-bold truncate", isEnabled ? "text-zinc-100" : "text-zinc-500")}>
                                    {sec.name}
                                  </span>
                                  {isApp && (
                                    <span className="text-[0.55rem] text-zinc-500 bg-white/5 px-1 py-0.2 rounded font-mono">
                                      أساسي
                                    </span>
                                  )}
                                </div>
                                <div className="text-[0.62rem] text-zinc-400 truncate">{sec.desc}</div>
                              </div>
                            </div>

                            <div className="shrink-0">
                              <Switch
                                disabled={isApp}
                                checked={isEnabled}
                                onCheckedChange={(v) => {
                                  const current = state.settings?.sections || {};
                                  actions.setSettings({ sections: { ...current, [sec.id]: !!v } });
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </motion.div>
      )}

      {/* Cloud Sync Tab */}
      {tab === "data" && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-4"
        >
          {/* Cloud Sync Status */}
          <GlassCard className="relative flex flex-col gap-5 overflow-hidden border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.05] via-transparent to-transparent p-6">
            <div className="pointer-events-none absolute -top-12 -start-12 size-48 rounded-full bg-emerald-500/15 blur-3xl" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 shadow-lg shadow-emerald-500/10">
                  <Cloud className="size-6" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-lg text-zinc-100">المزامنة السحابية المباشرة</span>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[0.65rem] px-2 py-0.5",
                        syncStatus === "syncing" || isSyncingManual
                          ? "bg-amber-500/10 border-amber-400/20 text-amber-300"
                          : syncStatus === "error"
                          ? "bg-rose-500/10 border-rose-400/20 text-rose-300"
                          : "bg-emerald-500/10 border-emerald-400/20 text-emerald-300"
                      )}
                    >
                      {syncStatus === "syncing" || isSyncingManual ? (
                        <>
                          <Loader2 className="size-3 me-1 animate-spin" />
                          جاري المزامنة...
                        </>
                      ) : syncStatus === "error" ? (
                        "غير متصل بالسحابة"
                      ) : (
                        <>
                          <CheckCircle2 className="size-3 me-1" />
                          متصل بالسحابة · نشط
                        </>
                      )}
                    </Badge>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">
                    {authUser
                      ? `مرتبط بحسابك: ${authUser.email}`
                      : "سجّل الدخول بحسابك لتفعيل المزامنة السحابية الفورية عبر أجهزتك"}
                  </p>
                </div>
              </div>

              {authUser && (
                <Button
                  variant="outline"
                  disabled={isSyncingManual || syncStatus === "syncing"}
                  onClick={handleManualSync}
                  className="gap-2 border-emerald-500/30 hover:bg-emerald-500/10 text-emerald-300 text-xs shrink-0"
                >
                  <RefreshCw className={cn("size-3.5", (isSyncingManual || syncStatus === "syncing") && "animate-spin")} />
                  مزامنة الآن
                </Button>
              )}
            </div>

            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4 text-xs leading-relaxed text-zinc-300 space-y-2">
              <p>
                ⚡ <strong>نظام سحابي تلقائي بالكامل:</strong> كل إضافة أو تعديل في المشاكل، المهارات، الأهداف، الكتب، أو تجارب المعمل يتم حفظه ومزامنته فوراً في قاعدة بيانات السحابة (Supabase).
              </p>
              <p className="text-zinc-400">
                📱💻 <strong>مزامنة فورية بين كل أجهزتك:</strong> بياناتك متاحة على الفور سواء فتحت من متصفح الكمبيوتر أو تطبيق الهاتف (PWA) بدون أي حاجة لحفظ محلي أو تصدير واستيراد ملفات.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {[
                { label: "مشاكل مسجلة", value: String(state.problems.length) },
                { label: "مهارات", value: String(state.skills.length) },
                { label: "أهداف", value: String(state.goals.length) },
                { label: "كتب ومصادر", value: String((state.books || []).length) },
                { label: "تجارب معمل", value: String(state.experiments.length) },
              ].map((f) => (
                <span
                  key={f.label}
                  className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[0.65rem] font-bold text-zinc-300"
                >
                  <span className="font-feature-latin text-emerald-300 font-black">{f.value}</span>
                  <span className="text-zinc-400">{f.label}</span>
                </span>
              ))}
            </div>
          </GlassCard>

          {/* Danger Zone */}
          <GlassCard
            className={cn(
              "flex flex-col gap-4 transition-colors",
              showDangerZone && "border-rose-500/30 bg-rose-500/[0.03]"
            )}
          >
            <button
              onClick={() => setShowDangerZone((v) => !v)}
              className="flex items-center justify-between gap-2 text-rose-400 hover:text-rose-300"
            >
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-lg bg-rose-500/15 text-rose-400">
                  <Trash2 className="size-4" />
                </span>
                <span className="font-black">منطقة الخطر</span>
              </div>
              <ChevronDown
                className={cn("size-4 transition-transform", showDangerZone && "rotate-180")}
              />
            </button>

            {showDangerZone && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="flex flex-col gap-3"
              >
                <div className="flex items-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs leading-relaxed text-rose-300">
                  <AlertTriangle className="size-4 shrink-0" />
                  حذف كل البيانات لا يمكن التراجع عنه — سيتم مسح بياناتك من جهازك ومن السحابة.
                </div>
                <Button
                  variant="destructive"
                  className="w-fit gap-2"
                  onClick={() => setConfirmClear(true)}
                >
                  <Trash2 className="size-4" />
                  مسح كل البيانات
                </Button>
              </motion.div>
            )}
          </GlassCard>
        </motion.div>
      )}

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title="مسح كل البيانات؟"
        description="ده مش هيتراجع — كل اهتماماتك ومهاراتك وملاحظاتك هتتمسح من جهازك ومن السحابة."
        confirmLabel="امسح كل حاجة"
        tone="destructive"
        onConfirm={clearAllData}
      />

        </div>
      </div>

      <ConfirmDialog
        open={confirmSignout}
        onOpenChange={setConfirmSignout}
        title="تسجيل الخروج؟"
        description="بياناتك محفوظة سحابياً — مش هتضيع. هتعود تاني بنفس الحساب."
        confirmLabel="خروج"
        tone="destructive"
        onConfirm={async () => {
          await signOut(); toast("نشوفك تاني قريب 💜"); window.location.href = "/";
        }}
      />
    </div>
  );
}