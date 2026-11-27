import { BrainState, STORAGE_VERSION, WeeklyScheduleWeek, RoutineTemplateSlot, RoutineRule } from "@/lib/types";

export const DB_KEY = "brainos.db.v1";
export function getDbKey(userId?: string): string { return userId ? `${DB_KEY}_${userId}` : DB_KEY; }

export function uid(prefix = "id"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function toLocalDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function isoToDay(iso: string): string {
  return iso.slice(0, 10);
}

export function startOfWeek(date = new Date()): string {
  // Egyptian week: starts on Saturday (getDay(): 0=Sun ... 6=Sat)
  const d = new Date(date);
  const sinceStart = (d.getDay() + 1) % 7; // Sat=0, Sun=1, ... Fri=6
  d.setDate(d.getDate() - sinceStart);
  d.setHours(0, 0, 0, 0);
  return toLocalDay(d);
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function addDays(day: string, n: number): string {
  const d = new Date(day + "T00:00:00");
  d.setDate(d.getDate() + n);
  d.setHours(0, 0, 0, 0);
  return toLocalDay(d);
}

export function today(): string {
  return toLocalDay(new Date());
}


export const DEFAULT_ROUTINE_RULES: RoutineRule[] = [
  { id: "rr-1", title: "صلاة الظهر", type: "prayer", color: "emerald", hour: 11, exactTime: "11:45 ص", days: [0, 1, 2, 3, 4, 5, 6] },
  { id: "rr-2", title: "صلاة العصر", type: "prayer", color: "emerald", hour: 14, exactTime: "02:45 م", days: [0, 1, 2, 3, 4, 5, 6] },
  { id: "rr-3", title: "صلاة المغرب", type: "prayer", color: "emerald", hour: 17, exactTime: "05:15 م", days: [0, 1, 2, 3, 4, 5, 6] },
  { id: "rr-4", title: "صلاة العشاء", type: "prayer", color: "emerald", hour: 19, exactTime: "06:45 م", days: [0, 1, 2, 3, 4, 5, 6] },
  { id: "rr-5", title: "عمل / دوام روتيني", type: "work", color: "sky", hour: 9, endHour: 14, exactTime: "9:00 ص - 2:00 م", days: [1, 2, 3, 4, 5] },
  { id: "rr-6", title: "مراجعة اليوم وتخطيط الغد", type: "routine", color: "amber", hour: 22, exactTime: "10:00 م", days: [0, 1, 2, 3, 4, 5, 6] },
];

export const DEFAULT_ROUTINE_TEMPLATE: RoutineTemplateSlot[] = [
  // الصلوات الخمس لكل الأيام (0=Saturday ... 6=Friday)
  ...[0, 1, 2, 3, 4, 5, 6].flatMap((dayOffset) => [
    { dayOffset, hour: 12, title: dayOffset === 6 ? "صلاة الجمعة" : "صلاة الظهر", type: "prayer" as const, color: "emerald" },
    { dayOffset, hour: 15, title: "صلاة العصر", type: "prayer" as const, color: "emerald" },
    { dayOffset, hour: 18, title: "صلاة المغرب", type: "prayer" as const, color: "emerald" },
    { dayOffset, hour: 20, title: "صلاة العشاء", type: "prayer" as const, color: "emerald" },
  ]),
  // الدوام / العمل الروتيني في أيام العمل (مثلاً من الأحد 1 إلى الخميس 5)
  ...[1, 2, 3, 4, 5].flatMap((dayOffset) => [
    { dayOffset, hour: 9, title: "عمل / دوام روتيني", type: "work" as const, color: "sky" },
    { dayOffset, hour: 10, title: "عمل / دوام روتيني", type: "work" as const, color: "sky" },
    { dayOffset, hour: 11, title: "عمل / دوام روتيني", type: "work" as const, color: "sky" },
    { dayOffset, hour: 13, title: "عمل / دوام روتيني", type: "work" as const, color: "sky" },
    { dayOffset, hour: 14, title: "عمل / دوام روتيني", type: "work" as const, color: "sky" },
  ]),
  // مراجعة اليوم والتخطيط لليوم التالي
  ...[0, 1, 2, 3, 4, 5, 6].map((dayOffset) => ({
    dayOffset,
    hour: 22,
    title: "مراجعة اليوم وتخطيط الغد",
    type: "routine" as const,
    color: "amber",
  })),
];

export function findLatestWeekSchedule(
  weeklySchedules?: Record<string, WeeklyScheduleWeek>,
  beforeWeekKey?: string
): WeeklyScheduleWeek | null {
  if (!weeklySchedules) return null;
  const hasRolesOrGoals = (w?: WeeklyScheduleWeek) =>
    Boolean(
      w &&
        ((w.passionRoles && w.passionRoles.length > 0) ||
          (w.otherRoles && w.otherRoles.length > 0) ||
          (w.selfGoals && Object.values(w.selfGoals).some((v) => typeof v === "string" && v.trim())))
    );

  // Look for the latest planned week chronologically before beforeWeekKey
  const keys = Object.keys(weeklySchedules)
    .filter((k) => (!beforeWeekKey || k < beforeWeekKey) && hasRolesOrGoals(weeklySchedules[k]))
    .sort()
    .reverse();

  if (keys.length > 0 && weeklySchedules[keys[0]]) {
    return weeklySchedules[keys[0]];
  }

  // Fallback: any other existing week that has roles/goals
  const allKeys = Object.keys(weeklySchedules)
    .filter((k) => hasRolesOrGoals(weeklySchedules[k]))
    .sort()
    .reverse();

  if (allKeys.length > 0 && weeklySchedules[allKeys[0]]) {
    return weeklySchedules[allKeys[0]];
  }

  return null;
}

export function createDefaultScheduleWeek(
  weekKey: string,
  state?: BrainState
): WeeklyScheduleWeek {
  const prev = findLatestWeekSchedule(state?.weeklySchedules, weekKey);

  // If the user has a previously planned week, inherit their actual roles and goals!
  if (
    prev &&
    ((prev.passionRoles && prev.passionRoles.length > 0) ||
      (prev.otherRoles && prev.otherRoles.length > 0) ||
      (prev.selfGoals && Object.values(prev.selfGoals).some((v) => typeof v === "string" && v.trim())))
  ) {
    return {
      weekKey,
      energyLevels: {},
      slots: {},
      selfGoals: {
        spiritual: prev.selfGoals?.spiritual || "",
        physical: prev.selfGoals?.physical || "",
        mental: prev.selfGoals?.mental || "",
        psychological: prev.selfGoals?.psychological || "",
        social: prev.selfGoals?.social || "",
        planned: {},
      },
      passionRoles: (prev.passionRoles || []).map((r) => ({
        id: uid("wrole"),
        roleName: r.roleName,
        goal: r.goal || "",
        category: "passion" as const,
        color: r.color || "fuchsia",
        planned: false,
        hasSubRoles: r.hasSubRoles,
        subRoles: r.subRoles ? r.subRoles.map((sr) => ({ ...sr, id: uid("subrole"), planned: false })) : undefined,
        linkedType: r.linkedType,
        linkedId: r.linkedId,
        linkedTitle: r.linkedTitle,
        targetHours: r.targetHours,
      })),
      otherRoles: (prev.otherRoles || []).map((r) => ({
        id: uid("wrole"),
        roleName: r.roleName,
        goal: r.goal || "",
        category: "other" as const,
        color: r.color || "sky",
        planned: false,
        hasSubRoles: r.hasSubRoles,
        subRoles: r.subRoles ? r.subRoles.map((sr) => ({ ...sr, id: uid("subrole"), planned: false })) : undefined,
        linkedType: r.linkedType,
        linkedId: r.linkedId,
        linkedTitle: r.linkedTitle,
        targetHours: r.targetHours,
      })),
    };
  }

  // Fallback for brand-new users: clean neutral initial roles (no hardcoded specific personal data)
  return {
    weekKey,
    energyLevels: {},
    slots: {},
    selfGoals: {
      spiritual: "",
      physical: "",
      mental: "",
      psychological: "",
      social: "",
      planned: {},
    },
    passionRoles: [
      { id: uid("wrole"), roleName: "مشروع الشغف وتطوير المهارات", goal: "", category: "passion", color: "fuchsia", planned: false },
    ],
    otherRoles: [
      { id: uid("wrole"), roleName: "العمل والمسؤوليات الأساسية", goal: "", category: "other", color: "sky", planned: false },
    ],
  };
}

export function emptyBrain(): BrainState {
  return {
    version: STORAGE_VERSION,
    onboarded: false,
    user: {
      id: uid("user"),
      name: "",
      createdAt: nowIso(),
      currentPersona: { text: "", traits: [] },
      targetPersona: { text: "", traits: [] },
      messageDraft: "",
    },
    interests: [],
    skills: [],
    problems: [],
    solutions: [],
    message: {
      id: uid("msg"),
      draft: "",
      refinedDraft: "",
      pillars: [],
      evidenceProblemIds: [],
      evidenceContentIds: [],
      evidenceSkillIds: [],
      history: [],
    },
    contentItems: [],
    ideas: [],
    pillars: [],
    inspirations: [],
    goals: [],
    priorities: [],
    weeklyReviews: [],
    notes: [],
    books: [],
    courses: [],
    lessons: [],
    identityTimeline: [],
    identitySnapshots: [],
    reviewDraft: null,
    parkedItems: [],
    incubatorRituals: [],
    experiments: [],
    roles: DEFAULT_LIFE_ROLES.map((r) => ({ id: uid("role"), name: r.name, emoji: r.emoji, isDefault: true })),
    lifeWheel: [],
    values: DEFAULT_VALUES.map((name) => ({ id: uid("val"), name, weight: 10, duels: 0 })),
    valueDuels: [],
    focus: [], journal: [], claritySessions: [],
    notifications: [],
    aiVault: [],
    streakLogs: [],
    weeklySchedules: {},
    routineTemplate: DEFAULT_ROUTINE_TEMPLATE,
    routineRules: DEFAULT_ROUTINE_RULES,
    xp: 0,
    personaActionSteps: [],
    settings: {
      enableNotifications: true,
      enableSmartNudges: true,
      sections: {},
      digestMode: true,
      morningDigestHour: 8,
      eveningDigestHour: 21,
      notifyGoals: true,
      notifyStudy: true,
      notifyProblems: true,
      notifyIncubator: true,
      notifyCompass: true,
      notifyStudio: true,
      notifyReview: true,
      notifyJournal: true,
      notifyLab: true,
    },
    swot: { strengths: [], weaknesses: [], opportunities: [], threats: [] },
  };
}

export const DEFAULT_VALUES: string[] = [
  "الدقة",
  "الجرأة",
  "الأمانة",
  "إحداث الفرق",
  "الاحترام",
  "الاستقرار",
  "الاستقلالية",
  "خدمة المجتمع",
  "الحق",
  "التحفيز",
  "التفوق",
  "الأمان",
  "التسامح",
  "التميز",
  "الحماس",
  "الاكتشاف",
  "المشاركة",
  "الإيمان",
  "الرضا",
  "المسئولية",
  "الرفق",
  "الإنجاز",
  "الانفتاح",
  "الوحدة",
  "العدالة",
  "الزهد",
  "المساواة",
  "الشجاعة",
  "الانضباط",
  "الشكر",
  "الشغف",
  "المغفرة",
  "الجمال",
  "المرح",
  "التفكير",
  "التطوير",
  "الكمالية",
  "التفاؤل",
  "الكرم",
  "الهدوء",
  "التمكين",
  "الترتيب",
  "الصفاء الذهني",
  "الوعي",
  "العطاء",
  "اليقين",
  "التألق",
  "الجودة",
  "الصحة",
  "التحدي",
  "الخدمة",
  "الفعالية",
  "الفكاهة",
  "السرعة",
  "الاجتماعية",
  "التأثير في الغير",
  "المثابرة",
  "التعليم",
  "الصدق",
  "تقدير الذات",
  "السعادة",
  "ضبط النفس",
  "الريادة",
  "حرية التعبير",
  "الفوز",
  "التقوي",
  "الجاذبية",
  "عمل الخير",
  "التعلم",
  "النمو",
  "السلام",
  "الثقة",
  "الأمل",
  "النزاهة",
  "الإخلاص",
  "الحكمة",
  "الأناقة",
  "الولاء",
  "البناء",
  "الخيال",
  "السمعة",
  "التوارث",
  "التعاون",
  "الفهم",
  "الاستمرارية",
  "الإصرار",
  "الالتزام",
  "الإيجابية",
  "التنوع",
  "الازدهار",
  "القيادة",
  "الحرية",
  "الحذر",
  "نكران الذات",
  "العزلة",
  "النجاح",
  "الاحترافية",
  "التطور",
  "الإبداع",
  "الإنتاجية",
  "المغامرة",
  "المحبة",
  "الخصوصية",
  "الحيوية",
  "الشرف",
  "المبادرة",
  "الرأفة",
  "التنمية",
  "النظافة",
  "القوة",
  "العلاقة مع ربنا",
  "الحسم",
  "التواضع",
  "الرؤية",
  "الديمقراطية",
  "التقدير",
  "النظام",
  "الإلهام",
  "الوطنية",
  "التشجيع"
];

export const DEFAULT_LIFE_ROLES: { name: string; emoji: string }[] = [
  { name: "الجسد والصحة", emoji: "💪" },
  { name: "الشغل والمهنة", emoji: "💼" },
  { name: "العيلة والبيت", emoji: "🏡" },
  { name: "الصحاب والدواير", emoji: "🫂" },
  { name: "الفلوس", emoji: "💰" },
  { name: "الإبداع والذات", emoji: "🎨" },
  { name: "الروح والراحة", emoji: "🧘" },
  { name: "البحث والرسالة", emoji: "🧭" },
];

const RELEASE_RECOVERY_DAYS = 30;
export const MAX_ACTIVE_EXPERIMENTS = 3;

export function migrate(raw: unknown): BrainState {
  if (!raw || typeof raw !== "object") return emptyBrain();
  const base = emptyBrain();
  const rawState = raw as Partial<BrainState>;
  const loaded = { ...base, ...rawState };

  if (rawState.user) {
    loaded.user = { ...base.user, ...rawState.user };
    loaded.user.currentPersona = rawState.user.currentPersona 
      ? { ...base.user.currentPersona, ...rawState.user.currentPersona }
      : base.user.currentPersona;
    loaded.user.targetPersona = rawState.user.targetPersona
      ? { ...base.user.targetPersona, ...rawState.user.targetPersona }
      : base.user.targetPersona;
  }
  
  if (rawState.message) {
    loaded.message = { ...base.message, ...rawState.message };
  }

  loaded.identityTimeline = loaded.identityTimeline || [];
  loaded.streakLogs = (loaded.streakLogs || []).filter(
    (sl) => !(sl.title && sl.title.startsWith("إنجاز أولوية:"))
  );
  loaded.identitySnapshots = loaded.identitySnapshots || [];
  loaded.weeklyReviews = loaded.weeklyReviews || [];
  loaded.weeklySchedules = loaded.weeklySchedules || {};
  loaded.routineTemplate = loaded.routineTemplate || DEFAULT_ROUTINE_TEMPLATE;
  loaded.routineRules = loaded.routineRules || DEFAULT_ROUTINE_RULES;
  loaded.priorities = (loaded.priorities || []).map((p) => {
    if (!p.goals) p.goals = [];
    if (p.goals.length === 0 && (p.dailyTargetCount || (p.completedDates && p.completedDates.length > 0) || p.timeEstimateMinutes)) {
      p.goals.push({
        id: p.id + "-g1",
        priorityId: p.id,
        title: p.linkedTitle || p.title,
        dailyTargetCount: p.dailyTargetCount || 1,
        timeEstimateMinutes: p.timeEstimateMinutes || 30,
        timeBlock: p.timeBlock || "anytime",
        frequency: p.frequency || "daily",
        targetDays: p.targetDays || [0, 1, 2, 3, 4, 5, 6],
        weeklyTargetCount: p.weeklyTargetCount || 3,
        completedDates: p.completedDates || [],
        dailyCompletions: p.dailyCompletions || {},
        timeSpentMinutes: p.timeSpentMinutes || {},
        order: 0,
        createdAt: p.createdAt || nowIso(),
        updatedAt: p.updatedAt || nowIso(),
      });
    }
    return p;
  });
  loaded.books = loaded.books || [];
  loaded.courses = loaded.courses || [];
  loaded.lessons = loaded.lessons || [];
  loaded.swot = loaded.swot || base.swot;
  loaded.ideas = loaded.ideas || [];
  loaded.pillars = loaded.pillars || [];
  loaded.inspirations = loaded.inspirations || [];

  loaded.version = STORAGE_VERSION;
  if (loaded.settings) {
    if (loaded.settings.digestMode === undefined) loaded.settings.digestMode = true;
    if (loaded.settings.morningDigestHour === undefined) loaded.settings.morningDigestHour = 8;
    if (loaded.settings.eveningDigestHour === undefined) loaded.settings.eveningDigestHour = 21;
    if (loaded.settings.notifyGoals === undefined) loaded.settings.notifyGoals = true;
    if (loaded.settings.notifyPriorities === undefined) loaded.settings.notifyPriorities = true;
    if (loaded.settings.notifyStudy === undefined) loaded.settings.notifyStudy = true;
    if (loaded.settings.notifyProblems === undefined) loaded.settings.notifyProblems = true;
    if (loaded.settings.notifyIncubator === undefined) loaded.settings.notifyIncubator = true;
    if (loaded.settings.notifyCompass === undefined) loaded.settings.notifyCompass = true;
    if (loaded.settings.notifyStudio === undefined) loaded.settings.notifyStudio = true;
    if (loaded.settings.notifyReview === undefined) loaded.settings.notifyReview = true;
    if (loaded.settings.notifyJournal === undefined) loaded.settings.notifyJournal = true;
    if (loaded.settings.notifyLab === undefined) loaded.settings.notifyLab = true;
  }
  if (Array.isArray(loaded.parkedItems) && loaded.parkedItems.length) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - RELEASE_RECOVERY_DAYS);
    loaded.parkedItems = loaded.parkedItems.filter(
      (p) =>
        p.status !== "released" ||
        !p.releasedAt ||
        new Date(p.releasedAt) >= cutoff
    );
  }
  return loaded as BrainState;
}

