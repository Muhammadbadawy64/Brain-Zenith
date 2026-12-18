export const STORAGE_VERSION = 1;

export type ProblemStatus = "active" | "solving" | "solved";
export type ProblemPriority = "high" | "medium" | "low";

export interface PersonaSide {
  text: string;
  traits: string[];
}

export interface User {
  id: string;
  name: string;
  createdAt: string;
  currentPersona: PersonaSide;
  targetPersona: PersonaSide;
  messageDraft: string;
  avatarUrl?: string;
}

export type PaidLevel = "yes" | "local" | "unsure" | "no";

export interface Interest {
  id: string;
  name: string;
  category: string;
  enthusiasm: number; // 1-10
  timeInvestedHrs: number;
  relatedSkillIds: string[];
  relatedProblemIds: string[];
  color: string;
  createdAt?: string;
  manualLinkedIds?: string[];
  whoNeeds?: string;
  paidFor?: PaidLevel;
  paidProof?: string;
  revivedFromParkedAt?: string;
}

export type WhyParked = "time" | "focus" | "void" | "done";

export interface ReviveCondition {
  id: string;
  type: "date" | "life-event" | "milestone" | "manual";
  description: string;
  targetDate?: string;
  goalMilestoneId?: string;
  met?: boolean;
}

export type ParkedStatus = "incubating" | "revived" | "graduated" | "released";

export interface ParkedItem {
  id: string;
  name: string;
  originalInterestId?: string;
  category?: string;
  description: string;
  whyParked: WhyParked;
  parkDate: string;
  reviveConditions: ReviveCondition[];
  status: ParkedStatus;
  pinned: boolean;
  importance: number; // 1-10 user-set — يرفع الحرارة
  lastVisitDate?: string;
  farewellNote?: string;
  revivedAt?: string;
  revivedInterestId?: string;
  graduatedNoteId?: string;
  graduatedSkillId?: string;
  releasedAt?: string;
  sourceExperimentId?: string;
  visitCount: number;
}

export interface IncubatorRitual {
  id: string;
  monthKey: string;
  doneAt: string;
}

export interface ExperimentLog {
  id: string;
  date: string; // yyyy-mm-dd
  minutes: number;
  energy: number; // 1-5
  note?: string;
}

export interface CheckpointEval {
  stillCurious: boolean;
  toleratedGrind: number; // 1-5
  learnedFast: number; // 1-5
  seeMessageLink: boolean;
  note: string;
}

export type ExperimentVerdict = "promote" | "park" | "release";

export interface Experiment {
  id: string;
  interestName: string;
  hypothesis: string;
  startDate: string;
  durationDays: number; // 30
  dailyLogs: ExperimentLog[];
  checkpoints: { day10?: CheckpointEval; day20?: CheckpointEval; day30?: CheckpointEval };
  verdict?: ExperimentVerdict;
  decidedAt?: string;
  createdInterestId?: string;
  parkedItemId?: string;
  farewellNote?: string;
  reportNoteId?: string;
}

export type SkillType = "evergreen" | "technical";

export interface SkillHistoryPoint {
  date: string;
  level: number;
}

export interface SubSkill {
  id: string;
  name: string;
  level: number; // 1-5
  status: "active" | "planned"; // "active" = مكتسبة حالياً, "planned" = في الخطة ولسه هتعلمها
}

export interface Skill {
  id: string;
  name: string;
  type: SkillType;
  level: number; // 1-5
  isUmbrella?: boolean;
  subSkills?: SubSkill[];
  linkedProblemIds: string[];
  proof: string[];
  history: SkillHistoryPoint[];
  createdAt: string;
}

export interface ProblemAttempt {
  id: string;
  text: string;
  date: string;
}

export interface Problem {
  id: string;
  title: string;
  area: string;
  personalStory: string;
  status: ProblemStatus;
  priority?: ProblemPriority;
  lessons: string[];
  createdAt: string;
  solvedAt?: string;
  solutionId?: string;
  attempts?: ProblemAttempt[];
}

export interface Solution {
  id: string;
  problemId: string;
  approach: string;
  resources: string[];
  learnedSkillIds: string[];
}

export interface MessagePillar {
  id: string;
  title: string;
  description: string;
}

export type ContentFormat = "post" | "video" | "article" | "thread";
export type ContentStatus = "idea" | "drafting" | "scheduled" | "published";

