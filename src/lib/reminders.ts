import { BrainState, AppNotificationType } from "@/lib/types";
import { today, startOfWeek, addDays } from "@/lib/db";

export interface Reminder {
  /** Stable per-period key so each reminder is delivered once. */
  key: string;
  type: AppNotificationType;
  title: string;
  message: string;
  actionUrl?: string;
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
  if (eveningDue && activeGoals.length > 0) {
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
      });
    }
  }

  // ── 2. Goals: overdue milestones (once per day) ────────────────────────
  const overdue = activeGoals.flatMap((g) =>
    (g.milestones ?? []).filter((m) => m.date && m.date < td && !m.done).map((m) => ({ g, m }))
  );
  if (overdue.length > 0 && state.settings?.enableSmartNudges !== false) {
    out.push({
      key: `milestones:${td}`,
      type: "warning",
      title: "⏰ في محطات فات ميعادها",
      message: `«${overdue[0].m.title}»${overdue.length > 1 ? ` و${overdue.length - 1} غيرها` : ""} — حدّث الميعاد أو علّمها خلصت.`,
      actionUrl: "/goals",
    });
  }

  // ── 3. Journal: daily entry ────────────────────────────────────────────
  const wroteToday = (state.journal ?? []).some((j) => j.date === td && j.content?.trim());
  if (eveningDue && !wroteToday) {
    out.push({
      key: `journal:${td}`,
      type: "idea",
      title: "📝 دقيقتين يوميات؟",
      message: "اكتب اللي حصل النهارده — الذكاء الاصطناعي هيطلعلك منه أفكار ومشاكل واستنتاجات.",
      actionUrl: "/journal",
    });
  }

  // ── 4. Weekly focus (الإيقاع الأسبوعي) ──────────────────────────────────
  const focusThisWeek = (state.focus ?? []).filter((f) => f.weekKey === ws && f.committed && !f.dismissed);
  if (eveningDue && focusThisWeek.length > 0) {
    const untouched = focusThisWeek.filter((f) => !(f.days ?? []).includes(td));
    if (untouched.length > 0) {
      out.push({
        key: `focus:${td}`,
        type: "streak",
        title: "🔥 إيقاع الأسبوع",
        message: `«${untouched[0].title}»${untouched.length > 1 ? ` و${untouched.length - 1} غيره` : ""} لسه متعلّمش النهارده.`,
        actionUrl: "/app",
      });
    }
  }

  // ── 5. Weekly review: Thursday & Friday if not done ───────────────────
  const reviewedThisWeek = (state.weeklyReviews ?? []).some((r) => r.weekStart === ws);
  if (!reviewedThisWeek && dayOfWeek >= 5) {
    out.push({
      key: `review:${ws}:${dayOfWeek === 5 ? "thu" : "fri"}`,
      type: "system",
      title: "🧭 وقت المراجعة الأسبوعية",
      message:
        dayOfWeek === 6
          ? "آخر يوم في الأسبوع — 10 دقايق مراجعة هتفرق في الأسبوع الجاي."
          : "الأسبوع قرب يخلص. خد 10 دقايق تراجع فيها إنجازاتك ودروسك.",
      actionUrl: "/review",
    });
  }

  // ── 6. Compass: unfinished action items (every 2 days) ────────────────
  const lastSession = [...(state.claritySessions ?? [])].sort((a, b) =>
    a.createdAt < b.createdAt ? 1 : -1
  )[0];
  const openActions = lastSession?.actionItems?.filter((a) => !a.done) ?? [];
  if (openActions.length > 0 && lastSession && state.settings?.enableSmartNudges !== false) {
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
      });
    }
  }

  // ── 7. Lab: running experiments not logged today / checkpoint due ──────
  for (const ex of state.experiments ?? []) {
    if (ex.verdict) continue;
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
        });
        break;
      }
    }
  }

  // ── 8. Studio: scheduled content today / tomorrow ─────────────────────
  const tomorrow = addDays(td, 1);
  for (const c of state.contentItems ?? []) {
    if (c.status === "published" || !c.scheduledDate) continue;
    const d = c.scheduledDate.slice(0, 10);
    if (d === td) {
      out.push({
        key: `studio:${c.id}:${td}`,
        type: "action",
        title: "🎬 عندك نشر النهارده",
        message: `«${c.title}» متجدول للنهارده على ${c.platform || "المنصة"}.`,
        actionUrl: "/studio",
      });
    } else if (d === tomorrow && hour >= 18) {
      out.push({
        key: `studio-pre:${c.id}`,
        type: "idea",
        title: "🎬 بكره عندك نشر",
        message: `جهّز «${c.title}» من النهارده عشان متتزنقش.`,
        actionUrl: "/studio",
      });
    }
  }

  // ── 9. Incubator: monthly ritual ──────────────────────────────────────
  const incubating = (state.parkedItems ?? []).filter((p) => p.status === "incubating");
  const mk = td.slice(0, 7);
  const ritualDone = (state.incubatorRituals ?? []).some((r) => r.monthKey === mk);
  if (incubating.length > 0 && !ritualDone && Number(td.slice(8, 10)) >= 25) {
    out.push({
      key: `incubator:${mk}`,
      type: "system",
      title: "🌱 طقس الحضانة الشهري",
      message: `عندك ${incubating.length} شغف مركون — زورهم قبل آخر الشهر وشوف حد فيهم صحي؟`,
      actionUrl: "/incubator",
    });
  }

  // Respect per-section visibility toggles from Settings.
  const sections = state.settings?.sections ?? {};
  return out.filter((r) => {
    const sec = r.actionUrl?.slice(1).split("/")[0];
    return !sec || sections[sec] !== false;
  });
}
