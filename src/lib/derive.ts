import { BrainState, Experiment, Interest, IntersectionCluster, LifeWheelSnapshot, ParkedItem, Problem, WeeklyReview } from "@/lib/types";
import { startOfWeek, addDays, monthKey, toLocalDay } from "@/lib/db";

export interface ClarityPart {
  key: string;
  label: string;
  earned: number;
  max: number;
  tip: string;
}

const PARTIAL_DRAFT_CREDIT = 8;

export function clarityBreakdown(brain: BrainState): ClarityPart[] {
  const msg = brain.message;
  const hasRefined = msg.refinedDraft.trim().length > 0;
  const hasDraft = msg.draft.trim().length > 0;
  const refinedEarned = hasRefined ? 40 : hasDraft ? PARTIAL_DRAFT_CREDIT : 0;
  const pillarCount = Math.min(msg.pillars.length, 3);
  const evidenceCount = Math.min(
    msg.evidenceProblemIds.length + msg.evidenceContentIds.length,
    5
  );
  return [
    {
      key: "refined",
      label: "الصياغة النهائية للرسالة",
      earned: refinedEarned,
      max: 40,
      tip: hasRefined
        ? "صياغتك النهائية جاهزة — تضمن 40 نقطة وضوح."
        : hasDraft
          ? "اكتب الصياغة النهائية (المختصرة الواضحة) ← +حتى 40 نقطة."
          : "ابدأ بمسودة رسالتك: سطر واحد بيقول أنت مين وبتخدم مين.",
    },
    {
      key: "pillars",
      label: "ركائز الرسالة (حتى 3)",
      earned: pillarCount * 15,
      max: 45,
      tip:
        pillarCount >= 3
          ? "الركايز الثلاثة جاهزة — تضمن 45 نقطة."
          : `أضف ${3 - pillarCount} ركيزة كمان ← +15 نقطة لكل واحدة.`,
    },
    {
      key: "evidence",
      label: "الأدلة (مشاكل محلولة + محتوى منشور)",
      earned: evidenceCount * 5,
      max: 25,
      tip:
        evidenceCount >= 5
          ? "عندك 5 أدلة مربوطة — تضمن 25 نقطة."
          : `اربط ${5 - evidenceCount} دليل كمان (مشكلة محلولة أو محتوى منشور) ← +5 لكل واحد.`,
    },
    {
      key: "values",
      label: "القيم الجذرية (أعلى 4 في لوحة القيم)",
      earned: valuesHierarchyReady(brain) ? 10 : 0,
      max: 10,
      tip: valuesHierarchyReady(brain)
        ? "نظام مفاهيمي اكتمل — أعلى 4 قيم بيبقوا ركيزتك الجذرية."
        : "افتح مواجهة القيم اليومية حتى يتكوّن نظامك المفاهيمي ← +10.",
    },
  ];
}

export function valuesHierarchyReady(brain: BrainState): boolean {
  return brain.values.filter(v => v.weight >= 100).length >= 4;
}

export function topValues(brain: BrainState, n = 4) {
  return [...brain.values].filter(v => v.weight >= 100).sort((a, b) => b.weight - a.weight || a.duels - b.duels).slice(0, n);
}

export function bottomValues(brain: BrainState, n = 3) {
  return [...brain.values].sort((a, b) => a.weight - b.weight || a.duels - b.duels).slice(0, n);
}

export function duelForDay(brain: BrainState, date: string): (typeof brain.valueDuels)[number] | undefined {
  return brain.valueDuels.find((d) => d.date === date.slice(0, 10));
}

export function valueTraitSuggestions(brain: BrainState): string[] {
  const traits = new Set([...brain.user.currentPersona.traits, ...brain.user.targetPersona.traits]);
  return topValues(brain, 4)
    .filter((v) => !traits.has(v.name))
    .map((v) => v.name);
}

export function valueStats(brain: BrainState): { total: number; resolved: number; skipped: number; ready: boolean; progressPct: number } {
  const total = brain.valueDuels.length;
  const resolved = brain.valueDuels.filter((d) => !!d.pick).length;
  const skipped = brain.valueDuels.filter((d) => !!d.skipped).length;
  const ready = valuesHierarchyReady(brain);
  const progressPct = Math.min(100, Math.round((resolved / 24) * 100));
  return { total, resolved, skipped, ready, progressPct };
}

