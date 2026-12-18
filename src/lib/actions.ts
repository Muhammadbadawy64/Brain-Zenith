import { uid, nowIso, isoToDay, startOfWeek, emptyBrain, addDays, today, MAX_ACTIVE_EXPERIMENTS, DEFAULT_LIFE_ROLES, createDefaultScheduleWeek, findLatestWeekSchedule, DEFAULT_ROUTINE_TEMPLATE, DEFAULT_ROUTINE_RULES } from "@/lib/db";
import {
  AiVaultItem,
  BrainState,
  CheckinStatus,
  ContentFormat,
  ContentItem,
  ContentPillar,
  Course,
  InspirationSource,
  StudioIdea,
  Goal,
  GoalCheckin,
  GoalReviewCheckin,
  IdentityEvent,
  PersonaActionStep,
  IncubatorRitual,
  IntersectionCluster,
  Interest,
  Lesson,
  LifeRole,
  LifeWheelSnapshot,
  MessagePillar,
  Note,
  ParkedItem,
  Problem,
  ProblemPriority,
  ReviveCondition,
  Skill,
  SubSkill,
  Solution,
  Experiment,
  CheckpointEval,
  ValueDuel,
WeeklyReviewDraft,
  FocusSource,
  AppNotificationType,
  AppSettings,
  PriorityItem,
  PriorityGoalItem,
  PriorityLevel,
  PriorityTimeBlock,
  PriorityFrequency,
  WeeklyScheduleWeek,
  WeeklyScheduleSlot,
  WeeklyRoleGoal,
  WeeklySubRole,
  RoleGoalSourceType,
  SelfRolesGoals,
  SelfGoalCategory,
  ScheduleBlockType,
  RoutineTemplateSlot,
  RoutineRule,
  RoutineBlueprint,
  RoutineBlueprintStep,
  AutoScheduleOptions,
  OverdueReason,
  WeeklyReviewStatsSummary,
} from "@/lib/types";
import { clarityScore, intersectionLabel, intersectionSuggestion } from "@/lib/derive";

type R = { state: BrainState; id?: string };

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

const NOTIFICATION_CAP = 25;

function pushNotification(
  state: BrainState,
  input: {
    type: AppNotificationType;
    title: string;
    message: string;
    actionUrl?: string;
    createdAt?: string;
    key?: string;
  }
) {
  // Old accounts may not have a settings object at all — treat "missing" as ON
  // (matches the default shown in the Settings toggle).
  if (state.settings?.enableNotifications === false) return;
  if (!state.notifications) state.notifications = [];
  if (input.key && state.notifications.some((n) => n.key === input.key)) return;
  state.notifications.unshift({
    id: uid("ntf"),
    type: input.type,
    title: input.title,
    message: input.message,
    read: false,
    createdAt: input.createdAt ?? nowIso(),
    actionUrl: input.actionUrl,
    key: input.key,
  });
  if (state.notifications.length > NOTIFICATION_CAP) {
    state.notifications = state.notifications.slice(0, NOTIFICATION_CAP);
  }
}

export function addInterest(
  s: BrainState,
  input: { name: string; category: string; color: string; enthusiasm: number }
): R {
  const state = clone(s);
  const existing = state.interests.find((i) => i.name.trim() === input.name.trim());
  if (existing) return { state, id: existing.id };

  const interest: Interest = {
    id: uid("int"),
    name: input.name.trim(),
    category: input.category,
    enthusiasm: input.enthusiasm,
    timeInvestedHrs: 0,
    relatedSkillIds: [],
    relatedProblemIds: [],
    color: input.color,
    createdAt: nowIso(),
  };
  state.interests.push(interest as any);
  return { state, id: interest.id };
}

export function updateInterest(
  s: BrainState,
  id: string,
  patch: Partial<Interest>
): BrainState {
  const state = clone(s);
  const target = state.interests.find((i) => i.id === id);
  if (target) Object.assign(target, patch);
  return state;
}

export function logTimeToInterest(s: BrainState, id: string, hours: number): BrainState {
  const state = clone(s);
  const target = state.interests.find((i) => i.id === id);
  if (target) target.timeInvestedHrs += Math.max(0, hours);
  return state;
}

export function toggleInterestLink(
  s: BrainState,
  aId: string,
  bId: string
): BrainState {
  const state = clone(s);
  if (aId === bId) return state;
  const a = state.interests.find((i) => i.id === aId);
  const b = state.interests.find((i) => i.id === bId);
  if (!a || !b) return state;
  const link = (node: Interest, other: string) => {
    const list = node.manualLinkedIds ?? [];
    node.manualLinkedIds = list.includes(other)
      ? list.filter((x) => x !== other)
      : [...list, other];
  };
  link(a, bId);
  link(b, aId);
  return state;
}

export function mergeInterests(
  s: BrainState,
  keepId: string,
  removeId: string
): BrainState {
  const state = clone(s);
  const keep = state.interests.find((i) => i.id === keepId);
  const remove = state.interests.find((i) => i.id === removeId);
  if (!keep || !remove || keepId === removeId) return state;
  keep.enthusiasm = Math.max(keep.enthusiasm, remove.enthusiasm);
  keep.timeInvestedHrs += remove.timeInvestedHrs;
  keep.relatedSkillIds = [...new Set([...keep.relatedSkillIds, ...remove.relatedSkillIds])];
  keep.relatedProblemIds = [...new Set([...keep.relatedProblemIds, ...remove.relatedProblemIds])];
  const manual = [...(keep.manualLinkedIds ?? []), ...(remove.manualLinkedIds ?? [])]
    .filter((id) => id !== keepId && id !== removeId);
  keep.manualLinkedIds = [...new Set(manual)];
  for (const other of state.interests) {
    if (other.id === keepId || other.id === removeId) continue;
    other.manualLinkedIds = other.manualLinkedIds
      ? other.manualLinkedIds.map((id) => (id === removeId ? keepId : id)).filter((id) => id !== removeId)
      : undefined;
    if (other.manualLinkedIds?.includes(keepId) && !keep.manualLinkedIds!.includes(other.id)) {
      keep.manualLinkedIds!.push(other.id);
    }
  }
  state.interests = state.interests.filter((i) => i.id !== removeId);
  return state;
}

export function toggleInterestSkill(
  s: BrainState,
  interestId: string,
  skillId: string
): BrainState {
  const state = clone(s);
  const target = state.interests.find((i) => i.id === interestId);
  if (!target) return state;
  if (target.relatedSkillIds.includes(skillId)) {
    target.relatedSkillIds = target.relatedSkillIds.filter((x) => x !== skillId);
  } else {
    target.relatedSkillIds.push(skillId);
  }
  return state;
}

export function toggleInterestProblem(
  s: BrainState,
  interestId: string,
  problemId: string
): BrainState {
  const state = clone(s);
  const target = state.interests.find((i) => i.id === interestId);
  if (!target) return state;
  if (target.relatedProblemIds.includes(problemId)) {
    target.relatedProblemIds = target.relatedProblemIds.filter((x) => x !== problemId);
  } else {
    target.relatedProblemIds.push(problemId);
  }
  return state;
}

export function deleteInterest(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.interests = state.interests.filter((i) => i.id !== id);
  return state;
}

export function addSkill(
  s: BrainState,
  input: {
    name: string;
    type: "evergreen" | "technical";
    level: number;
    proof: string[];
    isUmbrella?: boolean;
    subSkills?: SubSkill[];
  }
): R {
  const state = clone(s);
  const existing = state.skills.find((i) => i.name.trim() === input.name.trim());
  if (existing) return { state, id: existing.id };

  let level = input.level;
  if (input.isUmbrella && input.subSkills && input.subSkills.length > 0) {
    const active = input.subSkills.filter((sub) => sub.status === "active");
    if (active.length > 0) {
      const avg = active.reduce((acc, cur) => acc + cur.level, 0) / active.length;
      level = Math.min(5, Math.max(1, Math.round(avg)));
    }
  }

  const skill: Skill = {
    id: uid("skl"),
    name: input.name.trim(),
    type: input.type,
    level,
    isUmbrella: input.isUmbrella,
    subSkills: input.subSkills,
    linkedProblemIds: [],
    proof: input.proof,
    history: [{ date: nowIso(), level }],
    createdAt: nowIso(),
  };
  state.skills.push(skill);
  return { state, id: skill.id };
}

export function updateSkill(
  s: BrainState,
  id: string,
  patch: Partial<Omit<Skill, "history">>
): BrainState {
  const state = clone(s);
  const target = state.skills.find((x) => x.id === id);
  if (!target) return state;

  target.proof = patch.proof ?? target.proof;
  target.name = patch.name ?? target.name;
  target.type = patch.type ?? target.type;
  if (patch.isUmbrella !== undefined) target.isUmbrella = patch.isUmbrella;
  if (patch.subSkills !== undefined) target.subSkills = patch.subSkills;

  if (target.isUmbrella && target.subSkills && target.subSkills.length > 0) {
    const active = target.subSkills.filter((sub) => sub.status === "active");
    if (active.length > 0) {
      const avg = active.reduce((acc, cur) => acc + cur.level, 0) / active.length;
      const rounded = Math.min(5, Math.max(1, Math.round(avg)));
      if (rounded !== target.level) {
        target.history = [...target.history, { date: nowIso(), level: rounded }];
      }
      target.level = rounded;
    }
  } else if (patch.level !== undefined && patch.level !== target.level) {
    target.history = [...target.history, { date: nowIso(), level: patch.level }];
    target.level = patch.level;
  }
  return state;
}

export function addSubSkill(
  s: BrainState,
  skillId: string,
  input: { name: string; status: "active" | "planned"; level?: number }
): BrainState {
  const state = clone(s);
  const skill = state.skills.find((x) => x.id === skillId);
  if (!skill) return state;

  const sub: SubSkill = {
    id: uid("sub"),
    name: input.name.trim(),
    status: input.status,
    level: input.level ?? 2,
  };

  skill.isUmbrella = true;
  skill.subSkills = [...(skill.subSkills || []), sub];

  const active = skill.subSkills.filter((x) => x.status === "active");
  if (active.length > 0) {
    const avg = active.reduce((acc, cur) => acc + cur.level, 0) / active.length;
    const rounded = Math.min(5, Math.max(1, Math.round(avg)));
    if (rounded !== skill.level) {
      skill.history = [...skill.history, { date: nowIso(), level: rounded }];
      skill.level = rounded;
    }
  }
  return state;
}

export function updateSubSkill(
  s: BrainState,
  skillId: string,
  subSkillId: string,
  patch: Partial<SubSkill>
): BrainState {
  const state = clone(s);
  const skill = state.skills.find((x) => x.id === skillId);
  if (!skill || !skill.subSkills) return state;

  const targetSub = skill.subSkills.find((x) => x.id === subSkillId);
  if (!targetSub) return state;

  if (patch.name !== undefined) targetSub.name = patch.name.trim();
  if (patch.status !== undefined) targetSub.status = patch.status;
  if (patch.level !== undefined) targetSub.level = Math.min(5, Math.max(1, patch.level));

  const active = skill.subSkills.filter((x) => x.status === "active");
  if (active.length > 0) {
    const avg = active.reduce((acc, cur) => acc + cur.level, 0) / active.length;
    const rounded = Math.min(5, Math.max(1, Math.round(avg)));
    if (rounded !== skill.level) {
      skill.history = [...skill.history, { date: nowIso(), level: rounded }];
      skill.level = rounded;
    }
  }
  return state;
}

export function deleteSubSkill(
  s: BrainState,
  skillId: string,
  subSkillId: string
): BrainState {
  const state = clone(s);
  const skill = state.skills.find((x) => x.id === skillId);
  if (!skill || !skill.subSkills) return state;

  skill.subSkills = skill.subSkills.filter((x) => x.id !== subSkillId);

  const active = skill.subSkills.filter((x) => x.status === "active");
  if (active.length > 0) {
    const avg = active.reduce((acc, cur) => acc + cur.level, 0) / active.length;
    const rounded = Math.min(5, Math.max(1, Math.round(avg)));
    if (rounded !== skill.level) {
      skill.history = [...skill.history, { date: nowIso(), level: rounded }];
      skill.level = rounded;
    }
  }
  return state;
}

export function promoteSubSkill(
  s: BrainState,
  skillId: string,
  subSkillId: string,
  level: number = 2
): BrainState {
  return updateSubSkill(s, skillId, subSkillId, { status: "active", level });
}

export function linkSkillProblem(
  s: BrainState,
  skillId: string,
  problemId: string
): BrainState {
  const state = clone(s);
  const target = state.skills.find((x) => x.id === skillId);
  if (target && !target.linkedProblemIds.includes(problemId)) {
    target.linkedProblemIds.push(problemId);
  }
  return state;
}

export function unlinkSkillProblem(
  s: BrainState,
  skillId: string,
  problemId: string
): BrainState {
  const state = clone(s);
  const target = state.skills.find((x) => x.id === skillId);
  if (target) target.linkedProblemIds = target.linkedProblemIds.filter((p) => p !== problemId);
  return state;
}

export function setSkillInterests(
  s: BrainState,
  skillId: string,
  interestIds: string[]
): BrainState {
  const state = clone(s);
  const targetSet = new Set(interestIds);
  for (const interest of state.interests) {
    const list = interest.relatedSkillIds ?? [];
    const has = list.includes(skillId);
    const shouldHave = targetSet.has(interest.id);
    if (shouldHave && !has) {
      interest.relatedSkillIds = [...list, skillId];
    } else if (!shouldHave && has) {
      interest.relatedSkillIds = list.filter((id) => id !== skillId);
    }
  }
  return state;
}

export function deleteSkill(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.skills = state.skills.filter((x) => x.id !== id);
  for (const interest of state.interests) {
    if (interest.relatedSkillIds?.includes(id)) {
      interest.relatedSkillIds = interest.relatedSkillIds.filter((x) => x !== id);
    }
  }
  return state;
}

export function mergeSkills(s: BrainState, keepId: string, removeId: string): BrainState {
  const state = clone(s);
  const keep = state.skills.find((x) => x.id === keepId);
  const remove = state.skills.find((x) => x.id === removeId);
  if (!keep || !remove || keepId === removeId) return state;
  keep.level = Math.max(keep.level, remove.level);
  keep.linkedProblemIds = [
    ...new Set([...keep.linkedProblemIds, ...remove.linkedProblemIds]),
  ];
  keep.proof = [...new Set([...keep.proof, ...remove.proof])];
  keep.history = [...keep.history, ...remove.history].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  for (const interest of state.interests) {
    interest.relatedSkillIds = interest.relatedSkillIds.map((sid) =>
      sid === removeId ? keepId : sid
    );
  }
  state.message.evidenceSkillIds = state.message.evidenceSkillIds.map((sid) =>
    sid === removeId ? keepId : sid
  );
  state.skills = state.skills.filter((x) => x.id !== removeId);
  return state;
}

export function addProblem(
  s: BrainState,
  input: {
    title: string;
    area: string;
    personalStory: string;
    priority?: ProblemPriority;
  }
): R {
  const state = clone(s);
  const problem: Problem = {
    id: uid("prb"),
    title: input.title,
    area: input.area,
    personalStory: input.personalStory,
    status: "active",
    priority: input.priority || "medium",
    lessons: [],
    createdAt: nowIso(),
  };
  state.problems.push(problem);
  return { state, id: problem.id };
}

export function updateProblem(
  s: BrainState,
  id: string,
  patch: Partial<Omit<Problem, "id">>
): BrainState {
  const state = clone(s);
  const target = state.problems.find((p) => p.id === id);
  if (target) Object.assign(target, patch);
  return state;
}

export function deleteProblem(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.problems = state.problems.filter((p) => p.id !== id);
  state.solutions = state.solutions.filter((x) => x.problemId !== id);
  state.message.evidenceProblemIds = state.message.evidenceProblemIds.filter((x) => x !== id);
  return state;
}

export function addLesson(s: BrainState, problemId: string, lesson: string): BrainState {
  const state = clone(s);
  const target = state.problems.find((p) => p.id === problemId);
  if (target && lesson.trim() && !target.lessons.includes(lesson.trim())) {
    target.lessons.push(lesson.trim());
  }
  return state;
}

export function addProblemAttempt(s: BrainState, problemId: string, text: string): BrainState {
  const state = clone(s);
  const target = state.problems.find((p) => p.id === problemId);
  if (target && text.trim()) {
    const attempts = target.attempts ?? [];
    attempts.push({ id: uid("att"), text: text.trim(), date: nowIso() });
    target.attempts = attempts;
  }
  return state;
}

export function mergeProblems(s: BrainState, keepId: string, removeId: string): BrainState {
  const state = clone(s);
  const keep = state.problems.find((p) => p.id === keepId);
  const remove = state.problems.find((p) => p.id === removeId);
  if (!keep || !remove || keepId === removeId) return state;
  keep.lessons = [...new Set([...keep.lessons, ...remove.lessons])];
  keep.attempts = [...(keep.attempts ?? []), ...(remove.attempts ?? [])];
  if (!keep.personalStory && remove.personalStory) keep.personalStory = remove.personalStory;
  const sol = state.solutions.find((x) => x.problemId === removeId);
  if (sol && !keep.solutionId) {
    sol.problemId = keepId;
    keep.solutionId = sol.id;
    keep.status = remove.status;
    keep.solvedAt = remove.solvedAt;
  }
  for (const skill of state.skills) {
    skill.linkedProblemIds = skill.linkedProblemIds.map((pid) =>
      pid === removeId ? keepId : pid
    );
  }
  for (const interest of state.interests) {
    interest.relatedProblemIds = interest.relatedProblemIds.map((pid) =>
      pid === removeId ? keepId : pid
    );
  }
  state.message.evidenceProblemIds = state.message.evidenceProblemIds.map((pid) =>
    pid === removeId ? keepId : pid
  );
  for (const c of state.contentItems) {
    if (c.sourceProblemId === removeId) c.sourceProblemId = keepId;
  }
  state.solutions = state.solutions.filter((x) => x.problemId !== removeId);
  state.problems = state.problems.filter((p) => p.id !== removeId);
  return state;
}

export function solveProblem(
  s: BrainState,
  problemId: string,
  input: {
    lessons: string[];
    approach: string;
    resources: string[];
    learnedSkillIds: string[];
  }
): BrainState {
  let state = clone(s);
  const problem = state.problems.find((p) => p.id === problemId);
  if (!problem) return state;
  problem.status = "solved";
  problem.solvedAt = nowIso();
  problem.lessons = [
    ...new Set([...problem.lessons, ...input.lessons.map((l) => l.trim())].filter(Boolean)),
  ];
  const solution: Solution = {
    id: uid("sol"),
    problemId,
    approach: input.approach,
    resources: input.resources,
    learnedSkillIds: input.learnedSkillIds,
  };
  state.solutions.push(solution);
  problem.solutionId = solution.id;
  for (const skillId of input.learnedSkillIds) {
    state = linkSkillProblem(state, skillId, problemId);
  }
const event: IdentityEvent = {
    id: uid("evt"),
    date: nowIso(),
    title: `حليت مشكلة: ${problem.title}`,
    kind: "milestone",
  };
  state.identityTimeline.push(event);
  pushNotification(state, {
    type: "streak",
    title: "مشكلة اتمسحت من قايمتك 🎉",
    message: `حليت «${problem.title}» — اعمل منها دليل على جدار رسالتك.`,
    actionUrl: "/problems",
  });
  return state;
}

export function reactivateProblem(s: BrainState, problemId: string): BrainState {
  const state = clone(s);
  const p = state.problems.find((x) => x.id === problemId);
  if (p) {
    p.status = p.status === "solved" ? "solving" : "active";
    p.solvedAt = undefined;
  }
  return state;
}

export function addContent(
  s: BrainState,
  input: {
    title: string;
    format: ContentFormat;
    platform: string;
    status: ContentItem["status"];
    sourceProblemId?: string;
    body?: string;
  }
): R {
  const state = clone(s);
  const item: ContentItem = {
    id: uid("ctn"),
    title: input.title,
    format: input.format,
    platform: input.platform,
    status: input.status,
    sourceProblemId: input.sourceProblemId,
    body: input.body,
    createdAt: nowIso(),
    publishedAt:
      input.status === "published" ? nowIso() : undefined,
  };
  state.contentItems.push(item);
  return { state, id: item.id };
}

export function updateContent(
  s: BrainState,
  id: string,
  patch: Partial<Omit<ContentItem, "id">>
): BrainState {
const state = clone(s);
  const target = state.contentItems.find((c) => c.id === id);
  if (!target) return state;
  const becomingPublished = patch.status === "published" && target.status !== "published";
  if (becomingPublished) {
    patch.publishedAt = nowIso();
  }
  Object.assign(target, patch);
  if (becomingPublished) {
    pushNotification(state, {
      type: "idea",
      title: "نشرت منشور جديد 🚀",
      message: `«${target.title}» اتنشر — راجع أداءه وأضف لأدلة رسالتك.`,
      actionUrl: "/studio",
    });
  }
  return state;
}

export function deleteContent(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.contentItems = state.contentItems.filter((c) => c.id !== id);
  state.message.evidenceContentIds = state.message.evidenceContentIds.filter(
    (x) => x !== id
  );
  return state;
}

export function addStudioIdea(
  s: BrainState,
  input: { title: string; description?: string; source: StudioIdea["source"] }
): R {
  const state = clone(s);
  const title = input.title?.trim();
  if (!title) return { state };
  if (!state.ideas) state.ideas = [];
  if (state.ideas.some((i) => i.title.trim() === title)) return { state };
  const idea: StudioIdea = {
    id: uid("idea"),
    title,
    description: input.description?.trim() || undefined,
    source: input.source,
    createdAt: nowIso(),
  };
  state.ideas.push(idea);
  return { state, id: idea.id };
}

export function addStudioIdeas(
  s: BrainState,
  inputs: { title: string; description?: string }[]
): R {
  const state = clone(s);
  if (!state.ideas) state.ideas = [];
  const seen = new Set(state.ideas.map((i) => i.title.trim()));
  for (const input of inputs) {
    const title = input.title?.trim();
    if (!title || seen.has(title)) continue;
    seen.add(title);
    state.ideas.push({
      id: uid("idea"),
      title,
      description: input.description?.trim() || undefined,
      source: "ai",
      createdAt: nowIso(),
    });
  }
  return { state };
}