export interface ContentItem {
  id: string;
  title: string;
  sourceProblemId?: string;
  sourceSolutionId?: string;
  format: ContentFormat;
  status: ContentStatus;
  platform: string;
  publishedAt?: string;
  scheduledDate?: string;
  performanceNote?: string;
  body?: string;
  createdAt: string;
}

export interface StudioIdea {
  id: string;
  title: string;
  description?: string;
  source: "manual" | "ai";
  createdAt: string;
}

export interface ContentPillar {
  id: string;
  name: string;
  description?: string;
  topics: { id: string; name: string; subtopics: string[] }[];
}

export interface InspirationSource {
  id: string;
  name: string;
  type: "youtube" | "podcast" | "article" | "other";
  url?: string;
  note?: string;
  createdAt: string;
}

export type GoalType = "identity" | "skill" | "project" | "habit";
export type CheckinStatus = "done" | "partial" | "missed";

export interface GoalMilestone {
  id: string;
  title: string;
  date?: string;
  done: boolean;
}

export interface GoalCheckin {
  date: string;
  status: CheckinStatus;
  reflection: string;
  inControl?: boolean; // true = جوا دايرة تأثيري, false = برا دايرة تأثيري
  reasonTag?: string; // e.g. "تسويف ومماطلة", "هروب وتشتت", "مرض", etc.
}

export interface GoalReviewCheckin {
  goalId: string;
  status: CheckinStatus;
  reflection?: string;
}

export interface Goal {
  id: string;
  title: string;
  why?: string;
  type: GoalType;
  linkedMessageId?: string;
  roleId?: string;
  targetDate?: string;
  archived?: boolean;
  achieved?: boolean;
  achievedAt?: string;
  createdAt: string;
  milestones: GoalMilestone[];
  checkins: GoalCheckin[];
}

export interface LifeRole {
  id: string;
  name: string;
  emoji: string;
  isDefault?: boolean;
}

export interface LifeWheelSnapshot {
  id: string;
  at: string;
  reviewId?: string;
  values: Record<string, number>; // roleId -> 0-10
  note?: string;
}

export interface ValueEntry {
  id: string;
  name: string;
  weight: number;
  duels: number;
}

export interface ValueDuel {
  id: string;
  date: string; // yyyy-mm-dd
  a: string; // value id
  b: string; // value id
  pick?: "a" | "b";
  skipped?: boolean;
}

export type FocusSource = "review" | "goal" | "wheel" | "lab" | "compass" | "problem" | "studio" | "growth";

export interface FocusItem {
  id: string;
  weekKey: string;
  title: string;
  source: FocusSource;
  sourceId?: string;
  committed: boolean;
  days: string[]; // yyyy-mm-dd checked
  dismissed?: boolean;
}

export interface WeeklyReviewStatsSummary {
  completedSlotsCount: number;
  totalSlotsCount: number;
  completedLessonsCount: number;
  completedLessonsTitles: string[];
  topPriorities: { title: string; daysCompleted: number }[];
  overdueTasksCount: number;
  overdueReasonsBreakdown?: Record<string, number>;
  overdueTasksDetails?: { title: string; reason: string; note?: string; date: string }[];
}

export interface WeeklyReview {
  id: string;
  weekStart: string;
  wins: string[];
  struggles: string[];
  lessons: string[];
  selfDiscovery: string;
  nextWeekFocus: string;
  mood?: number;
  goalsCheckIn?: GoalReviewCheckin[];
  statsSummary?: WeeklyReviewStatsSummary;
  aiPerspective?: string;
  createdAt: string;
}

export interface WeeklyReviewDraft {
  weekStart: string;
  step: number;
  mood?: number;
  wins: string[];
  struggles: string[];
  lessons: string[];
  self: string;
  next: string;
  goalsCheckIn: GoalReviewCheckin[];
}

export interface MessageSnapshot {
  id: string;
  draft: string;
  clarity: number;
  savedAt: string;
}

export type BookStatus = "reading" | "done" | "wishlist";