export function hasMeaningfulData(state: BrainState | null): boolean {
  if (!state) return false;
  const problemsCount = state.problems?.length ?? 0;
  const goalsCount = state.goals?.length ?? 0;
  const skillsCount = state.skills?.length ?? 0;
  const interestsCount = state.interests?.length ?? 0;
  const experimentsCount = state.experiments?.length ?? 0;
  const journalCount = state.journal?.length ?? 0;
  const prioritiesCount = state.priorities?.length ?? 0;
  const ideasCount = state.ideas?.length ?? 0;
  const booksCount = state.books?.length ?? 0;
  const messageDraft = (state.message?.draft || state.message?.refinedDraft || "").trim();
  return (
    problemsCount > 0 ||
    goalsCount > 0 ||
    skillsCount > 0 ||
    interestsCount > 0 ||
    experimentsCount > 0 ||
    journalCount > 0 ||
    prioritiesCount > 0 ||
    ideasCount > 0 ||
    booksCount > 0 ||
    messageDraft.length > 0
  );
}

export function countBrainItems(state: BrainState | null): number {
  if (!state) return 0;
  return (
    (state.problems?.length ?? 0) * 3 +
    (state.goals?.length ?? 0) * 2 +
    (state.skills?.length ?? 0) * 2 +
    (state.interests?.length ?? 0) +
    (state.experiments?.length ?? 0) * 2 +
    (state.journal?.length ?? 0) +
    (state.ideas?.length ?? 0) +
    (state.books?.length ?? 0) +
    ((state.message?.draft || "").trim().length > 0 ? 5 : 0)
  );
}

