"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FlaskConical,
  Plus,
  Flame,
  Clock,
  ArrowUpRight,
  MoonStar,
  Bird,
  Sparkles,
  FileText,
  Check,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { Experiment, CheckpointEval } from "@/lib/types";
import {
  experimentStats,
  promoteScore,
  recommendVerdict,
  nextCheckpoint,
  labPulse,
} from "@/lib/derive";
import {
  GlassCard,
  PageHeader,
  SectionLabel,
  GradientButton,
  ProgressRing,
  celebrate,
  fmtDate,
} from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MAX_ACTIVE_EXPERIMENTS } from "@/lib/db";

const ENERGY_TITLES = ["تقريبًا مفيش", "همم", "متوسط", "كويس", "آخر حاجة"];

export default function ExperimentsPage() {
  const { state, actions } = useBrain();
  const [newOpen, setNewOpen] = useState(false);
  const [gateId, setGateId] = useState<string | null>(null);
  const [verdictId, setVerdictId] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [todayLogged, setTodayLogged] = useState<Record<string, { minutes: number; energy: number }>>({});

  const active = useMemo(() => state.experiments.filter((e) => !e.verdict), [state.experiments]);
  const decided = useMemo(() => state.experiments.filter((e) => e.verdict), [state.experiments]);
  const lPulse = useMemo(() => labPulse(state), [state]);

  const gateExp = state.experiments.find((e) => e.id === gateId) ?? null;
  const verdictExp = state.experiments.find((e) => e.id === verdictId) ?? null;
  const reportExp = state.experiments.find((e) => e.id === reportId) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<FlaskConical className="size-6" />}
        title="مختبر الشغف (Passion Lab)"
        subtitle="قبل ما تحكم على شغف — جرّبه فعليًا 30 يوم ببوابات يوم 10 و20 و30. القرار يبقى بيانات، مش مزاج."
        actions={
          <GradientButton
            onClick={() => setNewOpen(true)}
            disabled={active.length >= MAX_ACTIVE_EXPERIMENTS}
            className="gap-1.5"
          >
            <Plus className="size-4" />
            تجربة جديدة
          </GradientButton>
        }
      />

      {active.length >= MAX_ACTIVE_EXPERIMENTS && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-400/25 bg-amber-500/[0.06] p-4">
          <MoonStar className="mt-0.5 size-5 shrink-0 text-amber-300" />
          <div>
            <div className="text-sm font-bold text-amber-200">المختبر وصل طاقته القصوى — 3 تجارب شغالة</div>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              سجّل بوابات أي تجربة وصلت ليومها، أو ارفع تقرير اللي خلصت — عشان تفتح مكان لتجربة جديدة.
            </p>
          </div>
        </div>
      )}

      {active.length === 0 && decided.length === 0 ? (
        <GlassCard className="flex flex-col items-center gap-3 py-12 text-center">
          <FlaskConical className="size-10 text-zinc-600" />
          <div>
            <div className="font-bold">المختبر فاضي — غرس أول تجربة</div>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-zinc-400">
              اختار شغف مش عارف تحسم فيه، وحدد فرضية: لو جربته 30 يوم التزامًا مكثف، مشاعرك الإجبارية (والطاقة)
              هتقول «يلا لأ» أو «أيوة برضه».
            </p>
          </div>
          <GradientButton onClick={() => setNewOpen(true)} className="gap-1.5">
            <Plus className="size-4" />
            ابدأ تجربة
          </GradientButton>
        </GlassCard>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {active.map((exp) => (
              <ExperimentCard
                key={exp.id}
                exp={exp}
                todayLog={todayLogged[exp.id]}
                onLog={(log) => {
                  actions.logExperiment(exp.id, log);
                  setTodayLogged((prev) => ({ ...prev, [exp.id]: log }));
                }}
                onGate={() => setGateId(exp.id)}
                onVerdict={() => setVerdictId(exp.id)}
                onReport={() => setReportId(exp.id)}
              />
            ))}
          </div>

          {decided.length > 0 && (
            <GlassCard>
              <SectionLabel>
                <FlaskConical className="size-4 text-violet-300" />
                سجل التجارب المقفلة
              </SectionLabel>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-300">
                  <span className="font-feature-latin font-bold tabular-nums">{lPulse.promoted}</span> اترفّعت
                </Badge>
                <Badge variant="outline" className="bg-amber-500/10 text-amber-300">
                  <span className="font-feature-latin font-bold tabular-nums">{lPulse.parked}</span> اتحضّنت
                </Badge>
                <Badge variant="outline" className="bg-rose-500/10 text-rose-300">
                  <span className="font-feature-latin font-bold tabular-nums">{lPulse.released}</span> اتسابت
                </Badge>
                <Badge variant="outline" className="bg-fuchsia-500/10 text-fuchsia-300">
                  نسبة الترقية{" "}
                  <span className="font-feature-latin font-bold tabular-nums">{lPulse.promoteRate}%</span>
                </Badge>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {decided.map((exp) => {
                  const score = promoteScore(exp);
                  const v = exp.verdict!;
                  return (
                    <button
                      key={exp.id}
                      onClick={() => setReportId(exp.id)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 text-right transition hover:border-violet-400/30 hover:bg-white/[0.05]"
                    >
                      <div className="flex items-center gap-2">
                        <span className={cn("size-2.5 shrink-0 rounded-full", v === "promote" ? "bg-emerald-400" : v === "park" ? "bg-amber-400" : "bg-rose-400")} />
                        <span className="text-sm font-bold">{exp.interestName}</span>
                        <span className="text-[0.62rem] text-zinc-500">({fmtDate(exp.decidedAt!)})</span>
                      </div>
                      <span className="flex items-center gap-1 text-[0.65rem] font-bold text-zinc-400">
                        <span className="font-feature-latin tabular-nums">{score}</span>/100
                      </span>
                    </button>
                  );
                })}
              </div>
            </GlassCard>
          )}
        </>
      )}

      <NewExperimentDialog
        open={newOpen}
        onOpenChange={setNewOpen}
        onCreated={(id) => setTodayLogged((prev) => ({ ...prev, [id]: { minutes: 0, energy: 0 } }))}
      />

      <CheckpointDialog exp={gateExp} onOpenChange={(o) => !o && setGateId(null)} />
      <VerdictDialog exp={verdictExp} onOpenChange={(o) => !o && setVerdictId(null)} />
      <ReportDialog exp={reportExp} onOpenChange={(o) => !o && setReportId(null)} />
    </div>
  );
}

