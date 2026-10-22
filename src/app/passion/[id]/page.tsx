"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronRight, Flame, Plus, Clock, Link2, Trash2, Sparkles, Snowflake } from "lucide-react";
import { useBrain } from "@/components/store";
import { findIntersections, clusterStrength, normalizeAr } from "@/lib/derive";
import {
  GlassCard,
  SectionLabel,
  GradientButton,
  celebrate,
} from "@/components/ui-extras";
import { ConfirmDialog } from "@/components/confirm";
import { ParkDialog } from "@/components/park-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

export default function InterestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { state, actions } = useBrain();

  const interest = state.interests.find((i) => i.id === id);
  const [hours, setHours] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [parkOpen, setParkOpen] = useState(false);
  const [skillName, setSkillName] = useState("");
  const [skillType, setSkillType] = useState<"evergreen" | "technical">("evergreen");
  const [skillLevel, setSkillLevel] = useState(3);
  const [selectedExistingSkillId, setSelectedExistingSkillId] = useState<string>("");

  const clusters = useMemo(() => findIntersections(state), [state]);
  const myClusters = useMemo(
    () => clusters.filter((c) => c.interestIds.includes(id)),
    [clusters, id]
  );

  const manualLinks = state.interests.filter((other) =>
    (interest?.manualLinkedIds ?? []).includes(other.id)
  );

  if (!interest) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <div className="text-3xl">👻</div>
        <p className="text-zinc-400">الاهتمام ده مش موجود.</p>
        <Link href="/passion" className="text-violet-300 hover:underline">
          رجوع لمحرك الشغف
        </Link>
      </div>
    );
  }

  const skills = state.skills.filter((s) => interest.relatedSkillIds.includes(s.id));
  const availableSkills = state.skills.filter((s) => !interest.relatedSkillIds.includes(s.id));
  const linkedProblems = state.problems.filter((p) =>
    interest.relatedProblemIds.includes(p.id)
  );
  const similarInterests = state.interests.filter(
    (other) =>
      other.id !== interest.id && normalizeAr(other.name) === normalizeAr(interest.name)
  );

  const addSkillAndLink = () => {
    if (!skillName.trim()) return;
    const skillId = actions.addSkill({
      name: skillName.trim(),
      type: skillType,
      level: skillLevel,
      proof: [],
    });
    if (skillId) actions.toggleInterestSkill(interest.id, skillId);
    setSkillName("");
    celebrate("message");
  };

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/passion"
        className="flex w-fit items-center gap-1 text-sm text-zinc-400 transition hover:text-violet-300"
      >
        <ChevronRight className="size-4 rtl:-scale-x-100" />
        محرك الشغف
      </Link>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-wrap items-center gap-4">
          <span
            className="size-10 rounded-2xl ring-4 ring-white/5"
            style={{ background: interest.color }}
          />
          <div className="flex-1">
            <h1 className="text-2xl font-black sm:text-3xl">{interest.name}</h1>
            <div className="flex items-center gap-2 text-sm text-zinc-500">
              <Badge variant="outline" className="bg-white/[0.02]">
                {interest.category}
              </Badge>
              <span className="font-feature-latin tabular-nums">
                {interest.timeInvestedHrs} ساعة استثمار
              </span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-amber-300 hover:text-amber-200"
            onClick={() => setParkOpen(true)}
          >
            <Snowflake className="size-4" />
            شيله للحضانة
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-rose-300 hover:text-rose-400"
            onClick={() => setConfirmDel(true)}
          >
            <Trash2 className="size-4" />
            حذف
          </Button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <GlassCard>
          <SectionLabel>
            <Flame className="size-4 text-fuchsia-300" />
            مستوى الحماس
          </SectionLabel>
          <div className="flex items-center gap-4">
            <Slider
              value={[interest.enthusiasm]}
              min={1}
              max={10}
              onValueChange={(v) =>
                actions.updateInterest(interest.id, { enthusiasm: Array.isArray(v) ? (v[0] ?? interest.enthusiasm) : v })
              }
              className="flex-1"
            />
            <span className="font-feature-latin text-xl font-black tabular-nums text-fuchsia-300">
              {interest.enthusiasm}
            </span>
          </div>

          <SectionLabel className="mt-6">
            <Clock className="size-4 text-amber-300" />
            سجّل ساعات استثمار
          </SectionLabel>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input
                type="number"
                min={0}
                placeholder="ساعات المذاكرة/التدريب"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
              />
            </div>
            <Button
              variant="outline"
              onClick={() => {
                const n = parseFloat(hours);
                if (!Number.isNaN(n) && n > 0) {
                  actions.logTimeToInterest(interest.id, n);
                  setHours("");
                }
              }}
            >
              تسجيل
            </Button>
          </div>
        </GlassCard>

        <GlassCard>
          <SectionLabel>
            <Sparkles className="size-4 text-violet-300" />
            التقاطعات الممكنة لده الشغف
          </SectionLabel>
          {myClusters.length === 0 ? (
            <p className="text-sm leading-relaxed text-zinc-500">
              لسه مفيش مهارات مشتركة بين {interest.name} والاهتمامات التانية. اربط مهارات أو اهتمامات
              تانية من تحت وهنلاقي التقاطع هنا.
            </p>
          ) : (
            <div className="space-y-2">
              {myClusters.map((c) => {
                const strength = clusterStrength(c, state);
                return (
                <div
                  key={c.id}
                  className="rounded-xl border border-fuchsia-400/20 bg-fuchsia-500/[0.06] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-bold">
                      {c.interestIds
                        .filter((x) => x !== id)
                        .map((x) => state.interests.find((i) => i.id === x)?.name)
                        .join("، ")}
                    </div>
                    <span className="font-feature-latin rounded-md bg-cyan-500/10 px-1.5 py-0.5 text-[0.6rem] font-bold tabular-nums text-cyan-300">
                      {strength}/100
                    </span>
                  </div>
                  <button
                    className="mt-1 text-xs text-fuchsia-300 hover:underline"
                    onClick={() => {
                      actions.promoteCluster(c);
                      celebrate("message");
                    }}
                  >
                    حوّلها لرسالة ←
                  </button>
                </div>
                );
              })}
            </div>
          )}
        </GlassCard>
      </div>

      <GlassCard>
        <SectionLabel>
          <Link2 className="size-4 text-teal-300" />
          مهارات متصلة ({skills.length})
        </SectionLabel>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {skills.map((skill) => (
            <Link
              key={skill.id}
              href="/skills"
              className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 transition hover:border-violet-400/30"
            >
              <div>
                <div className="text-sm font-bold">{skill.name}</div>
                <div className="text-[0.65rem] text-zinc-500">
                  {skill.type === "evergreen" ? "مهارة مستدامة" : "تقنية"} · مستوى{" "}
                  <span className="font-feature-latin tabular-nums">{skill.level}/5</span>
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  actions.toggleInterestSkill(interest.id, skill.id);
                }}
                className="rounded-lg border border-white/10 px-2 py-1 text-xs text-zinc-500 transition hover:text-rose-400"
              >
                فك الارتباط
              </button>
            </Link>
          ))}
        </div>

        {availableSkills.length > 0 && (
          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <Link2 className="size-3.5 text-violet-400" />
                ربط مهارة موجودة في مكتبتك بهذا المجال
              </span>
              <span className="text-[0.65rem] text-zinc-500">
                {availableSkills.length} مهارة متاحة للربط
              </span>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex-1">
                <Select
                  value={selectedExistingSkillId}
                  onValueChange={(v) => setSelectedExistingSkillId(v || "")}
                >
                  <SelectTrigger className="h-9 text-xs bg-black/30 border-white/10">
                    <SelectValue placeholder="اختر مهارة من مكتبتك للربط..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableSkills.map((sk) => (
                      <SelectItem key={sk.id} value={sk.id} className="text-xs">
                        {sk.name} ({sk.type === "evergreen" ? "مستدامة" : "تقنية"} · م {sk.level})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={!selectedExistingSkillId}
                onClick={() => {
                  if (selectedExistingSkillId) {
                    actions.toggleInterestSkill(interest.id, selectedExistingSkillId);
                    setSelectedExistingSkillId("");
                    celebrate("solve");
                  }
                }}
                className="h-9 gap-1.5 border-violet-500/40 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20"
              >
                <Plus className="size-3.5" />
                ربط المهارة
              </Button>
            </div>
          </div>
        )}

        <div className="mt-4 rounded-xl border border-dashed border-white/10 p-4">
          <div className="mb-3 text-xs font-bold text-zinc-500">
            أضف مهارة واربطها بهذا الشغف
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Label htmlFor="sn" className="text-xs text-zinc-500">
                اسم المهارة
              </Label>
              <Input
                id="sn"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                placeholder="مثلاً: التقاط بوترية"
                onKeyDown={(e) => e.key === "Enter" && addSkillAndLink()}
              />
            </div>
            <div className="w-40">
              <Label className="text-xs text-zinc-500">النوع</Label>
              <Select
                value={skillType}
                onValueChange={(v) => setSkillType(v as "evergreen" | "technical")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="evergreen">مستدامة</SelectItem>
                  <SelectItem value="technical">تقنية</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-32">
              <Label className="text-xs text-zinc-500">المستوى</Label>
              <div className="flex items-center gap-2">
                <Slider
                  value={[skillLevel]}
                  min={1}
                  max={5}
                  className="flex-1"
                  onValueChange={(v) => setSkillLevel(Array.isArray(v) ? (v[0] ?? 3) : v)}
                />
                <span className="font-feature-latin text-sm font-bold tabular-nums">
                  {skillLevel}
                </span>
              </div>
            </div>
            <GradientButton size="sm" onClick={addSkillAndLink}>
              <Plus className="size-4" />
              ربط
            </GradientButton>
          </div>
        </div>
      </GlassCard>

      <GlassCard>
        <SectionLabel>
          <Link2 className="size-4 text-amber-300" />
          مشاكل متصلة
        </SectionLabel>
        {state.problems.length === 0 ? (
          <p className="text-sm text-zinc-500">
            مفيش مشاكل بعد. ربّط مشكلة عشان تشوف الاهتمام ده بيخدم إيه.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {state.problems.map((p) => {
              const on = interest.relatedProblemIds.includes(p.id);
              return (
                <label
                  key={p.id}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition",
                    on
                      ? "border-violet-400/40 bg-violet-500/10"
                      : "border-white/8 bg-white/[0.02] hover:border-white/20"
                  )}
                >
                  <Checkbox
                    checked={on}
                    onCheckedChange={() =>
                      actions.toggleInterestProblem(interest.id, p.id)
                    }
                  />
                  <div>
                    <div className="text-sm font-bold">{p.title}</div>
                    <div className="text-[0.65rem] text-zinc-500">
                      {p.area} ·{" "}
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[0.6rem]",
                          p.status === "solved" && "border-emerald-400/30 text-emerald-300",
                          p.status === "solving" && "border-amber-400/30 text-amber-300"
                        )}
                      >
                        {p.status === "active"
                          ? "نشطة"
                          : p.status === "solving"
                            ? "بتتحل"
                            : "محلولة"}
                      </Badge>
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        )}
        {linkedProblems.length > 0 && (
          <div className="mt-3">
            <Button
              variant="link"
              className="h-auto p-0 text-sm text-violet-300"
              onClick={() => router.push("/problems")}
            >
              شوف المشاكل دي في بنك المشاكل ←
            </Button>
          </div>
        )}
      </GlassCard>

      <GlassCard>
        <SectionLabel>
          <Link2 className="size-4 text-cyan-300" />
          روابط يدوية ({manualLinks.length}) — اربط اهتمامات ببعض مهما اختلفت مهاراتهم
        </SectionLabel>
        {manualLinks.length === 0 ? (
          <p className="text-sm text-zinc-500">
            روح لمحرك الشغف واضغط «ارسم رابطة بأيدك» عشان تربط ده باهتمام تاني مباشرة.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {manualLinks.map((other) => (
              <div
                key={other.id}
                className="flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-500/[0.06] px-3 py-2"
              >
                <span className="size-2.5 rounded-full" style={{ background: other.color }} />
                <span className="text-sm font-bold">{other.name}</span>
                <button
                  onClick={() => actions.toggleInterestLink(interest.id, other.id)}
                  className="rounded-md border border-white/10 px-1.5 py-0.5 text-[0.65rem] text-zinc-500 transition hover:text-rose-400"
                >
                  فك
                </button>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {similarInterests.length > 0 && (
        <GlassCard className="border-amber-400/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-black">
              في اهتمامات شبهه بنفس الاسم (بعد تجريد «ال»): {similarInterests.map((s) => s.name).join("، ")}
            </div>
            <Button
              size="sm"
              className="gap-1 bg-brain-gradient text-white font-bold hover:opacity-90"
              onClick={() => {
                for (const other of similarInterests) {
                  actions.mergeInterests(interest.id, other.id);
                }
                celebrate("message");
              }}
            >
              دمجهم في «{interest.name}»
            </Button>
          </div>
        </GlassCard>
      )}

      <ConfirmDialog
        open={confirmDel}
        onOpenChange={setConfirmDel}
        title="حذف هذا الشغف؟"
        description={`هتتمسح «${interest.name}» وجميع روابطك معاه. فين وكمان التقاطعات هتتأثر.`}
        confirmLabel="احذف نهائيًا"
        tone="destructive"
        onConfirm={() => {
          actions.deleteInterest(interest.id);
          router.push("/passion");
        }}
      />

      <ParkDialog open={parkOpen} onOpenChange={setParkOpen} source={interest} />
    </div>
  );
}