export interface StorageSnapshot {
  key: string;
  score: number;
  problemsCount: number;
  skillsCount: number;
  goalsCount: number;
  interestsCount: number;
  notesCount: number;
  booksCount: number;
  totalItems: number;
  problemTitles: string[];
  skillNames: string[];
  goalTitles: string[];
  state: BrainState;
  sizeKb: number;
}

export function scanAllStorageSnapshots(): StorageSnapshot[] {
  if (typeof window === "undefined") return [];
  const results: StorageSnapshot[] = [];

  const inspectRaw = (key: string, raw: string | null) => {
    if (!raw || raw.length < 20) return;
    try {
      if (
        raw.includes('"problems"') ||
        raw.includes('"skills"') ||
        raw.includes('"goals"') ||
        raw.includes('"interests"') ||
        raw.includes('"contentItems"')
      ) {
        const parsed = migrate(JSON.parse(raw));
        const problemsCount = parsed.problems?.length ?? 0;
        const skillsCount = parsed.skills?.length ?? 0;
        const goalsCount = parsed.goals?.length ?? 0;
        const interestsCount = parsed.interests?.length ?? 0;
        const notesCount = parsed.notes?.length ?? 0;
        const booksCount = parsed.books?.length ?? 0;
        const totalItems =
          problemsCount + skillsCount + goalsCount + interestsCount + notesCount + booksCount;
        const score = countBrainItems(parsed);

        const problemTitles = (parsed.problems ?? []).map((p) => p.title).slice(0, 20);
        const skillNames = (parsed.skills ?? []).map((s) => s.name).slice(0, 15);
        const goalTitles = (parsed.goals ?? []).map((g) => g.title).slice(0, 10);

        results.push({
          key,
          score,
          problemsCount,
          skillsCount,
          goalsCount,
          interestsCount,
          notesCount,
          booksCount,
          totalItems,
          problemTitles,
          skillNames,
          goalTitles,
          state: parsed,
          sizeKb: Math.max(1, Math.round(new Blob([raw]).size / 1024)),
        });
      }
    } catch {
      /* ignore invalid JSON */
    }
  };

  // 1. Scan localStorage
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (!key) continue;
    inspectRaw(key, window.localStorage.getItem(key));
  }

  // 2. Scan sessionStorage
  try {
    if (window.sessionStorage) {
      for (let i = 0; i < window.sessionStorage.length; i++) {
        const key = window.sessionStorage.key(i);
        if (!key) continue;
        inspectRaw(`session:${key}`, window.sessionStorage.getItem(key));
      }
    }
  } catch {
    /* ignore session errors */
  }

  return results.sort((a, b) => b.score - a.score);
}