export function clarityScore(brain: BrainState): number {
  return Math.min(
    100,
    clarityBreakdown(brain).reduce((s, p) => s + p.earned, 0)
  );
}

export function clarityLevel(score: number): { label: string; color: string; hint: string } {
  if (score >= 70)
    return { label: "واضحة", color: "#34d399", hint: "رسالتك واضحة ومترسخة بالأدلة — خليك منتظم." };
  if (score >= 40)
    return { label: "بتتشكل", color: "#fbbf24", hint: "على الطريق الصح — كمّل الأدلة والركايز." };
  return { label: "لامعة", color: "#fb7185", hint: "ابدأ من مسودة رسالتك ثم راكم الأدلة." };
}

export function normalizeAr(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/^(ا|ال)/g, "")
    .trim();
}

export function clusterStrength(
  cluster: IntersectionCluster,
  brain: BrainState
): number {
  const interestById = new Map(brain.interests.map((i) => [i.id, i]));
  const avgEnthusiasm =
    cluster.interestIds.reduce(
      (sum, id) => sum + (interestById.get(id)?.enthusiasm ?? 5),
      0
    ) / Math.max(1, cluster.interestIds.length);
  const shared = cluster.skillIds.length;
  let manualPairs = 0;
  for (let i = 0; i < cluster.interestIds.length; i++) {
    for (let j = i + 1; j < cluster.interestIds.length; j++) {
      const a = interestById.get(cluster.interestIds[i]);
      const b = interestById.get(cluster.interestIds[j]);
      if (!a || !b) continue;
      if ((a.manualLinkedIds ?? []).includes(b.id)) manualPairs += 1;
    }
  }
  const score = Math.min(100, Math.round(
    (avgEnthusiasm / 10) * 45 + Math.min(shared, 5) * 8 + Math.min(manualPairs, 3) * 5
  ));
  return score;
}

export function findIntersections(brain: BrainState): IntersectionCluster[] {
  const skillOwners = new Map<string, string[]>();
  for (const interest of brain.interests) {
    for (const skillId of interest.relatedSkillIds) {
      const list = skillOwners.get(skillId) ?? [];
      if (!list.includes(interest.id)) list.push(interest.id);
      skillOwners.set(skillId, list);
    }
  }

  const clusters = new Map<string, IntersectionCluster>();
  const interestById = new Map(brain.interests.map((i) => [i.id, i]));

  for (const [skillId, owners] of skillOwners) {
    if (owners.length < 2) continue;
    const ownersSorted = [...owners].sort();
    for (let mask = 2; mask < 1 << ownersSorted.length; mask++) {
      const subset = ownersSorted.filter((_, i) => mask & (1 << i));
      if (subset.length < 2) continue;
      if (subset.length > 3) continue;
      const key = subset.join("|");
      const cluster = clusters.get(key) ?? {
        id: key,
        interestIds: subset,
        skillIds: [],
        score: 0,
      };
      if (!cluster.skillIds.includes(skillId)) cluster.skillIds.push(skillId);
      clusters.set(key, cluster);
    }
  }

  const result: IntersectionCluster[] = [];
  for (const cluster of clusters.values()) {
    let score = 0;
    for (const skillId of cluster.skillIds) {
      const owners = skillOwners.get(skillId) ?? [];
      const avgEnthusiasm =
        owners.reduce(
          (s, id) => s + (interestById.get(id)?.enthusiasm ?? 5),
          0
        ) / owners.length;
      score += Math.sqrt(owners.length) * (avgEnthusiasm / 10) * 10;
    }
    cluster.score = Math.round(score);
    result.push(cluster);
  }

  return result.sort((a, b) => b.score - a.score);
}

export function intersectionLabel(cluster: IntersectionCluster, brain: BrainState): string {
  const names = cluster.interestIds
    .map((id) => brain.interests.find((i) => i.id === id)?.name ?? "؟")
    .join(" × ");
  return names;
}

