import { BrainState, AppNotificationType, WeeklyScheduleSlot } from "@/lib/types";
import { today, startOfWeek, addDays } from "@/lib/db";

function normalizeReminderTitle(title: string): string {
  return title
    .replace(/^\[.*?\]\s*/, "")
    .replace(/^(درس|مهمة|إكمال درس):\s*/i, "")
    .trim()
    .toLowerCase();
}

function isFixedScheduleReminderSlot(slot: WeeklyScheduleSlot): boolean {
  if (slot.type === "prayer" || slot.type === "routine") return true;
  const t = (slot.title || "").trim().toLowerCase();
  if (slot.type === "work" && (!t || t.includes("دوام") || t.includes("عمل روتيني") || t === "عمل" || t === "شغل")) {
    return true;
  }
  return ["صلاة", "صلوات", "الجمعة", "نوم", "النوم", "دوام"].some((kw) => t.includes(kw));
}

/**
 * Returns today's uncompleted, non-fixed weekly schedule slots, strictly
 * excluding any slot that duplicates a lesson already reminded via Study Planner.
 */
function getTodaySchedulePending(
  state: BrainState,
  td: string,
  ws: string,
  todayLessons: { id: string; title: string }[]
): WeeklyScheduleSlot[] {
  const daySlots = state.weeklySchedules?.[ws]?.slots?.[td];
  if (!daySlots) return [];

  const lessonIds = new Set(todayLessons.map((l) => l.id));
  const lessonTitles = new Set(todayLessons.map((l) => normalizeReminderTitle(l.title)));

  const result: WeeklyScheduleSlot[] = [];
  for (const val of Object.values(daySlots)) {
    const arr: WeeklyScheduleSlot[] = Array.isArray(val) ? val : val ? [val as WeeklyScheduleSlot] : [];
    for (const slot of arr) {
      if (!slot || slot.completed || slot.dropped) continue;
      if (isFixedScheduleReminderSlot(slot)) continue;

      if (slot.linkedId && lessonIds.has(slot.linkedId)) continue;
      const norm = normalizeReminderTitle(slot.title || "");
      if (norm && lessonTitles.has(norm)) continue;

      result.push(slot);
    }
  }
  return result.sort((a, b) => a.hour - b.hour);
}

export interface Reminder {
  /** Stable per-period key so each reminder is delivered once. */
  key: string;
  type: AppNotificationType;
  title: string;
  message: string;
  actionUrl?: string;
  category?: string;
}

export const DEFAULT_REMINDER_HOUR = 20;

/**
 * Pure function: looks at the brain + the clock and returns the reminders that
 * *should* exist right now. The store dedupes by `key`, so calling this often is safe.
 */