export interface Book {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  coverEmoji?: string;        // إيموجي يمثل الكتاب
  coverImageUrl?: string;     // رابط صورة غلاف الكتاب (جوجل أو ويب)
  totalPages?: number;        // إجمالي عدد صفحات الكتاب
  pagesRead?: number;         // عدد الصفحات المقروءة حتى الآن
  problemIds: string[];       // المشاكل اللي الكتاب بيحلها
  interestIds: string[];      // الاهتمامات المرتبطة
  keyTakeaways: string[];     // أهم ما استفدته
  startedAt?: string;
  finishedAt?: string;
  rating?: number;            // 1-5
  notes?: string;
  createdAt: string;
}

export interface Course {
  id: string;
  title: string;
  /** Palette key: emerald | sky | violet | amber | fuchsia | rose */
  color: string;
  description?: string;
  createdAt: string;
  /** Optional linked skill being developed through this course */
  skillId?: string;
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  /** ISO date `YYYY-MM-DD`, or null when still in the backlog. */
  scheduledDate: string | null;
  completed: boolean;
  completedAt?: string;
  /** Local completion date `YYYY-MM-DD` for accurate streak matching */
  completedDate?: string;
  /** Position of the lesson inside its course syllabus (0-based). */
  order: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  interestIds: string[];
  problemIds: string[];
  skillIds: string[];
  isTemplate?: boolean;
  pinned?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  title?: string;
  draft: string;
  refinedDraft: string;
  pillars: MessagePillar[];
  evidenceProblemIds: string[];
  evidenceContentIds: string[];
  evidenceSkillIds: string[];
  history: MessageSnapshot[];
}

export type IdentityKind = "first" | "milestone" | "content" | "habit" | "other";

export interface IdentityEvent {
  id: string;
  date: string;
  title: string;
  kind: IdentityKind;
}

export interface IdentitySnapshot {
  id: string;
  date: string;
  source: "manual" | "auto";
  current: PersonaSide;
  target: PersonaSide;
}

export interface SwotAnalysis {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
  tows?: {
    so: string[];
    wo: string[];
    st: string[];
    wt: string[];
  };
}

export type PriorityLevel = "must" | "should" | "could";
export type PriorityTimeBlock = "morning" | "afternoon" | "evening" | "anytime";
export type PriorityFrequency = "daily" | "weekdays" | "custom_days" | "weekly_count";