export function intersectionSuggestion(
  cluster: IntersectionCluster,
  brain: BrainState
): string {
  const names = intersectionLabel(cluster, brain);
  const skillNames = cluster.skillIds
    .map((id) => brain.skills.find((s) => s.id === id)?.name ?? "")
    .filter(Boolean);
  const skillText = skillNames.join(" و");
  if (skillText) {
    return `نقطة تقاطع محتملة: ${names} → مهارتك المشتركة «${skillText}» ممكن تتحول لتخصص فريد يخدم الناس في المجالين مع بعض.`;
  }
  return `نقطة تقاطع محتملة: ${names} → فيه مجال للجمع بين الشغفين في تخصص واحد جديد.`;
}

export function personaGapTraits(brain: BrainState): string[] {
  const target = brain.user.targetPersona.traits;
  const current = new Set(brain.user.currentPersona.traits);
  return target.filter((t) => !current.has(t));
}

export function problemWins(brain: BrainState): {
  problems: Problem[];
  skills: { id: string; name: string; levelBefore: number; levelAfter: number }[];
  content: typeof brain.contentItems;
} {
  const solved = brain.problems
    .filter((p) => p.status === "solved")
    .sort((a, b) => (a.solvedAt ?? "").localeCompare(b.solvedAt ?? ""));
  const skills = brain.skills
    .filter((s) => s.history.length > 0)
    .map((s) => ({
      id: s.id,
      name: s.name,
      levelBefore: s.history[0].level,
      levelAfter: s.history[s.history.length - 1].level,
    }));
  const content = brain.contentItems.filter((c) => c.status === "published");
  return { problems: solved, skills, content };
}

export interface SolvedSeriesPoint {
  month: string;
  label: string;
  count: number;
}

const ARABIC_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

export function solvedPerMonth(brain: BrainState, months = 6): SolvedSeriesPoint[] {
  const points: SolvedSeriesPoint[] = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    points.push({ month: key, label: ARABIC_MONTHS[d.getMonth()], count: 0 });
  }
  for (const p of brain.problems) {
    if (p.status !== "solved" || !p.solvedAt) continue;
    const key = p.solvedAt.slice(0, 7);
    const pt = points.find((x) => x.month === key);
    if (pt) pt.count += 1;
  }
  const max = Math.max(1, ...points.map((p) => p.count));
  return points.map((p) => ({ ...p, count: Math.round((p.count / max) * 10) / 10 }));
}

export function identityProgress(
  brain: BrainState
): { currentCount: number; targetCount: number; finalCount: number } {
  const current = brain.user.currentPersona.traits;
  const target = brain.user.targetPersona.traits;
  const shared = target.filter((t) => current.includes(t)).length;
  return {
    currentCount: current.length,
    targetCount: target.length,
    finalCount: shared,
  };
}

export function focusForThisWeek(brain: BrainState): string {
  const weekKey = startOfWeek();
  const active = brain.focus.filter((f) => f.weekKey === weekKey && !f.dismissed);
  if (active.length > 0) {
    const committed = active.find((f) => f.committed);
    return committed ? committed.title : active[0].title;
  }
  return "?? ???? ???? ??????? (???? ??? ?????? ?????? ???????)";
}

export interface ContentIdea {
  id: string;
  kind: "story" | "lesson" | "myth";
  title: string;
}

export function contentIdeasForProblem(problem: Problem): ContentIdea[] {
  return [
    {
      id: `${problem.id}-story`,
      kind: "story" as const,
      title: `قصة المشكلة اللي عشتها: ${problem.title}`,
    },
    {
      id: `${problem.id}-lesson`,
      kind: "lesson" as const,
      title: `أهم درس اتعلمته في ${problem.area}`,
    },
    {
      id: `${problem.id}-myth`,
      kind: "myth" as const,
      title: `أكتر حاجة غلط الناس بتعملها في ${problem.area}`,
    },
  ];
}

export interface ProblemPattern {
  area: string;
  solvedCount: number;
  problemIds: string[];
}