export function computeReminders(state: BrainState, now: Date = new Date()): Reminder[] {
  if (state.settings?.enableNotifications === false) return [];

  const out: Reminder[] = [];
  const td = today();
  const hour = now.getHours();
  const reminderHour = state.settings?.reminderHour ?? DEFAULT_REMINDER_HOUR;
  const eveningDue = hour >= reminderHour;
  const ws = startOfWeek(now);
  const dayOfWeek = (now.getDay() + 1) % 7; // Sat=0 … Fri=6

  // ── 1. Goals: daily check-in ───────────────────────────────────────────
  const activeGoals = (state.goals ?? []).filter((g) => !g.archived);
  if ((state.settings?.notifyGoals !== false) && eveningDue && activeGoals.length > 0) {
    const pending = activeGoals.filter((g) => !(g.checkins ?? []).some((c) => c.date === td));
    if (pending.length > 0) {
      const names = pending.slice(0, 2).map((g) => `«${g.title}»`).join(" و ");
      out.push({
        key: `goals:${td}`,
        type: "action",
        title: "🎯 لسه مسجلتش أهداف النهارده",
        message:
          pending.length === 1
            ? `${names} مستني تسجّل حالته — تمام ولا جزئي ولا فاتك؟`
            : `${names}${pending.length > 2 ? ` و${pending.length - 2} كمان` : ""} مستنيين تسجيل النهارده.`,
        actionUrl: "/goals",
        category: "goals",
      });
    }
  }

  // ── 2. Goals: overdue milestones (once per day) ────────────────────────
  const overdue = activeGoals.flatMap((g) =>
    (g.milestones ?? []).filter((m) => m.date && m.date < td && !m.done).map((m) => ({ g, m }))
  );
  if (overdue.length > 0 && state.settings?.enableSmartNudges !== false && state.settings?.notifyGoals !== false) {
    out.push({
      key: `milestones:${td}`,
      type: "warning",
      title: "⏰ في محطات فات ميعادها",
      message: `«${overdue[0].m.title}»${overdue.length > 1 ? ` و${overdue.length - 1} غيرها` : ""} — حدّث الميعاد أو علّمها خلصت.`,
      actionUrl: "/goals",
      category: "goals",
    });
  }

  // ── 3. Journal: daily entry ────────────────────────────────────────────
  const wroteToday = (state.journal ?? []).some((j) => j.date === td && j.content?.trim());
  if (eveningDue && !wroteToday && state.settings?.notifyJournal !== false) {
    out.push({
      key: `journal:${td}`,
      type: "idea",
      title: "📝 دقيقتين يوميات؟",
      message: "اكتب اللي حصل النهارده — الذكاء الاصطناعي هيطلعلك منه أفكار ومشاكل واستنتاجات.",
      actionUrl: "/journal",
      category: "journal",
    });
  }

  // ── 4. Weekly focus (الإيقاع الأسبوعي) ──────────────────────────────────
  const focusThisWeek = (state.focus ?? []).filter((f) => f.weekKey === ws && f.committed && !f.dismissed);
  if (eveningDue && focusThisWeek.length > 0 && state.settings?.notifyGoals !== false) {
    const untouched = focusThisWeek.filter((f) => !(f.days ?? []).includes(td));
    if (untouched.length > 0) {
      out.push({
        key: `focus:${td}`,
        type: "streak",
        title: "🔥 إيقاع الأسبوع",
        message: `«${untouched[0].title}»${untouched.length > 1 ? ` و${untouched.length - 1} غيره` : ""} لسه متعلّمش النهارده.`,
        actionUrl: "/app",
        category: "goals",
      });
    }
  }

  // ── 5. Weekly review: Thursday & Friday if not done ───────────────────
  const reviewedThisWeek = (state.weeklyReviews ?? []).some((r) => r.weekStart === ws);
  if (!reviewedThisWeek && dayOfWeek >= 5 && state.settings?.notifyReview !== false) {
    out.push({
      key: `review:${ws}:${dayOfWeek === 5 ? "thu" : "fri"}`,
      type: "system",
      title: "🧭 وقت المراجعة الأسبوعية",
      message:
        dayOfWeek === 6
          ? "آخر يوم في الأسبوع — 10 دقايق مراجعة هتفرق في الأسبوع الجاي."
          : "الأسبوع قرب يخلص. خد 10 دقايق تراجع فيها إنجازاتك ودروسك.",
      actionUrl: "/review",
      category: "review",
    });
  }

  // ── 6. Compass: unfinished action items (every 2 days) ────────────────
  const lastSession = [...(state.claritySessions ?? [])].sort((a, b) =>
    a.createdAt < b.createdAt ? 1 : -1
  )[0];
  const openActions = lastSession?.actionItems?.filter((a) => !a.done) ?? [];
  if (openActions.length > 0 && lastSession && state.settings?.enableSmartNudges !== false && state.settings?.notifyCompass !== false) {
    const sessionDay = lastSession.createdAt.slice(0, 10);
    const daysSince = Math.floor(
      (new Date(td + "T00:00:00").getTime() - new Date(sessionDay + "T00:00:00").getTime()) / 86400000
    );
    if (daysSince >= 1 && daysSince % 2 === 1) {
      out.push({
        key: `compass:${lastSession.id}:${td}`,
        type: "action",
        title: "🧭 مهام البوصلة مستنياك",
        message: `«${openActions[0].text}»${openActions.length > 1 ? ` و${openActions.length - 1} مهام تانية` : ""} من آخر جلسة لسه مخلصتش.`,
        actionUrl: "/compass",
        category: "compass",
      });
    }
  }

  // ── 7. Lab: running experiments not logged today / checkpoint due ──────
  for (const ex of state.experiments ?? []) {
    if (ex.verdict || state.settings?.notifyLab === false) continue;
    const dayN =
      Math.floor(
        (new Date(td + "T00:00:00").getTime() - new Date(ex.startDate.slice(0, 10) + "T00:00:00").getTime()) /
          86400000
      ) + 1;
    if (dayN < 1) continue;
    const loggedToday = (ex.dailyLogs ?? []).some((l) => l.date === td);
    if (eveningDue && !loggedToday && dayN <= ex.durationDays) {
      out.push({
        key: `lab:${ex.id}:${td}`,
        type: "streak",
        title: `🧪 تجربة «${ex.interestName}» — يوم ${dayN}`,
        message: "سجّل دقايق النهارده ومستوى طاقتك عشان التقييم يكون صادق.",
        actionUrl: "/experiments",
        category: "lab",
      });
    }
    for (const cp of [10, 20, 30] as const) {
      const k = `day${cp}` as const;
      if (dayN >= cp && !ex.checkpoints?.[k]) {
        out.push({
          key: `lab-cp:${ex.id}:${cp}`,
          type: "warning",
          title: `🧪 نقطة تقييم اليوم ${cp}`,
          message: `تجربة «${ex.interestName}» وصلت لنقطة تقييم — جاوب الأسئلة السريعة.`,
          actionUrl: "/experiments",
          category: "lab",
        });
        break;
      }
    }
  }

  // ── 8. Studio: scheduled content today / tomorrow ─────────────────────
  const tomorrow = addDays(td, 1);
  for (const c of state.contentItems ?? []) {
    if (c.status === "published" || !c.scheduledDate || state.settings?.notifyStudio === false) continue;
    const d = c.scheduledDate.slice(0, 10);
    if (d === td) {
      out.push({
        key: `studio:${c.id}:${td}`,
        type: "action",
        title: "🎬 عندك نشر النهارده",
        message: `«${c.title}» متجدول للنهارده على ${c.platform || "المنصة"}.`,
        actionUrl: "/studio",
        category: "studio",
      });
    } else if (d === tomorrow && hour >= 18) {
      out.push({
        key: `studio-pre:${c.id}`,
        type: "idea",
        title: "🎬 بكره عندك نشر",
        message: `جهّز «${c.title}» من النهارده عشان متتزنقش.`,
        actionUrl: "/studio",
        category: "studio",
      });
    }
  }

  // ── 9. Incubator: monthly ritual ──────────────────────────────────────
  const incubating = (state.parkedItems ?? []).filter((p) => p.status === "incubating");
  const mk = td.slice(0, 7);
  const ritualDone = (state.incubatorRituals ?? []).some((r) => r.monthKey === mk);
  if (incubating.length > 0 && !ritualDone && Number(td.slice(8, 10)) >= 25 && state.settings?.notifyIncubator !== false) {
    out.push({
      key: `incubator:${mk}`,
      type: "system",
      title: "🌱 طقس الحضانة الشهري",
      message: `عندك ${incubating.length} شغف مركون — زورهم قبل آخر الشهر وشوف حد فيهم صحي؟`,
      actionUrl: "/incubator",
      category: "incubator",
    });
  }

  // ── 10. Study: lessons scheduled for today ───────────────────────────
  const todayLessons = (state.lessons ?? []).filter(
    (l) => l.scheduledDate === td && !l.completed
  );
  if (state.settings?.notifyStudy !== false) {
    if (todayLessons.length > 0 && hour >= 9) {
      const byCourse = new Map<string, number>();
      for (const l of todayLessons) byCourse.set(l.courseId, (byCourse.get(l.courseId) ?? 0) + 1);
      out.push({
        key: `study:${td}`,
        type: "action",
        title: `📚 عندك ${todayLessons.length} ${todayLessons.length === 1 ? "درس" : "دروس"} النهارده`,
        message:
          `«${todayLessons[0].title}»${todayLessons.length > 1 ? ` و${todayLessons.length - 1} كمان` : ""} في جدول مذاكرتك — افتح مخطط الدراسة وشوف.`,
        actionUrl: "/planner",
        category: "study",
      });
    }
  }

  // ── 10b. Weekly Schedule: tasks scheduled for today (deduped against Study Planner) ──
  if (state.settings?.notifySchedule !== false) {
    const pendingSchedule = getTodaySchedulePending(
      state,
      td,
      ws,
      state.settings?.notifyStudy !== false ? todayLessons : []
    );
    if (pendingSchedule.length > 0) {
      // Alert for an imminent/current-hour task first (1 notification per slot)
      const imminent = pendingSchedule.find((sl) => sl.hour === hour || sl.hour === hour + 1);
      if (imminent) {
        const twelve = imminent.hour % 12 === 0 ? 12 : imminent.hour % 12;
        const tLabel = imminent.timeLabel || `${twelve}:00 ${imminent.hour < 12 ? "ص" : "م"}`;
        out.push({
          key: `schedule-slot:${imminent.id}:${td}`,
          type: "action",
          title: `📅 حان وقت: ${imminent.title}`,
          message: `مجدولة في جدولك الأسبوعي (${tLabel}) — ركّز فيها دلوقتي.`,
          actionUrl: "/schedule",
          category: "schedule",
        });
      } else if (hour >= 9) {
        out.push({
          key: `schedule:${td}`,
          type: "action",
          title: `📅 عندك ${pendingSchedule.length} ${pendingSchedule.length === 1 ? "مهمة" : "مهام"} في الجدول اليوم`,
          message: `«${pendingSchedule[0].title}»${pendingSchedule.length > 1 ? ` و${pendingSchedule.length - 1} كمان` : ""} لسه ما اتعلمتش منجزة في جدولك الأسبوعي.`,
          actionUrl: "/schedule",
          category: "schedule",
        });
      }
    }
  }

  // ── 11. Problems: active focus problem ────────────────────────────────
  if (state.settings?.notifyProblems !== false) {
    const solving = (state.problems ?? []).filter((p) => p.status === "solving");
    if (solving.length > 0 && hour >= 10) {
      out.push({
        key: `problem:${solving[0].id}:${td}`,
        type: "action",
        title: "🧠 مشكلة قيد الحل مستنياك",
        message: `«${solving[0].title}»${solving.length > 1 ? ` و${solving.length - 1} كمان` : ""} — خد خطوة صغيرة النهارده.`,
        actionUrl: "/problems",
        category: "problems",
      });
    }
  }

  // Respect per-section visibility toggles from Settings.
  const sections = state.settings?.sections ?? {};
  return out.filter((r) => {
    const sec = r.actionUrl?.slice(1).split("/")[0];
    return !sec || sections[sec] !== false;
  });
}