function ExperimentCard({
  exp,
  todayLog,
  onLog,
  onGate,
  onVerdict,
  onReport,
}: {
  exp: Experiment;
  todayLog?: { minutes: number; energy: number };
  onLog: (log: { minutes: number; energy: number; note?: string }) => void;
  onGate: () => void;
  onVerdict: () => void;
  onReport: () => void;
}) {
  const stats = experimentStats(exp);
  const gate = nextCheckpoint(exp);
  const c30Done = !!exp.checkpoints.day30;
  const verdictReady = c30Done && !exp.verdict && stats.daysActive >= exp.durationDays;
  const cool = stats.avgEnergy < 3 && exp.dailyLogs.length >= 3;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "glass rounded-2xl p-5 transition",
        verdictReady && "border-fuchsia-400/40",
        gate && "border-amber-400/40",
        cool && !gate && "border-cyan-400/20"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-base font-extrabold">{exp.interestName}</span>
            {cool && (
              <Badge variant="outline" className="bg-cyan-500/10 text-cyan-300">
                إيقاع بارد — شوف البوابة
              </Badge>
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-[0.72rem] leading-relaxed text-zinc-400">
            {exp.hypothesis}
          </p>
          <p className="mt-2 text-[0.62rem] text-zinc-600">بدأت {fmtDate(exp.startDate)}</p>
        </div>
        <ProgressRing value={stats.progressPct} size={72} strokeWidth={7} color={verdictReady ? "#d946ef" : gate ? "#f59e0b" : "#8b5cf6"} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-[0.7rem] font-bold">
        <span className="flex items-center gap-1 text-violet-300">
          <Clock className="size-3.5" />
          <span className="font-feature-latin tabular-nums">{stats.totalMinutes}</span> دقيقة
        </span>
        <span className="flex items-center gap-1 text-fuchsia-300">
          <ArrowUpRight className="size-3.5" />
          طاقة <span className="font-feature-latin tabular-nums">{stats.avgEnergy.toFixed(1)}</span>/5
        </span>
        <span className={cn("flex items-center gap-1", stats.streak > 0 ? "text-amber-300" : "text-zinc-600")}>
          <Flame className="size-3.5" />
          <span className="font-feature-latin tabular-nums">{stats.streak}</span> يوم متواصل
        </span>
      </div>

      <div className="mt-3 flex gap-1.5" dir="rtl">
        {([10, 20, 30] as const).map((d) => {
          const done = !!exp.checkpoints[`day${d}`];
          return (
            <span
              key={d}
              className={cn(
                "flex items-center gap-1 rounded-full px-2 py-1 text-[0.62rem] font-bold",
                done
                  ? "bg-emerald-500/10 text-emerald-300"
                  : gate === d
                    ? "animate-pulse bg-amber-500/15 text-amber-200"
                    : "bg-white/[0.04] text-zinc-500"
              )}
            >
              {done ? <Check className="size-3" /> : <span className="size-1.5 rounded-full bg-current" />}
              يوم {d}
            </span>
          );
        })}
      </div>

      {verdictReady ? (
        <GradientButton onClick={onVerdict} className="mt-4 w-full gap-1.5">
          <Sparkles className="size-4" />
          يومك الأخير اتسجل — صفّي الحكاية
        </GradientButton>
      ) : gate ? (
        <Button
          onClick={onGate}
          className="mt-4 w-full gap-1.5 border-amber-400/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
        >
          <Check className="size-4" />
          بوابة يوم {gate} وصلت — سجّل
        </Button>
      ) : (
        <DailyLogger todayLog={todayLog} onLog={onLog} />
      )}

      <div className="mt-3 flex items-center justify-between">
        <button
          onClick={onReport}
          className="flex items-center gap-1 text-[0.65rem] font-bold text-zinc-500 transition hover:text-violet-300"
        >
          <FileText className="size-3.5" />
          تقرير المختبر
        </button>
        <span className="text-[0.6rem] text-zinc-600">
          يوم <span className="font-feature-latin font-bold tabular-nums">{stats.daysActive}</span>/<span className="font-feature-latin tabular-nums">{exp.durationDays}</span>
        </span>
      </div>
    </motion.div>
  );
}

function DailyLogger({
  todayLog,
  onLog,
}: {
  todayLog?: { minutes: number; energy: number };
  onLog: (log: { minutes: number; energy: number; note?: string }) => void;
}) {
  const [minutes, setMinutes] = useState(todayLog?.minutes ?? 0);
  const [energy, setEnergy] = useState(todayLog?.energy ?? 0);
  const [note, setNote] = useState("");
  return (
    <div className="mt-4 space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {[15, 30, 45, 60, 90].map((m) => (
          <button
            key={m}
            onClick={() => setMinutes(m)}
            className={cn(
              "rounded-full border px-3 py-1 text-[0.68rem] font-bold tabular-nums transition",
              minutes === m
                ? "border-violet-400/50 bg-violet-500/15 text-white"
                : "border-white/10 text-zinc-400 hover:border-violet-400/30"
            )}
          >
            {m}′
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((e) => (
          <button
            key={e}
            onClick={() => setEnergy(e)}
            className={cn(
              "rounded-full border px-3 py-1 text-[0.68rem] font-bold transition",
              energy === e
                ? "border-fuchsia-400/50 bg-fuchsia-500/15 text-white"
                : "border-white/10 text-zinc-400 hover:border-fuchsia-400/30"
            )}
          >
            {e} ({ENERGY_TITLES[e - 1]})
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="ملاحظة النهارده (اختياري)"
          className="h-8 text-xs"
        />
        <Button
          size="sm"
          onClick={() => {
            onLog({ minutes: minutes || 30, energy: energy || 3, note: note || undefined });
            setNote("");
          }}
          className="gap-1"
        >
          <Flame className="size-3.5" />
          سجّل
        </Button>
      </div>
    </div>
  );
}

function NewExperimentDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated: (id: string) => void;
}) {
  const { actions } = useBrain();
  const [name, setName] = useState("");
  const [hypothesis, setHypothesis] = useState("");
  const submit = () => {
    const id = actions.startExperiment({
      interestName: name,
      hypothesis,
      durationDays: 30,
    });
    if (id) {
      celebrate("message");
      onCreated(id);
      onOpenChange(false);
      setName("");
      setHypothesis("");
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>غرس تجربة جديدة</DialogTitle>
          <DialogDescription>
            30 يوم، يوم تلتزم فيه فعلًا. مش تجربة «سيبها» — التجربة المكتملة بس اللي لها قرار.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>اسم الشغف اللي مش عارف تحسم فيه</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً: البرمجة التفاعلية" autoFocus />
          </div>
          <div className="space-y-1.5">
            <Label>الفرضية (خلّيها مغرية: لو ثبتت، هتدخل المحرك)</Label>
            <Textarea
              value={hypothesis}
              onChange={(e) => setHypothesis(e.target.value)}
              placeholder="لو جربته 30 يوم التزامًا فعلي... هبقى عارف لو هو ليّا."
              rows={3}
            />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:justify-start">
          <GradientButton onClick={submit} disabled={!name.trim()} className="gap-1.5">
            <Plus className="size-4" />
            ابدأ التجربة
          </GradientButton>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إلغاء
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CheckpointDialog({
  exp,
  onOpenChange,
}: {
  exp: Experiment | null;
  onOpenChange: (o: boolean) => void;
}) {
  const { actions } = useBrain();
  const [stillCurious, setStillCurious] = useState<boolean | null>(null);
  const [toleratedGrind, setToleratedGrind] = useState(3);
  const [learnedFast, setLearnedFast] = useState(3);
  const [seeLink, setSeeLink] = useState<boolean | null>(null);
  const [note, setNote] = useState("");
  if (!exp) return null;
  const gate = nextCheckpoint(exp) ?? 30;
  const done = !!exp.checkpoints[`day${gate}` as keyof typeof exp.checkpoints];
  const submit = () => {
    const evalData: CheckpointEval = {
      stillCurious: stillCurious ?? false,
      toleratedGrind,
      learnedFast,
      seeMessageLink: seeLink ?? false,
      note,
    };
    actions.saveCheckpoint(exp.id, gate, evalData);
    celebrate("streak");
    onOpenChange(false);
    setStillCurious(null);
    setToleratedGrind(3);
    setLearnedFast(3);
    setSeeLink(null);
    setNote("");
  };
  return (
    <Dialog open={!!exp} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>بوابة يوم {gate} — {exp.interestName}</DialogTitle>
          <DialogDescription>
            إجابة صادقة على 4 أسئلة بس. دي اللي هتحدد القرار النهائي يوم 30.
          </DialogDescription>
        </DialogHeader>
        {done ? (
          <p className="text-center text-sm font-bold text-emerald-300">البوابة دي اتسجلت قبل كده ✓</p>
        ) : (
          <div className="space-y-5">
            <div>
              <div className="mb-2 text-sm font-bold">لسه حاسس بفضول حقيقي ليها (مش روتين)؟</div>
              <div className="flex gap-2">
                <button onClick={() => setStillCurious(true)} className={cn("rounded-lg border px-4 py-2 text-sm font-bold transition", stillCurious === true ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200" : "border-white/10 text-zinc-400")}>
                  أيوه، لسه
                </button>
                <button onClick={() => setStillCurious(false)} className={cn("rounded-lg border px-4 py-2 text-sm font-bold transition", stillCurious === false ? "border-rose-400/50 bg-rose-500/15 text-rose-200" : "border-white/10 text-zinc-400")}>
                  لأ، بدأت أمَلّ
                </button>
              </div>
            </div>
            <div>
              <div className="mb-2 flex justify-between text-sm font-bold">
                <span>استحملت «الحفر» — الجزء الممل/الصعب؟</span>
                <span className="tabular-nums text-violet-300">{toleratedGrind}/5</span>
              </div>
              <Slider min={1} max={5} step={1} value={[toleratedGrind]} onValueChange={(v) => setToleratedGrind(Array.isArray(v) ? (v[0] ?? 3) : v)} />
              <p className="mt-1 text-[0.65rem] text-zinc-500">{ENERGY_TITLES[toleratedGrind - 1]}</p>
            </div>
            <div>
              <div className="mb-2 flex justify-between text-sm font-bold">
                <span>بتتعلم فيها بسرعة غير متوقعة؟</span>
                <span className="tabular-nums text-fuchsia-300">{learnedFast}/5</span>
              </div>
              <Slider min={1} max={5} step={1} value={[learnedFast]} onValueChange={(v) => setLearnedFast(Array.isArray(v) ? (v[0] ?? 3) : v)} />
            </div>
            <div>
              <div className="mb-2 text-sm font-bold">بتحس بيها جزء من رسالتك / بتقدم للي بتحبيهم؟</div>
              <div className="flex gap-2">
                <button onClick={() => setSeeLink(true)} className={cn("rounded-lg border px-4 py-2 text-sm font-bold transition", seeLink === true ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200" : "border-white/10 text-zinc-400")}>
                  أيوه، بتخدم رسالتي
                </button>
                <button onClick={() => setSeeLink(false)} className={cn("rounded-lg border px-4 py-2 text-sm font-bold transition", seeLink === false ? "border-rose-400/50 bg-rose-500/15 text-rose-200" : "border-white/10 text-zinc-400")}>
                  لأ، بعيدة عنها
                </button>
              </div>
            </div>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="معلومة عن اليومين اللي فاتوا (اختياري)" rows={2} />
          </div>
        )}
        {!done && (
          <DialogFooter className="gap-2 sm:justify-start">
            <Button
              size="sm"
              onClick={submit}
              disabled={stillCurious === null || seeLink === null}
              className="gap-1.5"
            >
              <Check className="size-4" />
              سجّل البوابة
            </Button>
            <Button size="sm" variant="outline" onClick={() => onOpenChange(false)}>
              بعدين
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

function VerdictDialog({
  exp,
  onOpenChange,
}: {
  exp: Experiment | null;
  onOpenChange: (o: boolean) => void;
}) {
  const { actions } = useBrain();
  const [phase, setPhase] = useState<"pick" | "promote" | "park" | "release">("pick");
  const [skill, setSkill] = useState("");
  const [farewell, setFarewell] = useState("");
  if (!exp) return null;
  const c30 = exp.checkpoints.day30;
  const stats = experimentStats(exp);
  const score = promoteScore(exp);
  const rec = recommendVerdict(exp);
  const parts = [
    { label: "فضول قائم", got: c30?.stillCurious ? 20 : 0, max: 20 },
    { label: "حفر محتمل", got: (c30?.toleratedGrind ?? 0) * 4, max: 20 },
    { label: "تعلم سريع", got: (c30?.learnedFast ?? 0) * 4, max: 20 },
    { label: "رابط رسائلي", got: c30?.seeMessageLink ? 20 : 0, max: 20 },
    { label: "طاقة ≥ 4", got: stats.avgEnergy >= 4 ? 20 : 0, max: 20 },
  ];
  const recMeta = {
    promote: { label: "ترشيح: ادخله المحرك", color: "#34d399", icon: <Sparkles className="size-4" /> },
    park: { label: "ترشيح: حضّنه", color: "#fbbf24", icon: <MoonStar className="size-4" /> },
    release: { label: "ترشيح: سايبه بسلام", color: "#fb7185", icon: <Bird className="size-4" /> },
  }[rec];

  return (
    <Dialog open={!!exp} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>الصفاية والتعميم — {exp.interestName}</DialogTitle>
          <DialogDescription>
            30 يوم اتسجلوا. النتيجة بتاعك مش رأي — هي بيانات. لكن القرار النهائي بتاخده إنت.
          </DialogDescription>
        </DialogHeader>
        <AnimatePresence mode="wait">
          {phase === "pick" ? (
            <motion.div
              key="pick"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-3"
            >
              <div className="flex items-center gap-3">
                <ProgressRing value={score} size={76} strokeWidth={8} color={recMeta.color} />
                <div>
                  <div className="font-extrabold" style={{ color: recMeta.color }}>
                    <span className="font-feature-latin tabular-nums">{score}</span>/100
                  </div>
                  <div className="flex items-center gap-1 text-sm font-bold">{recMeta.icon}{recMeta.label}</div>
                  <p className="mt-1 text-[0.65rem] leading-relaxed text-zinc-500">
                    القرار النهائي ليك مهما كان الترشيح — ده اقتراح من بياناتك.
                  </p>
                </div>
              </div>
              <div className="space-y-1.5">
                {parts.map((p) => (
                  <div key={p.label} className="flex items-center justify-between gap-2 text-[0.68rem]">
                    <span className="w-24 shrink-0 text-zinc-400">{p.label}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                      <div className="h-full rounded-full" style={{ width: `${(p.got / p.max) * 100}%`, backgroundColor: p.got >= p.max ? "#34d399" : p.got > 0 ? "#8b5cf6" : "#3f3f46" }} />
                    </div>
                    <span className="font-feature-latin tabular-nums text-zinc-500">{p.got}/{p.max}</span>
                  </div>
                ))}
              </div>
              <div className="pt-2 text-sm font-bold text-zinc-300">اختار مصيرها:</div>
            </motion.div>
          ) : (
            <motion.div key={phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              {phase === "promote" && (
                <div className="space-y-2">
                  <p className="text-sm leading-relaxed text-zinc-400">
                    هتترفّع لمحرك الشغف وتبدأ كاهتمام حقيقي — المتوسط اللي سجلته هيبقى حماسها الابتدائي،
                    والدقايق اللي عملتها هتتحسب استثمار.
                  </p>
                  <div className="space-y-1.5">
                    <Label>مهارة اتعلمها (اختياري — زايد على سجل مهاراتك)</Label>
                    <Input value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="مثلاً: تفكير تصميمي" />
                  </div>
                </div>
              )}
              {phase === "park" && (
                <p className="text-sm leading-relaxed text-zinc-400">
                  هتتحط في الحضانة بشروط صحوة ودعمها بالبيانات بتاعة التجربة — فتقدر تسترجعها عشان تقعد
                  في المحرك من غير ما تحكم عليها لأ.
                </p>
              )}
              {phase === "release" && (
                <div className="space-y-2">
                  <p className="text-sm leading-relaxed text-zinc-400">
                    سايبه بسلام. التجربة دي عملت شغلها ومطلعتش ميتة — كتب كلمة وداع اختيارية عشان تقفل دايرتها.
                  </p>
                  <Textarea value={farewell} onChange={(e) => setFarewell(e.target.value)} placeholder="كلمة الوداع (اختياري)" rows={2} />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <DialogFooter className="gap-2 sm:justify-start">
          {phase === "pick" ? (
            <>
              <Button
                size="sm"
                onClick={() => {
                  actions.decideExperiment(exp.id, "promote", { skillName: skill });
                  celebrate("solve");
                  onOpenChange(false);
                }}
                className="gap-1.5 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
              >
                <Sparkles className="size-4" />
                ادخله المحرك
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  actions.decideExperiment(exp.id, "park");
                  celebrate("message");
                  onOpenChange(false);
                }}
                className="gap-1.5 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
              >
                <MoonStar className="size-4" />
                حضّنه
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  actions.decideExperiment(exp.id, "release");
                  actions.setExperimentFarewell(exp.id, farewell);
                  celebrate("solve");
                  onOpenChange(false);
                }}
                className="gap-1.5 text-rose-300"
              >
                <Bird className="size-4" />
                سايبه بسلام
              </Button>
            </>
          ) : (
            <>
              <Button
                size="sm"
                onClick={() => {
                  actions.decideExperiment(exp.id, phase, { skillName: skill });
                  if (phase === "release") actions.setExperimentFarewell(exp.id, farewell);
                  celebrate(phase === "promote" ? "solve" : phase === "park" ? "message" : "solve");
                  onOpenChange(false);
                }}
                className="gap-1.5"
              >
                <Check className="size-4" />
                أكد {phase === "promote" ? "الترقية" : phase === "park" ? "الحضانة" : "الإيداع"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setPhase("pick")}>
                رجوع
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReportDialog({
  exp,
  onOpenChange,
}: {
  exp: Experiment | null;
  onOpenChange: (o: boolean) => void;
}) {
  const { actions } = useBrain();
  if (!exp) return null;
  const stats = experimentStats(exp);
  const c30 = exp.checkpoints.day30;
  const reportLines = [
    `فرضية التجربة: ${exp.hypothesis}`,
    `المدة: ${stats.daysActive} يوم · إجمالي ${Math.round(stats.totalMinutes)} دقيقة · متوسط طاقة ${stats.avgEnergy.toFixed(1)}/5`,
    ...([10, 20, 30] as const)
      .map((d) => {
        const c = exp.checkpoints[`day${d}`];
        if (!c) return "";
        return `يوم ${d}: فضول="${c.stillCurious ? "أيوه" : "لأ"}" · حفر=${c.toleratedGrind}/5 · تعلم=${c.learnedFast}/5 · رابط رسائلي="${c.seeMessageLink ? "أيوه" : "لأ"}${c.note ? ` · ${c.note}` : ""}"`;
      })
      .filter(Boolean),
    `القرار: ${exp.verdict === "promote" ? "مترفّعة للمحرك 🚀" : exp.verdict === "park" ? "في الحضانة 🌙" : exp.verdict === "release" ? `اتسابت بسلام${exp.farewellNote ? ` (${exp.farewellNote})` : ""}` : "لسه مكتمل"} · نقاط الترقية ${promoteScore(exp)}/100`,
  ];
  return (
    <Dialog open={!!exp} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تقرير المختبر — {exp.interestName}</DialogTitle>
          <DialogDescription>
            ملخص التجربة اللي تنفع تحتفظ بيها في المكتبة من غير ما تحطها في أيد حد.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5 rounded-xl border border-white/8 bg-white/[0.02] p-3">
          {reportLines.map((l) => (
            <p key={l} className="text-[0.72rem] leading-relaxed text-zinc-300">{l}</p>
          ))}
        </div>
        {exp.verdict && (
          <div className="flex items-center gap-1.5 text-[0.68rem] text-zinc-400">
            <span className="font-feature-latin tabular-nums">{stats.totalMinutes}</span> دقيقة فعلية
            {" · "}طاقة {" "}
            <span className="font-feature-latin tabular-nums">{c30 ? promoteScore(exp) : 0}</span>/100
          </div>
        )}
        <DialogFooter className="gap-2 sm:justify-start">
          {!exp.reportNoteId ? (
            <GradientButton
              size="sm"
              onClick={() => {
                const id = actions.saveLabReport(exp.id);
                if (id) celebrate("message");
              }}
              className="gap-1.5"
            >
              <FileText className="size-4" />
              احفظ التقرير في المكتبة
            </GradientButton>
          ) : (
            <span className="flex items-center gap-1.5 text-sm font-bold text-emerald-300">
              <Check className="size-4" />
              اتسجّل في المكتبة
            </span>
          )}
          <Button size="sm" variant="outline" onClick={() => onOpenChange(false)}>
            إغلاق
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
