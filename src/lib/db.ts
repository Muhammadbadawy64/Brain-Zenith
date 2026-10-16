import { BrainState, STORAGE_VERSION } from "@/lib/types";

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
  loaded.identitySnapshots = loaded.identitySnapshots || [];
  loaded.weeklyReviews = loaded.weeklyReviews || [];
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
    ideasCount > 0 ||
    booksCount > 0 ||
    messageDraft.length > 0 ||
    state.onboarded
  );
}

function countBrainItems(state: BrainState): number {
  return (
    (state.problems?.length ?? 0) * 3 +
    (state.goals?.length ?? 0) * 2 +
    (state.skills?.length ?? 0) * 2 +
    (state.interests?.length ?? 0) +
    (state.experiments?.length ?? 0) * 2 +
    (state.journal?.length ?? 0) +
    (state.ideas?.length ?? 0) +
    (state.books?.length ?? 0)
  );
}

export function loadBrain(userId?: string): BrainState {
  if (typeof window === "undefined") return emptyBrain();
  try {
    let candidate: BrainState | null = null;

    // 1. Try reading user's specific key if userId is provided
    if (userId) {
      const userRaw = window.localStorage.getItem(getDbKey(userId));
      if (userRaw) {
        try {
          const parsed = migrate(JSON.parse(userRaw));
          if (hasMeaningfulData(parsed)) {
            candidate = parsed;
          }
        } catch {
          /* ignore */
        }
      }
    } else {
      const defaultRaw = window.localStorage.getItem(DB_KEY);
      if (defaultRaw) {
        try {
          candidate = migrate(JSON.parse(defaultRaw));
        } catch {
          /* ignore */
        }
      }
    }

    // If candidate already has real data, return it
    if (candidate && hasMeaningfulData(candidate)) {
      return candidate;
    }

    // 2. Recovery: If current user's key is empty, check default DB_KEY ("brainos.db.v1")
    const defaultRaw = window.localStorage.getItem(DB_KEY);
    if (defaultRaw) {
      try {
        const defaultParsed = migrate(JSON.parse(defaultRaw));
        if (hasMeaningfulData(defaultParsed)) {
          if (userId) {
            defaultParsed.user.id = userId;
            saveBrain(defaultParsed, userId);
          }
          return defaultParsed;
        }
      } catch {
        /* ignore */
      }
    }

    // 3. Recovery scan: look through all keys starting with DB_KEY to find any orphaned local states
    let bestState: BrainState | null = null;
    let bestScore = 0;
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(DB_KEY)) {
        try {
          const raw = window.localStorage.getItem(key);
          if (raw) {
            const parsed = migrate(JSON.parse(raw));
            if (hasMeaningfulData(parsed)) {
              const score = countBrainItems(parsed);
              if (score > bestScore) {
                bestScore = score;
                bestState = parsed;
              }
            }
          }
        } catch {
          /* ignore */
        }
      }
    }

    if (bestState && hasMeaningfulData(bestState)) {
      if (userId) {
        bestState.user.id = userId;
        saveBrain(bestState, userId);
      }
      return bestState;
    }

    return candidate ?? emptyBrain();
  } catch {
    return emptyBrain();
  }
}

export function saveBrain(state: BrainState, userId?: string): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(state);
    window.localStorage.setItem(getDbKey(userId), serialized);
    // Keep a safety copy in the default DB_KEY if state has real data
    if (hasMeaningfulData(state)) {
      window.localStorage.setItem(DB_KEY, serialized);
    }
  } catch {
    // Storage full or unavailable — keep in memory.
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