/** Special action token: clicking this reminder opens the "Today's Brief" modal. */
export const BRIEF_ACTION = "brief:today";

/**
 * Combined daily digest — one "morning brief" and one "evening close" instead of
 * a stream of separate alerts. Only fires when `digestMode` is on.
 */
export function computeDigests(state: BrainState, now: Date = new Date()): Reminder[] {
  if (state.settings?.enableNotifications === false) return [];
  if (state.settings?.digestMode === false) return [];

  const s = state.settings;
  const td = today();
  const hour = now.getHours();
  const morningHour = s?.morningDigestHour ?? 8;
  const eveningHour = s?.eveningDigestHour ?? 21;
  const out: Reminder[] = [];
  const name = state.user?.name?.trim();
  const greet = name ? `صباح الخير ${name}!` : "صباح الخير!";

  const tdLessons = (state.lessons ?? []).filter((l) => l.scheduledDate === td && !l.completed);
  const ws = startOfWeek(now);
  const tdSchedule = getTodaySchedulePending(
    state,
    td,
    ws,
    s?.notifyStudy !== false ? tdLessons : []
  );
  const activeGoals = (state.goals ?? []).filter((g) => !g.archived);
  const pendingGoals = activeGoals.filter((g) => !(g.checkins ?? []).some((c) => c.date === td));
  const solving = (state.problems ?? []).filter((p) => p.status === "solving");
  const todayStudio = (state.contentItems ?? []).filter(
    (c) => c.status !== "published" && c.scheduledDate?.slice(0, 10) === td
  );

  const morningCutoff = Math.max(13, morningHour + 2); // Morning digest window ends at 1:00 PM max

  // Morning digest ONLY fires in the morning (from morningHour up to morningCutoff).
  // If the user didn't open the app in the morning, the morning briefing has expired and will NEVER fire in the evening!
  if (hour >= morningHour && hour < morningCutoff) {
    const parts: string[] = [];
    if (s?.notifyStudy !== false && tdLessons.length)
      parts.push(`${tdLessons.length} ${tdLessons.length === 1 ? "درس مجدول" : "دروس مجدولة"}`);
    if (s?.notifySchedule !== false && tdSchedule.length)
      parts.push(`${tdSchedule.length} ${tdSchedule.length === 1 ? "مهمة بالجدول" : "مهام بالجدول"}`);
    if (s?.notifyGoals !== false && pendingGoals.length)
      parts.push(`${pendingGoals.length} ${pendingGoals.length === 1 ? "هدف للمتابعة" : "أهداف للمتابعة"}`);
    if (s?.notifyProblems !== false && solving.length)
      parts.push(`${solving.length} ${solving.length === 1 ? "مشكلة قيد الحل" : "مشاكل قيد الحل"}`);
    if (s?.notifyStudio !== false && todayStudio.length)
      parts.push(`${todayStudio.length} ${todayStudio.length === 1 ? "نشر مجدول" : "منشورات مجدولة"}`);
    if (parts.length) {
      out.push({
        key: `digest:morning:${td}`,
        type: "system",
        title: "☀️ نشرة الصباح",
        message: `${greet} لديك اليوم ${parts.join("، ")}. خد نظرة سريعة على موجز يومك.`,
        actionUrl: BRIEF_ACTION,
        category: "digest",
      });
    }
  }

  // Evening close fires starting from eveningHour until the end of the day
  if (hour >= eveningHour) {
    out.push({
      key: `digest:evening:${td}`,
      type: "system",
      title: "🌙 إغلاق المساء",
      message: pendingGoals.length
        ? `قبل ما تنام، سجّل حالة ${pendingGoals.length} ${pendingGoals.length === 1 ? "هدف" : "أهداف"} واكتب وقفة اليوميات.`
        : "خلّي آخر خطوة: اكتب وقفة اليوميات واقفل يومك بصفا ذهن.",
      actionUrl: BRIEF_ACTION,
      category: "digest",
    });
  }

  return out;
}

/**
 * The single entry point the engine uses: combined digests when `digestMode` is on,
 * otherwise the usual stream of individual reminders.
 */
export function computeDueNotifications(state: BrainState, now: Date = new Date()): Reminder[] {
  return state.settings?.digestMode === false ? computeReminders(state, now) : computeDigests(state, now);
}