export function deleteStudioIdea(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.ideas = state.ideas.filter((i) => i.id !== id);
  return state;
}

export function addInspiration(
  s: BrainState,
  input: {
    name: string;
    type: InspirationSource["type"];
    url?: string;
    note?: string;
  }
): R {
  const state = clone(s);
  const name = input.name?.trim();
  if (!name) return { state };
  if (!state.inspirations) state.inspirations = [];
  const item: InspirationSource = {
    id: uid("ins"),
    name,
    type: input.type,
    url: input.url?.trim() || undefined,
    note: input.note?.trim() || undefined,
    createdAt: nowIso(),
  };
  state.inspirations.push(item);
  return { state, id: item.id };
}

export function deleteInspiration(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.inspirations = state.inspirations.filter((i) => i.id !== id);
  return state;
}

export function updatePillars(s: BrainState, pillars: ContentPillar[]): BrainState {
  const state = clone(s);
  state.pillars = pillars.map((p) => ({
    id: p.id || uid("pil"),
    name: p.name?.trim() || "عمود",
    description: p.description?.trim() || undefined,
    topics: (p.topics ?? []).map((t) => ({
      id: t.id || uid("ptp"),
      name: t.name?.trim() || "",
      subtopics: (t.subtopics ?? []).filter((x) => x.trim()),
    })),
  }));
  return state;
}

export function addGoal(
  s: BrainState,
  input: {
    title: string;
    type: Goal["type"];
    targetDate?: string;
    linkedMessageId?: string;
    roleId?: string;
    why?: string;
    milestones?: { title: string; date?: string }[];
  }
): R {
  const state = clone(s);
  const goal: Goal = {
    id: uid("goal"),
    title: input.title,
    why: input.why,
    type: input.type,
    linkedMessageId: input.linkedMessageId,
    roleId: input.roleId,
    targetDate: input.targetDate,
    createdAt: nowIso(),
    milestones: (input.milestones ?? []).map((m) => ({
      id: uid("mil"),
      title: m.title,
      date: m.date,
      done: false,
    })),
    checkins: [],
  };
  state.goals.push(goal);
  return { state, id: goal.id };
}

export function updateGoal(s: BrainState, id: string, patch: Partial<Goal>): BrainState {
  const state = clone(s);
  const target = state.goals.find((g) => g.id === id);
  if (!target) return { ...state } as BrainState;
  Object.assign(target, patch);
  return state;
}

export function deleteGoal(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.goals = state.goals.filter((g) => g.id !== id);
  return state;
}

export function addMilestone(
  s: BrainState,
  goalId: string,
  title: string,
  date?: string
): BrainState {
  const state = clone(s);
  const goal = state.goals.find((g) => g.id === goalId);
  if (goal && title.trim()) {
    goal.milestones.push({
      id: uid("mil"),
      title: title.trim(),
      date,
      done: false,
    });
  }
  return state;
}

export function toggleMilestone(s: BrainState, goalId: string, milestoneId: string): BrainState {
  const state = clone(s);
  const goal = state.goals.find((g) => g.id === goalId);
  const milestone = goal?.milestones.find((m) => m.id === milestoneId);
  if (milestone) milestone.done = !milestone.done;
  if (milestone?.done && goal) {
    const event: IdentityEvent = {
      id: uid("evt"),
      date: nowIso(),
      title: `حققت معلم: ${milestone.title}`,
      kind: "milestone",
    };
    state.identityTimeline.push(event);
  }
  return state;
}

export function deleteMilestone(s: BrainState, goalId: string, milestoneId: string): BrainState {
  const state = clone(s);
  const goal = state.goals.find((g) => g.id === goalId);
  if (goal) goal.milestones = goal.milestones.filter((m) => m.id !== milestoneId);
  return state;
}

export function checkinGoal(
  s: BrainState,
  goalId: string,
  input: {
    date: string;
    status: CheckinStatus | null;
    reflection: string;
    inControl?: boolean;
    reasonTag?: string;
  }
): BrainState {
  const state = clone(s);
  const goal = state.goals.find((g) => g.id === goalId);
  if (!goal) return state;
  const existing = goal.checkins.findIndex(
    (c) => c.date === input.date
  );
  
  if (input.status === null) {
    if (existing >= 0) {
      goal.checkins.splice(existing, 1);
    }
  } else {
    const entry: GoalCheckin = {
      date: input.date,
      status: input.status,
      reflection: input.reflection,
      inControl: input.inControl,
      reasonTag: input.reasonTag,
    };
    if (existing >= 0) goal.checkins[existing] = entry;
    else goal.checkins.push(entry);
  }
  return state;
}

export function saveDraft(s: BrainState, text: string): BrainState {
  const state = clone(s);
  const prev = state.message;
  if (text.trim() && text !== prev.draft) {
    prev.history.push({
      id: uid("snap"),
      draft: text,
      clarity: clarityScore(state),
      savedAt: nowIso(),
    });
  }
  prev.draft = text;
  return state;
}

export function updateMessageTitle(s: BrainState, title: string): BrainState {
  const state = clone(s);
  state.message.title = title;
  return state;
}

export function refineDraft(s: BrainState, text: string): BrainState {
  const state = clone(s);
  state.message.history.push({
    id: uid("snap"),
    draft: state.message.draft,
    clarity: clarityScore(state),
    savedAt: nowIso(),
  });
  state.message.draft = text;
  return state;
}

export function addPillar(s: BrainState, input: { title: string; description: string }): R {
  const state = clone(s);
  const pillar: MessagePillar = {
    id: uid("pil"),
    title: input.title,
    description: input.description,
  };
  state.message.pillars.push(pillar);
  return { state, id: pillar.id };
}

export function updatePillar(
  s: BrainState,
  id: string,
  patch: Partial<MessagePillar>
): BrainState {
  const state = clone(s);
  const target = state.message.pillars.find((p) => p.id === id);
  if (target) Object.assign(target, patch);
  return state;
}

export function removePillar(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.message.pillars = state.message.pillars.filter((p) => p.id !== id);
  return state;
}

export function reorderPillar(s: BrainState, id: string, dir: -1 | 1): BrainState {
  const state = clone(s);
  const pills = state.message.pillars;
  const i = pills.findIndex((p) => p.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= pills.length) return state;
  [pills[i], pills[j]] = [pills[j], pills[i]];
  return state;
}

export function toggleEvidence(
  s: BrainState,
  kind: "problem" | "content" | "skill",
  id: string
): BrainState {
  const state = clone(s);
  const msg = state.message;
  if (kind === "problem") {
    msg.evidenceProblemIds =
      msg.evidenceProblemIds.includes(id)
        ? msg.evidenceProblemIds.filter((x) => x !== id)
        : [...msg.evidenceProblemIds, id];
  } else if (kind === "content") {
    msg.evidenceContentIds =
      msg.evidenceContentIds.includes(id)
        ? msg.evidenceContentIds.filter((x) => x !== id)
        : [...msg.evidenceContentIds, id];
  } else {
    msg.evidenceSkillIds =
      msg.evidenceSkillIds.includes(id)
        ? msg.evidenceSkillIds.filter((x) => x !== id)
        : [...msg.evidenceSkillIds, id];
  }
  return state;
}

export function promoteCluster(
  s: BrainState,
  cluster: IntersectionCluster
): BrainState {
  const state = clone(s);
  const suggestion = intersectionSuggestion(cluster, state);
  const label = intersectionLabel(cluster, state);
  if (!state.message.draft.trim()) {
    state.message.draft = `رسالتي: ${suggestion}`;
    state.message.history.push({
      id: uid("snap"),
      draft: state.message.draft,
      clarity: clarityScore(state),
      savedAt: nowIso(),
    });
  }
  const pillarTitle = label;
  if (!state.message.pillars.some((p) => p.title === pillarTitle)) {
    state.message.pillars.push({
      id: uid("pil"),
      title: pillarTitle,
      description: suggestion,
    });
  }
  return state;
}

export function updateUser(
  s: BrainState,
  patch: Partial<Pick<import("@/lib/types").User, "name" | "messageDraft" | "avatarUrl">>
): BrainState {
  const state = clone(s);
  if (patch.name !== undefined) state.user.name = patch.name;
  if (patch.messageDraft !== undefined) state.user.messageDraft = patch.messageDraft;
  if (patch.avatarUrl !== undefined) state.user.avatarUrl = patch.avatarUrl;
  return state;
}

export function updatePersona(
  s: BrainState,
  side: "current" | "target",
  patch: { text?: string; traits?: string[] }
): BrainState {
  const state = clone(s);
  const persona = side === "current" ? state.user.currentPersona : state.user.targetPersona;
  if (patch.text !== undefined) persona.text = patch.text;
  if (patch.traits !== undefined) persona.traits = patch.traits;
  return state;
}

export function traitToGoal(s: BrainState, trait: string): R {
  const state = clone(s);
  const goal: Goal = {
    id: uid("goal"),
    title: `أصبح ${trait}`,
    type: "identity",
    createdAt: nowIso(),
    milestones: [],
    checkins: [],
  };
  state.goals.push(goal);
  return { state, id: goal.id };
}

export function addIdentityEvent(
  s: BrainState,
  input: { title: string; kind?: IdentityEvent["kind"]; date?: string }
): BrainState {
  const state = clone(s);
  state.identityTimeline.push({
    id: uid("evt"),
    date: input.date ?? nowIso(),
    title: input.title,
    kind: input.kind ?? "first",
  });
  return state;
}

export function deleteIdentityEvent(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.identityTimeline = state.identityTimeline.filter((e) => e.id !== id);
  return state;
}

