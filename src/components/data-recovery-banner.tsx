"use client";

import { useState, useRef } from "react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  RotateCcw,
  Sparkles,
  Database,
  Download,
  Upload,
  AlertTriangle,
  CheckCircle2,
  X,
  FileQuestion,
  HelpCircle,
  Smartphone,
  ExternalLink,
  Cloud,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { GlassCard, celebrate } from "@/components/ui-extras";
import { StorageSnapshot, migrate, countBrainItems } from "@/lib/db";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export function DataRecoveryBanner() {
  const { state, recoverData, getSnapshots } = useBrain();
  const [dismissed, setDismissed] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [recovering, setRecovering] = useState(false);

  // Show banner only if the user has 0 problems, 0 skills, and 0 goals
  const hasNoData =
    (state.problems?.length ?? 0) === 0 &&
    (state.skills?.length ?? 0) === 0 &&
    (state.goals?.length ?? 0) === 0;

  if (!hasNoData || dismissed) return null;

  const handleQuickRecover = () => {
    setRecovering(true);
    try {
      const res = recoverData();
      if (res.success) {
        toast.success(res.message);
        celebrate("solve");
      } else {
        toast.error(res.message);
        // Open the dialog to let the user see details or import a file
        setDialogOpen(true);
      }
    } catch (err) {
      toast.error("حدث خطأ أثناء محاولة الاسترداد");
    } finally {
      setRecovering(false);
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="mb-6 overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-violet-500/10 to-fuchsia-500/10 p-4 shadow-lg backdrop-blur-md"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/20 text-amber-300">
              <AlertTriangle className="size-5" />
            </span>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-black text-zinc-100 text-sm sm:text-base">
                  بياناتك مش ظاهرة بعد تسجيل الدخول؟
                </span>
                <Badge
                  variant="outline"
                  className="bg-amber-500/15 border-amber-400/30 text-amber-300 text-[0.65rem]"
                >
                  استرداد تلقائي
                </Badge>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed max-w-2xl">
                لو كنت مسجل بيانات قبل كده في المتصفح أو تطبيق الـ PWA واختفت بعد تسجيل الدخول بحساب Google، تقدر ترجع كل بياناتك ونسخك فوراً بضغطة واحدة.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <Button
              size="sm"
              onClick={handleQuickRecover}
              disabled={recovering}
              className="bg-gradient-to-r from-amber-500 to-violet-600 text-white font-bold hover:brightness-110 shadow-md gap-1.5 text-xs h-9"
            >
              <RotateCcw className={cn("size-3.5", recovering && "animate-spin")} />
              استرداد بياناتي فوراً
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDialogOpen(true)}
              className="border-white/10 hover:bg-white/5 text-xs h-9 gap-1.5"
            >
              <Database className="size-3.5 text-violet-400" />
              فحص النسخ والـ PWA
            </Button>
            <button
              onClick={() => setDismissed(true)}
              title="إخفاء التنبيه"
              className="grid size-8 place-items-center rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-white/5"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      </motion.div>

      <DataRecoveryDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  );
}