export function loadBrain(userId?: string): BrainState {
  if (typeof window === "undefined") return emptyBrain();
  try {
    // 1. Try reading user's specific key if userId is provided
    if (userId) {
      const userRaw = window.localStorage.getItem(getDbKey(userId));
      if (userRaw) {
        try {
          const parsed = migrate(JSON.parse(userRaw));
          if (parsed) return parsed;
        } catch {
          /* ignore */
        }
      }
    }

    // 2. Try default key
    const defaultRaw = window.localStorage.getItem(DB_KEY);
    if (defaultRaw) {
      try {
        const parsed = migrate(JSON.parse(defaultRaw));
        if (parsed) return parsed;
      } catch {
        /* ignore */
      }
    }

    return emptyBrain();
  } catch {
    return emptyBrain();
  }
}

export function diagnoseLocalStorage(): {
  keysFound: { key: string; length: number; problems: number; skills: number; goals: number }[];
  totalKeys: number;
} {
  if (typeof window === "undefined") return { keysFound: [], totalKeys: 0 };
  const keysFound: { key: string; length: number; problems: number; skills: number; goals: number }[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (!key) continue;
    const raw = window.localStorage.getItem(key) || "";
    let problems = 0;
    let skills = 0;
    let goals = 0;
    try {
      const p = JSON.parse(raw);
      if (Array.isArray(p.problems)) problems = p.problems.length;
      if (Array.isArray(p.skills)) skills = p.skills.length;
      if (Array.isArray(p.goals)) goals = p.goals.length;
    } catch {
      /* ignore */
    }
    keysFound.push({ key, length: raw.length, problems, skills, goals });
  }
  return { keysFound, totalKeys: window.localStorage.length };
}