export interface PriorityGoalItem {
  id: string;
  priorityId: string;
  title: string;
  dailyTargetCount: number; // عدد المرات باليوم (1, 2, 3, 5, 8...)
  timeEstimateMinutes: number; // الوقت التقديري بالدقائق
  timeBlock: PriorityTimeBlock; // morning, afternoon, evening, anytime
  frequency: PriorityFrequency; // daily, weekdays, custom_days, weekly_count
  targetDays?: number[]; // الأيام المحددة
  weeklyTargetCount?: number; // عدد المرات بالأسبوع
  completedDates: string[]; // التواريخ المكتملة
  dailyCompletions: Record<string, number>; // date -> عدد المرات المنجزة
  timeSpentMinutes: Record<string, number>; // date -> الدقائق المنجزة
  order?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface PriorityItem {
  id: string;
  title: string;
  description?: string;
  level: PriorityLevel; // must = 🔥 أولوية حاسمة, should = ⚡ أولوية مساندة, could = 🌿 أولوية مرنة
  goals?: PriorityGoalItem[]; // الأهداف والأنشطة المرتبطة التابعة للأولوية
  timeEstimateMinutes?: number; // e.g. 15, 30, 45, 60, 90, 120
  timeBlock?: PriorityTimeBlock; // morning, afternoon, evening, anytime
  frequency?: PriorityFrequency;
  targetDays?: number[]; // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat (matching JS Date.getDay())
  weeklyTargetCount?: number; // e.g. 3 times per week
  dailyTargetCount?: number; // عدد المرات في اليوم
  dailyCompletions?: Record<string, number>; // date "YYYY-MM-DD" -> عدد المرات المنجزة
  timeSpentMinutes?: Record<string, number>; // date "YYYY-MM-DD" -> الدقائق المقضية فعلياً
  linkedType?: "passion" | "goal" | "problem" | "skill" | "custom";
  linkedId?: string;
  linkedTitle?: string;
  completedDates?: string[]; // array of ISO date strings "YYYY-MM-DD"
  archived?: boolean;
  order?: number;
  createdAt: string;
  updatedAt?: string;
}


export type ScheduleBlockType =
  | "routine"
  | "prayer"
  | "work"
  | "study"
  | "problem"
  | "passion"
  | "personal"
  | "custom";

export type OverdueReason =
  | "time_underestimated"
  | "low_energy"
  | "emergency"
  | "procrastination"
  | "other";

export interface WeeklyScheduleSlot {
  id: string;
  hour: number; // 8..23
  title: string;
  type: ScheduleBlockType;
  color?: string; // emerald | sky | violet | amber | fuchsia | rose | teal
  notes?: string;
  completed?: boolean;
  linkedId?: string;
  timeLabel?: string; // e.g. "11:37 ص" or "9:00 ص - 2:00 م"
  exactTime?: string;
  dropped?: boolean;
  missedReason?: OverdueReason;
  missedNote?: string;
  endHour?: number;
  durationHours?: number;
  startTime?: string;
  endTime?: string;
  rescheduledCount?: number;
}

export type RoleGoalSourceType = "custom" | "course" | "problem" | "goal";

export interface WeeklySubRole {
  id: string;
  title: string;
  goal?: string;
  planned?: boolean;
  linkedType?: RoleGoalSourceType;
  linkedId?: string;
  linkedTitle?: string;
  targetHours?: number;
  weeklyCount?: number;
}

export interface WeeklyRoleGoal {
  id: string;
  roleName: string;
  goal: string;
  category: "self" | "passion" | "other";
  color?: string;
  planned?: boolean;
  hasSubRoles?: boolean;
  subRoles?: WeeklySubRole[];
  linkedType?: RoleGoalSourceType;
  linkedId?: string;
  linkedTitle?: string;
  targetHours?: number;
  weeklyCount?: number;
}

export type SelfGoalCategory = "spiritual" | "physical" | "mental" | "psychological" | "social";

export interface SelfRolesGoals {
  spiritual: string;
  physical: string;
  mental: string;
  psychological: string;
  social: string;
  planned?: Record<string, boolean>;
  durations?: Partial<Record<SelfGoalCategory, number>>;
  weeklyCounts?: Partial<Record<SelfGoalCategory, number>>;
}

export interface WeeklyScheduleWeek {
  weekKey: string; // YYYY-MM-DD
  energyLevels: Record<string, number>; // dateStr -> 1..10
  slots: Record<string, Record<number, WeeklyScheduleSlot[]>>; // dateStr -> hour -> slots array
  selfGoals: SelfRolesGoals;
  passionRoles: WeeklyRoleGoal[];
  otherRoles: WeeklyRoleGoal[];
}

export interface RoutineRule {
  id: string;
  title: string;
  type: ScheduleBlockType;
  color?: string;
  hour: number; // 8..23
  endHour?: number; // optional (e.g. 14 for 9-14)
  days: number[]; // [0,1,2,3,4,5,6] (0=Saturday)
  exactTime?: string; // e.g. "11:37 ص" or "2:44 م" or "9:00 ص - 2:00 م"
}

export interface RoutineTemplateSlot {
  id?: string;
  dayOffset: number; // 0..6 (0=Saturday)
  hour: number; // 8..23
  title: string;
  type: ScheduleBlockType;
  color?: string;
}

export interface RoutineBlueprintStep {
  id: string;
  title: string;
  durationMinutes: number;
  notes?: string;
}

export interface RoutineBlueprint {
  id: string;
  name: string;
  description?: string;
  color?: string;
  defaultHour: number; // 0..23
  days: number[]; // [0..6] (0=Saturday)
  steps: RoutineBlueprintStep[];
}

export interface AutoScheduleOptions {
  includeRoutine?: boolean;
  includePriorities?: boolean;
  includeLessons?: boolean;
  includePassions?: boolean;
  includeSelfRoles?: boolean;
  includeOtherRoles?: boolean;
  balanceEnergy?: boolean;
  sleepStartHour?: number; // 0..23 (e.g., 23 or 0)
  sleepEndHour?: number; // 0..23 (e.g., 6)
  sessionDurationMinutes?: 30 | 45 | 60 | 90 | 120 | "flexible";
  lessonDurationMinutes?: 15 | 20 | 30 | 45 | 60;
  prayerDurationMinutes?: number; // e.g., 10, 15, 20
  allowTasksInPrayerHour?: boolean;
  roleSessionMinutes?: Record<string, number>; // roleId -> minutes per session/lesson
  maxPassionsPerDay?: 1 | 2 | 0; // 0 = unlimited, 1 or 2 max distinct passion roles per day
}

export interface BrainState {
  swot?: SwotAnalysis;
  version: number;
  lastUpdated?: number;
  onboarded: boolean;
  user: User;
  interests: Interest[];
  skills: Skill[];
  problems: Problem[];
  solutions: Solution[];
message: Message;
  contentItems: ContentItem[];
  ideas: StudioIdea[];
  pillars: ContentPillar[];
  inspirations: InspirationSource[];
  goals: Goal[];
  priorities: PriorityItem[];
  weeklyReviews: WeeklyReview[];
  notes: Note[];
  books: Book[];
  courses: Course[];
  lessons: Lesson[];
  identityTimeline: IdentityEvent[];
  identitySnapshots: IdentitySnapshot[];
  reviewDraft: WeeklyReviewDraft | null;
  parkedItems: ParkedItem[];
  incubatorRituals: IncubatorRitual[];
  experiments: Experiment[];
  roles: LifeRole[];
  lifeWheel: LifeWheelSnapshot[];
  values: ValueEntry[];
  valueDuels: ValueDuel[];
focus: FocusItem[];
  journal: JournalEntry[];
  claritySessions: ClaritySession[];
  notifications: AppNotification[];
  settings: AppSettings;
  aiVault?: AiVaultItem[];
  streakLogs?: StreakCheckin[];
  weeklySchedules?: Record<string, WeeklyScheduleWeek>;
  routineTemplate?: RoutineTemplateSlot[];
  routineRules?: RoutineRule[];
  routineBlueprints?: RoutineBlueprint[];
  smartSchedulePrefs?: AutoScheduleOptions;
  xp?: number;
  personaActionSteps?: PersonaActionStep[];
}

export interface PersonaActionStep {
  id: string;
  trait: string;
  action: string;
  scheduledDay?: string;
  completedCount?: number;
  lastCompletedAt?: string;
}


export interface StreakCheckin {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category?: "planner" | "schedule" | "problem" | "goal" | "journal" | "studio" | "review" | "manual";
  createdAt: string;
}

export interface AiVaultItem {
  id: string;
  title: string;
  description?: string;
  kind: "idea" | "problem" | "intersection";
  source?: string;
  tags?: string[];
  createdAt: string;
}

export interface IntersectionCluster {
  id: string;
  interestIds: string[];
  skillIds: string[];
  score: number;
}
export interface JournalEntry {
  id: string;
  date: string; // ISO date like 2026-09-25
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClaritySession {
  id: string;
  createdAt: string;
  answers: Record<string, string>;
  actionItems?: { id: string; text: string; done: boolean }[];
  keyInsights?: string[];
}

export type AppNotificationType = "idea" | "warning" | "streak" | "system" | "action";

export interface AppNotification {
  id: string;
  type: AppNotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  actionUrl?: string;
  /** Stable key so the same reminder is never pushed twice (e.g. "goals:2026-10-05"). */
  key?: string;
}

export interface AppSettings {
  enableNotifications: boolean;
  enableSmartNudges: boolean;
  /** Show reminders as real device/system notifications (needs browser permission). */
  enableDevicePush?: boolean;
  /** Hour (0-23) after which "you haven't done X today" reminders fire. Default 20. */
  reminderHour?: number;
  sections?: Record<string, boolean>;
  // Timing & Modes (Smart Daily Digest)
  digestMode?: boolean; // true = combined digest, false = individual separate alerts
  morningDigestHour?: number; // 0-23 (default 8)
  eveningDigestHour?: number; // 0-23 (default 21)
  // Granular Module Toggles
  notifyGoals?: boolean; // Today's goals & habits checkin
  notifyPriorities?: boolean; // Today's priorities & focus
  notifySchedule?: boolean; // Today's weekly schedule tasks (deduped against Study Planner)
  notifyStudy?: boolean; // Scheduled course lessons for today
  notifyProblems?: boolean; // Active focus problem reminder
  notifyIncubator?: boolean; // Stale ideas needing development
  notifyCompass?: boolean; // Life message & directional compass
  notifyStudio?: boolean; // Scheduled production/creative tasks
  notifyReview?: boolean; // Weekly review nudge (Thu/Fri)
  notifyJournal?: boolean; // Journal
  notifyLab?: boolean; // Experiments
}