export function addNote(
  s: BrainState,
  input: {
    title: string;
    content: string;
    tags: string[];
    interestIds: string[];
    problemIds: string[];
    skillIds: string[];
  }
): R {
  const state = clone(s);
  const note: Note = {
    id: uid("nte"),
    title: input.title,
    content: input.content,
    tags: input.tags,
    interestIds: input.interestIds,
    problemIds: input.problemIds,
    skillIds: input.skillIds,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  state.notes.push(note);
  return { state, id: note.id };
}

export function updateNote(s: BrainState, id: string, patch: Partial<Note>): BrainState {
  const state = clone(s);
  const target = state.notes.find((n) => n.id === id);
  if (target) {
    Object.assign(target, patch, { updatedAt: nowIso() });
  }
  return state;
}

export function deleteNote(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.notes = state.notes.filter((n) => n.id !== id);
  return state;
}

export function addWeeklyReview(
  s: BrainState,
  input: {
    weekStart?: string;
    wins: string[];
    struggles: string[];
    lessons: string[];
    selfDiscovery: string;
    nextWeekFocus: string;
    mood?: number;
    goalsCheckIn?: GoalReviewCheckin[];
    statsSummary?: WeeklyReviewStatsSummary;
    aiPerspective?: string;
  }
): R {
  const state = clone(s);
  const weekStart = input.weekStart || startOfWeek(new Date());
  const review = {
    id: uid("rev"),
    weekStart,
    wins: input.wins,
    struggles: input.struggles,
    lessons: input.lessons,
    selfDiscovery: input.selfDiscovery,
    nextWeekFocus: input.nextWeekFocus,
    mood: input.mood,
    goalsCheckIn: input.goalsCheckIn,
    statsSummary: input.statsSummary,
    aiPerspective: input.aiPerspective,
    createdAt: nowIso(),
  };

  const existingIdx = state.weeklyReviews.findIndex((r) => r.weekStart === weekStart);
  if (existingIdx >= 0) {
    state.weeklyReviews[existingIdx] = { ...state.weeklyReviews[existingIdx], ...review, id: state.weeklyReviews[existingIdx].id };
  } else {
    state.weeklyReviews.push(review);
  }

  state.reviewDraft = null;
  pushNotification(state, {
    type: "system",
    title: "مراجعة الأسبوع اتعملت ✓",
    message: "سجّلت أسبوعك — الستريك متظبط وملاحظات جديدة اتحفظت.",
    actionUrl: "/review",
  });
  return { state, id: review.id };
}

export function deleteWeeklyReview(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.weeklyReviews = (state.weeklyReviews || []).filter((r) => r.id !== id);
  return state;
}

export function saveReviewDraft(
  s: BrainState,
  draft: WeeklyReviewDraft
): BrainState {
  const state = clone(s);
  state.reviewDraft = draft;
  return state;
}

export function clearReviewDraft(s: BrainState): BrainState {
  const state = clone(s);
  state.reviewDraft = null;
  return state;
}

export function captureIdentitySnapshot(
  s: BrainState,
  source: "manual" | "auto" = "manual"
): R {
  const state = clone(s);
  const snapshot = {
    id: uid("snap"),
    date: nowIso(),
    source,
    current: {
      text: state.user.currentPersona.text,
      traits: [...state.user.currentPersona.traits],
    },
    target: {
      text: state.user.targetPersona.text,
      traits: [...state.user.targetPersona.traits],
    },
  };
  state.identitySnapshots = [...state.identitySnapshots, snapshot].slice(-6);
  return { state, id: snapshot.id };
}

export function setUser(s: BrainState, patch: Partial<BrainState["user"]>): BrainState {
  const state = clone(s);
  Object.assign(state.user, patch);
  return state;
}

export function completeOnboarding(
  s: BrainState,
  input: {
    name: string;
    interestNames: string[];
    problemTitle: string;
    problemArea: string;
    problemStory: string;
    why: string;
  }
): BrainState {
  const state = clone(s);
  state.onboarded = true;
  state.user.name = input.name;
  state.user.messageDraft = input.why;
  state.message.draft = input.why;
  state.message.history.push({
    id: uid("snap"),
    draft: input.why,
    clarity: clarityScore(state),
    savedAt: nowIso(),
  });
  if (input.problemTitle.trim()) {
    const problem = {
      id: uid("prb"),
      title: input.problemTitle,
      area: input.problemArea || "عام",
      personalStory: input.problemStory,
      status: "active" as const,
      priority: "medium" as const,
      lessons: [] as string[],
      createdAt: nowIso(),
    };
    state.problems.push(problem);

    const newInterestIds = [];
    for (const name of input.interestNames) {
      let interest = state.interests.find(i => i.name.trim() === name.trim());
      if (!interest) {
        interest = {
          id: uid("int"),
          name: name.trim(),
          category: "عام",
          color: "#8b5cf6",
          enthusiasm: 7,
          timeInvestedHrs: 0,
          relatedSkillIds: [],
          relatedProblemIds: [],
          
          createdAt: nowIso()
        };
        state.interests.push(interest);
      }
      newInterestIds.push(interest.id);
    }

    for (const interestId of newInterestIds) {
      const interest = state.interests.find((i) => i.id === interestId);
      if (interest) interest.relatedProblemIds.push(problem.id);
    }
  }
  return state;
}

export function resetAll(): BrainState {
  return emptyBrain();
}

export function seedExamples(s: BrainState): BrainState {
  return s;
}

export function parkInterest(
  s: BrainState,
  input: {
    name: string;
    originalInterestId?: string;
    category?: string;
    description: string;
    whyParked: ParkedItem["whyParked"];
    pinned?: boolean;
    importance?: number;
    reviveConditions?: { type: ReviveCondition["type"]; description: string; targetDate?: string; goalMilestoneId?: string }[];
    sourceExperimentId?: string;
  }
): R {
  const state = clone(s);
  const item: ParkedItem = {
    id: uid("park"),
    name: input.name,
    originalInterestId: input.originalInterestId,
    category: input.category,
    description: input.description,
    whyParked: input.whyParked,
    parkDate: nowIso(),
    reviveConditions: (input.reviveConditions ?? []).map((c) => ({
      id: uid("rc"),
      type: c.type,
      description: c.description,
      targetDate: c.targetDate,
      goalMilestoneId: c.goalMilestoneId,
    })),
    status: "incubating",
    pinned: input.pinned ?? false,
    importance: Math.max(1, Math.min(10, input.importance ?? 5)),
    visitCount: 0,
    lastVisitDate: nowIso(),
    sourceExperimentId: input.sourceExperimentId,
  };
  state.parkedItems.push(item);
  if (input.originalInterestId) {
    const interest = state.interests.find((i) => i.id === input.originalInterestId);
    if (interest) {
      interest.enthusiasm = Math.max(1, interest.enthusiasm - 2);
      state.interests = state.interests.filter((i) => i.id !== input.originalInterestId);
    }
  }
  return { state, id: item.id };
}

export function updateParkedItem(
  s: BrainState,
  id: string,
  patch: Partial<ParkedItem>
): BrainState {
  const state = clone(s);
  const target = state.parkedItems.find((p) => p.id === id);
  if (target) Object.assign(target, patch);
  return state;
}

export function touchParked(s: BrainState, id: string): BrainState {
  const state = clone(s);
  const target = state.parkedItems.find((p) => p.id === id);
  if (target) {
    target.lastVisitDate = nowIso();
    target.visitCount += 1;
  }
  return state;
}

export function addReviveCondition(
  s: BrainState,
  itemId: string,
  cond: { type: ReviveCondition["type"]; description: string; targetDate?: string; goalMilestoneId?: string }
): BrainState {
  const state = clone(s);
  const target = state.parkedItems.find((p) => p.id === itemId);
  if (target && target.reviveConditions.length < 3) {
    target.reviveConditions.push({
      id: uid("rc"),
      type: cond.type,
      description: cond.description,
      targetDate: cond.targetDate,
      goalMilestoneId: cond.goalMilestoneId,
    });
  }
  return state;
}

export function removeReviveCondition(
  s: BrainState,
  itemId: string,
  condId: string
): BrainState {
  const state = clone(s);
  const target = state.parkedItems.find((p) => p.id === itemId);
  if (target) target.reviveConditions = target.reviveConditions.filter((c) => c.id !== condId);
  return state;
}

export function toggleReviveConditionMet(
  s: BrainState,
  itemId: string,
  condId: string
): BrainState {
  const state = clone(s);
  const target = state.parkedItems.find((p) => p.id === itemId);
  const cond = target?.reviveConditions.find((c) => c.id === condId);
  if (cond) cond.met = !cond.met;
  return state;
}

export function reviveParked(s: BrainState, id: string): R {
  let state = clone(s);
  const item = state.parkedItems.find((p) => p.id === id);
  if (!item || item.status !== "incubating") return { state };
  let interestId = item.originalInterestId;
  if (interestId && state.interests.some((i) => i.id === interestId)) {
    const interest = state.interests.find((i) => i.id === interestId)!;
    interest.revivedFromParkedAt = nowIso();
    interest.enthusiasm = Math.min(10, interest.enthusiasm + 2);
  } else {
    const created = addInterest(state, {
      name: item.name,
      category: item.category ?? "عاد من الحضانة",
      color: "#fbbf24",
      enthusiasm: Math.max(1, Math.min(10, Math.round(item.importance * 0.8))),
    });
    state = created.state;
    interestId = created.id;
    const interest = state.interests.find((i) => i.id === interestId)!;
    interest.revivedFromParkedAt = nowIso();
  }
  item.status = "revived";
  item.revivedAt = nowIso();
  item.revivedInterestId = interestId;
  item.lastVisitDate = nowIso();
  item.visitCount += 1;
  return { state, id: interestId };
}

export function graduateParked(
  s: BrainState,
  id: string,
  input: { noteText: string; skillName?: string }
): R {
  let state = clone(s);
  const item = state.parkedItems.find((p) => p.id === id);
  if (!item || item.status !== "incubating") return { state };
  const note = addNote(state, {
    title: `${item.name} — شكرًا على أثرك`,
    content: input.noteText.trim() || `فصول اتعلمتها من ${item.name}:\n-`,
    tags: ["شكر"],
    interestIds: item.originalInterestId ? [item.originalInterestId] : [],
    problemIds: [],
    skillIds: [],
  });
  state = note.state;
  item.status = "graduated";
  item.graduatedNoteId = note.id;
  item.lastVisitDate = nowIso();
  item.visitCount += 1;
  if (input.skillName?.trim()) {
    const skill = addSkill(state, {
      name: input.skillName.trim(),
      type: "evergreen",
      level: 2,
      proof: [`اتعلمته من ${item.name} وقسطه للراحة`],
    });
    state = skill.state;
    item.graduatedSkillId = skill.id;
  }
  return { state, id: note.id };
}

export function releaseParked(
  s: BrainState,
  id: string,
  farewellNote: string
): BrainState {
  const state = clone(s);
  const target = state.parkedItems.find((p) => p.id === id);
  if (target && target.status === "incubating") {
    target.status = "released";
    target.farewellNote = farewellNote.trim();
    target.releasedAt = nowIso();
    target.lastVisitDate = nowIso();
    target.visitCount += 1;
  }
  return state;
}

export function recoverParked(s: BrainState, id: string): BrainState {
  const state = clone(s);
  const target = state.parkedItems.find((p) => p.id === id);
  if (target && target.status === "released") {
    target.status = "incubating";
    target.releasedAt = undefined;
    target.farewellNote = undefined;
    target.lastVisitDate = nowIso();
  }
  return state;
}

export function deleteParked(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.parkedItems = state.parkedItems.filter((p) => p.id !== id);
  return state;
}

export function confirmIncubatorRitual(s: BrainState, monthKey: string): BrainState {
  const state = clone(s);
  if (!state.incubatorRituals.some((r) => r.monthKey === monthKey)) {
    const ritual: IncubatorRitual = { id: uid("rit"), monthKey, doneAt: nowIso() };
    state.incubatorRituals.push(ritual);
  }
  return state;
}

export function startExperiment(
  s: BrainState,
  input: { interestName: string; hypothesis?: string; durationDays?: number }
): R {
  const state = clone(s);
  const active = state.experiments.filter((e) => !e.verdict).length;
  if (active >= MAX_ACTIVE_EXPERIMENTS) return { state };
  const exp: Experiment = {
    id: uid("exp"),
    interestName: input.interestName.trim(),
    hypothesis: input.hypothesis?.trim() || "لو جربته 30 يوم هعرف لو هو ليّا ولا لأ.",
    startDate: nowIso(),
    durationDays: input.durationDays ?? 30,
    dailyLogs: [],
    checkpoints: {},
  };
  state.experiments.push(exp);
  return { state, id: exp.id };
}

export function logExperiment(
  s: BrainState,
  expId: string,
  input: { minutes: number; energy: number; note?: string }
): BrainState {
  const state = clone(s);
  const exp = state.experiments.find((e) => e.id === expId);
  if (!exp || exp.verdict) return state;
  const day = new Date().toISOString().slice(0, 10);
  const existing = exp.dailyLogs.find((l) => l.date === day);
  if (existing) {
    existing.minutes = input.minutes;
    existing.energy = input.energy;
    if (input.note !== undefined) existing.note = input.note || undefined;
  } else {
    exp.dailyLogs.push({ id: uid("lg"), date: day, minutes: input.minutes, energy: input.energy, note: input.note || undefined });
  }
  return state;
}

export function saveCheckpoint(
  s: BrainState,
  expId: string,
  day: 10 | 20 | 30,
  evalData: CheckpointEval
): BrainState {
  const state = clone(s);
  const exp = state.experiments.find((e) => e.id === expId);
  if (!exp || exp.verdict) return state;
  exp.checkpoints = { ...exp.checkpoints, [`day${day}`]: evalData };
  return state;
}

export function decideExperiment(
  s: BrainState,
  expId: string,
  verdict: Experiment["verdict"],
  opts?: { skillName?: string }
): R {
  let state = clone(s);
  const exp = state.experiments.find((e) => e.id === expId);
  if (!exp) return { state };
  const stats = experimentStatsLocal(exp);
  let outcomeId: string | undefined;
  if (verdict === "promote") {
    const created = addInterest(state, {
      name: exp.interestName,
      category: "من المختبر",
      color: "#8b5cf6",
      enthusiasm: Math.max(1, Math.min(10, Math.round(stats.avgEnergy * 2))),
    });
    state = created.state;
    outcomeId = created.id;
    const interest = state.interests.find((i) => i.id === created.id)!;
    interest.timeInvestedHrs = Math.round((stats.totalMinutes / 60) * 10) / 10;
    exp.createdInterestId = created.id;
    if (opts?.skillName?.trim()) {
      const skill = addSkill(state, {
        name: opts.skillName.trim(),
        type: "evergreen",
        level: 2,
        proof: [`تجربة ٣٠ يوم في المختبر (${Math.round(stats.totalMinutes)} دقيقة)`],
      });
      state = skill.state;
      interest.relatedSkillIds.push(skill.id!);
    }
  } else if (verdict === "park") {
    const parked = parkInterest(state, {
      name: exp.interestName,
      description: `قرار مبني على بيانات مش مزاج — تجربة فعلية ٣٠ يوم (${Math.round(stats.totalMinutes)} دقيقة، متوسط طاقة ${Math.round(stats.avgEnergy * 10) / 10}/5) بتقول إنها تهدى في الحضانة.`,
      whyParked: "done",
      sourceExperimentId: exp.id,
      importance: Math.max(1, Math.min(10, Math.round(stats.avgEnergy * 1.5))),
    });
    state = parked.state;
    outcomeId = parked.id;
    exp.parkedItemId = parked.id;
  }
  exp.verdict = verdict;
  exp.decidedAt = nowIso();
  return { state, id: outcomeId };
}

function experimentStatsLocal(exp: Experiment): { totalMinutes: number; avgEnergy: number } {
  const logs = exp.dailyLogs;
  const totalMinutes = logs.reduce((s, l) => s + l.minutes, 0);
  const avgEnergy = logs.length ? logs.reduce((s, l) => s + l.energy, 0) / logs.length : 0;
  return { totalMinutes, avgEnergy };
}

export function setExperimentFarewell(
  s: BrainState,
  expId: string,
  farewell: string
): BrainState {
  const state = clone(s);
  const exp = state.experiments.find((e) => e.id === expId);
  if (exp) exp.farewellNote = farewell.trim();
  return state;
}

export function saveLabReport(s: BrainState, expId: string): R {
  let state = clone(s);
  const exp = state.experiments.find((e) => e.id === expId);
  if (!exp) return { state };
  const stats = experimentStatsLocal(exp);
  const report = [
    `تجربة ٣٠ يوم: ${exp.interestName}`,
    `الفرضية: ${exp.hypothesis}`,
    `الدقائق الكلية: ${Math.round(stats.totalMinutes)} · متوسط الطاقة: ${Math.round(stats.avgEnergy * 10) / 10}/5`,
    ...([10, 20, 30] as const)
      .map((d) => {
        const c = exp.checkpoints[`day${d}`];
        if (!c) return "";
        return `يوم ${d}: فضول=${c.stillCurious ? "✓" : "✗"} · حفر=${c.toleratedGrind}/5 · تعلم=${c.learnedFast}/5 · رابط رسائلي=${c.seeMessageLink ? "✓" : "✗"}${c.note ? ` — ${c.note}` : ""}`;
      })
      .filter(Boolean),
    `القرار: ${exp.verdict ?? "لسه مكتمل"}`,
  ].join("\n\n");
  const note = addNote(state, {
    title: `تقرير المختبر: ${exp.interestName}`,
    content: report,
    tags: ["تقرير", "مختبر"],
    interestIds: exp.createdInterestId ? [exp.createdInterestId] : [],
    problemIds: [],
    skillIds: [],
  });
  state = note.state;
  exp.reportNoteId = note.id;
  return { state, id: note.id };
}

export function saveLifeWheelSnapshot(
  s: BrainState,
  input: {
    values: Record<string, number>;
    reviewId?: string;
    note?: string;
    problems?: Record<string, string>;
  }
): R {
  const state = clone(s);
  const values: Record<string, number> = {};
  for (const role of state.roles) {
    const v = input.values[role.id];
    values[role.id] = v === undefined ? 5 : Math.max(0, Math.min(10, Math.round(v)));
  }
  const snap: LifeWheelSnapshot = {
    id: uid("wheel"),
    at: nowIso(),
    reviewId: input.reviewId,
    values,
    note: input.note?.trim() || undefined,
  };
  state.lifeWheel.push(snap);
  for (const role of state.roles) {
    const text = (input.problems?.[role.id] ?? "").trim();
    if (!text) continue;
    state.problems.push({
      id: uid("prb"),
      title: text,
      area: role.name,
      personalStory: "",
      status: "active",
      priority: "medium",
      lessons: [],
      createdAt: nowIso(),
    });
  }
  return { state, id: snap.id };
}

export function updateRole(
  s: BrainState,
  id: string,
  patch: Partial<Pick<LifeRole, "name" | "emoji">>
): BrainState {
  const state = clone(s);
  const target = state.roles.find((r) => r.id === id);
  if (!target) return state;
  if (patch.name !== undefined) target.name = patch.name.trim();
  if (patch.emoji !== undefined) target.emoji = patch.emoji;
  return state;
}

export function addRole(s: BrainState, input: { name: string; emoji?: string }): R {
  const state = clone(s);
  const role: LifeRole = {
    id: uid("role"),
    name: input.name.trim(),
    emoji: input.emoji?.trim() || "⭐",
  };
  state.roles.push(role);
  return { state, id: role.id };
}

export function deleteRole(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.roles = state.roles.filter((r) => r.id !== id);
  return state;
}

export function resetRoles(s: BrainState): BrainState {
  const state = clone(s);
  state.roles = DEFAULT_LIFE_ROLES.map((r) => ({
    id: uid("role"),
    name: r.name,
    emoji: r.emoji,
    isDefault: true,
  }));
  return state;
}

export function openValueDuel(s: BrainState, date?: string): R {
  const state = clone(s);
  const day = (date ?? new Date().toISOString().slice(0, 10)).slice(0, 10);
  const existing = state.valueDuels.find((d) => d.date === day);
  if (existing) return { state, id: existing.id };
  if (state.values.length < 2) return { state };
  const leastFought = [...state.values].sort((a, b) => a.duels - b.duels);
  const entropy = day.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const a = leastFought[entropy % leastFought.length];
  const rest = leastFought.filter((v) => v.id !== a.id);
  const b = rest[(entropy >> 3) % rest.length];
  if (!a || !b) return { state };
  const duel: ValueDuel = {
    id: uid("duel"),
    date: day,
    a: a.id,
    b: b.id,
  };
  state.valueDuels.push(duel);
  return { state, id: duel.id };
}

export function resolveValueDuel(s: BrainState, duelId: string, pick: "a" | "b"): BrainState {
  const state = clone(s);
  const duel = state.valueDuels.find((d) => d.id === duelId);
  if (!duel || duel.pick || duel.skipped) return state;
  duel.pick = pick;
  const winnerId = pick === "a" ? duel.a : duel.b;
  const loserId = pick === "a" ? duel.b : duel.a;
  const winner = state.values.find((v) => v.id === winnerId);
  const loser = state.values.find((v) => v.id === loserId);
  if (winner) {
    winner.weight += 2;
    winner.duels += 1;
  }
  if (loser) {
    loser.weight = Math.max(0, loser.weight - 1);
    loser.duels += 1;
  }
  return state;
}

export function skipValueDuel(s: BrainState, duelId: string): BrainState {
  const state = clone(s);
  const duel = state.valueDuels.find((d) => d.id === duelId);
  if (!duel || duel.pick || duel.skipped) return state;
  duel.skipped = true;
  return state;
}

export function generateWeekSlice(s: BrainState, weekKey: string): R {
  const state = clone(s);
  const existingActive = state.focus.filter((f) => f.weekKey === weekKey);
  if (existingActive.length > 0) return { state, id: undefined };
  const candidates = weekCandidates(state, weekKey);
  if (!candidates.length) return { state, id: undefined };
  for (const c of candidates.slice(0, 5)) {
    state.focus.push({
      id: uid("foc"),
      weekKey,
      title: c.title,
      source: c.source,
      sourceId: c.sourceId,
      committed: false,
      days: [],
    });
  }
  return { state, id: candidates.length ? state.focus[state.focus.length - 1].id : undefined };
}

function weekCandidates(
  s: BrainState,
  weekKey: string
): { title: string; source: FocusSource; sourceId?: string }[] {
  const out: { title: string; source: FocusSource; sourceId?: string }[] = [];
  const latestReview = [...s.weeklyReviews].sort((a, b) => b.weekStart.localeCompare(a.weekStart))[0];
  if (latestReview) {
    if (latestReview.nextWeekFocus.trim()) {
      out.push({ title: latestReview.nextWeekFocus.trim(), source: "review", sourceId: latestReview.id });
    }
    const weird = latestReview.struggles[0];
    if (weird) out.push({ title: `عالج المطب: ${weird}`, source: "review", sourceId: latestReview.id });
  }
  const prevWeek = [...s.weeklyReviews].sort((a, b) => b.weekStart.localeCompare(a.weekStart)).find((r) => r.weekStart < weekKey);
  for (const g of s.goals.filter((x) => !x.archived)) {
const recent = g.checkins
      .filter((c) => c.date < weekKey)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    if (recent && (recent.status === "missed" || recent.status === "partial")) {
      out.push({ title: `حدّد مصير هدف: ${g.title}`, source: "goal", sourceId: g.id });
    }
  }
  if (prevWeek) {
    const focusGuys = s.lifeWheel
      .filter((sn) => (sn.reviewId ?? "") === prevWeek.id)
      .sort((a, b) => b.at.localeCompare(a.at))[0];
    if (focusGuys) {
      const roleId = Object.entries(focusGuys.values).sort((a, b) => b[1] - a[1])[0]?.[0];
      const role = s.roles.find((r) => r.id === roleId);
      if (role) out.push({ title: `روق خانة «${role.name}» ${role.emoji}`, source: "wheel", sourceId: role.id });
    }
  }
  const activeExp = s.experiments.filter((e) => !e.verdict)[0];
  if (activeExp) out.push({ title: `جلسة مختبر: ${activeExp.interestName}`, source: "lab", sourceId: activeExp.id });
  if (!out.length) out.push({ title: "حدد هدف الأسبوع من المراجعة الأسبوعية", source: "compass" });
  return out;
}

export function addFocus(
  s: BrainState,
  weekKey: string,
  title: string,
  source: FocusSource,
  sourceId?: string
): R {
  const state = clone(s);
  const dup = state.focus.find(
    (f) =>
      f.weekKey === weekKey &&
      f.source === source &&
      (sourceId ? f.sourceId === sourceId : f.title === title)
  );
  if (dup) return { state, id: dup.id };
  state.focus.push({
    id: uid("foc"),
    weekKey,
    title,
    source,
    sourceId,
    committed: false,
    days: [],
  });
  return { state, id: state.focus[state.focus.length - 1].id };
}

export function reorderFocus(s: BrainState, weekKey: string, id: string, dir: -1 | 1): BrainState {
  const state = clone(s);
  const items = state.focus.filter((f) => f.weekKey === weekKey && !f.dismissed);
  const idx = items.findIndex((f) => f.id === id);
  const to = idx + dir;
  if (idx < 0 || to < 0 || to >= items.length) return state;
  const [moved] = state.focus.splice(state.focus.findIndex((f) => f.id === id), 1);
  const target = items[to];
  state.focus.splice(state.focus.findIndex((f) => f.id === target.id), 0, moved);
  return state;
}

export function commitFocus(s: BrainState, id: string, committed: boolean): BrainState {
  const state = clone(s);
  const item = state.focus.find((f) => f.id === id);
  if (item) item.committed = committed;
  return state;
}

export function toggleFocusDay(s: BrainState, id: string, date: string): BrainState {
  const state = clone(s);
  const item = state.focus.find((f) => f.id === id);
  if (!item) return state;
  const isCurrentlyChecked = item.days.includes(date);
  
  if (isCurrentlyChecked) {
    item.days = item.days.filter((d) => d !== date);
  } else {
    item.days = [...item.days, date].sort();
  }

  if (item.source === "goal" && item.sourceId) {
    const goal = state.goals.find(g => g.id === item.sourceId);
    if (goal) {
      const existing = goal.checkins.findIndex((c) => c.date === date);
      if (isCurrentlyChecked) {
        if (existing >= 0) {
          goal.checkins.splice(existing, 1);
        }
      } else {
        if (existing >= 0) {
          goal.checkins[existing].status = "done";
          if (!goal.checkins[existing].reflection) {
            goal.checkins[existing].reflection = "من الإيقاع الأسبوعي";
          }
        } else {
          goal.checkins.push({
            date: date,
            status: "done",
            reflection: "من الإيقاع الأسبوعي"
          });
        }
      }
    }
  }

  return state;
}

export function dismissFocus(s: BrainState, id: string): BrainState {
  const state = clone(s);
  const item = state.focus.find((f) => f.id === id);
  if (item) item.dismissed = true;
  return state;
}

export function reviveFocus(s: BrainState, id: string): BrainState {
  const state = clone(s);
  const item = state.focus.find((f) => f.id === id);
  if (item) item.dismissed = false;
  return state;
}

export function completeWeekWrap(s: BrainState, weekKey: string, nextFocus: string): R {
  const state = clone(s);
  const day = state.reviewDraft && state.reviewDraft.weekStart === weekKey ? state.reviewDraft : null;
  const latestReview = [...state.weeklyReviews].sort((a, b) => b.weekStart.localeCompare(a.weekStart))[0];
  if (!day && latestReview && latestReview.weekStart === weekKey) return { state, id: undefined };
  const draft: WeeklyReviewDraft = day ?? {
    weekStart: weekKey,
    step: 3,
    wins: [],
    struggles: [],
    lessons: [],
    self: "",
    next: "",
    goalsCheckIn: state.goals.filter((g) => !g.archived).map((g) => ({ goalId: g.id, status: "done" as const })),
  };
  draft.next = nextFocus;
  draft.step = Math.max(draft.step, 4);
  state.reviewDraft = draft;
  return { state, id: draft.weekStart };
}

// ──────────────────────────────────────────
// BOOK ACTIONS
// ──────────────────────────────────────────

export function addBook(
  s: BrainState,
  input: {
    title: string;
    author: string;
    status: import("@/lib/types").BookStatus;
    coverEmoji?: string;
    coverImageUrl?: string;
    totalPages?: number;
    pagesRead?: number;
    problemIds?: string[];
    interestIds?: string[];
    keyTakeaways?: string[];
    rating?: number;
    notes?: string;
  }
): R {
  const state = clone(s);
  const book: import("@/lib/types").Book = {
    id: uid("book"),
    title: input.title.trim(),
    author: input.author.trim(),
    status: input.status,
    coverEmoji: input.coverEmoji || "📚",
    coverImageUrl: input.coverImageUrl?.trim() || undefined,
    totalPages: input.totalPages && input.totalPages > 0 ? input.totalPages : undefined,
    pagesRead: input.pagesRead !== undefined && input.pagesRead >= 0 ? input.pagesRead : undefined,
    problemIds: input.problemIds ?? [],
    interestIds: input.interestIds ?? [],
    keyTakeaways: input.keyTakeaways ?? [],
    rating: input.rating,
    notes: input.notes,
    startedAt: input.status === "reading" ? nowIso() : undefined,
    finishedAt: input.status === "done" ? nowIso() : undefined,
    createdAt: nowIso(),
  };
  state.books = [...(state.books || []), book];
  return { state, id: book.id };
}

export function updateBook(
  s: BrainState,
  id: string,
  patch: Partial<Omit<import("@/lib/types").Book, "id" | "createdAt">>
): R {
  const state = clone(s);
  state.books = (state.books || []).map((b) =>
    b.id === id ? { ...b, ...patch } : b
  );
  return { state };
}

export function deleteBook(s: BrainState, id: string): R {
  const state = clone(s);
  state.books = (state.books || []).filter((b) => b.id !== id);
  return { state };
}
export function promoteAiIntersection(
  s: BrainState,
  title: string,
  explanation: string
): BrainState {
  const state = clone(s);
  if (!state.message.draft.trim()) {
    state.message.draft = "??????: " + explanation;
    state.message.history.push({
      id: uid("snap"),
      draft: state.message.draft,
      clarity: clarityScore(state),
      savedAt: nowIso(),
    });
  }
  if (!state.message.pillars.some((p) => p.title === title)) {
    state.message.pillars.push({
      id: uid("pil"),
      title: title,
      description: explanation,
    });
  }
  return state;
}

export function saveJournalEntry(s: BrainState, date: string, content: string): BrainState {
  const state = clone(s);
  const existing = state.journal.find(j => j.date === date);
  if (existing) {
    existing.content = content;
    existing.updatedAt = nowIso();
  } else {
    state.journal.push({
      id: uid("jrn"),
      date,
      content,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
  }
  return state;
}

export function deleteJournalEntry(s: BrainState, date: string): BrainState {
  const state = clone(s);
  state.journal = (state.journal || []).filter((j) => j.date !== date);
  return state;
}

export function saveClaritySession(
  s: BrainState,
  answers: Record<string, string>,
  opts?: {
    actionItems?: { id: string; text: string; done: boolean }[];
    keyInsights?: string[];
  }
): BrainState {
  const state = clone(s);
  if (!state.claritySessions) state.claritySessions = [];
  state.claritySessions.push({
    id: uid("clr"),
    createdAt: nowIso(),
    answers,
    actionItems: opts?.actionItems,
    keyInsights: opts?.keyInsights,
  });
  return state;
}

export function toggleCompassActionItem(
  s: BrainState,
  sessionId: string,
  itemId: string
): BrainState {
  const state = clone(s);
  const sess = (state.claritySessions ?? []).find((c) => c.id === sessionId);
  if (sess && sess.actionItems) {
    const item = sess.actionItems.find((i) => i.id === itemId);
    if (item) item.done = !item.done;
  }
  return state;
}

export function addNotification(
  s: BrainState,
  input: {
    type: AppNotificationType;
    title: string;
    message: string;
    actionUrl?: string;
    createdAt?: string;
  }
): BrainState {
  const state = clone(s);
  pushNotification(state, input);
  return state;
}

/** Push a batch of time-based reminders; already-delivered keys are skipped. */
export function syncReminders(
  s: BrainState,
  reminders: {
    key: string;
    type: AppNotificationType;
    title: string;
    message: string;
    actionUrl?: string;
  }[]
): BrainState {
  const existing = new Set((s.notifications ?? []).map((n) => n.key).filter(Boolean));
  const fresh = reminders.filter((r) => !existing.has(r.key));
  if (fresh.length === 0) return s;
  const state = clone(s);
  for (const r of fresh) pushNotification(state, r);
  return state;
}

export function deleteNotification(s: BrainState, notificationId: string): BrainState {
  const state = clone(s);
  state.notifications = (state.notifications ?? []).filter((n) => n.id !== notificationId);
  return state;
}

export function markAsRead(s: BrainState, notificationId: string): BrainState {
  const state = clone(s);
  const n = (state.notifications ?? []).find((x) => x.id === notificationId);
  if (n) n.read = true;
  return state;
}

export function markAllAsRead(s: BrainState): BrainState {
  const state = clone(s);
  state.notifications = (state.notifications ?? []).map((n) => ({ ...n, read: true }));
  return state;
}

export function clearOldNotifications(s: BrainState): BrainState {
  const state = clone(s);
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  state.notifications = (state.notifications ?? []).filter(
    (n) => new Date(n.createdAt).getTime() >= cutoff
  );
  return state;
}

export function setSettings(s: BrainState, patch: Partial<AppSettings>): BrainState {
  const state = clone(s);
  state.settings = { ...state.settings, ...patch };
  return state;
}

export function toggleValue(s: BrainState, valueName: string): BrainState {
  const state = clone(s);
  const v = state.values.find((x) => x.name === valueName);
  if (v) {
    v.weight = v.weight >= 100 ? 0 : 100;
  } else {
    state.values.push({ id: uid("val"), name: valueName, weight: 100, duels: 0 });
  }
  return state;
}

export function updateSwot(s: BrainState, category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats', items: string[]): BrainState { const state = clone(s); if (!state.swot) { state.swot = { strengths: [], weaknesses: [], opportunities: [], threats: [] }; } state.swot[category] = items; return state; }

export function updateSwotTows(s: BrainState, quadrant: 'so' | 'wo' | 'st' | 'wt', items: string[]): BrainState {
  const state = clone(s);
  if (!state.swot) {
    state.swot = { strengths: [], weaknesses: [], opportunities: [], threats: [] };
  }
  if (!state.swot.tows) {
    state.swot.tows = { so: [], wo: [], st: [], wt: [] };
  }
  state.swot.tows[quadrant] = items;
  return state;
}

  export function deleteClaritySession(s: BrainState, sessionId: string): BrainState {
    const state = clone(s);
    if (!state.claritySessions) return state;
    state.claritySessions = state.claritySessions.filter(session => session.id !== sessionId);
    return state;
  }

// ──────────────────────────────────────────
// PLANNER ACTIONS (Study & Course Planner)
// ──────────────────────────────────────────

/** Max lessons the shift engine will pack onto a single day. */
const PLANNER_DAY_CAPACITY = 4;

export function addCourse(
  s: BrainState,
  input: { title: string; color: string; description?: string; skillId?: string }
): R {
  const state = clone(s);
  const title = input.title?.trim();
  if (!title) return { state };
  if (!state.courses) state.courses = [];
  const course: Course = {
    id: uid("crs"),
    title,
    color: input.color || "violet",
    description: input.description?.trim() || undefined,
    createdAt: nowIso(),
    skillId: input.skillId || undefined,
  };
  state.courses.push(course);
  return { state, id: course.id };
}

export function updateCourse(
  s: BrainState,
  id: string,
  patch: Partial<Pick<Course, "title" | "color" | "description" | "skillId">>
): BrainState {
  const state = clone(s);
  const course = state.courses.find((c) => c.id === id);
  if (!course) return state;
  if (patch.title !== undefined && patch.title.trim()) course.title = patch.title.trim();
  if (patch.color !== undefined) course.color = patch.color;
  if (patch.description !== undefined) course.description = patch.description.trim() || undefined;
  if (patch.skillId !== undefined) course.skillId = patch.skillId || undefined;
  return state;
}

export function deleteCourse(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.courses = (state.courses ?? []).filter((c) => c.id !== id);
  state.lessons = (state.lessons ?? []).filter((l) => l.courseId !== id);
  return state;
}

export function addCourseLesson(
  s: BrainState,
  input: { courseId: string; title: string; scheduledDate?: string | null }
): R {
  const state = clone(s);
  if (!state.courses?.some((c) => c.id === input.courseId)) return { state };
  const title = input.title?.trim();
  if (!title) return { state };
  if (!state.lessons) state.lessons = [];
  const order =
    state.lessons
      .filter((l) => l.courseId === input.courseId)
      .reduce((max, l) => Math.max(max, l.order), -1) + 1;
  const lesson: Lesson = {
    id: uid("lsn"),
    courseId: input.courseId,
    title,
    scheduledDate: input.scheduledDate ?? null,
    completed: false,
    order,
  };
  state.lessons.push(lesson);
  return { state, id: lesson.id };
}

/**
 * Bulk importer: paste a whole syllabus (one lesson per line).
 * Empty lines are ignored and duplicate titles inside the same course are skipped.
 */
export function addCourseLessons(
  s: BrainState,
  input: { courseId: string; titles: string[] }
): R {
  const state = clone(s);
  if (!state.courses?.some((c) => c.id === input.courseId)) return { state };
  if (!state.lessons) state.lessons = [];
  let order =
    state.lessons
      .filter((l) => l.courseId === input.courseId)
      .reduce((max, l) => Math.max(max, l.order), -1) + 1;
  const seen = new Set(
    state.lessons.filter((l) => l.courseId === input.courseId).map((l) => l.title.trim())
  );
  let lastId: string | undefined;
  for (const raw of input.titles) {
    const title = raw.trim();
    if (!title || seen.has(title)) continue;
    seen.add(title);
    const lesson: Lesson = {
      id: uid("lsn"),
      courseId: input.courseId,
      title,
      scheduledDate: null,
      completed: false,
      order: order++,
    };
    state.lessons.push(lesson);
    lastId = lesson.id;
  }
  return { state, id: lastId };
}

export function updateCourseLesson(
  s: BrainState,
  id: string,
  patch: Partial<Pick<Lesson, "title" | "courseId">>
): BrainState {
  const state = clone(s);
  const lesson = state.lessons.find((l) => l.id === id);
  if (!lesson) return state;
  if (patch.title !== undefined && patch.title.trim()) lesson.title = patch.title.trim();
  if (patch.courseId !== undefined) lesson.courseId = patch.courseId;
  return state;
}

export function deleteCourseLesson(s: BrainState, id: string): BrainState {
  const state = clone(s);
  state.lessons = (state.lessons ?? []).filter((l) => l.id !== id);
  return state;
}

export function scheduleLesson(s: BrainState, id: string, day: string | null): BrainState {
  const state = clone(s);
  const lesson = state.lessons.find((l) => l.id === id);
  if (lesson) lesson.scheduledDate = day;
  return state;
}

export function scheduleLessons(s: BrainState, ids: string[], day: string | null): BrainState {
  const state = clone(s);
  const set = new Set(ids);
  for (const lesson of state.lessons) {
    if (set.has(lesson.id)) lesson.scheduledDate = day;
  }
  return state;
}

export function toggleLessonComplete(s: BrainState, id: string): R {
  const state = clone(s);
  const lesson = state.lessons?.find((l) => l.id === id);
  if (!lesson) return { state };
  lesson.completed = !lesson.completed;
  lesson.completedAt = lesson.completed ? nowIso() : undefined;
  lesson.completedDate = lesson.completed ? today() : undefined;
  if (lesson.completed) {
    state.xp = (state.xp || 0) + 15;
  } else {
    state.xp = Math.max(0, (state.xp || 0) - 15);
  }

  // Two-way atomic sync: Update any schedule slot linked to this lesson!
  // If completing a future-scheduled lesson today, move its future slot to today so the schedule reflects reality.
  const t = today();
  const futureSlotsToMove: WeeklyScheduleSlot[] = [];

  if (state.weeklySchedules) {
    Object.values(state.weeklySchedules).forEach((wk) => {
      Object.entries(wk.slots || {}).forEach(([dateStr, daySlots]) => {
        Object.entries(daySlots || {}).forEach(([hourKey, slotsVal]) => {
          const arr = Array.isArray(slotsVal) ? slotsVal : (slotsVal ? [slotsVal] : []);
          for (let i = arr.length - 1; i >= 0; i--) {
            const slot = arr[i];
            const matches =
              slot.linkedId === lesson.id ||
              (slot.type === "study" &&
                (slot.title.includes(lesson.title) ||
                  lesson.title.includes(
                    slot.title.replace(/^\[.*?\]\s*/, "").replace(/^درس:\s*/, "").trim()
                  )));
            if (!matches) continue;

            if (!slot.linkedId) slot.linkedId = lesson.id;
            if (lesson.completed && dateStr > t && Array.isArray(slotsVal)) {
              const [moved] = slotsVal.splice(i, 1);
              moved.completed = true;
              futureSlotsToMove.push(moved);
            } else {
              slot.completed = lesson.completed;
            }
          }
        });
      });
    });
  }

  if (lesson.completed && lesson.scheduledDate && lesson.scheduledDate > t) {
    lesson.scheduledDate = t;
  }

  if (lesson.completed && futureSlotsToMove.length > 0) {
    const todayWeekKey = startOfWeek(new Date(t + "T00:00:00"));
    const todayWeek = getOrInitWeekSchedule(state, todayWeekKey);
    const nowH = Math.min(23, Math.max(0, new Date().getHours()));
    const todayArr = getSlotsArray(todayWeek, t, nowH);
    futureSlotsToMove.forEach((sl) => {
      sl.hour = nowH;
      sl.timeLabel = formatHourHelper(nowH);
      sl.startTime = undefined;
      sl.endTime = undefined;
      sl.endHour = undefined;
      todayArr.push(sl);
    });
  }

  return { state, id: lesson.id };
}

/**
 * The cascade / shift engine.
 * With `scope.fromDay`, every uncompleted lesson sitting on that exact day moves
 * forward. Without it, every uncompleted lesson scheduled before today moves.
 * Lessons keep their original order and are packed onto the next days (max 4/day).
 */
export function shiftLessons(s: BrainState, scope: { fromDay?: string } = {}): R {
  const state = clone(s);
  if (!state.lessons) state.lessons = [];
  const td = today();
  const movable = state.lessons
    .filter(
      (l) =>
        !l.completed &&
        l.scheduledDate !== null &&
        (scope.fromDay ? l.scheduledDate === scope.fromDay : l.scheduledDate < td)
    )
    .sort(
      (a, b) =>
        (a.scheduledDate ?? "").localeCompare(b.scheduledDate ?? "") || a.order - b.order
    );
  if (!movable.length) return { state };

  const movableIds = new Set(movable.map((l) => l.id));
  const load = new Map<string, number>();
  for (const l of state.lessons) {
    if (l.scheduledDate && !movableIds.has(l.id)) {
      load.set(l.scheduledDate, (load.get(l.scheduledDate) ?? 0) + 1);
    }
  }

  let cursor = scope.fromDay ? addDays(scope.fromDay, 1) : td;
  let current = load.get(cursor) ?? 0;
  for (const lesson of movable) {
    while (current >= PLANNER_DAY_CAPACITY) {
      cursor = addDays(cursor, 1);
      current = load.get(cursor) ?? 0;
    }
    lesson.scheduledDate = cursor;
    load.set(cursor, current + 1);
    current += 1;
  }
  return { state, id: movable[0].id };
}

export function addAiVaultItems(
  s: BrainState,
  items: Array<{
    title: string;
    description?: string;
    kind: "idea" | "problem" | "intersection";
    source?: string;
    tags?: string[];
  }>
): R {
  const state = clone(s);
  if (!state.aiVault) state.aiVault = [];
  const seen = new Set(state.aiVault.map((i) => `${i.kind}:${i.title.trim()}`));
  for (const item of items) {
    const key = `${item.kind}:${item.title.trim()}`;
    if (!item.title?.trim() || seen.has(key)) continue;
    seen.add(key);
    state.aiVault.unshift({
      id: uid("aivault"),
      title: item.title.trim(),
      description: item.description?.trim(),
      kind: item.kind,
      source: item.source,
      tags: item.tags || [],
      createdAt: nowIso(),
    });
  }
  return { state };
}

export function deleteAiVaultItem(s: BrainState, id: string): R {
  const state = clone(s);
  if (!state.aiVault) state.aiVault = [];
  state.aiVault = state.aiVault.filter((i) => i.id !== id);
  return { state };
}

export function clearAiVault(
  s: BrainState,
  kind?: "idea" | "problem" | "intersection"
): R {
  const state = clone(s);
  if (!state.aiVault) state.aiVault = [];
  if (kind) {
    state.aiVault = state.aiVault.filter((i) => i.kind !== kind);
  } else {
    state.aiVault = [];
  }
  return { state };
}


export function addStreakLog(
  s: BrainState,
  title: string,
  date?: string,
  category?: "planner" | "schedule" | "problem" | "goal" | "journal" | "studio" | "review" | "manual"
): R {
  const state = clone(s);
  if (!state.streakLogs) state.streakLogs = [];
  const d = date || today();
  const id = uid("streak");
  state.streakLogs.unshift({
    id,
    date: d,
    title: title.trim(),
    category: category || "manual",
    createdAt: nowIso(),
  });
  return { state, id };
}

export function removeStreakLog(s: BrainState, id: string): R {
  const state = clone(s);
  if (!state.streakLogs) state.streakLogs = [];
  state.streakLogs = state.streakLogs.filter((item) => item.id !== id);
  return { state };
}

// -------------------------------------------------------------
// PRIORITIES & DAILY RHYTHM ACTIONS
// -------------------------------------------------------------

export function addPriority(
  s: BrainState,
  input: {
    title: string;
    description?: string;
    level?: PriorityLevel;
    timeEstimateMinutes?: number;
    timeBlock?: PriorityTimeBlock;
    frequency?: PriorityFrequency;
    targetDays?: number[];
    weeklyTargetCount?: number;
    dailyTargetCount?: number;
    linkedType?: "passion" | "goal" | "problem" | "skill" | "custom";
    linkedId?: string;
    linkedTitle?: string;
  }
): R {
  const state = clone(s);
  if (!state.priorities) state.priorities = [];
  const id = uid("pr");
  const item: PriorityItem = {
    id,
    title: input.title.trim(),
    description: input.description?.trim() || undefined,
    level: input.level || "must",
    timeEstimateMinutes: input.timeEstimateMinutes || 30,
    timeBlock: input.timeBlock || "anytime",
    frequency: input.frequency || "daily",
    targetDays: input.targetDays ?? [0, 1, 2, 3, 4, 5, 6],
    weeklyTargetCount: input.weeklyTargetCount ?? 3,
    dailyTargetCount: Math.max(1, input.dailyTargetCount || 1),
    goals: [],
    dailyCompletions: {},
    timeSpentMinutes: {},
    linkedType: input.linkedType,
    linkedId: input.linkedId,
    linkedTitle: input.linkedTitle,
    completedDates: [],
    archived: false,
    order: state.priorities.length,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  state.priorities.push(item);
  return { state, id };
}

export function updatePriority(
  s: BrainState,
  id: string,
  patch: Partial<PriorityItem>
): R {
  const state = clone(s);
  if (!state.priorities) state.priorities = [];
  const idx = state.priorities.findIndex((p) => p.id === id);
  if (idx !== -1) {
    state.priorities[idx] = {
      ...state.priorities[idx],
      ...patch,
      dailyTargetCount: patch.dailyTargetCount ? Math.max(1, patch.dailyTargetCount) : state.priorities[idx].dailyTargetCount || 1,
      updatedAt: nowIso(),
    };
  }
  return { state, id };
}

export function deletePriority(s: BrainState, id: string): R {
  const state = clone(s);
  if (!state.priorities) state.priorities = [];
  state.priorities = state.priorities.filter((p) => p.id !== id);
  return { state };
}

export function archivePriority(s: BrainState, id: string): R {
  const state = clone(s);
  if (!state.priorities) state.priorities = [];
  const p = state.priorities.find((item) => item.id === id);
  if (p) {
    p.archived = !p.archived;
    p.updatedAt = nowIso();
  }
  return { state, id };
}

/**
 * Resolves standard Islamic prayer index (1 to 5):
 * 1: صلاة الفجر (Fajr)
 * 2: صلاة الظهر / الجمعة (Dhuhr / Jumu'ah)
 * 3: صلاة العصر (Asr)
 * 4: صلاة المغرب (Maghrib)
 * 5: صلاة العشاء (Isha)
 */
export function getPrayerIndex(title: string): number | null {
  if (!title) return null;
  const t = title.toLowerCase();
  if (t.includes("فجر")) return 1;
  if (t.includes("ظهر") || t.includes("جمعة") || t.includes("جمعه")) return 2;
  if (t.includes("عصر")) return 3;
  if (t.includes("مغرب")) return 4;
  if (t.includes("عشاء") || t.includes("عشا")) return 5;
  return null;
}

/**
 * Determines whether a schedule slot is a fixed background anchor (routine or work shifts)
 * vs an actionable task to be performed and checked off.
 */
export function isFixedScheduleSlot(slot: { type?: ScheduleBlockType; title?: string }): boolean {
  if (!slot || !slot.type) return false;
  if (slot.type === "routine") return true;
  if (slot.type === "work") {
    const t = (slot.title || "").trim().toLowerCase();
    if (!t) return true;
    return t.includes("دوام") || t.includes("عمل روتيني") || t === "عمل" || t === "شغل";
  }
  return false;
}

/**
 * Two-way sync: Syncs priority prayer completion back to schedule slots
 */
function syncPriorityPrayerToSchedule(
  state: BrainState,
  date: string,
  targetCount: number,
  specificPrayerIndex?: number | null
) {
  if (!state.weeklySchedules) return;
  Object.values(state.weeklySchedules).forEach((wk) => {
    const daySlots = wk.slots?.[date];
    if (!daySlots) return;

    Object.values(daySlots).forEach((sVal) => {
      const arr: WeeklyScheduleSlot[] = Array.isArray(sVal) ? sVal : sVal ? [sVal as WeeklyScheduleSlot] : [];
      arr.forEach((slot) => {
        const pIdx = getPrayerIndex(slot.title);
        if (pIdx !== null || slot.type === "prayer") {
          const idx = pIdx || 1;
          if (specificPrayerIndex !== undefined && specificPrayerIndex !== null) {
            if (idx === specificPrayerIndex) {
              slot.completed = targetCount > 0;
            }
          } else {
            slot.completed = idx <= targetCount;
          }
        }
      });
    });
  });
}

/**
 * Two-way sync: Syncs schedule prayer slot completion to priorities
 */
function syncSchedulePrayerToPriorities(state: BrainState, date: string, week: WeeklyScheduleWeek) {
  if (!state.priorities) return;
  const daySlots = week.slots?.[date] || {};
  const prayerSlots: { slot: WeeklyScheduleSlot; pIndex: number }[] = [];

  Object.values(daySlots).forEach((sVal) => {
    const sArr: WeeklyScheduleSlot[] = Array.isArray(sVal) ? sVal : sVal ? [sVal as WeeklyScheduleSlot] : [];
    sArr.forEach((s) => {
      const idx = getPrayerIndex(s.title);
      if (idx !== null || s.type === "prayer") {
        prayerSlots.push({ slot: s, pIndex: idx || 0 });
      }
    });
  });

  const completedCount = prayerSlots.filter((ps) => ps.slot.completed).length;

  state.priorities.forEach((p) => {
    const pTitle = (p.title || "").toLowerCase();
    const isFivePrayers =
      p.dailyTargetCount === 5 ||
      pTitle.includes("الصلوات") ||
      pTitle.includes("صلوات") ||
      pTitle.includes("الصلوات الخمس") ||
      pTitle.includes("صلاة") ||
      pTitle.includes("ربنا") ||
      pTitle.includes("الله") ||
      pTitle.includes("دين") ||
      pTitle.includes("عبادة");

    if (isFivePrayers) {
      if (!p.dailyCompletions) p.dailyCompletions = {};
      if (!p.completedDates) p.completedDates = [];
      p.dailyCompletions[date] = completedCount;
      const targetThreshold = Math.min(p.dailyTargetCount || 5, prayerSlots.length > 0 ? prayerSlots.length : 1);
      if (completedCount >= targetThreshold || completedCount >= 1) {
        if (!p.completedDates.includes(date)) p.completedDates.push(date);
      } else {
        p.completedDates = p.completedDates.filter((d) => d !== date);
      }
    }

    const pIdx = getPrayerIndex(pTitle);
    if (pIdx !== null) {
      const ps = prayerSlots.find((item) => item.pIndex === pIdx);
      if (ps) {
        if (!p.dailyCompletions) p.dailyCompletions = {};
        if (!p.completedDates) p.completedDates = [];
        if (ps.slot.completed) {
          p.dailyCompletions[date] = 1;
          if (!p.completedDates.includes(date)) p.completedDates.push(date);
        } else {
          p.dailyCompletions[date] = 0;
          p.completedDates = p.completedDates.filter((d) => d !== date);
        }
      }
    }

    (p.goals || []).forEach((g) => {
      const gTitle = (g.title || "").toLowerCase();
      const isGoalFivePrayers =
        g.dailyTargetCount === 5 ||
        gTitle.includes("الصلوات") ||
        gTitle.includes("صلوات") ||
        gTitle.includes("الصلوات الخمس") ||
        gTitle.includes("صلاة") ||
        gTitle.includes("ربنا") ||
        gTitle.includes("الله") ||
        gTitle.includes("دين") ||
        gTitle.includes("عبادة");

      if (isGoalFivePrayers) {
        if (!g.dailyCompletions) g.dailyCompletions = {};
        if (!g.completedDates) g.completedDates = [];
        g.dailyCompletions[date] = completedCount;
        const targetThreshold = Math.min(g.dailyTargetCount || 5, prayerSlots.length > 0 ? prayerSlots.length : 1);
        if (completedCount >= targetThreshold || completedCount >= 1) {
          if (!g.completedDates.includes(date)) g.completedDates.push(date);
        } else {
          g.completedDates = g.completedDates.filter((d) => d !== date);
        }
      }

      const gIdx = getPrayerIndex(gTitle);
      if (gIdx !== null) {
        const ps = prayerSlots.find((item) => item.pIndex === gIdx);
        if (ps) {
          if (!g.dailyCompletions) g.dailyCompletions = {};
          if (!g.completedDates) g.completedDates = [];
          if (ps.slot.completed) {
            g.dailyCompletions[date] = 1;
            if (!g.completedDates.includes(date)) g.completedDates.push(date);
          } else {
            g.dailyCompletions[date] = 0;
            g.completedDates = g.completedDates.filter((d) => d !== date);
          }
        }
      }
    });
  });
}

export function togglePriorityForDate(
  s: BrainState,
  id: string,
  date: string
): R {
  const state = clone(s);
  if (!state.priorities) state.priorities = [];
  const p = state.priorities.find((item) => item.id === id);
  if (p) {
    if (!p.completedDates) p.completedDates = [];
    if (!p.dailyCompletions) p.dailyCompletions = {};
    if (!p.timeSpentMinutes) p.timeSpentMinutes = {};

    const target = p.dailyTargetCount || 1;
    const isCompleted = p.completedDates.includes(date);

    if (isCompleted) {
      // Uncheck
      p.completedDates = p.completedDates.filter((d) => d !== date);
      p.dailyCompletions[date] = 0;
      p.timeSpentMinutes[date] = 0;
      // Also purge any accidental streakLogs that had been generated for this priority
      if (state.streakLogs) {
        state.streakLogs = state.streakLogs.filter(
          (sl) => !(sl.date === date && sl.title.includes(p.title))
        );
      }
    } else {
      // Mark as completed
      p.completedDates.push(date);
      p.dailyCompletions[date] = target;
      // Auto-credit estimated time if no time logged yet
      if (!p.timeSpentMinutes[date] || p.timeSpentMinutes[date] === 0) {
        p.timeSpentMinutes[date] = p.timeEstimateMinutes || 30;
      }
      // Clean any duplicate streakLogs for this priority to prevent pollution
      if (state.streakLogs) {
        state.streakLogs = state.streakLogs.filter(
          (sl) => !(sl.date === date && sl.title.includes(p.title))
        );
      }
    }
    p.updatedAt = nowIso();

    // Two-way sync: Priorities -> Schedule
    const pTitle = p.title || "";
    const pIdx = getPrayerIndex(pTitle);
    const isFivePrayers =
      p.dailyTargetCount === 5 ||
      pTitle.includes("الصلوات") ||
      pTitle.includes("صلوات") ||
      pTitle.includes("الصلوات الخمس");

    if (isFivePrayers) {
      syncPriorityPrayerToSchedule(state, date, isCompleted ? 0 : target);
    } else if (pIdx !== null) {
      syncPriorityPrayerToSchedule(state, date, isCompleted ? 0 : 1, pIdx);
    }
  }
  return { state, id };
}

export function recordPriorityProgress(
  s: BrainState,
  id: string,
  date: string,
  delta: number
): R {
  const state = clone(s);
  if (!state.priorities) state.priorities = [];
  const p = state.priorities.find((item) => item.id === id);
  if (p) {
    if (!p.completedDates) p.completedDates = [];
    if (!p.dailyCompletions) p.dailyCompletions = {};
    if (!p.timeSpentMinutes) p.timeSpentMinutes = {};

    const target = p.dailyTargetCount || 1;
    const current = p.dailyCompletions[date] || 0;
    const nextCount = Math.max(0, Math.min(target, current + delta));
    const actualDelta = nextCount - current;
    p.dailyCompletions[date] = nextCount;

    // Credit or deduct proportional time with reps
    if (target > 0 && actualDelta !== 0) {
      const minutesPerRep = Math.max(5, Math.round((p.timeEstimateMinutes || 30) / target));
      if (actualDelta > 0) {
        p.timeSpentMinutes[date] = (p.timeSpentMinutes[date] || 0) + (minutesPerRep * actualDelta);
      } else if (actualDelta < 0) {
        p.timeSpentMinutes[date] = Math.max(0, (p.timeSpentMinutes[date] || 0) - (minutesPerRep * Math.abs(actualDelta)));
      }
    }
    if (nextCount === 0) {
      p.timeSpentMinutes[date] = 0;
    }

    if (nextCount >= target) {
      if (!p.completedDates.includes(date)) {
        p.completedDates.push(date);
      }
      // Clean any legacy duplicate streakLogs
      if (state.streakLogs) {
        state.streakLogs = state.streakLogs.filter(
          (sl) => !(sl.date === date && sl.title.includes(p.title))
        );
      }
    } else {
      p.completedDates = p.completedDates.filter((d) => d !== date);
      // When below target, clean any streakLogs for this priority and date
      if (state.streakLogs) {
        state.streakLogs = state.streakLogs.filter(
          (sl) => !(sl.date === date && sl.title.includes(p.title))
        );
      }
    }
    p.updatedAt = nowIso();

    // Two-way sync: Priorities -> Schedule
    const pTitle = p.title || "";
    const pIdx = getPrayerIndex(pTitle);
    const isFivePrayers =
      p.dailyTargetCount === 5 ||
      pTitle.includes("الصلوات") ||
      pTitle.includes("صلوات") ||
      pTitle.includes("الصلوات الخمس");

    if (isFivePrayers) {
      syncPriorityPrayerToSchedule(state, date, nextCount);
    } else if (pIdx !== null) {
      syncPriorityPrayerToSchedule(state, date, nextCount > 0 ? 1 : 0, pIdx);
    }
  }
  return { state, id };
}

export function logPriorityTime(
  s: BrainState,
  id: string,
  date: string,
  minutes: number
): R {
  const state = clone(s);
  if (!state.priorities) state.priorities = [];
  const p = state.priorities.find((item) => item.id === id);
  if (p && minutes > 0) {
    if (!p.timeSpentMinutes) p.timeSpentMinutes = {};
    if (!p.dailyCompletions) p.dailyCompletions = {};
    if (!p.completedDates) p.completedDates = [];

    p.timeSpentMinutes[date] = (p.timeSpentMinutes[date] || 0) + minutes;
    
    // If spent at least the estimated time and not completed yet, advance rep
    const target = p.dailyTargetCount || 1;
    if (p.dailyCompletions[date] === 0) {
      p.dailyCompletions[date] = 1;
      if (target === 1 && !p.completedDates.includes(date)) {
        p.completedDates.push(date);
      }
    }
    p.updatedAt = nowIso();
  }
  return { state, id };
}


export function addPriorityGoal(
  s: BrainState,
  priorityId: string,
  input: {
    title: string;
    dailyTargetCount?: number;
    timeEstimateMinutes?: number;
    timeBlock?: PriorityTimeBlock;
    frequency?: PriorityFrequency;
    targetDays?: number[];
    weeklyTargetCount?: number;
  }
): R {
  const state = clone(s);
  if (!state.priorities) state.priorities = [];
  const p = state.priorities.find((item) => item.id === priorityId);
  if (!p) return { state };
  if (!p.goals) p.goals = [];

  const goalId = uid("prg");
  const newGoal: PriorityGoalItem = {
    id: goalId,
    priorityId,
    title: input.title.trim(),
    dailyTargetCount: Math.max(1, input.dailyTargetCount || 1),
    timeEstimateMinutes: input.timeEstimateMinutes || 30,
    timeBlock: input.timeBlock || "anytime",
    frequency: input.frequency || "daily",
    targetDays: input.targetDays ?? [0, 1, 2, 3, 4, 5, 6],
    weeklyTargetCount: input.weeklyTargetCount ?? 3,
    completedDates: [],
    dailyCompletions: {},
    timeSpentMinutes: {},
    order: p.goals.length,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  p.goals.push(newGoal);
  p.updatedAt = nowIso();
  return { state, id: goalId };
}

export function updatePriorityGoal(
  s: BrainState,
  priorityId: string,
  goalId: string,
  patch: Partial<PriorityGoalItem>
): R {
  const state = clone(s);
  if (!state.priorities) state.priorities = [];
  const p = state.priorities.find((item) => item.id === priorityId);
  if (p && p.goals) {
    const idx = p.goals.findIndex((g) => g.id === goalId);
    if (idx !== -1) {
      p.goals[idx] = {
        ...p.goals[idx],
        ...patch,
        dailyTargetCount: patch.dailyTargetCount ? Math.max(1, patch.dailyTargetCount) : p.goals[idx].dailyTargetCount || 1,
        updatedAt: nowIso(),
      };
      p.updatedAt = nowIso();
    }
  }
  return { state, id: goalId };
}

export function deletePriorityGoal(
  s: BrainState,
  priorityId: string,
  goalId: string
): R {
  const state = clone(s);
  if (!state.priorities) state.priorities = [];
  const p = state.priorities.find((item) => item.id === priorityId);
  if (p && p.goals) {
    p.goals = p.goals.filter((g) => g.id !== goalId);
    p.updatedAt = nowIso();
  }
  return { state };
}

export function togglePriorityGoalForDate(
  s: BrainState,
  priorityId: string,
  goalId: string,
  date: string
): R {
  const state = clone(s);
  if (!state.priorities) state.priorities = [];
  const p = state.priorities.find((item) => item.id === priorityId);
  if (p && p.goals) {
    const g = p.goals.find((item) => item.id === goalId);
    if (g) {
      if (!g.completedDates) g.completedDates = [];
      if (!g.dailyCompletions) g.dailyCompletions = {};
      if (!g.timeSpentMinutes) g.timeSpentMinutes = {};

      const target = g.dailyTargetCount || 1;
      const isCompleted = g.completedDates.includes(date);

      if (isCompleted) {
        g.completedDates = g.completedDates.filter((d) => d !== date);
        g.dailyCompletions[date] = 0;
        g.timeSpentMinutes[date] = 0;
      } else {
        g.completedDates.push(date);
        g.dailyCompletions[date] = target;
        if (!g.timeSpentMinutes[date] || g.timeSpentMinutes[date] === 0) {
          g.timeSpentMinutes[date] = g.timeEstimateMinutes || 30;
        }
      }
      g.updatedAt = nowIso();
      p.updatedAt = nowIso();

      // Two-way sync: Priorities -> Schedule
      const gTitle = g.title || "";
      const gIdx = getPrayerIndex(gTitle);
      const isGoalFivePrayers =
        g.dailyTargetCount === 5 ||
        gTitle.includes("الصلوات") ||
        gTitle.includes("صلوات") ||
        gTitle.includes("الصلوات الخمس");

      if (isGoalFivePrayers) {
        syncPriorityPrayerToSchedule(state, date, isCompleted ? 0 : target);
      } else if (gIdx !== null) {
        syncPriorityPrayerToSchedule(state, date, isCompleted ? 0 : 1, gIdx);
      }
    }
  }
  return { state, id: goalId };
}

export function recordPriorityGoalProgress(
  s: BrainState,
  priorityId: string,
  goalId: string,
  date: string,
  delta: number
): R {
  const state = clone(s);
  if (!state.priorities) state.priorities = [];
  const p = state.priorities.find((item) => item.id === priorityId);
  if (p && p.goals) {
    const g = p.goals.find((item) => item.id === goalId);
    if (g) {
      if (!g.completedDates) g.completedDates = [];
      if (!g.dailyCompletions) g.dailyCompletions = {};
      if (!g.timeSpentMinutes) g.timeSpentMinutes = {};

      const target = g.dailyTargetCount || 1;
      const current = g.dailyCompletions[date] || 0;
      const nextCount = Math.max(0, Math.min(target, current + delta));
      const actualDelta = nextCount - current;
      g.dailyCompletions[date] = nextCount;

      if (target > 0 && actualDelta !== 0) {
        const minutesPerRep = Math.max(5, Math.round((g.timeEstimateMinutes || 30) / target));
        if (actualDelta > 0) {
          g.timeSpentMinutes[date] = (g.timeSpentMinutes[date] || 0) + (minutesPerRep * actualDelta);
        } else if (actualDelta < 0) {
          g.timeSpentMinutes[date] = Math.max(0, (g.timeSpentMinutes[date] || 0) - (minutesPerRep * Math.abs(actualDelta)));
        }
      }

      if (nextCount === 0) {
        g.timeSpentMinutes[date] = 0;
      }

      if (nextCount >= target) {
        if (!g.completedDates.includes(date)) {
          g.completedDates.push(date);
        }
      } else {
        g.completedDates = g.completedDates.filter((d) => d !== date);
      }
      g.updatedAt = nowIso();
      p.updatedAt = nowIso();

      // Two-way sync: Priorities -> Schedule
      const gTitle = g.title || "";
      const gIdx = getPrayerIndex(gTitle);
      const isGoalFivePrayers =
        g.dailyTargetCount === 5 ||
        gTitle.includes("الصلوات") ||
        gTitle.includes("صلوات") ||
        gTitle.includes("الصلوات الخمس");

      if (isGoalFivePrayers) {
        syncPriorityPrayerToSchedule(state, date, nextCount);
      } else if (gIdx !== null) {
        syncPriorityPrayerToSchedule(state, date, nextCount > 0 ? 1 : 0, gIdx);
      }
    }
  }
  return { state, id: goalId };
}

export function logPriorityGoalTime(
  s: BrainState,
  priorityId: string,
  goalId: string,
  date: string,
  minutes: number
): R {
  const state = clone(s);
  if (!state.priorities) state.priorities = [];
  const p = state.priorities.find((item) => item.id === priorityId);
  if (p && p.goals) {
    const g = p.goals.find((item) => item.id === goalId);
    if (g && minutes > 0) {
      if (!g.timeSpentMinutes) g.timeSpentMinutes = {};
      if (!g.dailyCompletions) g.dailyCompletions = {};
      if (!g.completedDates) g.completedDates = [];

      g.timeSpentMinutes[date] = (g.timeSpentMinutes[date] || 0) + minutes;
      const target = g.dailyTargetCount || 1;
      if (g.dailyCompletions[date] === 0) {
        g.dailyCompletions[date] = 1;
        if (target === 1 && !g.completedDates.includes(date)) {
          g.completedDates.push(date);
        }
      }
      g.updatedAt = nowIso();
      p.updatedAt = nowIso();
    }
  }
  return { state, id: goalId };
}

export function deleteAccomplishment(s: BrainState, id: string): R {
  const state = clone(s);

  if (id.startsWith("priority-goal-")) {
    const date = id.slice(-10);
    const middle = id.substring("priority-goal-".length, id.length - 11);
    const p = state.priorities?.find((item) => middle.startsWith(item.id));
    if (p && p.goals) {
      const gId = middle.substring(p.id.length + 1);
      const g = p.goals.find((item) => item.id === gId);
      if (g) {
        g.completedDates = (g.completedDates || []).filter((d) => d !== date);
        if (g.dailyCompletions) g.dailyCompletions[date] = 0;
        if (g.timeSpentMinutes) g.timeSpentMinutes[date] = 0;
        g.updatedAt = nowIso();
        p.updatedAt = nowIso();
      }
    }
  } else if (id.startsWith("streak-log-")) {
    const rawId = id.replace("streak-log-", "");
    if (!state.streakLogs) state.streakLogs = [];
    state.streakLogs = state.streakLogs.filter((item) => item.id !== rawId);
  } else if (id.startsWith("priority-")) {
    const date = id.slice(-10);
    const prId = id.substring("priority-".length, id.length - 11);
    const p = state.priorities?.find((item) => item.id === prId);
    if (p) {
      p.completedDates = (p.completedDates || []).filter((d) => d !== date);
      if (p.dailyCompletions) p.dailyCompletions[date] = 0;
      p.updatedAt = nowIso();
    }
    if (state.streakLogs) {
      state.streakLogs = state.streakLogs.filter(
        (sl) => !(sl.date === date && sl.title.includes(p?.title || ""))
      );
    }
  } else if (id.startsWith("lesson-")) {
    const rawId = id.replace("lesson-", "");
    const l = state.lessons?.find((item) => item.id === rawId);
    if (l) {
      l.completed = false;
      delete l.completedAt;
    }
  } else if (id.startsWith("goal-checkin-")) {
    const date = id.slice(-10);
    const gId = id.substring("goal-checkin-".length, id.length - 11);
    const g = state.goals?.find((item) => item.id === gId);
    if (g && g.checkins) {
      g.checkins = g.checkins.filter((ch) => ch.date !== date);
    }
  } else if (id.startsWith("problem-")) {
    const rawId = id.replace("problem-", "");
    const p = state.problems?.find((item) => item.id === rawId);
    if (p && p.status === "solved") {
      p.status = "solving";
      delete p.solvedAt;
    }
  } else {
    if (!state.streakLogs) state.streakLogs = [];
    state.streakLogs = state.streakLogs.filter((item) => item.id !== id);
  }

  return { state, id };
}


/* =========================================================================
   Weekly Schedule & Time-Blocking Planner Actions
   ========================================================================= */

function getOrInitWeekSchedule(state: BrainState, weekKey: string): WeeklyScheduleWeek {
  if (!state.weeklySchedules) state.weeklySchedules = {};
  if (!state.weeklySchedules[weekKey]) {
    state.weeklySchedules[weekKey] = createDefaultScheduleWeek(weekKey, state);
  }
  const w = state.weeklySchedules[weekKey];
  if (!w.energyLevels) w.energyLevels = {};
  if (!w.slots) w.slots = {};
  if (!w.selfGoals) {
    w.selfGoals = { spiritual: "", physical: "", mental: "", psychological: "", social: "" };
  }
  if (!w.passionRoles) w.passionRoles = [];
  if (!w.otherRoles) w.otherRoles = [];
  return w;
}

export function setWeeklyEnergyLevel(
  s: BrainState,
  weekKey: string,
  date: string,
  level: number
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  if (level <= 0) {
    delete week.energyLevels[date];
  } else {
    week.energyLevels[date] = Math.min(10, Math.max(1, level));
  }
  return { state };
}

export function updateSelfGoal(
  s: BrainState,
  weekKey: string,
  field: SelfGoalCategory,
  goal: string
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  week.selfGoals[field] = goal;
  return { state };
}

export function updateSelfGoalMeta(
  s: BrainState,
  weekKey: string,
  field: SelfGoalCategory,
  durationMinutes?: number,
  weeklyCount?: number
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  if (durationMinutes !== undefined) {
    if (!week.selfGoals.durations) week.selfGoals.durations = {};
    if (durationMinutes <= 0) {
      delete week.selfGoals.durations[field];
    } else {
      week.selfGoals.durations[field] = durationMinutes;
    }
  }
  if (weeklyCount !== undefined) {
    if (!week.selfGoals.weeklyCounts) week.selfGoals.weeklyCounts = {};
    week.selfGoals.weeklyCounts[field] = Math.min(7, Math.max(1, weeklyCount));
  }
  return { state };
}

export function updateSmartSchedulePrefs(
  s: BrainState,
  prefs: AutoScheduleOptions
): R {
  const state = clone(s);
  state.smartSchedulePrefs = { ...(state.smartSchedulePrefs || {}), ...prefs };
  return { state };
}

export function toggleSelfRolePlanned(
  s: BrainState,
  weekKey: string,
  field: string
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  if (!week.selfGoals.planned) week.selfGoals.planned = {};
  week.selfGoals.planned[field] = !week.selfGoals.planned[field];
  return { state };
}

export function toggleWeeklyRolePlanned(
  s: BrainState,
  weekKey: string,
  category: "passion" | "other",
  roleId: string
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const list = category === "passion" ? week.passionRoles : week.otherRoles;
  const role = list.find((r) => r.id === roleId);
  if (role) {
    role.planned = !role.planned;
  }
  return { state, id: roleId };
}

export function addWeeklyRole(
  s: BrainState,
  weekKey: string,
  category: "passion" | "other",
  roleName: string,
  goal: string = "",
  color?: string,
  extra?: Partial<WeeklyRoleGoal>
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const newRole: WeeklyRoleGoal = {
    id: uid("wrole"),
    roleName: roleName.trim(),
    goal: goal.trim(),
    category,
    color: color || (category === "passion" ? "fuchsia" : "sky"),
    planned: false,
    hasSubRoles: extra?.hasSubRoles || false,
    subRoles: extra?.subRoles || [],
    linkedType: extra?.linkedType || "custom",
    linkedId: extra?.linkedId,
    linkedTitle: extra?.linkedTitle,
    targetHours: extra?.targetHours,
  };
  if (category === "passion") {
    week.passionRoles.push(newRole);
  } else {
    week.otherRoles.push(newRole);
  }

  // Propagate newly added role forward to any already-initialized future weeks (k > weekKey)
  const normNewName = newRole.roleName.trim().toLowerCase();
  Object.entries(state.weeklySchedules || {}).forEach(([futureKey, futureWeek]) => {
    if (futureKey <= weekKey || !futureWeek) return;
    const targetList = category === "passion" ? futureWeek.passionRoles : futureWeek.otherRoles;
    if (!targetList) return;
    const alreadyExists = targetList.some(
      (r) => r.roleName.trim().toLowerCase() === normNewName
    );
    if (!alreadyExists) {
      targetList.push({
        ...newRole,
        id: uid("wrole"),
        planned: false,
        subRoles: newRole.subRoles
          ? newRole.subRoles.map((sr) => ({ ...sr, id: uid("wsub"), planned: false }))
          : undefined,
      });
    }
  });

  return { state, id: newRole.id };
}

export function updateWeeklyRole(
  s: BrainState,
  weekKey: string,
  category: "passion" | "other",
  roleId: string,
  patch: Partial<WeeklyRoleGoal>
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const list = category === "passion" ? week.passionRoles : week.otherRoles;
  const role = list.find((r) => r.id === roleId);
  if (role) {
    const previousRoleName = role.roleName.trim().toLowerCase();
    Object.assign(role, patch);
    const updatedRoleName = role.roleName.trim().toLowerCase();

    // Propagate structural/goal/subRole edits forward to all already-initialized future weeks (k > weekKey)
    Object.entries(state.weeklySchedules || {}).forEach(([futureKey, futureWeek]) => {
      if (futureKey <= weekKey || !futureWeek) return;
      const futureList = category === "passion" ? futureWeek.passionRoles : futureWeek.otherRoles;
      if (!futureList) return;
      const match = futureList.find(
        (r) =>
          r.roleName.trim().toLowerCase() === previousRoleName ||
          r.roleName.trim().toLowerCase() === updatedRoleName
      );
      if (match) {
        const existingSubPlannedByTitle = new Map<string, boolean>();
        (match.subRoles || []).forEach((sr) => {
          existingSubPlannedByTitle.set(sr.title.trim().toLowerCase(), Boolean(sr.planned));
        });

        match.roleName = role.roleName;
        match.goal = role.goal;
        match.color = role.color;
        match.hasSubRoles = role.hasSubRoles;
        match.linkedType = role.linkedType;
        match.linkedId = role.linkedId;
        match.linkedTitle = role.linkedTitle;
        match.targetHours = role.targetHours;
        if (role.subRoles) {
          match.subRoles = role.subRoles.map((sr) => ({
            ...sr,
            id: uid("wsub"),
            planned: existingSubPlannedByTitle.get(sr.title.trim().toLowerCase()) ?? false,
          }));
        }
      } else {
        futureList.push({
          ...role,
          id: uid("wrole"),
          planned: false,
          subRoles: role.subRoles
            ? role.subRoles.map((sr) => ({ ...sr, id: uid("wsub"), planned: false }))
            : undefined,
        });
      }
    });
  }
  return { state, id: roleId };
}

export function deleteWeeklyRole(
  s: BrainState,
  weekKey: string,
  category: "passion" | "other",
  roleId: string
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  if (category === "passion") {
    week.passionRoles = week.passionRoles.filter((r) => r.id !== roleId);
  } else {
    week.otherRoles = week.otherRoles.filter((r) => r.id !== roleId);
  }
  return { state, id: roleId };
}

export function toggleWeeklySubRolePlanned(
  s: BrainState,
  weekKey: string,
  category: "passion" | "other",
  roleId: string,
  subRoleId: string
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const list = category === "passion" ? week.passionRoles : week.otherRoles;
  const role = list.find((r) => r.id === roleId);
  if (role && role.subRoles) {
    const sub = role.subRoles.find((sr) => sr.id === subRoleId);
    if (sub) {
      sub.planned = !sub.planned;
    }
  }
  return { state, id: subRoleId };
}

export function copyRolesAndGoalsFromWeek(
  s: BrainState,
  targetWeekKey: string,
  sourceWeekKey?: string
): R {
  const state = clone(s);
  if (!state.weeklySchedules) state.weeklySchedules = {};

  const source = sourceWeekKey
    ? state.weeklySchedules[sourceWeekKey]
    : findLatestWeekSchedule(state.weeklySchedules, targetWeekKey);

  if (!source) return { state };

  const target = getOrInitWeekSchedule(state, targetWeekKey);

  target.selfGoals = {
    spiritual: source.selfGoals?.spiritual || "",
    physical: source.selfGoals?.physical || "",
    mental: source.selfGoals?.mental || "",
    psychological: source.selfGoals?.psychological || "",
    social: source.selfGoals?.social || "",
    planned: {},
    durations: source.selfGoals?.durations ? { ...source.selfGoals.durations } : undefined,
    weeklyCounts: source.selfGoals?.weeklyCounts ? { ...source.selfGoals.weeklyCounts } : undefined,
  };

  target.passionRoles = (source.passionRoles || []).map((r) => ({
    id: uid("wrole"),
    roleName: r.roleName,
    goal: r.goal || "",
    category: "passion" as const,
    color: r.color || "fuchsia",
    planned: false,
    hasSubRoles: r.hasSubRoles,
    subRoles: r.subRoles ? r.subRoles.map((sr) => ({ ...sr, id: uid("wsub"), planned: false })) : undefined,
    linkedType: r.linkedType,
    linkedId: r.linkedId,
    linkedTitle: r.linkedTitle,
    targetHours: r.targetHours,
  }));

  target.otherRoles = (source.otherRoles || []).map((r) => ({
    id: uid("wrole"),
    roleName: r.roleName,
    goal: r.goal || "",
    category: "other" as const,
    color: r.color || "sky",
    planned: false,
    hasSubRoles: r.hasSubRoles,
    subRoles: r.subRoles ? r.subRoles.map((sr) => ({ ...sr, id: uid("wsub"), planned: false })) : undefined,
    linkedType: r.linkedType,
    linkedId: r.linkedId,
    linkedTitle: r.linkedTitle,
    targetHours: r.targetHours,
  }));

  return { state };
}

function getSlotsArray(week: WeeklyScheduleWeek, date: string, hour: number): WeeklyScheduleSlot[] {
  if (!week.slots) week.slots = {};
  if (!week.slots[date]) week.slots[date] = {};
  const current = week.slots[date][hour];
  if (!current) {
    week.slots[date][hour] = [];
    return week.slots[date][hour];
  }
  if (!Array.isArray(current)) {
    week.slots[date][hour] = [current as any];
  }
  return week.slots[date][hour];
}

function syncLinkedLessonDate(
  state: BrainState,
  slot: WeeklyScheduleSlot,
  newDate: string | null
) {
  if (!state.lessons || state.lessons.length === 0) return;
  let lesson = slot.linkedId
    ? state.lessons.find((l) => l.id === slot.linkedId)
    : undefined;

  if (!lesson && (slot.type === "study" || slot.title.startsWith("درس:"))) {
    const normSlot = slot.title
      .replace(/^\[.*?\]\s*/, "")
      .replace(/^درس:\s*/, "")
      .trim()
      .toLowerCase();
    if (normSlot) {
      lesson = state.lessons.find((l) => {
        const normL = l.title.trim().toLowerCase();
        return normL === normSlot || normSlot.includes(normL) || normL.includes(normSlot);
      });
      if (lesson && !slot.linkedId) {
        slot.linkedId = lesson.id;
      }
    }
  }

  if (lesson) {
    lesson.scheduledDate = newDate;
  }
}

export function addScheduleSlot(
  s: BrainState,
  weekKey: string,
  date: string,
  hour: number,
  input: {
    title: string;
    type?: ScheduleBlockType;
    color?: string;
    timeLabel?: string;
    notes?: string;
    linkedId?: string;
    completed?: boolean;
    id?: string;
    dropped?: boolean;
    missedReason?: OverdueReason;
    missedNote?: string;
    endHour?: number;
    durationHours?: number;
    startTime?: string;
    endTime?: string;
  }
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const arr = getSlotsArray(week, date, hour);
  const slot: WeeklyScheduleSlot = {
    id: input.id || uid("slot"),
    hour,
    title: input.title.trim(),
    type: input.type || "custom",
    color: input.color || "violet",
    timeLabel: input.timeLabel,
    startTime: input.startTime,
    endTime: input.endTime,
    notes: input.notes,
    linkedId: input.linkedId,
    completed: input.completed ?? false,
    dropped: input.dropped ?? false,
    missedReason: input.missedReason,
    missedNote: input.missedNote,
    endHour: input.endHour,
    durationHours: input.durationHours,
  };
  arr.push(slot);
  syncLinkedLessonDate(state, slot, date);
  return { state, id: slot.id };
}

export function addMultiDayScheduleSlot(
  s: BrainState,
  startDate: string,
  hour: number,
  daysCount: number,
  input: {
    title: string;
    type?: ScheduleBlockType;
    color?: string;
    timeLabel?: string;
    notes?: string;
    linkedId?: string;
    endHour?: number;
    durationHours?: number;
    startTime?: string;
    endTime?: string;
  }
): R {
  const state = clone(s);
  const count = Math.max(2, Math.min(7, daysCount));
  const cleanTitle = input.title.replace(/\s*\(\d+\/\d+\)\s*$/, "").trim();
  let firstId: string | undefined;

  for (let i = 0; i < count; i++) {
    const dStr = addDays(startDate, i);
    const wkKey = startOfWeek(new Date(dStr + "T00:00:00"));
    const wk = getOrInitWeekSchedule(state, wkKey);
    const arr = getSlotsArray(wk, dStr, hour);
    const slot: WeeklyScheduleSlot = {
      id: uid("slot"),
      hour,
      title: `${cleanTitle} (${i + 1}/${count})`,
      type: input.type || "custom",
      color: input.color || "violet",
      timeLabel: input.timeLabel,
      startTime: input.startTime,
      endTime: input.endTime,
      notes: input.notes,
      linkedId: input.linkedId,
      completed: false,
      endHour: input.endHour,
      durationHours: input.durationHours,
    };
    arr.push(slot);
    if (i === 0) {
      firstId = slot.id;
      syncLinkedLessonDate(state, slot, dStr);
    }
  }

  return { state, id: firstId };
}

export function splitSlotToNextDay(
  s: BrainState,
  weekKey: string,
  date: string,
  hour: number,
  slotId: string
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const arr = getSlotsArray(week, date, hour);
  const slot = arr.find((item) => item.id === slotId);
  if (!slot) return { state };

  const baseTitle = slot.title.replace(/\s*\(\d+\/\d+\)\s*$/, "").trim();
  const wasCompleted = Boolean(slot.completed);

  // Mark today's part as 1/2 completed so today's effort counts toward streak & calendar
  slot.title = `${baseTitle} (1/2)`;
  slot.completed = true;

  if (!wasCompleted) {
    state.xp = (state.xp || 0) + 15;
    if (!state.streakLogs) state.streakLogs = [];
    const checkinId = "slot_" + slot.id;
    if (!state.streakLogs.some((lg) => lg.id === checkinId)) {
      state.streakLogs.push({
        id: checkinId,
        date,
        title: slot.title,
        category: slot.type === "study" ? "planner" : "schedule",
        createdAt: date ? `${date}T12:00:00.000Z` : nowIso(),
      });
    }
  }

  // Create part 2/2 on the next day
  const nextDate = addDays(date, 1);
  const nextWeekKey = startOfWeek(new Date(nextDate + "T00:00:00"));
  const nextWeek = getOrInitWeekSchedule(state, nextWeekKey);
  const nextArr = getSlotsArray(nextWeek, nextDate, hour);
  const nextSlot: WeeklyScheduleSlot = {
    ...slot,
    id: uid("slot"),
    title: `${baseTitle} (2/2)`,
    completed: false,
    dropped: false,
    missedReason: undefined,
    missedNote: undefined,
  };
  nextArr.push(nextSlot);
  syncLinkedLessonDate(state, nextSlot, nextDate);

  return { state, id: nextSlot.id };
}

export function updateScheduleSlot(
  s: BrainState,
  weekKey: string,
  date: string,
  hour: number,
  slotId: string,
  patch: Partial<WeeklyScheduleSlot>
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const arr = getSlotsArray(week, date, hour);
  const slot = arr.find((item) => item.id === slotId);
  if (slot) {
    Object.assign(slot, patch);
  }
  return { state, id: slotId };
}

export function moveScheduleSlot(
  s: BrainState,
  sourceWeekKey: string,
  sourceDate: string,
  sourceHour: number,
  slotId: string,
  targetWeekKey: string,
  targetDate: string,
  targetHour: number,
  patch?: Partial<WeeklyScheduleSlot>
): R {
  const state = clone(s);
  const srcWeek = getOrInitWeekSchedule(state, sourceWeekKey);
  const srcArr = getSlotsArray(srcWeek, sourceDate, sourceHour);
  const slotIdx = srcArr.findIndex((item) => item.id === slotId);

  let slotToMove: WeeklyScheduleSlot | undefined;

  if (slotIdx !== -1) {
    slotToMove = srcArr.splice(slotIdx, 1)[0];
  } else {
    // Fallback: search all hours of that date in sourceWeek
    const daySlots = srcWeek.slots?.[sourceDate] || {};
    for (const hStr of Object.keys(daySlots)) {
      const h = Number(hStr);
      const arr = getSlotsArray(srcWeek, sourceDate, h);
      const idx = arr.findIndex((item) => item.id === slotId);
      if (idx !== -1) {
        slotToMove = arr.splice(idx, 1)[0];
        break;
      }
    }
  }

  if (!slotToMove) return { state, id: slotId };

  // Calculate new duration / endHour if timeLabel was adjusted or shifted
  if (patch) {
    Object.assign(slotToMove, patch);
  }
  slotToMove.hour = targetHour;
  if (slotToMove.durationHours && slotToMove.durationHours > 1) {
    slotToMove.endHour = targetHour + slotToMove.durationHours;
  }

  // Insert into target week & day
  const tgtWeek = targetWeekKey === sourceWeekKey ? srcWeek : getOrInitWeekSchedule(state, targetWeekKey);
  const tgtArr = getSlotsArray(tgtWeek, targetDate, targetHour);
  tgtArr.push(slotToMove);

  // Sync linked lesson's scheduledDate in Study Planner
  syncLinkedLessonDate(state, slotToMove, targetDate);

  return { state, id: slotId };
}

export function renameScheduleSlotsMatchingTitle(
  s: BrainState,
  weekKey: string,
  oldTitle: string,
  newTitle: string,
  extraPatch?: Partial<WeeklyScheduleSlot>
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const normalizedOld = oldTitle.trim().toLowerCase();

  if (week.slots) {
    Object.keys(week.slots).forEach((dateStr) => {
      const daySlots = week.slots![dateStr];
      if (daySlots) {
        Object.keys(daySlots).forEach((hourStr) => {
          const arr = getSlotsArray(week, dateStr, Number(hourStr));
          arr.forEach((slot) => {
            if (slot.title.trim().toLowerCase() === normalizedOld) {
              slot.title = newTitle.trim();
              if (extraPatch) {
                if (extraPatch.color) slot.color = extraPatch.color;
                if (extraPatch.type) slot.type = extraPatch.type;
                if (extraPatch.notes !== undefined) slot.notes = extraPatch.notes;
              }
            }
          });
        });
      }
    });
  }

  return { state, id: newTitle };
}

export function deleteScheduleSlot(
  s: BrainState,
  weekKey: string,
  date: string,
  hour: number,
  slotId: string
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const arr = getSlotsArray(week, date, hour);
  week.slots[date][hour] = arr.filter((item) => item.id !== slotId);
  return { state, id: slotId };
}

export function setSlotMissedReason(
  s: BrainState,
  weekKey: string,
  date: string,
  hour: number,
  slotId: string,
  reason: OverdueReason,
  note?: string
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const arr = getSlotsArray(week, date, hour);
  const slot = arr.find((item) => item.id === slotId);
  if (slot) {
    slot.missedReason = reason;
    if (note !== undefined) slot.missedNote = note;
    // Reward self-reflection XP!
    state.xp = (state.xp || 0) + 5;
  }
  return { state, id: slotId };
}

export function toggleSlotDropped(
  s: BrainState,
  weekKey: string,
  date: string,
  hour: number,
  slotId: string
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const arr = getSlotsArray(week, date, hour);
  const slot = arr.find((item) => item.id === slotId);
  if (slot) {
    slot.dropped = !slot.dropped;
  }
  return { state, id: slotId };
}

export function batchRescheduleOverdueSlots(
  s: BrainState,
  weekKey: string,
  targetDate: string
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const targetWeekKey = startOfWeek(new Date(targetDate + "T00:00:00"));
  const targetWeek = getOrInitWeekSchedule(state, targetWeekKey);

  let movedCount = 0;

  for (const [dateStr, daySlots] of Object.entries(week.slots || {})) {
    if (dateStr >= targetDate) continue;

    for (const [hourStr, slotsVal] of Object.entries(daySlots || {})) {
      const hour = parseInt(hourStr, 10);
      const arr = Array.isArray(slotsVal) ? slotsVal : (slotsVal ? [slotsVal] : []);
      const remaining: WeeklyScheduleSlot[] = [];

      arr.forEach((slot) => {
        if (
          !slot.completed &&
          !slot.dropped &&
          !isFixedScheduleSlot(slot)
        ) {
          const destArr = getSlotsArray(targetWeek, targetDate, hour);
          const movedSlot: WeeklyScheduleSlot = {
            ...slot,
            missedNote: slot.missedNote || `تم ترحيلها من ${dateStr}`,
          };
          destArr.push(movedSlot);
          syncLinkedLessonDate(state, movedSlot, targetDate);
          movedCount++;
        } else {
          remaining.push(slot);
        }
      });

      week.slots[dateStr][hour] = remaining;
    }
  }

  return { state, id: String(movedCount) };
}

export function toggleScheduleSlotCompleted(
  s: BrainState,
  weekKey: string,
  date: string,
  hour: number,
  slotId: string
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const arr = getSlotsArray(week, date, hour);
  const slot = arr.find((item) => item.id === slotId);
  if (slot) {
    slot.completed = !slot.completed;
    if (!state.streakLogs) state.streakLogs = [];
    const checkinId = "slot_" + slot.id;

    // 1. Two-way Atomic Sync with Study Planner (state.lessons)
    let linkedLessonId = slot.linkedId;
    if (!linkedLessonId && state.lessons) {
      const normSlot = slot.title.replace(/^\[.*?\]\s*/, "").replace(/^درس:\s*/, "").trim().toLowerCase();
      const match = state.lessons.find((l) => {
        const normL = l.title.trim().toLowerCase();
        return normL === normSlot || normSlot.includes(normL) || normL.includes(normSlot);
      });
      if (match) {
        linkedLessonId = match.id;
        slot.linkedId = match.id;
      }
    }

    if (linkedLessonId && state.lessons) {
      const lesson = state.lessons.find((l) => l.id === linkedLessonId);
      if (lesson) {
        lesson.completed = slot.completed;
        lesson.completedAt = slot.completed ? (date ? `${date}T12:00:00.000Z` : nowIso()) : undefined;
        lesson.completedDate = slot.completed ? (date || today()) : undefined;
      }
    }

    // 2. Streak logs and XP (avoid duplicates if already counted as a lesson)
    if (slot.completed) {
      state.xp = (state.xp || 0) + 15;
      if (date === today()) {
        // If this slot is linked to a lesson, the lesson is already counted in streak accomplishments,
        // so we DO NOT push a duplicate checkin to streakLogs!
        if (!linkedLessonId) {
          const exists = state.streakLogs.some((l) => l.id === checkinId);
          if (!exists) {
            state.streakLogs.push({
              id: checkinId,
              date,
              title: slot.title,
              category: slot.type === "study" ? "planner" : "schedule",
              createdAt: nowIso(),
            });
          }
        } else {
          // If a streakLog previously existed for this slot, purge it to avoid duplicate display
          state.streakLogs = state.streakLogs.filter((l) => l.id !== checkinId);
        }
      }
    } else {
      state.xp = Math.max(0, (state.xp || 0) - 15);
      state.streakLogs = state.streakLogs.filter((l) => l.id !== checkinId);
    }

    // 3. Two-way sync: Schedule -> Priorities for prayers
    syncSchedulePrayerToPriorities(state, date, week);
  }
  return { state };
}

export function clearWeekScheduleSlots(s: BrainState, weekKey: string): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  week.slots = {};
  return { state };
}

export function applyRoutineTemplate(s: BrainState, weekKey: string): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const template = state.routineTemplate && state.routineTemplate.length > 0
    ? state.routineTemplate
    : DEFAULT_ROUTINE_TEMPLATE;

  template.forEach((item) => {
    const targetDate = addDays(weekKey, item.dayOffset);
    const arr = getSlotsArray(week, targetDate, item.hour);
    const exists = arr.some((st) => st.title === item.title);
    if (!exists) {
      arr.push({
        id: uid("slot_rt"),
        hour: item.hour,
        title: item.title,
        type: item.type,
        color: item.color || "emerald",
        completed: false,
      });
    }
  });

  return { state };
}

export function saveWeekAsRoutineTemplate(s: BrainState, weekKey: string): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const newTemplate: RoutineTemplateSlot[] = [];

  for (let offset = 0; offset < 7; offset++) {
    const targetDate = addDays(weekKey, offset);
    const daySlots = week.slots[targetDate] || {};
    for (const [hourStr, slotsVal] of Object.entries(daySlots)) {
      const hour = parseInt(hourStr, 10);
      const arr = Array.isArray(slotsVal) ? slotsVal : (slotsVal ? [slotsVal] : []);
      arr.forEach((slot) => {
        if (slot && slot.title) {
          newTemplate.push({
            id: uid("tmpl"),
            dayOffset: offset,
            hour,
            title: slot.title,
            type: slot.type,
            color: slot.color,
          });
        }
      });
    }
  }

  state.routineTemplate = newTemplate;
  return { state };
}

export function addRoutineTemplateSlot(
  s: BrainState,
  slot: {
    dayOffset: number; // 0..6 or -1 for all days
    hour: number;
    title: string;
    type: ScheduleBlockType;
    color?: string;
  }
): R {
  const state = clone(s);
  if (!state.routineTemplate) state.routineTemplate = [...DEFAULT_ROUTINE_TEMPLATE];
  if (slot.dayOffset === -1) {
    for (let d = 0; d < 7; d++) {
      state.routineTemplate.push({
        id: uid("tmpl"),
        dayOffset: d,
        hour: slot.hour,
        title: slot.title.trim(),
        type: slot.type,
        color: slot.color || "emerald",
      });
    }
  } else {
    state.routineTemplate.push({
      id: uid("tmpl"),
      dayOffset: slot.dayOffset,
      hour: slot.hour,
      title: slot.title.trim(),
      type: slot.type,
      color: slot.color || "emerald",
    });
  }
  return { state };
}

export function deleteRoutineTemplateSlot(s: BrainState, slotIdOrIndex: string | number): R {
  const state = clone(s);
  if (!state.routineTemplate) state.routineTemplate = [...DEFAULT_ROUTINE_TEMPLATE];
  if (typeof slotIdOrIndex === "number") {
    state.routineTemplate.splice(slotIdOrIndex, 1);
  } else {
    const num = Number(slotIdOrIndex);
    if (!isNaN(num) && slotIdOrIndex !== "" && !slotIdOrIndex.startsWith("tmpl_")) {
      state.routineTemplate.splice(num, 1);
    } else {
      state.routineTemplate = state.routineTemplate.filter((st) => st.id !== slotIdOrIndex);
    }
  }
  return { state };
}

export function resetRoutineTemplateToDefault(s: BrainState): R {
  const state = clone(s);
  state.routineTemplate = [...DEFAULT_ROUTINE_TEMPLATE];
  return { state };
}

export function updateRoutineTemplate(s: BrainState, template: RoutineTemplateSlot[]): R {
  const state = clone(s);
  state.routineTemplate = template;
  return { state };
}


/* =========================================================================
   Routine Rules (Grouped Templates) Actions
   ========================================================================= */

export function addRoutineRule(
  s: BrainState,
  rule: {
    title: string;
    type: ScheduleBlockType;
    color?: string;
    hour: number;
    endHour?: number;
    exactTime?: string;
    days: number[];
  }
): R {
  const state = clone(s);
  if (!state.routineRules) state.routineRules = [...DEFAULT_ROUTINE_RULES];
  const newRule: RoutineRule = {
    id: uid("rr"),
    title: rule.title.trim(),
    type: rule.type,
    color: rule.color || "emerald",
    hour: rule.hour,
    endHour: rule.endHour,
    exactTime: rule.exactTime,
    days: rule.days && rule.days.length > 0 ? rule.days : [0, 1, 2, 3, 4, 5, 6],
  };
  state.routineRules.push(newRule);
  return { state, id: newRule.id };
}

export function updateRoutineRule(
  s: BrainState,
  ruleId: string,
  patch: Partial<RoutineRule>
): R {
  const state = clone(s);
  if (!state.routineRules) state.routineRules = [...DEFAULT_ROUTINE_RULES];
  const r = state.routineRules.find((item) => item.id === ruleId);
  if (r) {
    Object.assign(r, patch);
  }
  return { state, id: ruleId };
}

export function deleteRoutineRule(s: BrainState, ruleId: string): R {
  const state = clone(s);
  if (!state.routineRules) state.routineRules = [...DEFAULT_ROUTINE_RULES];
  state.routineRules = state.routineRules.filter((r) => r.id !== ruleId);
  return { state, id: ruleId };
}

export function resetRoutineRules(s: BrainState): R {
  const state = clone(s);
  state.routineRules = [...DEFAULT_ROUTINE_RULES];
  return { state };
}

function formatHourHelper(h: number): string {
  if (h === 0) return "12:00 ص";
  if (h < 12) return `${h}:00 ص`;
  if (h === 12) return "12:00 م";
  return `${h - 12}:00 م`;
}

/**
 * Inserts a routine rule as a single spanning slot at rule.hour (using endHour/startTime/endTime)
 * instead of duplicating separate tasks across every hour, and cleans up legacy split copies.
 */
function applySingleRoutineRuleForDay(
  week: WeeklyScheduleWeek,
  weekKey: string,
  dayOffset: number,
  rule: RoutineRule,
  idPrefix: string
) {
  const targetDate = addDays(weekKey, dayOffset);
  const startH = rule.hour;
  const hasRange = Boolean(rule.endHour && rule.endHour > startH);
  const endH = hasRange ? rule.endHour! : undefined;
  const titleForSlot =
    rule.title.includes("صلاة الظهر") && dayOffset === 6 ? "صلاة الجمعة" : rule.title;

  const startStr = `${String(startH).padStart(2, "0")}:00`;
  const endStr = endH !== undefined ? `${String(endH).padStart(2, "0")}:00` : undefined;
  const durationHours = endH !== undefined ? endH - startH : 1;

  const computedTimeLabel = rule.exactTime
    ? endH !== undefined && !rule.exactTime.includes("-")
      ? `${rule.exactTime} - ${formatHourHelper(endH)}`
      : rule.exactTime
    : endH !== undefined
    ? `${formatHourHelper(startH)} - ${formatHourHelper(endH)}`
    : undefined;

  // Clean up any legacy split copies in subsequent hours (startH + 1 .. endH)
  if (endH !== undefined) {
    for (let h = startH + 1; h <= endH; h++) {
      const laterArr = getSlotsArray(week, targetDate, h);
      for (let i = laterArr.length - 1; i >= 0; i--) {
        const st = laterArr[i];
        if (
          st.title === titleForSlot &&
          !st.completed &&
          (st.id.startsWith("slot_rr_") || st.id.startsWith("slot_auto_rt_"))
        ) {
          laterArr.splice(i, 1);
        }
      }
    }
  }

  const arr = getSlotsArray(week, targetDate, startH);
  const existing = arr.find((st) => st.title === titleForSlot);
  if (!existing) {
    arr.push({
      id: uid(idPrefix),
      hour: startH,
      title: titleForSlot,
      type: rule.type,
      color: rule.color || (rule.type === "prayer" ? "emerald" : "sky"),
      timeLabel: computedTimeLabel,
      startTime: rule.exactTime ? undefined : startStr,
      endTime: endStr,
      endHour: endH,
      durationHours: durationHours > 1 ? durationHours : undefined,
      completed: false,
    });
  } else if (endH !== undefined) {
    // Upgrade legacy single-hour slot at startH into a unified spanning slot
    existing.endHour = endH;
    existing.startTime = existing.startTime || (rule.exactTime ? undefined : startStr);
    existing.endTime = endStr;
    existing.durationHours = durationHours > 1 ? durationHours : undefined;
    if (!existing.timeLabel || !existing.timeLabel.includes("-")) {
      existing.timeLabel = computedTimeLabel;
    }
  }
}

export function applyRoutineRulesToWeek(s: BrainState, weekKey: string): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const rules = state.routineRules && state.routineRules.length > 0
    ? state.routineRules
    : DEFAULT_ROUTINE_RULES;

  rules.forEach((rule) => {
    rule.days.forEach((dayOffset) => {
      applySingleRoutineRuleForDay(week, weekKey, dayOffset, rule, "slot_rr");
    });
  });

  // If spiritual goal mentions prayers and prayer rules were applied, mark spiritual as planned
  const hasPrayerRule = rules.some((r) => r.type === "prayer" || r.title.includes("صلاة"));
  const spiritualText = (week.selfGoals?.spiritual || "").trim();
  if (hasPrayerRule && (spiritualText.includes("صلاة") || spiritualText.includes("صلوات"))) {
    if (!week.selfGoals.planned) week.selfGoals.planned = {};
    week.selfGoals.planned.spiritual = true;
  }

  return { state };
}

function parseArabicOr24TimeToMinutes(timeStr?: string): number | null {
  if (!timeStr) return null;
  const clean = timeStr.trim();
  // Match HH:MM with optional AM/PM or ص/م
  const m = clean.match(/(\d{1,2}):(\d{2})\s*(ص|م|AM|PM|am|pm)?/);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  const meridiem = m[3];
  if (isNaN(h) || isNaN(min)) return null;
  if (meridiem) {
    const isPm = meridiem === "م" || meridiem.toUpperCase() === "PM";
    const isAm = meridiem === "ص" || meridiem.toUpperCase() === "AM";
    if (isPm && h < 12) h += 12;
    if (isAm && h === 12) h = 0;
  }
  return Math.max(0, Math.min(1439, h * 60 + min));
}

function formatMinutesArabic(totalMin: number): string {
  const norm = ((totalMin % 1440) + 1440) % 1440;
  const h24 = Math.floor(norm / 60);
  const m = norm % 60;
  const period = h24 >= 12 ? "م" : "ص";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

function formatMinutes24(totalMin: number): string {
  const norm = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function mergeIntervals(intervals: [number, number][]): [number, number][] {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [[sorted[0][0], sorted[0][1]]];
  for (let i = 1; i < sorted.length; i++) {
    const [s, e] = sorted[i];
    const last = merged[merged.length - 1];
    if (s <= last[1]) {
      last[1] = Math.max(last[1], e);
    } else {
      merged.push([s, e]);
    }
  }
  return merged;
}

function getFreeGapsFromBusy(busy: [number, number][]): [number, number][] {
  const merged = mergeIntervals(busy);
  const gaps: [number, number][] = [];
  let cursor = 0;
  for (const [s, e] of merged) {
    if (s > cursor) gaps.push([cursor, s]);
    cursor = Math.max(cursor, e);
  }
  if (cursor < 1440) gaps.push([cursor, 1440]);
  return gaps;
}

export function autoScheduleWeek(
  s: BrainState,
  weekKey: string,
  options?: AutoScheduleOptions
): R {
  const state = clone(s);
  const week = getOrInitWeekSchedule(state, weekKey);
  const saved = state.smartSchedulePrefs || {};

  const opts: Required<AutoScheduleOptions> = {
    includeRoutine: options?.includeRoutine ?? saved.includeRoutine ?? true,
    includePriorities: options?.includePriorities ?? saved.includePriorities ?? true,
    includeLessons: options?.includeLessons ?? saved.includeLessons ?? true,
    includePassions: options?.includePassions ?? saved.includePassions ?? true,
    includeSelfRoles: options?.includeSelfRoles ?? saved.includeSelfRoles ?? true,
    includeOtherRoles: options?.includeOtherRoles ?? saved.includeOtherRoles ?? true,
    balanceEnergy: options?.balanceEnergy ?? saved.balanceEnergy ?? true,
    sleepStartHour: options?.sleepStartHour ?? saved.sleepStartHour ?? 23,
    sleepEndHour: options?.sleepEndHour ?? saved.sleepEndHour ?? 6,
    sessionDurationMinutes: options?.sessionDurationMinutes ?? saved.sessionDurationMinutes ?? 60,
    lessonDurationMinutes: options?.lessonDurationMinutes ?? saved.lessonDurationMinutes ?? 20,
    prayerDurationMinutes: options?.prayerDurationMinutes ?? saved.prayerDurationMinutes ?? 15,
    allowTasksInPrayerHour: options?.allowTasksInPrayerHour ?? saved.allowTasksInPrayerHour ?? true,
    roleSessionMinutes: options?.roleSessionMinutes ?? saved.roleSessionMinutes ?? {},
    maxPassionsPerDay: options?.maxPassionsPerDay ?? saved.maxPassionsPerDay ?? 2,
  };

  // Persist user's Smart Scheduler settings in cloud state
  state.smartSchedulePrefs = { ...opts };

  const weekDates = Array.from({ length: 7 }, (_, i) => addDays(weekKey, i));
  const weekDatesSet = new Set(weekDates);
  const todayStr = today();
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const minStartToday = Math.min(1440, Math.ceil(nowMin / 15) * 15);

  // Count previously missed (uncompleted) occurrences across past weeks/days without deleting past records
  const prevMissedByLessonId: Record<string, number> = {};
  const prevMissedByTitleNorm: Record<string, number> = {};
  const cleanTitleForMatch = (t: string) =>
    t.replace(/^\[.*?\]\s*/, "").replace(/^درس:\s*/, "").trim().toLowerCase();

  if (state.weeklySchedules) {
    Object.values(state.weeklySchedules).forEach((wk) => {
      Object.entries(wk.slots || {}).forEach(([dStr, daySlots]) => {
        if (dStr >= todayStr) return;
        Object.values(daySlots || {}).forEach((rawArr) => {
          const arr: WeeklyScheduleSlot[] = Array.isArray(rawArr) ? rawArr : rawArr ? [rawArr as WeeklyScheduleSlot] : [];
          arr.forEach((sl) => {
            if (sl.completed || isFixedScheduleSlot(sl)) return;
            if (sl.linkedId) {
              prevMissedByLessonId[sl.linkedId] = (prevMissedByLessonId[sl.linkedId] || 0) + 1;
            }
            const ct = cleanTitleForMatch(sl.title);
            if (ct) {
              prevMissedByTitleNorm[ct] = (prevMissedByTitleNorm[ct] || 0) + 1;
            }
          });
        });
      });
    });
  }

  // 1. Apply Routine & Prayers Anchors if requested
  if (opts.includeRoutine) {
    const rules = state.routineRules && state.routineRules.length > 0
      ? state.routineRules
      : DEFAULT_ROUTINE_RULES;

    rules.forEach((rule) => {
      rule.days.forEach((dayOffset) => {
        applySingleRoutineRuleForDay(week, weekKey, dayOffset, rule, "slot_auto_rt");
      });
    });
  }

  // 2. Build minute-by-minute busy intervals per day (Sleep + Routine + Prayers + Existing Manual Tasks)
  const busyByDate: Record<string, [number, number][]> = {};
  const loadMinutesByDate: Record<string, number> = {};
  const scheduledLessonIds = new Set<string>();
  const scheduledMinutesByTitleNorm: Record<string, number> = {};
  const scheduledMinutesByCourseId: Record<string, number> = {};
  const lessonCourseMap = new Map<string, string>();
  (state.lessons || []).forEach((l) => lessonCourseMap.set(l.id, l.courseId));
  let weekHasPrayers = false;

  const normKey = (t: string) => t.trim().toLowerCase();

  weekDates.forEach((dateStr) => {
    const busy: [number, number][] = [];

    // 2.0 Block past days and already-elapsed hours of today
    if (dateStr < todayStr) {
      busy.push([0, 1440]);
    } else if (dateStr === todayStr && minStartToday > 0) {
      busy.push([0, minStartToday]);
    }

    // 2a. Sleep / blocked hours
    const sStart = Math.max(0, Math.min(23, opts.sleepStartHour));
    const sEnd = Math.max(0, Math.min(23, opts.sleepEndHour));
    if (sStart > sEnd) {
      busy.push([sStart * 60, 1440]);
      busy.push([0, sEnd * 60]);
    } else if (sStart < sEnd) {
      busy.push([sStart * 60, sEnd * 60]);
    }

    // 2b. Existing slots on this day
    let nonFixedLoad = 0;
    const daySlotsMap = week.slots?.[dateStr] || {};
    Object.values(daySlotsMap).forEach((rawArr) => {
      const sArr: WeeklyScheduleSlot[] = Array.isArray(rawArr) ? rawArr : rawArr ? [rawArr as WeeklyScheduleSlot] : [];
      sArr.forEach((slot) => {
        if (slot.linkedId) scheduledLessonIds.add(slot.linkedId);

        const isPrayer =
          slot.type === "prayer" ||
          slot.title.includes("صلاة") ||
          slot.title.includes("الجمعة");
        if (isPrayer) weekHasPrayers = true;

        let startMin = parseArabicOr24TimeToMinutes(slot.startTime) ??
          parseArabicOr24TimeToMinutes(slot.exactTime) ??
          parseArabicOr24TimeToMinutes(slot.timeLabel?.split("-")[0]) ??
          slot.hour * 60;

        let endMin: number;
        if (isPrayer) {
          if (opts.allowTasksInPrayerHour) {
            const pDur = Math.max(5, Math.min(45, opts.prayerDurationMinutes));
            endMin = Math.min(1440, startMin + pDur);
          } else {
            startMin = slot.hour * 60;
            endMin = Math.min(1440, (slot.hour + 1) * 60);
          }
        } else {
          const parsedEnd =
            parseArabicOr24TimeToMinutes(slot.endTime) ??
            (slot.timeLabel?.includes("-")
              ? parseArabicOr24TimeToMinutes(slot.timeLabel.split("-")[1])
              : null);

          if (parsedEnd !== null) {
            endMin = parsedEnd > startMin ? parsedEnd : 1440;
          } else if (slot.endHour !== undefined && slot.endHour > slot.hour) {
            endMin = Math.min(1440, slot.endHour * 60);
          } else if (slot.durationHours && slot.durationHours > 0) {
            endMin = Math.min(1440, startMin + Math.round(slot.durationHours * 60));
          } else {
            endMin = Math.min(1440, startMin + 60);
          }
        }

        if (endMin > startMin) {
          busy.push([startMin, endMin]);
          if (!isFixedScheduleSlot(slot)) {
            const dur = endMin - startMin;
            nonFixedLoad += dur;
            const k = normKey(slot.title);
            scheduledMinutesByTitleNorm[k] = (scheduledMinutesByTitleNorm[k] || 0) + dur;
            if (slot.linkedId) {
              const cid = lessonCourseMap.get(slot.linkedId);
              if (cid) {
                scheduledMinutesByCourseId[cid] = (scheduledMinutesByCourseId[cid] || 0) + dur;
              }
            }
          }
        }
      });
    });

    busyByDate[dateStr] = mergeIntervals(busy);
    loadMinutesByDate[dateStr] = nonFixedLoad;
  });

  // Helper: Find a free gap on dateStr for `durationMin` respecting preferred hour ranges
  const bookSlotOnDate = (
    dateStr: string,
    durationMin: number,
    preferredHourRanges: [number, number][],
    slotMeta: {
      idPrefix: string;
      title: string;
      type: ScheduleBlockType;
      color: string;
      linkedId?: string;
      notes?: string;
    }
  ): number => {
    const busy = busyByDate[dateStr] || [];
    const gaps = getFreeGapsFromBusy(busy);
    const minAcceptable = opts.sessionDurationMinutes === "flexible" ? Math.min(durationMin, 30) : durationMin;

    let chosenStart: number | null = null;
    let chosenDur = durationMin;

    // Try preferred ranges first
    for (const [prefStartH, prefEndH] of preferredHourRanges) {
      const pStart = prefStartH * 60;
      const pEnd = prefEndH * 60;
      for (const [gStart, gEnd] of gaps) {
        const winStart = Math.max(gStart, pStart);
        const winEnd = Math.min(gEnd, pEnd);
        const avail = winEnd - winStart;
        if (avail >= durationMin) {
          chosenStart = winStart;
          chosenDur = durationMin;
          break;
        } else if (opts.sessionDurationMinutes === "flexible" && avail >= minAcceptable) {
          chosenStart = winStart;
          chosenDur = avail;
          break;
        }
      }
      if (chosenStart !== null) break;
    }

    // Fallback: any free gap on that day
    if (chosenStart === null) {
      for (const [gStart, gEnd] of gaps) {
        const avail = gEnd - gStart;
        if (avail >= durationMin) {
          chosenStart = gStart;
          chosenDur = durationMin;
          break;
        } else if (opts.sessionDurationMinutes === "flexible" && avail >= minAcceptable) {
          chosenStart = gStart;
          chosenDur = avail;
          break;
        }
      }
    }

    if (chosenStart === null) return 0;

    const chosenEnd = chosenStart + chosenDur;
    const slotHour = Math.floor(chosenStart / 60);
    const arr = getSlotsArray(week, dateStr, slotHour);

    const start24 = formatMinutes24(chosenStart);
    const end24 = formatMinutes24(chosenEnd);
    const label = `${formatMinutesArabic(chosenStart)} - ${formatMinutesArabic(chosenEnd)}`;
    const spansNextHour = Math.floor((chosenEnd - 1) / 60) > slotHour;

    const prevCount = slotMeta.linkedId
      ? (prevMissedByLessonId[slotMeta.linkedId] || 0)
      : (prevMissedByTitleNorm[cleanTitleForMatch(slotMeta.title)] || 0);

    arr.push({
      id: uid(slotMeta.idPrefix),
      hour: slotHour,
      title: slotMeta.title,
      type: slotMeta.type,
      color: slotMeta.color,
      timeLabel: label,
      startTime: start24,
      endTime: end24,
      endHour: spansNextHour ? Math.ceil(chosenEnd / 60) : undefined,
      durationHours: Number((chosenDur / 60).toFixed(2)),
      completed: false,
      linkedId: slotMeta.linkedId,
      notes: slotMeta.notes,
      rescheduledCount: prevCount > 0 ? prevCount + 1 : undefined,
    });

    busyByDate[dateStr] = mergeIntervals([...busy, [chosenStart, chosenEnd]]);
    loadMinutesByDate[dateStr] = (loadMinutesByDate[dateStr] || 0) + chosenDur;
    const k = normKey(slotMeta.title);
    scheduledMinutesByTitleNorm[k] = (scheduledMinutesByTitleNorm[k] || 0) + chosenDur;
    if (slotMeta.linkedId) {
      scheduledLessonIds.add(slotMeta.linkedId);
      const linkedLesson = state.lessons?.find((l) => l.id === slotMeta.linkedId);
      if (linkedLesson) {
        linkedLesson.scheduledDate = dateStr;
      }
      const cid = lessonCourseMap.get(slotMeta.linkedId);
      if (cid) {
        scheduledMinutesByCourseId[cid] = (scheduledMinutesByCourseId[cid] || 0) + chosenDur;
      }
    }

    return chosenDur;
  };

  const defaultSessionMin =
    opts.sessionDurationMinutes === "flexible" ? 60 : opts.sessionDurationMinutes;

  const getAlreadyScheduledMinutes = (title: string): number => {
    const k = normKey(title);
    let total = 0;
    Object.entries(scheduledMinutesByTitleNorm).forEach(([existingKey, mins]) => {
      if (existingKey === k || existingKey.includes(k) || k.includes(existingKey)) {
        total += mins;
      }
    });
    return total;
  };

  // Helper: Pick best day indices (>= today with free time) sorted by lowest current load
  const hasAnyFreeGap = (dateStr: string) => getFreeGapsFromBusy(busyByDate[dateStr] || []).length > 0;
  const getDaysSortedByLoad = (eligibleIndices: number[] = [0, 1, 2, 3, 4, 5, 6]): number[] => {
    return eligibleIndices
      .filter((idx) => weekDates[idx] >= todayStr && hasAnyFreeGap(weekDates[idx]))
      .sort(
        (a, b) => (loadMinutesByDate[weekDates[a]] || 0) - (loadMinutesByDate[weekDates[b]] || 0)
      );
  };

  // Helper: Schedule a Priority level ("must" or "should")
  const schedulePrioritiesByLevel = (level: "must" | "should") => {
    if (!opts.includePriorities || !state.priorities?.length) return;
    const list = state.priorities.filter((p) => !p.archived && p.level === level);
    list.forEach((p) => {
      const pTitle = p.title || "";
      if (!pTitle.trim() || pTitle.includes("صلاة") || pTitle.includes("صلوات") || p.dailyTargetCount === 5) return;

      const dur = Math.min(defaultSessionMin, 60);
      let prefRanges: [number, number][] = [[16, 20], [9, 13], [20, 23]];
      if (p.timeBlock === "morning") prefRanges = [[7, 12], [12, 16]];
      else if (p.timeBlock === "afternoon") prefRanges = [[12, 17], [17, 21]];
      else if (p.timeBlock === "evening") prefRanges = [[18, 23], [15, 18]];

      weekDates.forEach((dateStr, dayIdx) => {
        let matchesDay = true;
        if (p.frequency === "weekdays" && dayIdx === 6) matchesDay = false;
        else if (p.frequency === "custom_days" && p.targetDays) {
          const d = new Date(dateStr + "T00:00:00");
          matchesDay = p.targetDays.includes(d.getDay());
        } else if (p.frequency === "weekly_count") {
          matchesDay = dayIdx < (p.weeklyTargetCount || 3);
        }
        if (!matchesDay) return;

        // Skip if already present on this exact date
        const daySlots = week.slots?.[dateStr] || {};
        const alreadyOnDay = Object.values(daySlots).some((raw) => {
          const arr = Array.isArray(raw) ? raw : raw ? [raw as WeeklyScheduleSlot] : [];
          return arr.some((st) => st.title.includes(pTitle));
        });
        if (alreadyOnDay) return;

        bookSlotOnDate(dateStr, dur, prefRanges, {
          idPrefix: "slot_auto_pr",
          title: pTitle,
          type: level === "must" ? "custom" : "personal",
          color: level === "must" ? "amber" : "sky",
        });
      });
    });
  };

  // 3. Priority Order Step 1: Must Priorities (حاسمة لليوم)
  schedulePrioritiesByLevel("must");

  // 4. Priority Order Step 2: Self Roles (أدوارك تجاه نفسك - only when user specified duration!)
  if (opts.includeSelfRoles && week.selfGoals) {
    if (!week.selfGoals.planned) week.selfGoals.planned = {};
    const selfItems: {
      key: SelfGoalCategory;
      label: string;
      color: string;
      prefRanges: [number, number][];
    }[] = [
      { key: "spiritual", label: "روحانياً", color: "emerald", prefRanges: [[5, 9], [16, 22], [9, 16]] },
      { key: "physical", label: "جسدياً", color: "sky", prefRanges: [[7, 10], [16, 21], [10, 16]] },
      { key: "mental", label: "ذهنياً", color: "violet", prefRanges: [[9, 13], [18, 22], [14, 18]] },
      { key: "psychological", label: "نفسياً", color: "rose", prefRanges: [[16, 22], [10, 14]] },
      { key: "social", label: "اجتماعياً", color: "amber", prefRanges: [[17, 23], [13, 17]] },
    ];

    selfItems.forEach((item) => {
      const goalText = (week.selfGoals[item.key] || "").trim();
      if (
        item.key === "spiritual" &&
        weekHasPrayers &&
        (goalText.includes("صلاة") || goalText.includes("صلوات"))
      ) {
        week.selfGoals.planned![item.key] = true;
      }

      const durMin = week.selfGoals.durations?.[item.key] || 0;
      if (!goalText || durMin <= 0) return;

      const targetCount = week.selfGoals.weeklyCounts?.[item.key] || 3;
      const title = goalText;
      const alreadyCount = Math.floor(getAlreadyScheduledMinutes(goalText) / durMin);
      const remainingCount = Math.max(0, targetCount - alreadyCount);
      if (remainingCount === 0) {
        week.selfGoals.planned![item.key] = true;
        return;
      }

      const sortedDays = getDaysSortedByLoad();
      let bookedCount = 0;
      for (const dIdx of sortedDays) {
        if (bookedCount >= remainingCount) break;
        const dateStr = weekDates[dIdx];
        const booked = bookSlotOnDate(dateStr, durMin, item.prefRanges, {
          idPrefix: "slot_auto_sf",
          title,
          type: "personal",
          color: item.color,
        });
        if (booked > 0) bookedCount++;
      }
      if (bookedCount > 0 || alreadyCount > 0) {
        week.selfGoals.planned![item.key] = true;
      }
    });
  }

  const roleLinkedCourseIds = new Set<string>();
  const futureDaysChronological = weekDates.filter((d) => d >= todayStr && hasAnyFreeGap(d));
  const passionRolesUsedOnDate: Record<string, Set<string>> = {};
  weekDates.forEach((d) => {
    passionRolesUsedOnDate[d] = new Set();
  });

  // Pre-seed passionRolesUsedOnDate from existing slots in the week
  if (week.passionRoles && week.passionRoles.length > 0) {
    weekDates.forEach((dStr) => {
      const daySlots = week.slots?.[dStr] || {};
      Object.values(daySlots).forEach((rawArr) => {
        const arr: WeeklyScheduleSlot[] = Array.isArray(rawArr) ? rawArr : rawArr ? [rawArr as WeeklyScheduleSlot] : [];
        arr.forEach((sl) => {
          if (isFixedScheduleSlot(sl)) return;
          const matchedPassion = week.passionRoles.find((pr) => {
            if (sl.linkedId && pr.linkedType === "course" && pr.linkedId) {
              return lessonCourseMap.get(sl.linkedId) === pr.linkedId;
            }
            return sl.type === "passion" && (sl.title.includes(pr.roleName) || (pr.goal && sl.title.includes(pr.goal)));
          });
          if (matchedPassion) {
            passionRolesUsedOnDate[dStr].add(matchedPassion.id);
          }
        });
      });
    });
  }

  // Pick chronological days for a passion role respecting maxPassionsPerDay
  const pickPassionDays = (roleId: string, desiredDayCount: number): string[] => {
    const cap = opts.maxPassionsPerDay;
    const eligible = futureDaysChronological.filter((dStr) => {
      if (!cap || cap <= 0) return true;
      return passionRolesUsedOnDate[dStr].has(roleId) || passionRolesUsedOnDate[dStr].size < cap;
    });
    if (eligible.length === 0) return [];
    if (eligible.length <= desiredDayCount) return eligible;

    // Pick days with fewest passion roles first, then lowest load, then re-sort chronologically!
    const picked = [...eligible]
      .sort((a, b) => {
        const pDiff = passionRolesUsedOnDate[a].size - passionRolesUsedOnDate[b].size;
        if (pDiff !== 0) return pDiff;
        const lDiff = (loadMinutesByDate[a] || 0) - (loadMinutesByDate[b] || 0);
        if (lDiff !== 0) return lDiff;
        return weekDates.indexOf(a) - weekDates.indexOf(b);
      })
      .slice(0, desiredDayCount);

    return picked.sort((a, b) => weekDates.indexOf(a) - weekDates.indexOf(b));
  };

  // Helper: Schedule a WeeklyRoleGoal or its SubRoles according to targetHours & linked courses
  const scheduleRoleList = (roles: WeeklyRoleGoal[], isPassion: boolean) => {
    const prefRanges: [number, number][] = isPassion
      ? [[17, 22], [10, 16]]
      : [[9, 13], [16, 22], [13, 16]];

    roles.forEach((role) => {
      const roleColor = role.color || (isPassion ? "fuchsia" : "sky");
      const slotType: ScheduleBlockType = isPassion ? "passion" : "work";
      const roleCustomDur = opts.roleSessionMinutes[role.id];

      const items: {
        title: string;
        targetHours: number;
        weeklyCount?: number;
        linkedType?: RoleGoalSourceType;
        linkedId?: string;
        subRoleRef?: WeeklySubRole;
      }[] = [];

      if (role.hasSubRoles && role.subRoles && role.subRoles.length > 0) {
        role.subRoles.forEach((sr) => {
          const title = sr.goal?.trim() ? `${sr.title}: ${sr.goal}` : sr.title;
          if (sr.linkedType === "course" && sr.linkedId) roleLinkedCourseIds.add(sr.linkedId);
          items.push({
            title,
            targetHours: sr.targetHours || 0,
            weeklyCount: sr.weeklyCount,
            linkedType: sr.linkedType,
            linkedId: sr.linkedId,
            subRoleRef: sr,
          });
        });
      } else {
        const title = role.goal?.trim() ? `${role.roleName}: ${role.goal}` : role.roleName;
        if (role.linkedType === "course" && role.linkedId) roleLinkedCourseIds.add(role.linkedId);
        items.push({
          title,
          targetHours: role.targetHours || (isPassion && !role.weeklyCount ? 2 : 0),
          weeklyCount: role.weeklyCount,
          linkedType: role.linkedType,
          linkedId: role.linkedId,
        });
      }

      const baseLessonDur = roleCustomDur || opts.lessonDurationMinutes || 20;
      const baseSessionDur = roleCustomDur || defaultSessionMin;

      items.forEach((item) => {
        if (!item.title.trim()) return;

        // If linked to a course, pull overdue/missed lessons FIRST, then remaining uncompleted lessons in chronological order,
        // strictly capped at `targetHours * 60` (minus already scheduled minutes for this course)!
        if (item.linkedType === "course" && item.linkedId && opts.includeLessons) {
          const alreadyCourseMin = scheduledMinutesByCourseId[item.linkedId] || 0;
          const totalTargetMin =
            item.targetHours > 0
              ? Math.round(item.targetHours * 60)
              : item.weeklyCount && item.weeklyCount > 0
              ? item.weeklyCount * baseSessionDur
              : baseSessionDur * 2;
          let budgetMin = Math.max(0, totalTargetMin - alreadyCourseMin);

          if (budgetMin < 15) {
            if (alreadyCourseMin > 0) {
              if (item.subRoleRef) item.subRoleRef.planned = true;
              role.planned = true;
            }
            return;
          }

          const courseLessons = (state.lessons || [])
            .filter((l) => l.courseId === item.linkedId && !l.completed && !scheduledLessonIds.has(l.id))
            .sort((a, b) => {
              const aMissed = (prevMissedByLessonId[a.id] || 0) > 0 || (!!a.scheduledDate && a.scheduledDate < todayStr);
              const bMissed = (prevMissedByLessonId[b.id] || 0) > 0 || (!!b.scheduledDate && b.scheduledDate < todayStr);
              if (aMissed !== bMissed) return aMissed ? -1 : 1;
              return (a.order ?? 0) - (b.order ?? 0);
            });

          const totalLessonsFit = Math.min(courseLessons.length, Math.floor(budgetMin / Math.min(budgetMin, baseLessonDur)));
          const desiredDays = isPassion
            ? Math.max(1, Math.min(futureDaysChronological.length, Math.ceil(budgetMin / Math.max(60, baseSessionDur))))
            : futureDaysChronological.length;
          const targetDaysList = isPassion
            ? pickPassionDays(role.id, desiredDays)
            : futureDaysChronological;

          const perDayCap = Math.max(
            1,
            Math.ceil(totalLessonsFit / Math.max(1, targetDaysList.length))
          );

          let dayCursor = 0;
          let placedOnCurrentDay = 0;
          let bookedAnyCourse = false;

          for (const lesson of courseLessons) {
            if (budgetMin < 15 || dayCursor >= targetDaysList.length) break;
            const lDur = Math.min(budgetMin, baseLessonDur);

            let booked = 0;
            while (dayCursor < targetDaysList.length) {
              if (placedOnCurrentDay >= perDayCap && dayCursor + 1 < targetDaysList.length) {
                dayCursor++;
                placedOnCurrentDay = 0;
                continue;
              }
              const targetDate = targetDaysList[dayCursor];
              booked = bookSlotOnDate(targetDate, lDur, prefRanges, {
                idPrefix: "slot_auto_ls",
                title: `درس: ${lesson.title}`,
                type: slotType,
                color: roleColor,
                linkedId: lesson.id,
              });
              if (booked > 0) {
                if (isPassion) passionRolesUsedOnDate[targetDate].add(role.id);
                placedOnCurrentDay++;
                break;
              } else {
                dayCursor++;
                placedOnCurrentDay = 0;
              }
            }

            if (booked > 0) {
              budgetMin -= booked;
              bookedAnyCourse = true;
            } else {
              break;
            }
          }

          if (bookedAnyCourse || alreadyCourseMin > 0) {
            if (item.subRoleRef) item.subRoleRef.planned = true;
            role.planned = true;
          }
          return;
        }

        const alreadyMin = getAlreadyScheduledMinutes(item.title);
        const totalTargetMin =
          item.targetHours > 0
            ? Math.round(item.targetHours * 60)
            : item.weeklyCount && item.weeklyCount > 0
            ? item.weeklyCount * baseSessionDur
            : 0;
        let remainingMin = totalTargetMin - alreadyMin;
        if (remainingMin <= 0) {
          if (alreadyMin > 0) {
            if (item.subRoleRef) item.subRoleRef.planned = true;
            role.planned = true;
          }
          return;
        }

        // Otherwise distribute role hours across least-loaded days (strictly max 1 session per day for the same role!)
        const usedDays = new Set<number>();
        const titleNorm = normKey(item.title);
        weekDates.forEach((dStr, dIdx) => {
          const daySlots = week.slots?.[dStr] || {};
          const alreadyOnDay = Object.values(daySlots).some((raw) => {
            const arr: WeeklyScheduleSlot[] = Array.isArray(raw) ? raw : raw ? [raw as WeeklyScheduleSlot] : [];
            return arr.some((st) => normKey(st.title).includes(titleNorm) || titleNorm.includes(normKey(st.title)));
          });
          if (alreadyOnDay) usedDays.add(dIdx);
        });

        const perSessionByCount =
          item.weeklyCount && item.weeklyCount > 0
            ? Math.max(15, Math.min(180, Math.round(totalTargetMin / item.weeklyCount / 5) * 5))
            : null;
        let bookedAnyRole = false;
        while (remainingMin >= 15) {
          const sessionMin = perSessionByCount
            ? Math.min(remainingMin, perSessionByCount)
            : roleCustomDur
            ? Math.min(remainingMin, roleCustomDur)
            : opts.sessionDurationMinutes === "flexible"
            ? Math.min(remainingMin, 120)
            : Math.min(remainingMin, defaultSessionMin);

          const eligibleDays = [0, 1, 2, 3, 4, 5, 6].filter((d) => {
            if (usedDays.has(d)) return false;
            if (!isPassion || !opts.maxPassionsPerDay || opts.maxPassionsPerDay <= 0) return true;
            const dStr = weekDates[d];
            return passionRolesUsedOnDate[dStr].has(role.id) || passionRolesUsedOnDate[dStr].size < opts.maxPassionsPerDay;
          });
          // Pass 2 fallback: only reuse days if no unused days remain so targetHours can still fit flexibly in short weeks
          const flexibleDays = [0, 1, 2, 3, 4, 5, 6].filter((d) => {
            if (!isPassion || !opts.maxPassionsPerDay || opts.maxPassionsPerDay <= 0) return true;
            const dStr = weekDates[d];
            return passionRolesUsedOnDate[dStr].has(role.id) || passionRolesUsedOnDate[dStr].size < opts.maxPassionsPerDay;
          });
          const candidates = getDaysSortedByLoad(eligibleDays.length > 0 ? eligibleDays : flexibleDays);
          if (candidates.length === 0) break;

          let booked = 0;
          for (const dIdx of candidates) {
            booked = bookSlotOnDate(weekDates[dIdx], sessionMin, prefRanges, {
              idPrefix: isPassion ? "slot_auto_ps" : "slot_auto_rl",
              title: item.title,
              type: slotType,
              color: roleColor,
            });
            if (booked > 0) {
              if (isPassion) passionRolesUsedOnDate[weekDates[dIdx]].add(role.id);
              usedDays.add(dIdx);
              bookedAnyRole = true;
              break;
            }
          }
          if (booked <= 0) break;
          remainingMin -= booked;
        }
        if (bookedAnyRole) {
          if (item.subRoleRef) item.subRoleRef.planned = true;
          role.planned = true;
        }
      });
    });
  };

  // 5. Priority Order Step 3: Passions & Other Roles (including multi-roles & targetHours)
  if (opts.includePassions) {
    if (week.passionRoles && week.passionRoles.length > 0) {
      scheduleRoleList(week.passionRoles, true);
    } else if (state.interests && state.interests.length > 0) {
      const pTitle = `شغف: ${state.interests[0].name}`;
      if (getAlreadyScheduledMinutes(pTitle) === 0) {
        const dur = Math.min(defaultSessionMin, 90);
        [0, 5].forEach((dIdx) => {
          bookSlotOnDate(weekDates[dIdx], dur, [[17, 22], [10, 16]], {
            idPrefix: "slot_auto_ps",
            title: pTitle,
            type: "passion",
            color: "fuchsia",
          });
        });
      }
    }
  }

  if (opts.includeOtherRoles && week.otherRoles && week.otherRoles.length > 0) {
    scheduleRoleList(week.otherRoles, false);
  }

  // 6. Priority Order Step 4: Remaining Uncompleted Lessons (only for courses NOT already managed by roles!)
  if (opts.includeLessons && state.lessons && state.lessons.length > 0) {
    const lessonDur = opts.lessonDurationMinutes || 20;
    const lessonsPerDayBlock = Math.max(1, Math.floor(defaultSessionMin / lessonDur));
    const pendingLessons = state.lessons
      .filter((l) => !l.completed && !scheduledLessonIds.has(l.id) && !roleLinkedCourseIds.has(l.courseId))
      .sort((a, b) => {
        const aMissed = (prevMissedByLessonId[a.id] || 0) > 0 || (!!a.scheduledDate && a.scheduledDate < todayStr);
        const bMissed = (prevMissedByLessonId[b.id] || 0) > 0 || (!!b.scheduledDate && b.scheduledDate < todayStr);
        if (aMissed !== bMissed) return aMissed ? -1 : 1;
        return (a.order ?? 0) - (b.order ?? 0);
      });

    // 6a. First schedule lessons explicitly dated in this week (>= today)
    pendingLessons
      .filter((l) => l.scheduledDate && weekDatesSet.has(l.scheduledDate) && l.scheduledDate >= todayStr)
      .forEach((lesson) => {
        bookSlotOnDate(lesson.scheduledDate!, lessonDur, [[18, 23], [9, 17]], {
          idPrefix: "slot_auto_ls",
          title: `درس: ${lesson.title}`,
          type: "study",
          color: "violet",
          linkedId: lesson.id,
        });
      });

    // 6b. Then pack remaining unscheduled lessons chronologically across remaining days
    const unscheduled = pendingLessons.filter((l) => !scheduledLessonIds.has(l.id));
    let lessonIdx = 0;
    for (const targetDate of futureDaysChronological) {
      if (lessonIdx >= unscheduled.length) break;
      for (let slotCount = 0; slotCount < lessonsPerDayBlock; slotCount++) {
        if (lessonIdx >= unscheduled.length) break;
        const lesson = unscheduled[lessonIdx];
        const booked = bookSlotOnDate(targetDate, lessonDur, [[18, 23], [14, 18], [9, 13]], {
          idPrefix: "slot_auto_ls",
          title: `درس: ${lesson.title}`,
          type: "study",
          color: "violet",
          linkedId: lesson.id,
        });
        if (booked > 0) {
          lessonIdx++;
        } else {
          break;
        }
      }
    }
  }

  // 7. Priority Order Step 5: Should Priorities (مساندة وتقدم)
  schedulePrioritiesByLevel("should");

  // 8. Balance Energy Levels
  if (opts.balanceEnergy) {
    if (!week.energyLevels) week.energyLevels = {};
    weekDates.forEach((dateStr, i) => {
      let daySlotsCount = 0;
      const daySlots = week.slots?.[dateStr] || {};
      Object.values(daySlots).forEach((sVal) => {
        const sArr: WeeklyScheduleSlot[] = Array.isArray(sVal) ? sVal : sVal ? [sVal as WeeklyScheduleSlot] : [];
        daySlotsCount += sArr.filter((s) => !isFixedScheduleSlot(s)).length;
      });

      if (i === 6) {
        week.energyLevels[dateStr] = Math.min(5, Math.max(2, daySlotsCount));
      } else {
        const calculated = Math.min(7, Math.max(3, Math.round(daySlotsCount * 1.2)));
        week.energyLevels[dateStr] = calculated;
      }
    });
  }

  return { state };
}


export function addXp(s: BrainState, amount: number): R {
  const state = clone(s);
  state.xp = Math.max(0, (state.xp || 0) + amount);
  return { state };
}

export function addPersonaActionStep(
  s: BrainState,
  step: { trait: string; action: string; scheduledDay?: string }
): R {
  const state = clone(s);
  if (!state.personaActionSteps) state.personaActionSteps = [];
  const newStep: PersonaActionStep = {
    id: uid("pact"),
    trait: step.trait.trim(),
    action: step.action.trim(),
    scheduledDay: step.scheduledDay,
    completedCount: 0,
  };
  state.personaActionSteps.push(newStep);
  return { state, id: newStep.id };
}

export function deletePersonaActionStep(s: BrainState, stepId: string): R {
  const state = clone(s);
  if (!state.personaActionSteps) state.personaActionSteps = [];
  state.personaActionSteps = state.personaActionSteps.filter((st) => st.id !== stepId);
  return { state, id: stepId };
}

export function completePersonaActionStep(s: BrainState, stepId: string): R {
  const state = clone(s);
  if (!state.personaActionSteps) state.personaActionSteps = [];
  const step = state.personaActionSteps.find((st) => st.id === stepId);
  if (step) {
    step.completedCount = (step.completedCount || 0) + 1;
    step.lastCompletedAt = nowIso();
    state.xp = (state.xp || 0) + 25;

    if (!state.identityTimeline) state.identityTimeline = [];
    state.identityTimeline.unshift({
      id: uid("idevt"),
      date: today(),
      title: `أثبتت سمة "${step.trait}": ${step.action}`,
      kind: "habit",
    });
  }
  return { state, id: stepId };
}

// ------------------------------------------------------------ Routine Blueprints

export function addRoutineBlueprint(
  s: BrainState,
  input: Omit<RoutineBlueprint, "id">
): R {
  const state = clone(s);
  if (!state.routineBlueprints) state.routineBlueprints = [];
  const bp: RoutineBlueprint = {
    ...input,
    id: uid("rbp"),
    steps: (input.steps || []).map((st) => ({
      ...st,
      id: st.id || uid("rbps"),
    })),
  };
  state.routineBlueprints.push(bp);
  return { state, id: bp.id };
}

export function updateRoutineBlueprint(
  s: BrainState,
  id: string,
  patch: Partial<Omit<RoutineBlueprint, "id">>
): R {
  const state = clone(s);
  if (!state.routineBlueprints) state.routineBlueprints = [];
  const idx = state.routineBlueprints.findIndex((b) => b.id === id);
  if (idx !== -1) {
    state.routineBlueprints[idx] = {
      ...state.routineBlueprints[idx],
      ...patch,
    };
  }
  return { state, id };
}

export function deleteRoutineBlueprint(s: BrainState, id: string): R {
  const state = clone(s);
  state.routineBlueprints = (state.routineBlueprints || []).filter((b) => b.id !== id);
  return { state, id };
}

export function applyRoutineBlueprintToWeek(
  s: BrainState,
  weekKey: string,
  blueprintId: string
): R {
  const state = clone(s);
  const bp = (state.routineBlueprints || []).find((b) => b.id === blueprintId);
  if (!bp) return { state };

  const week = getOrInitWeekSchedule(state, weekKey);
  const totalMinutes = bp.steps.reduce((acc, st) => acc + Math.max(1, st.durationMinutes || 5), 0);
  const startMin = bp.defaultHour * 60;
  const endMin = Math.min(1440, startMin + Math.max(15, totalMinutes));
  const durationHours = Math.max(0.5, Number(((endMin - startMin) / 60).toFixed(2)));
  const startTime = formatMinutes24(startMin);
  const endTime = formatMinutes24(endMin);
  const timeLabel = `${formatMinutesArabic(startMin)} - ${formatMinutesArabic(endMin)}`;
  const checklist = bp.steps
    .map((st, idx) => `${idx + 1}. ${st.title} (${st.durationMinutes} د)`)
    .join("\n");
  const notes = bp.description ? `${bp.description}\n\n${checklist}` : checklist;

  const targetDays = bp.days && bp.days.length > 0 ? bp.days : [0, 1, 2, 3, 4, 5, 6];
  targetDays.forEach((dayOffset) => {
    const dateStr = addDays(weekKey, dayOffset);
    const arr = getSlotsArray(week, dateStr, bp.defaultHour);
    const exists = arr.some((sl) => sl.title === bp.name);
    if (!exists) {
      arr.push({
        id: uid("slot_bp"),
        hour: bp.defaultHour,
        title: bp.name,
        type: "personal",
        color: bp.color || "emerald",
        timeLabel,
        startTime,
        endTime,
        endHour: endMin > (bp.defaultHour + 1) * 60 ? Math.ceil(endMin / 60) : undefined,
        durationHours,
        notes,
        completed: false,
      });
    }
  });

  return { state, id: bp.id };
}