export function saveBrain(state: BrainState, userId?: string): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(state);
    window.localStorage.setItem(getDbKey(userId), serialized);
    window.localStorage.setItem(DB_KEY, serialized);
  } catch {
    // Storage full or unavailable
  }
}

export function clearBrain(userId?: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(getDbKey(userId));
}

export const INTEREST_CATALOG: { name: string; category: string; color: string }[] = [
  { name: "الطب", category: "علمي", color: "#fbbf24" },
  { name: "التصوير الفوتوغرافي", category: "فني", color: "#d946ef" },
  { name: "المونتاج / الفيديو", category: "فني", color: "#a78bfa" },
  { name: "كتابة المحتوى", category: "إبداعي", color: "#34d399" },
  { name: "اللياقة البدنية", category: "صحة", color: "#22d3ee" },
  { name: "التغذية", category: "صحة", color: "#2dd4bf" },
  { name: "التصميم الجرافيكي", category: "فني", color: "#818cf8" },
  { name: "البرمجة", category: "تقني", color: "#60a5fa" },
  { name: "التسويق الرقمي", category: "أعمال", color: "#fb923c" },
  { name: "التحدث أمام الجمهور", category: "تواصل", color: "#f472b6" },
  { name: "البيانات والتحليل", category: "تقني", color: "#38bdf8" },
  { name: "الترجمة", category: "لغوي", color: "#a3e635" },
  { name: "علم النفس", category: "علمي", color: "#facc15" },
  { name: "الاستثمار", category: "أعمال", color: "#f59e0b" },
  { name: "موسيقى", category: "فني", color: "#e879f9" },
];