export function problemPatterns(brain: BrainState): ProblemPattern[] {
  const byArea = new Map<string, string[]>();
  for (const p of brain.problems) {
    if (p.status !== "solved") continue;
    const key = p.area.trim();
    if (!key) continue;
    const list = byArea.get(key) ?? [];
    list.push(p.id);
    byArea.set(key, list);
  }
  return [...byArea.entries()]
    .filter(([, ids]) => ids.length >= 3)
    .map(([area, ids]) => ({ area, solvedCount: ids.length, problemIds: ids }))
    .sort((a, b) => b.solvedCount - a.solvedCount);
}

export function linkedEvidence(brain: BrainState) {
  const msg = brain.message;
  const problems = brain.problems.filter((p) =>
    msg.evidenceProblemIds.includes(p.id)
  );
  const content = brain.contentItems.filter((c) =>
    msg.evidenceContentIds.includes(c.id)
  );
  const skills = brain.skills.filter((s) => msg.evidenceSkillIds.includes(s.id));
  return { problems, content, skills };
}

export function streakLength(checkins: string[]): number {
  if (!checkins.length) return 0;
  const set = new Set(checkins);
  let streak = 0;
  let cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  const latest = checkins.sort().reverse()[0];
  const latestDate = new Date(latest + "T00:00:00");
  cursor = latestDate;
  if (set.size && !set.has(cursor.toISOString().slice(0, 10))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (set.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function goalStreak(
  checkins: { date: string; status: string }[]
): number {
  if (!checkins.length) return 0;
  const byDate = new Map(checkins.map((c) => [c.date, c.status]));
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  let streak = 0;

  const todayStr = toLocalDay(cursor);
  if (!byDate.has(todayStr) || byDate.get(todayStr) === "missed") {
    cursor.setDate(cursor.getDate() - 1);
  }

  let curStr = toLocalDay(cursor);
  while (byDate.has(curStr) && byDate.get(curStr) !== "missed") {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
    curStr = toLocalDay(cursor);
  }
  return streak;
}

export function snapshotDiff(
  older: { current: { traits: string[] } },
  newer: { current: { traits: string[] } }
): { gained: string[]; lost: string[]; kept: string[] } {
  const oldSet = new Set(older.current.traits);
  const newSet = new Set(newer.current.traits);
  const gained = newer.current.traits.filter((t) => !oldSet.has(t));
  const lost = older.current.traits.filter((t) => !newSet.has(t));
  const kept = older.current.traits.filter((t) => newSet.has(t));
  return { gained, lost, kept };
}

export function weeklyReviewStreak(reviews: WeeklyReview[]): number {
  const weeks = new Set(reviews.map((r) => r.weekStart));
  if (!weeks.size) return 0;
  const current = new Date(startOfWeek(new Date()) + "T00:00:00").getTime();
  const latest = [...weeks].sort().reverse()[0];
  const latestMs = new Date(latest + "T00:00:00").getTime();
  const gapDays = Math.round((current - latestMs) / 86400000);
  if (gapDays > 7) return 0; // الأسبوعية انقطعت
  let streak = 0;
  let cursor = latest;
  while (weeks.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -7);
  }
  return streak;
}

export interface IkigaiProfile {
  love: number; // 0-1
  goodAt: number; // 0-1
  needs: number; // 0-1
  paid: number; // 0-1
}

const PAID_SCORE: Record<string, number> = { yes: 1, local: 2 / 3, unsure: 1 / 3, no: 0 };

export function ikigaiProfile(
  interest: Interest,
  brain: BrainState
): IkigaiProfile {
  const love = Math.min(1, (interest.enthusiasm ?? 5) / 10);
  const levels = interest.relatedSkillIds
    .map((id) => brain.skills.find((s) => s.id === id)?.level ?? 0);
  const goodAt = levels.length ? Math.min(1, Math.max(...levels) / 5) : 0;
  const needs = interest.whoNeeds?.trim() ? 1 : 0;
  const paid = interest.paidFor ? PAID_SCORE[interest.paidFor] ?? 0 : 0;
  return { love, goodAt, needs, paid };
}

export interface IkigaiCircle {
  key: keyof IkigaiProfile;
  label: string;
  value: number;
  tip: (label: string) => string;
}

export function ikigaiCircles(profile: IkigaiProfile): IkigaiCircle[] {
  return [
    {
      key: "love",
      label: "تحبه",
      value: profile.love,
      tip: () => `حماسك في ده مش كافي — جُرّبه 30 يوم في المختبر أو ارفع حماسك.`,
    },
    {
      key: "goodAt",
      label: "جيد فيه",
      value: profile.goodAt,
      tip: () => `مفيش مهارة مربوطة لسه — اربط مهاراتك بيه أو خده للمختبر محاولة أولى.`,
    },
    {
      key: "needs",
      label: "محتاجينه",
      value: profile.needs,
      tip: (label) =>
        `لسه مفيش «مين بيستفيد» — اكتب سطر واحد: إيه الألم اللي بتحله لـ ${label}؟`,
    },
    {
      key: "paid",
      label: "يُدفع مقابله",
      value: profile.paid,
      tip: (label) =>
        `ابحث 15 دقيقة عن ناس بتشتغل في تقاطع «${label}» — ودوّن اللي تلاقيه في المكتبة.`,
    },
  ];
}

export function ikigaiWeakest(profile: IkigaiProfile): IkigaiCircle {
  return ikigaiCircles(profile).reduce((a, b) => (b.value < a.value ? b : a));
}

export function ikigaiAggregate(
  interestIds: string[],
  brain: BrainState
): IkigaiProfile {
  const list = interestIds
    .map((id) => brain.interests.find((i) => i.id === id))
    .filter((i): i is Interest => !!i);
  if (!list.length) return { love: 0, goodAt: 0, needs: 0, paid: 0 };
  const s = list.reduce(
    (acc, i) => {
      const p = ikigaiProfile(i, brain);
      acc.love += p.love;
      acc.goodAt += p.goodAt;
      acc.needs += p.needs;
      acc.paid += p.paid;
      return acc;
    },
    { love: 0, goodAt: 0, needs: 0, paid: 0 }
  );
  const n = list.length;
  return {
    love: s.love / n,
    goodAt: s.goodAt / n,
    needs: s.needs / n,
    paid: s.paid / n,
  };
}

export interface WarmthResult {
  value: number;
  level: "دافي" | "فاتر" | "بارد" | "جديد";
  color: string;
}

export function warmth(item: ParkedItem, now = new Date()): WarmthResult {
  const days = Math.max(0, (now.getTime() - new Date(item.parkDate).getTime()) / 86400000);
  const months = Math.max(0, days / 30.44);
  let value = 100 - 1.5 * months + (item.pinned ? 20 : 0) + Math.min(10, item.importance) * 0.8;
  value = Math.max(0, Math.min(100, Math.round(value)));
  if (days < 7) return { value: 90, level: "جديد", color: "#fbbf24" };
  const color = value >= 60 ? "#fbbf24" : value >= 35 ? "#fb923c" : "#60a5fa";
  const level = value >= 60 ? "دافي" : value >= 35 ? "فاتر" : "بارد";
  return { value, level, color };
}

export function reviveConditionsDue(item: ParkedItem, todayD = new Date()): number {
  if (!item.reviveConditions.length) return 0;
  const td = todayD.toISOString().slice(0, 10);
  return item.reviveConditions.filter((c) => {
    if (c.met) return false;
    if (c.type === "date") return !!c.targetDate && c.targetDate <= td;
    return false;
  }).length;
}

export function incubatorRitualDue(brain: BrainState, now = new Date()): boolean {
  if (now.getDay() !== 6) return false;
  if (now.getDate() > 7) return false;
  const key = monthKey(now.toISOString());
  return !brain.incubatorRituals.some((r) => r.monthKey === key);
}

export function coolingParked(
  brain: BrainState,
  n = 3,
  now = new Date()
): ParkedItem[] {
  return brain.parkedItems
    .filter((p) => p.status === "incubating")
    .sort((a, b) => warmth(a, now).value - warmth(b, now).value)
    .slice(0, n);
}

export function incubatorPulse(
  brain: BrainState,
  now = new Date()
): { count: number; warmest?: { name: string; value: number }; lastVisitDays: number | null } {
  const items = brain.parkedItems.filter((p) => p.status === "incubating");
  let warmest: { name: string; value: number } | undefined;
  let latest = "";
  for (const p of items) {
    const w = warmth(p, now);
    if (!warmest || w.value > warmest.value) warmest = { name: p.name, value: w.value };
    if (p.lastVisitDate && p.lastVisitDate > latest) latest = p.lastVisitDate;
  }
  let lastVisitDays: number | null = null;
  if (latest) {
    lastVisitDays = Math.max(0, Math.round((now.getTime() - new Date(latest).getTime()) / 86400000));
  }
  return { count: items.length, warmest, lastVisitDays };
}

export function experimentStats(
  exp: Experiment,
  now = new Date()
): {
  totalMinutes: number;
  avgEnergy: number;
  daysActive: number;
  progressPct: number;
  streak: number;
} {
  const totalMinutes = exp.dailyLogs.reduce((s, l) => s + l.minutes, 0);
  const avgEnergy = exp.dailyLogs.length
    ? exp.dailyLogs.reduce((s, l) => s + l.energy, 0) / exp.dailyLogs.length
    : 0;
  const daysActive = Math.max(
    1,
    Math.round((now.getTime() - new Date(exp.startDate).getTime()) / 86400000) + 1
  );
  const progressPct = Math.min(100, Math.round((daysActive / exp.durationDays) * 100));
  let streak = 0;
  const dates = [...new Set(exp.dailyLogs.map((l) => l.date))].sort().reverse();
  const seen = new Set(dates);
  const probe = new Date(now);
  probe.setDate(probe.getDate() - probe.getDay());
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  while (seen.has(fmt(probe))) {
    streak += 1;
    probe.setDate(probe.getDate() + 1);
  }
  return { totalMinutes, avgEnergy, daysActive, progressPct, streak };
}

export function promoteScore(exp: Experiment): number {
  const c30 = exp.checkpoints.day30;
  if (!c30) return 0;
  const stats = experimentStats(exp);
  const base =
    (c30.stillCurious ? 20 : 0) +
    c30.toleratedGrind * 4 +
    c30.learnedFast * 4 +
    (c30.seeMessageLink ? 20 : 0);
  if (stats.avgEnergy >= 4) return base + 20;
  return base;
}

export function recommendVerdict(exp: Experiment): "promote" | "park" | "release" {
  const score = promoteScore(exp);
  if (score >= 60) return "promote";
  if (score >= 35) return "park";
  return "release";
}

export function nextCheckpoint(exp: Experiment, now = new Date()): 10 | 20 | 30 | null {
  const daysActive = experimentStats(exp, now).daysActive;
  const due: (10 | 20 | 30)[] = [10, 20, 30];
  const hit = due.find((d) => daysActive >= d && !exp.checkpoints[`day${d}`]);
  return hit ?? null;
}

export function labPulse(
  brain: BrainState
): { active: number; promoted: number; parked: number; released: number; promoteRate: number } {
  const decided = brain.experiments.filter((e) => e.verdict);
  const promoted = decided.filter((e) => e.verdict === "promote").length;
  const parked = decided.filter((e) => e.verdict === "park").length;
  const released = decided.filter((e) => e.verdict === "release").length;
  return {
    active: brain.experiments.filter((e) => !e.verdict).length,
    promoted,
    parked,
    released,
    promoteRate: decided.length ? Math.round((promoted / decided.length) * 100) : 0,
  };
}

export function lifeWheelAverage(brain: BrainState, snap?: LifeWheelSnapshot): number {
  const values = snap ? Object.values(snap.values) : [];
  if (!values.length) return 0;
  return Math.round((values.reduce((s, v) => s + v, 0) / values.length) * 10) / 10;
}

export function lifeWheelDelta(
  brain: BrainState,
  current: LifeWheelSnapshot
): { roleId: string; name: string; emoji: string; from: number; to: number; diff: number }[] {
  const prev = brain.lifeWheel
    .filter((s) => s.id !== current.id)
    .sort((a, b) => (a.at < b.at ? 1 : -1))[0];
  if (!prev) return [];
  return brain.roles.map((r) => {
    const to = current.values[r.id] ?? 5;
    const from = prev.values[r.id] ?? to;
    return { roleId: r.id, name: r.name, emoji: r.emoji, from, to, diff: to - from };
  });
}

export function lifeWheelInsights(brain: BrainState): { emoji: string; text: string; win: boolean }[] {
  const latest = brain.lifeWheel.sort((a, b) => (a.at < b.at ? 1 : -1))[0];
  if (!latest) return [];
  const deltas = lifeWheelDelta(brain, latest);
  const insights: { emoji: string; text: string; win: boolean }[] = [];
  if (deltas.length) {
    const gainer = [...deltas].sort((a, b) => b.diff - a.diff)[0];
    const dropper = [...deltas].sort((a, b) => a.diff - b.diff)[0];
    if (gainer && gainer.diff > 0) {
      insights.push({
        emoji: gainer.emoji,
        text: `أعلى قفزة في «${gainer.name}» — زادت ${gainer.diff} نقطة. اعمل منها هدف الأسبوع، دي بتستجيب ليك.`,
        win: true,
      });
    }
    if (dropper && dropper.diff < 0) {
      insights.push({
        emoji: dropper.emoji,
        text: `أكتر ركن خسر خير في «${dropper.name}» — نزل ${Math.abs(dropper.diff)} نقطة عن آخر مرة. قلّل الأعباء هنا.`,
        win: false,
      });
    }
  }
  const lows = brain.roles
    .map((r) => ({ role: r, v: latest.values[r.id] ?? 0 }))
    .filter((x) => x.v <= 3)
    .sort((a, b) => a.v - b.v);
  if (lows.length) {
    const lowest = lows[0];
    insights.push({
      emoji: lowest.role.emoji,
      text: `أبرد ركن: «${lowest.role.name}» (${lowest.v}/10). عشان يدفَّا مش لازم بطولة — خطوة واحدة صغيرة كفاية.`,
      win: false,
    });
  }
  if (!insights.length) {
    insights.push({ emoji: "⚖️", text: "عجلة متوازنة نسبيًا — التغييرات أقل من فاصل الاهتمام. كمّل بثبات.", win: true });
  }
  return insights.slice(0, 3);
}

export function roleSparks(brain: BrainState, roleId: string): number[] {
  return brain.lifeWheel
    .slice()
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 5)
    .map((s) => s.values[roleId] ?? 0)
    .reverse();
}

export function wheelBalance(snap: LifeWheelSnapshot): { highest: number; lowest: number; spread: number } {
  const vals = Object.values(snap.values);
  if (!vals.length) return { highest: 0, lowest: 0, spread: 0 };
  const highest = Math.max(...vals);
  const lowest = Math.min(...vals);
  return { highest, lowest, spread: highest - lowest };
}

export const WEEK_DAYS = [0, 1, 2, 3, 4, 5, 6] as const;

export function weekDays(weekStart: string): string[] {
  return WEEK_DAYS.map((n) => addDays(weekStart, n));
}

export function weekSlice(brain: BrainState, weekStart: string) {
  return brain.focus
    .filter((f) => f.weekKey === weekStart)
    .sort((a, b) => a.dismissed === b.dismissed ? (a.dismissed ? 1 : 0) : a.dismissed ? 1 : -1);
}

export function focusHealth(brain: BrainState, weekStart: string): { pct: number; done: number; total: number } {
  const items = weekSlice(brain, weekStart).filter((f) => !f.dismissed);
  const days = weekDays(weekStart);
  const possible = items.length * days.length;
  const done = items.reduce((acc, f) => acc + f.days.filter((d) => days.includes(d)).length, 0);
  return { pct: possible ? Math.round((done / possible) * 100) : 0, done, total: possible };
}

export interface PlannerStats {
  courses: number;
  lessons: number;
  scheduled: number;
  unscheduled: number;
  completed: number;
  progress: number; // 0-100
}

export function plannerStats(brain: BrainState): PlannerStats {
  const lessons = brain.lessons ?? [];
  const total = lessons.length;
  const completed = lessons.filter((l) => l.completed).length;
  return {
    courses: (brain.courses ?? []).length,
    lessons: total,
    scheduled: lessons.filter((l) => l.scheduledDate).length,
    unscheduled: lessons.filter((l) => !l.scheduledDate).length,
    completed,
    progress: total ? Math.round((completed / total) * 100) : 0,
  };
}