export function DataRecoveryDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { state, getSnapshots, restoreFromSnapshot, restoreFromJSON } = useBrain();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [snapshots, setSnapshots] = useState<StorageSnapshot[]>([]);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [cloudChecking, setCloudChecking] = useState(false);
  const [cloudSnapshot, setCloudSnapshot] = useState<{
    problemsCount: number;
    skillsCount: number;
    goalsCount: number;
    problemTitles: string[];
    updatedAt: string;
    state: any;
  } | null>(null);

  // Refresh snapshots when dialog opens
  const handleOpenChange = (v: boolean) => {
    if (v) {
      setSnapshots(getSnapshots());
    }
    onOpenChange(v);
  };

  const checkCloud = async () => {
    if (!user) {
      toast.error("يرجى تسجيل الدخول أولاً لفحص السحابة");
      return;
    }
    setCloudChecking(true);
    try {
      const sb = createClient();
      if (!sb) {
        toast.error("خدمة السحابة غير مهيأة");
        return;
      }
      const { data, error } = await sb
        .from("user_states")
        .select("state_json, updated_at")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        toast.error("تعذر جلب النسخة السحابية");
      } else if (data && data.state_json) {
        const parsed = migrate(data.state_json);
        const pCount = parsed.problems?.length ?? 0;
        const sCount = parsed.skills?.length ?? 0;
        const gCount = parsed.goals?.length ?? 0;
        setCloudSnapshot({
          problemsCount: pCount,
          skillsCount: sCount,
          goalsCount: gCount,
          problemTitles: (parsed.problems ?? []).map((p) => p.title),
          updatedAt: data.updated_at,
          state: parsed,
        });
        toast.success(`تم العثور على نسخة سحابية (${pCount} مشكلة و ${sCount} مهارة)`);
      } else {
        toast.info("لا توجد نسخة سحابية محفوظة مسبقاً لهذا الحساب");
      }
    } catch {
      toast.error("حدث خطأ أثناء فحص السحابة");
    } finally {
      setCloudChecking(false);
    }
  };

  const handleRestore = (s: StorageSnapshot) => {
    const ok = restoreFromSnapshot(s);
    if (ok) {
      toast.success(`تم استرجاع النسخة بنجاح (${s.totalItems} عنصر)! 🎉`);
      celebrate("solve");
      onOpenChange(false);
    } else {
      toast.error("فشل استرجاع النسخة");
    }
  };

  const handleRestoreCloud = () => {
    if (!cloudSnapshot) return;
    const ok = restoreFromSnapshot({
      key: "supabase-cloud",
      score: countBrainItems(cloudSnapshot.state),
      problemsCount: cloudSnapshot.problemsCount,
      skillsCount: cloudSnapshot.skillsCount,
      goalsCount: cloudSnapshot.goalsCount,
      interestsCount: cloudSnapshot.state.interests?.length ?? 0,
      notesCount: cloudSnapshot.state.notes?.length ?? 0,
      booksCount: cloudSnapshot.state.books?.length ?? 0,
      totalItems:
        cloudSnapshot.problemsCount +
        cloudSnapshot.skillsCount +
        cloudSnapshot.goalsCount,
      problemTitles: cloudSnapshot.problemTitles,
      skillNames: (cloudSnapshot.state.skills ?? []).map((s: any) => s.name),
      goalTitles: (cloudSnapshot.state.goals ?? []).map((g: any) => g.title),
      state: cloudSnapshot.state,
      sizeKb: 10,
    });
    if (ok) {
      toast.success("تم استرجاع النسخة السحابية بنجاح! 🎉");
      celebrate("solve");
      onOpenChange(false);
    } else {
      toast.error("فشل استرجاع النسخة السحابية");
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const ok = restoreFromJSON(content);
        if (ok) {
          toast.success("تم استيراد واسترجاع بياناتك بنجاح من الملف! 🎉");
          celebrate("solve");
          onOpenChange(false);
        } else {
          toast.error("ملف غير صالح أو تالف");
        }
      }
    };
    reader.readAsText(file);
  };

  const meaningfulSnapshots = snapshots.filter((s) => s.totalItems > 0);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl bg-[#0d0d12]/95 border-white/10 backdrop-blur-2xl text-zinc-100 max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-violet-500/15 text-violet-300">
              <Database className="size-5" />
            </span>
            <div>
              <DialogTitle className="text-lg font-black text-white">
                مركز استرداد وفحص البيانات
              </DialogTitle>
              <DialogDescription className="text-xs text-zinc-400">
                فحص نسخ التخزين المحلي، استرجاع البيانات المفقودة، أو الاستيراد من PWA والمتصفحات الأخرى.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Section 1: Detected Local Snapshots */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-400" />
                النسخ المكتشفة في هذا المتصفح ({meaningfulSnapshots.length})
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={checkCloud}
                  disabled={cloudChecking}
                  className="text-[0.7rem] border-white/10 text-cyan-300 hover:text-white h-7 gap-1"
                >
                  <Cloud className={cn("size-3", cloudChecking && "animate-spin")} />
                  فحص السحابة
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSnapshots(getSnapshots())}
                  className="text-[0.7rem] text-zinc-400 hover:text-white h-7 gap-1"
                >
                  <RotateCcw className="size-3" />
                  إعادة الفحص
                </Button>
              </div>
            </div>

            {/* Cloud Snapshot if found */}
            {cloudSnapshot && (
              <div className="p-3.5 rounded-xl border border-cyan-500/30 bg-cyan-500/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Cloud className="size-4 text-cyan-400" />
                    <span className="font-bold text-xs text-cyan-200">النسخة السحابية المربوطة بحسابك (Supabase)</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className="bg-cyan-500/10 border-cyan-500/20 text-cyan-300 text-[0.65rem]">
                      {cloudSnapshot.problemsCount} مشكلة
                    </Badge>
                    <Badge variant="outline" className="bg-fuchsia-500/10 border-fuchsia-500/20 text-fuchsia-300 text-[0.65rem]">
                      {cloudSnapshot.skillsCount} مهارة
                    </Badge>
                    <Badge variant="outline" className="bg-amber-500/10 border-amber-500/20 text-amber-300 text-[0.65rem]">
                      {cloudSnapshot.goalsCount} هدف
                    </Badge>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={handleRestoreCloud}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs h-8 gap-1.5 font-bold shrink-0"
                >
                  <Download className="size-3.5" />
                  استعادة النسخة السحابية
                </Button>
              </div>
            )}

            {meaningfulSnapshots.length > 0 ? (
              <div className="space-y-2.5">
                {meaningfulSnapshots.map((snap) => {
                  const isExpanded = expandedKey === snap.key;
                  return (
                    <div
                      key={snap.key}
                      className="flex flex-col gap-2 p-3.5 rounded-xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-zinc-200">
                              {snap.key === "brainos.db.v1"
                                ? "النسخة المحلية الافتراضية (قبل التسجيل)"
                                : snap.key === "brainos.db.safety_backup"
                                ? "النسخة الاحتياطية الوقائية"
                                : snap.key.startsWith("session:")
                                ? `جلسة مؤقتة (${snap.key})`
                                : snap.key}
                            </span>
                            <span className="text-[0.65rem] text-zinc-500">({snap.sizeKb} KB)</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {snap.problemsCount > 0 && (
                              <Badge variant="outline" className="bg-emerald-500/10 border-emerald-500/20 text-emerald-300 text-[0.65rem]">
                                {snap.problemsCount} مشكلة
                              </Badge>
                            )}
                            {snap.skillsCount > 0 && (
                              <Badge variant="outline" className="bg-cyan-500/10 border-cyan-500/20 text-cyan-300 text-[0.65rem]">
                                {snap.skillsCount} مهارة
                              </Badge>
                            )}
                            {snap.goalsCount > 0 && (
                              <Badge variant="outline" className="bg-fuchsia-500/10 border-fuchsia-500/20 text-fuchsia-300 text-[0.65rem]">
                                {snap.goalsCount} هدف
                              </Badge>
                            )}
                            {snap.interestsCount > 0 && (
                              <Badge variant="outline" className="bg-amber-500/10 border-amber-500/20 text-amber-300 text-[0.65rem]">
                                {snap.interestsCount} اهتمام
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setExpandedKey(isExpanded ? null : snap.key)}
                            className="text-[0.7rem] text-zinc-400 hover:text-zinc-200 h-8 gap-1 px-2"
                          >
                            معاينة
                            {isExpanded ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleRestore(snap)}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs h-8 gap-1.5 font-bold"
                          >
                            <RotateCcw className="size-3.5" />
                            استعادة هذه النسخة
                          </Button>
                        </div>
                      </div>

                      {/* Expandable item preview */}
                      {isExpanded && (
                        <div className="mt-2 pt-2 border-t border-white/5 text-xs space-y-1.5 bg-black/20 p-2.5 rounded-lg">
                          {snap.problemTitles.length > 0 && (
                            <div>
                              <span className="font-bold text-emerald-400 text-[0.7rem]">عناوين المشاكل في هذه النسخة:</span>
                              <ul className="list-disc list-inside text-zinc-300 text-[0.7rem] mt-0.5 space-y-0.5">
                                {snap.problemTitles.map((t, idx) => (
                                  <li key={idx} className="truncate">{t}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {snap.skillNames.length > 0 && (
                            <div className="pt-1">
                              <span className="font-bold text-cyan-400 text-[0.7rem]">المهارات:</span>
                              <div className="flex flex-wrap gap-1 mt-0.5">
                                {snap.skillNames.map((s, idx) => (
                                  <span key={idx} className="px-1.5 py-0.5 rounded bg-white/5 text-[0.65rem] text-zinc-300">
                                    {s}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-white/5 bg-white/[0.01] text-center space-y-2">
                <FileQuestion className="size-8 mx-auto text-zinc-600" />
                <p className="text-xs text-zinc-400">
                  لم يتم العثور على أي نسخ بيانات سابقة تحتوي على مشاكل أو مهارات في هذا المتصفح تحديداً.
                </p>
              </div>
            )}
          </div>

          {/* Section 2: Important guidance for PWA vs Browser */}
          <div className="p-4 rounded-xl border border-amber-500/25 bg-amber-500/[0.04] space-y-2.5">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-bold">
              <Smartphone className="size-4 shrink-0" />
              أين باقي المشاكل الـ 12 والأهداف والمهارات؟
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              إذا كانت النسخ المعروضة هنا تحتوي على 3 مشاكل فقط، فهذا يعني أن هذه النسخ تم حفظها في <strong>هذا المتصفح</strong> في مرحلة سابقة، بينما الـ 12 مشكلة تم تسجيلهم في:
            </p>
            <ul className="text-xs text-zinc-400 space-y-1.5 list-disc list-inside pr-1">
              <li>
                <strong className="text-zinc-200">تطبيق الـ PWA المثبت على الشاشة:</strong> افتح أيقونة التطبيق من شاشة الهاتف أو الكمبيوتر، وستجد شريط الاسترداد هناك يحتوي على نسختك الكاملة.
              </li>
              <li>
                <strong className="text-zinc-200">متصفح آخر أو جهاز آخر:</strong> متصفح الهاتف (Safari/Chrome) معزول تماماً عن متصفح الكمبيوتر.
              </li>
            </ul>
            <div className="pt-1 text-xs text-amber-200/90 font-medium bg-amber-500/10 p-2.5 rounded-lg border border-amber-500/20">
              💡 <strong>كيف تنقل الـ 12 مشكلة إلى هنا في ثانية؟</strong>
              <br />
              افتح التطبيق من الجهاز أو الـ PWA الذي يحتوي على مشاكلك، واذهب إلى <strong>البروفايل &gt; البيانات &gt; تصدير ملف JSON</strong>، ثم ارجع هنا واضغط بالأسفل على <strong>«اختيار ملف JSON»</strong> وسيتم نقل كل الـ 12 مشكلة فوراً!
            </div>
          </div>

          {/* Section 3: Import from JSON */}
          <div className="pt-2 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="space-y-0.5 text-center sm:text-start">
              <span className="text-xs font-bold text-zinc-200">استيراد نسخة احتياطية من ملف</span>
              <p className="text-[0.7rem] text-zinc-500">
                لو عندك ملف JSON تم تصديره سابقاً من التطبيق
              </p>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              accept=".json"
              className="hidden"
              onChange={handleFileUpload}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="border-white/10 hover:bg-white/5 text-xs h-8 gap-1.5 w-full sm:w-auto"
            >
              <Upload className="size-3.5 text-fuchsia-400" />
              اختيار ملف JSON
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
