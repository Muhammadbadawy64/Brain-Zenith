import { BrainState } from "@/lib/types";
import { startOfWeek, addDays, today, toLocalDay } from "@/lib/db";

export interface DailyAccomplishment {
  id: string;
  title: string;
  category: "planner" | "schedule" | "problem" | "goal" | "journal" | "studio" | "review" | "manual";
  categoryLabel: string;
  source: string;
  time?: string;
}

export interface StreakTier {
  level: number;
  name: string;
  enName: string;
  minDays: number;
  maxDays: number;
  color: string;
  flameGradient: string;
  glowColor: string;
  bgBadge: string;
  textBadge: string;
  borderBadge: string;
  icon: string;
  description: string;
  nextLevelAt?: number;
}

export const STREAK_TIERS: StreakTier[] = [
  {
    level: 0,
    name: "شعلة خامدة",
    enName: "Dormant Ash",
    minDays: 0,
    maxDays: 0,
    color: "zinc",
    flameGradient: "from-zinc-500 via-zinc-600 to-zinc-700",
    glowColor: "rgba(113, 113, 122, 0.2)",
    bgBadge: "bg-zinc-800/80",
    textBadge: "text-zinc-400",
    borderBadge: "border-zinc-700/60",
    icon: "💨",
    description: "الشعلة في وضع الانتظار — أنجز أول مهمة اليوم لتوقظها وتشتعل!",
    nextLevelAt: 1,
  },
  {
    level: 1,
    name: "شرارة البداية",
    enName: "Ignition Spark",
    minDays: 1,
    maxDays: 6,
    color: "orange",
    flameGradient: "from-amber-400 via-orange-500 to-rose-500",
    glowColor: "rgba(249, 115, 22, 0.45)",
    bgBadge: "bg-orange-500/15",
    textBadge: "text-orange-300",
    borderBadge: "border-orange-500/30",
    icon: "🔥",
    description: "بداية قوية! شعلة الزخم بدأت تدفّي إنتاجيتك — واصل لأسبوع كامل لتدخل المستوى الأزرق.",
    nextLevelAt: 7,
  },
  {
    level: 2,
    name: "اللهب الأزرق النفاث",
    enName: "Electric Azure",
    minDays: 7,
    maxDays: 13,
    color: "cyan",
    flameGradient: "from-sky-300 via-cyan-400 to-blue-600",
    glowColor: "rgba(6, 182, 212, 0.5)",
    bgBadge: "bg-cyan-500/15",
    textBadge: "text-cyan-300",
    borderBadge: "border-cyan-500/30",
    icon: "🔥",
    description: "أسبوع كامل من الاستمرارية الحقيقية! الشعلة أصبحت أكثر سخونة وسرعة وتوهجت باللهب الأزرق النفاث.",
    nextLevelAt: 14,
  },
  {
    level: 3,
    name: "البلازما الكونية",
    enName: "Cosmic Plasma",
    minDays: 14,
    maxDays: 29,
    color: "purple",
    flameGradient: "from-fuchsia-400 via-purple-500 to-indigo-600",
    glowColor: "rgba(168, 85, 247, 0.55)",
    bgBadge: "bg-purple-500/15",
    textBadge: "text-purple-300",
    borderBadge: "border-purple-500/30",
    icon: "🔮",
    description: "أسبوعين استمرارية! دخلت مرحلة التدفق والانضباط الصارم — لا شيء يوقفك الآن.",
    nextLevelAt: 30,
  },
  {
    level: 4,
    name: "التاج الذهبي الشمسي",
    enName: "Solar Sovereign",
    minDays: 30,
    maxDays: 99,
    color: "gold",
    flameGradient: "from-yellow-300 via-amber-400 to-yellow-600",
    glowColor: "rgba(245, 158, 11, 0.6)",
    bgBadge: "bg-amber-500/15",
    textBadge: "text-amber-300",
    borderBadge: "border-amber-500/30",
    icon: "👑",
    description: "شهر كامل من الإنجاز المتواصل! الاستمرارية تحولت إلى هوية وطبيعة ثانية فيك.",
    nextLevelAt: 100,
  },
  {
    level: 5,
    name: "الشعلة الماسية الأسطورية",
    enName: "Celestial Diamond",
    minDays: 100,
    maxDays: 99999,
    color: "diamond",
    flameGradient: "from-emerald-300 via-cyan-400 to-violet-400",
    glowColor: "rgba(45, 212, 191, 0.65)",
    bgBadge: "bg-teal-500/15",
    textBadge: "text-teal-200",
    borderBadge: "border-teal-500/40",
    icon: "💎",
    description: "مستوى أسطوري نادر جداً! 100 يوم فما فوق من البناء اليومي المتواصل.",
  },
];

export function getTierForDays(days: number): StreakTier {
  if (days <= 0) return STREAK_TIERS[0];
  const found = STREAK_TIERS.slice(1).find((t) => days >= t.minDays && days <= t.maxDays);
  return found || STREAK_TIERS[STREAK_TIERS.length - 1];
}

export function isFixedAnchorForStreak(title?: string, type?: string): boolean {
  if (type === "prayer" || type === "routine") return true;
  const t = (title || "").trim().toLowerCase();
  if (type === "work") {
    if (!t) return true;
    if (t.includes("دوام") || t.includes("عمل روتيني") || t === "عمل" || t === "شغل") return true;
  }
  if (!t) return false;
  const fixedKeywords = [
    "صلاة",
    "صلوات",
    "الجمعة",
    "صلاه",
    "نوم",
    "النوم",
    "دوام",
    "فطور",
    "إفطار",
    "غداء",
    "عشاء",
    "أكل",
    "وجبة",
  ];
  return fixedKeywords.some((kw) => t === kw || t.startsWith(kw + " ") || t.includes(" " + kw) || t.includes(kw));
}

/**
 * Extracts all accomplishments across the entire system by date.
 */
export function getAccomplishmentsByDate(state: BrainState): Map<string, DailyAccomplishment[]> {
  const map = new Map<string, DailyAccomplishment[]>();

  const toLocalDateString = (val?: string | null): string | undefined => {
    if (!val) return undefined;
    const trimmed = val.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    try {
      const d = new Date(trimmed);
      if (!isNaN(d.getTime())) {
        return toLocalDay(d);
      }
    } catch {}
    return trimmed.slice(0, 10);
  };

  const normalizeTitle = (title: string): string => {
    return title
      .replace(/^(إكمال درس|حل مشكلة|تحقيق هدف|تسجيل تقدم هدف|نشر محتوى|إنجاز أولوية|أولوية|درس|مهمة):\s*/i, "")
      .replace(/^\[.*?\]\s*/, "")
      .trim()
      .toLowerCase();
  };

  const pushItem = (dateStr: string | undefined | null, item: DailyAccomplishment) => {
    if (!dateStr) return;
    const date = toLocalDateString(dateStr);
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const existing = map.get(date) ?? [];

    const norm = normalizeTitle(item.title);
    const isDuplicate = existing.some((ex) => {
      if (ex.id === item.id) return true;
      const exNorm = normalizeTitle(ex.title);
      return exNorm === norm;
    });

    if (isDuplicate) return;

    existing.push(item);
    map.set(date, existing);
  };

  // Pre-scan completed schedule slots so any lesson completed inside a past schedule day
  // is always attributed to that schedule day rather than an accidental today() timestamp.
  const completedSlotDateByLessonId = new Map<string, string>();
  const completedSlotDateByNormTitle = new Map<string, string>();
  if (state.weeklySchedules) {
    for (const week of Object.values(state.weeklySchedules)) {
      if (!week.slots) continue;
      for (const [dayDate, dayHours] of Object.entries(week.slots)) {
        if (!dayHours) continue;
        for (const slotsVal of Object.values(dayHours)) {
          const slotsArr = Array.isArray(slotsVal) ? slotsVal : (slotsVal ? [slotsVal] : []);
          for (const slot of slotsArr) {
            if (slot?.completed) {
              if (slot.linkedId) {
                completedSlotDateByLessonId.set(slot.linkedId, dayDate);
              }
              if (slot.type === "study" && slot.title) {
                completedSlotDateByNormTitle.set(normalizeTitle(slot.title), dayDate);
              }
            }
          }
        }
      }
    }
  }

  // 1. Study Planner Lessons (completed)
  if (state.lessons) {
    for (const l of state.lessons) {
      if (l.completed) {
        const slotDate =
          completedSlotDateByLessonId.get(l.id) ||
          completedSlotDateByNormTitle.get(normalizeTitle(l.title));
        const d =
          slotDate ||
          l.completedDate ||
          (l.completedAt ? toLocalDateString(l.completedAt) : undefined) ||
          l.scheduledDate ||
          today();
        if (d) {
          pushItem(d, {
            id: `lesson-${l.id}`,
            title: `إكمال درس: ${l.title}`,
            category: "planner",
            categoryLabel: "مخطط الدراسة",
            source: "الكورسات والدروس",
            time: l.completedAt,
          });
        }
      }
    }
  }

  // 2. Problem Bank (solved)
  if (state.problems) {
    for (const p of state.problems) {
      if (p.status === "solved" && p.solvedAt) {
        pushItem(p.solvedAt.slice(0, 10), {
          id: `problem-${p.id}`,
          title: `حل مشكلة: ${p.title}`,
          category: "problem",
          categoryLabel: "بنك المشاكل",
          source: p.area || "المشاكل",
          time: p.solvedAt,
        });
      }
    }
  }

  // 3. Goals (checkins & achieved)
  if (state.goals) {
    for (const g of state.goals) {
      if (g.achieved && g.achievedAt) {
        pushItem(g.achievedAt.slice(0, 10), {
          id: `goal-achieved-${g.id}`,
          title: `تحقيق هدف: ${g.title}`,
          category: "goal",
          categoryLabel: "الأهداف",
          source: "الأهداف الكبرى",
          time: g.achievedAt,
        });
      }
      if (g.checkins) {
        for (const ch of g.checkins) {
          if (ch.status === "done" || ch.status === "partial") {
            pushItem(ch.date, {
              id: `goal-checkin-${g.id}-${ch.date}`,
              title: `تسجيل تقدم هدف: ${g.title}`,
              category: "goal",
              categoryLabel: "الأهداف",
              source: "المتابعة اليومية",
            });
          }
        }
      }
    }
  }

  // 4. Studio / Brand (published content)
  if (state.contentItems) {
    for (const c of state.contentItems) {
      if (c.status === "published" && c.publishedAt) {
        pushItem(c.publishedAt.slice(0, 10), {
          id: `content-${c.id}`,
          title: `نشر محتوى: ${c.title}`,
          category: "studio",
          categoryLabel: "الاستوديو",
          source: c.platform || "الاستوديو",
          time: c.publishedAt,
        });
      }
    }
  }

  // 5. Journal entries
  if (state.journal) {
    for (const j of state.journal) {
      const d = j.date || (j.createdAt ? j.createdAt.slice(0, 10) : null);
      if (d) {
        pushItem(d, {
          id: `journal-${j.id}`,
          title: "كتابة تدوينة وتفريغ ذهني",
          category: "journal",
          categoryLabel: "اليوميات",
          source: "اليوميات",
          time: j.createdAt,
        });
      }
    }
  }

  // 6. Weekly Reviews
  if (state.weeklyReviews) {
    for (const r of state.weeklyReviews) {
      if (r.createdAt) {
        pushItem(r.createdAt.slice(0, 10), {
          id: `review-${r.id}`,
          title: "إتمام جلسة المراجعة الأسبوعية",
          category: "review",
          categoryLabel: "المراجعة الأسبوعية",
          source: "البوصلة والنمو",
          time: r.createdAt,
        });
      }
    }
  }

  // 7. Priorities & Linked Goals (exclude fixed anchors like 5 prayers)
  if (state.priorities) {
    for (const pr of state.priorities) {
      if (pr.archived) continue;
      if (pr.dailyTargetCount === 5 || isFixedAnchorForStreak(pr.title)) continue;
      if (pr.goals && pr.goals.length > 0) {
        for (const g of pr.goals) {
          if (g.completedDates) {
            for (const cd of g.completedDates) {
              pushItem(cd, {
                id: `priority-goal-${pr.id}-${g.id}-${cd}`,
                title: `${pr.title}: ${g.title}`,
                category: "goal",
                categoryLabel: "أولوياتي",
                source: pr.level === "must" ? "أولوية حاسمة 🔥" : "أولويات اليوم ⚡",
              });
            }
          }
        }
      } else if (pr.completedDates) {
        for (const cd of pr.completedDates) {
          pushItem(cd, {
            id: `priority-${pr.id}-${cd}`,
            title: `إنجاز أولوية: ${pr.title}`,
            category: "goal",
            categoryLabel: "أولوياتي",
            source: pr.level === "must" ? "أولوية حاسمة 🔥" : "أولويات اليوم ⚡",
          });
        }
      }
    }
  }

  // Build a lookup of schedule slot id -> { type, title } so historical slot_ streakLogs classify accurately
  const scheduleSlotInfoById = new Map<string, { type?: string; title?: string }>();
  if (state.weeklySchedules) {
    for (const week of Object.values(state.weeklySchedules)) {
      if (!week.slots) continue;
      for (const dayHours of Object.values(week.slots)) {
        if (!dayHours) continue;
        for (const slotsVal of Object.values(dayHours)) {
          const slotsArr = Array.isArray(slotsVal) ? slotsVal : (slotsVal ? [slotsVal] : []);
          for (const slot of slotsArr) {
            if (slot?.id) scheduleSlotInfoById.set(slot.id, { type: slot.type, title: slot.title });
          }
        }
      }
    }
  }

  // 8. Manual Quick-Win streak logs (exclude fixed anchors like prayers/work/sleep/meals, duplicate priorities, or synced lesson slots)
  if (state.streakLogs) {
    for (const s of state.streakLogs) {
      if (s.title && (s.title.startsWith("إنجاز أولوية:") || s.title.startsWith("أولوية:"))) {
        continue;
      }
      const isFromSlot = Boolean(s.id && s.id.startsWith("slot_"));
      const rawSlotId = isFromSlot ? s.id.slice(5) : undefined;
      const slotInfo = rawSlotId ? scheduleSlotInfoById.get(rawSlotId) : undefined;

      // Exclude Quadrant-1/Fixed anchors (prayers, routine, work shift, sleep, meals)
      if (isFixedAnchorForStreak(slotInfo?.title || s.title, slotInfo?.type)) {
        continue;
      }

      // If this streak log originated from a schedule slot that mirrors an existing completed lesson, skip to avoid double counting
      if (isFromSlot && state.lessons) {
        const normTitle = normalizeTitle(s.title);
        const alreadyCountedInLessons = state.lessons.some(
          (l) => l.completed && normalizeTitle(l.title) === normTitle
        );
        if (alreadyCountedInLessons) continue;
      }

      let resolvedCategory = s.category || "manual";
      let resolvedSource = "تسجيل فوري";
      if (isFromSlot) {
        const slotType = slotInfo?.type;
        resolvedCategory = slotType === "study" ? "planner" : "schedule";
        resolvedSource = slotType === "study" ? "مذاكرة من الجدول" : "الجدول الزمني";
      }

      const resolvedLabel =
        resolvedCategory === "planner"
          ? "مخطط الدراسة"
          : resolvedCategory === "schedule"
          ? "الجدول الأسبوعي"
          : resolvedCategory === "problem"
          ? "بنك المشاكل"
          : resolvedCategory === "goal"
          ? "الأهداف"
          : resolvedCategory === "journal"
          ? "اليوميات"
          : resolvedCategory === "studio"
          ? "الاستوديو"
          : resolvedCategory === "review"
          ? "المراجعة الأسبوعية"
          : "إنجاز يومي";

      pushItem(s.date || toLocalDateString(s.createdAt), {
        id: `streak-log-${s.id}`,
        title: s.title,
        category: resolvedCategory,
        categoryLabel: resolvedLabel,
        source: resolvedSource,
        time: s.createdAt,
      });
    }
  }

  // 9. Weekly Schedule Completed Slots (captures any slot marked complete across calendar weeks)
  if (state.weeklySchedules) {
    for (const week of Object.values(state.weeklySchedules)) {
      if (!week.slots) continue;
      for (const [dayDate, dayHours] of Object.entries(week.slots)) {
        if (!dayHours) continue;
        for (const slotsVal of Object.values(dayHours)) {
          const slotsArr = Array.isArray(slotsVal) ? slotsVal : (slotsVal ? [slotsVal] : []);
          for (const slot of slotsArr) {
            if (slot.completed) {
              const normTitle = normalizeTitle(slot.title);
              // Avoid duplicate if already tracked via lesson
              const alreadyInLessons = state.lessons?.some(
                (l) => l.completed && (l.id === slot.linkedId || normalizeTitle(l.title) === normTitle)
              );
              if (alreadyInLessons) continue;

              const isStudySlot = slot.type === "study";
              pushItem(dayDate, {
                id: `schedule-slot-${slot.id}`,
                title: slot.title,
                category: isStudySlot ? "planner" : "schedule",
                categoryLabel: isStudySlot ? "مخطط الدراسة" : "الجدول الأسبوعي",
                source: isStudySlot ? "مذاكرة من الجدول" : "الجدول الزمني",
                time: slot.exactTime,
              });
            }
          }
        }
      }
    }
  }

  return map;
}

export interface StreakStats {
  currentStreak: number;
  isAchievedToday: boolean;
  todayCount: number;
  bestStreak: number;
  totalActiveDays: number;
  tier: StreakTier;
  todayAccomplishments: DailyAccomplishment[];
  accomplishmentsByDate: Map<string, DailyAccomplishment[]>;
  lastActiveDate: string | null;
}

/**
 * Calculates current strict streak, best streak, and today's status.
 */
export function calculateStreak(state: BrainState): StreakStats {
  const map = getAccomplishmentsByDate(state);
  const td = today();
  const todayList = map.get(td) ?? [];
  const isAchievedToday = todayList.length > 0;
  const todayCount = todayList.length;

  // 1. Calculate Current Streak
  let currentStreak = 0;
  let cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  if (isAchievedToday) {
    // Today is achieved -> count today and walk backward
    while (map.has(toLocalDay(cursor)) && (map.get(toLocalDay(cursor))?.length ?? 0) > 0) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  } else {
    // Today not achieved yet -> check yesterday
    cursor.setDate(cursor.getDate() - 1);
    const yesterdayStr = toLocalDay(cursor);
    if (map.has(yesterdayStr) && (map.get(yesterdayStr)?.length ?? 0) > 0) {
      // Streak is active from yesterday, awaiting today's ignition!
      while (map.has(toLocalDay(cursor)) && (map.get(toLocalDay(cursor))?.length ?? 0) > 0) {
        currentStreak += 1;
        cursor.setDate(cursor.getDate() - 1);
      }
    } else {
      // Yesterday was also missed -> streak is 0
      currentStreak = 0;
    }
  }

  // 2. Calculate All-time Best Streak
  const allDates = Array.from(map.keys()).sort();
  let bestStreak = 0;
  let running = 0;
  let prevDate: Date | null = null;

  for (const dStr of allDates) {
    const d = new Date(dStr + "T00:00:00");
    if (!prevDate) {
      running = 1;
    } else {
      const diffMs = d.getTime() - prevDate.getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        running += 1;
      } else if (diffDays > 1) {
        running = 1;
      }
    }
    if (running > bestStreak) {
      bestStreak = running;
    }
    prevDate = d;
  }

  if (currentStreak > bestStreak) {
    bestStreak = currentStreak;
  }

  // 3. Total active days
  const totalActiveDays = map.size;
  const lastActiveDate = allDates.length ? allDates[allDates.length - 1] : null;

  // 4. Tier: if not achieved today and currentStreak is 0, level 0.
  // If not achieved today but currentStreak > 0, we show their potential tier with inactive ember styling.
  const effectiveDays = isAchievedToday ? currentStreak : currentStreak;
  const tier = getTierForDays(effectiveDays);

  return {
    currentStreak,
    isAchievedToday,
    todayCount,
    bestStreak,
    totalActiveDays,
    tier,
    todayAccomplishments: todayList,
    accomplishmentsByDate: map,
    lastActiveDate,
  };
}

export interface PeakWeekInfo {
  weekStart: string;
  weekEnd: string;
  totalAccomplishments: number;
  activeDaysCount: number;
  categoryBreakdown: {
    category: string;
    label: string;
    count: number;
    percentage: number;
    color: string;
  }[];
  topPassionOrDomain?: string;
  insight: string;
  isCurrentWeek: boolean;
}

const CATEGORY_COLORS: Record<string, { label: string; color: string }> = {
  planner: { label: "مخطط الدراسة", color: "#38bdf8" },
  problem: { label: "بنك المشاكل", color: "#34d399" },
  goal: { label: "الأهداف والنمو", color: "#a855f7" },
  studio: { label: "الاستوديو والنشر", color: "#f43f5e" },
  journal: { label: "اليوميات", color: "#fbbf24" },
  review: { label: "المراجعة الأسبوعية", color: "#818cf8" },
  manual: { label: "إنجازات متنوعة", color: "#fb923c" },
};

/**
 * Identifies the user's best week ever (Peak Week Analysis).
 */
export function calculatePeakWeek(state: BrainState): PeakWeekInfo | null {
  const map = getAccomplishmentsByDate(state);
  if (map.size === 0) return null;

  // Group accomplishments into Saturday-to-Friday weeks
  const weeksMap = new Map<string, { count: number; activeDays: Set<string>; items: DailyAccomplishment[] }>();

  for (const [dateStr, items] of map.entries()) {
    const ws = startOfWeek(new Date(dateStr + "T00:00:00"));
    const current = weeksMap.get(ws) || { count: 0, activeDays: new Set<string>(), items: [] };
    current.count += items.length;
    current.activeDays.add(dateStr);
    current.items.push(...items);
    weeksMap.set(ws, current);
  }

  if (weeksMap.size === 0) return null;

  // Score weeks: prioritize total items + consistency (active days * 3)
  let bestWeekStart = "";
  let highestScore = -1;

  for (const [ws, data] of weeksMap.entries()) {
    const score = data.count + data.activeDays.size * 3;
    if (score > highestScore) {
      highestScore = score;
      bestWeekStart = ws;
    }
  }

  const bestData = weeksMap.get(bestWeekStart)!;
  const weekEnd = addDays(bestWeekStart, 6);
  const curWeekStart = startOfWeek(new Date());
  const isCurrentWeek = bestWeekStart === curWeekStart;

  // Category breakdown
  const catCounts: Record<string, number> = {};
  for (const item of bestData.items) {
    catCounts[item.category] = (catCounts[item.category] || 0) + 1;
  }

  const total = bestData.items.length || 1;
  const categoryBreakdown = Object.entries(catCounts)
    .map(([cat, count]) => {
      const meta = CATEGORY_COLORS[cat] || { label: cat, color: "#94a3b8" };
      return {
        category: cat,
        label: meta.label,
        count,
        percentage: Math.round((count / total) * 100),
        color: meta.color,
      };
    })
    .sort((a, b) => b.count - a.count);

  const topCategory = categoryBreakdown[0]?.label || "متنوع";

  // Generate insight
  let insight = "";
  if (bestData.activeDays.size >= 6) {
    insight = `أسبوع استثنائي حققت فيه استمرارية شبه كاملة (${bestData.activeDays.size} من 7 أيام) بتركيز رئيسي على ${topCategory}.`;
  } else if (bestData.count >= 10) {
    insight = `كثافة إنجاز عالية جداً بواقع ${bestData.count} إنجاز متوزعة على مدار ${bestData.activeDays.size} أيام نشطة.`;
  } else {
    insight = `أفضل وتيرة عمل متوازنة لك، تصدر فيها مجال ${topCategory} كأكثر نشاط أنجزت فيه.`;
  }

  return {
    weekStart: bestWeekStart,
    weekEnd,
    totalAccomplishments: bestData.count,
    activeDaysCount: bestData.activeDays.size,
    categoryBreakdown,
    topPassionOrDomain: topCategory,
    insight,
    isCurrentWeek,
  };
}

export type DayCompletionLevel = "full" | "minimum" | "partial" | "missed" | "pending" | "future";

export interface DayStatus {
  date: string;
  dayNumber: number;
  weekdayIndex: number;
  isToday: boolean;
  isFuture: boolean;
  isAchieved: boolean;
  completionLevel: DayCompletionLevel;
  count: number;
  accomplishments: DailyAccomplishment[];
}

export interface MonthConsistencyInfo {
  year: number;
  month: number;
  monthName: string;
  days: DayStatus[];
  firstWeekdayOffset: number;
  totalDaysInMonth: number;
  elapsedDays: number;
  activeDays: number;
  consistencyPercentage: number;
  missedDays: number;
}

export const AR_MONTHS = [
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

export const AR_WEEKDAYS = [
  "سبت",
  "أحد",
  "إثنين",
  "ثلاثاء",
  "أربعاء",
  "خميس",
  "جمعة",
];

/**
 * Returns complete month consistency grid for a given year & month (0-indexed).
 */
export function getMonthConsistency(
  state: BrainState,
  year: number,
  month: number
): MonthConsistencyInfo {
  const map = getAccomplishmentsByDate(state);
  const td = today();
  const totalDays = new Date(year, month + 1, 0).getDate();

  // Pre-compute scheduled vs completed Quadrant-2 slots per date for "full" vs "partial" calendar tiers
  const dayScheduleStats = new Map<string, { scheduledQ2: number; completedQ2: number }>();
  if (state.weeklySchedules) {
    for (const week of Object.values(state.weeklySchedules)) {
      if (!week.slots) continue;
      for (const [dStr, dayHours] of Object.entries(week.slots)) {
        if (!dayHours) continue;
        let scheduledQ2 = 0;
        let completedQ2 = 0;
        for (const slotsVal of Object.values(dayHours)) {
          const slotsArr = Array.isArray(slotsVal) ? slotsVal : (slotsVal ? [slotsVal] : []);
          for (const slot of slotsArr) {
            if (!slot || slot.dropped) continue;
            if (isFixedAnchorForStreak(slot.title, slot.type)) continue;
            scheduledQ2 += 1;
            if (slot.completed) completedQ2 += 1;
          }
        }
        if (scheduledQ2 > 0) {
          const prev = dayScheduleStats.get(dStr) || { scheduledQ2: 0, completedQ2: 0 };
          dayScheduleStats.set(dStr, {
            scheduledQ2: prev.scheduledQ2 + scheduledQ2,
            completedQ2: prev.completedQ2 + completedQ2,
          });
        }
      }
    }
  }

  // Egyptian offset: week starts on Saturday (Sat=0 ... Fri=6)
  const firstDate = new Date(year, month, 1);
  const firstWeekdayOffset = (firstDate.getDay() + 1) % 7;

  const days: DayStatus[] = [];
  let activeDays = 0;
  let elapsedDays = 0;

  for (let d = 1; d <= totalDays; d++) {
    const dStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const dateObj = new Date(year, month, d);
    const weekdayIndex = (dateObj.getDay() + 1) % 7;
    const isToday = dStr === td;
    const isFuture = dStr > td;
    const items = map.get(dStr) ?? [];
    const isAchieved = items.length > 0;
    const sched = dayScheduleStats.get(dStr);

    let completionLevel: DayCompletionLevel = "missed";
    if (isFuture) {
      completionLevel = "future";
    } else if (isAchieved) {
      if (sched && sched.scheduledQ2 > 0) {
        completionLevel = sched.completedQ2 >= sched.scheduledQ2 ? "full" : "partial";
      } else {
        completionLevel = items.length >= 3 ? "full" : "minimum";
      }
    } else if (isToday) {
      completionLevel = "pending";
    } else {
      completionLevel = "missed";
    }

    if (!isFuture) {
      elapsedDays += 1;
      if (isAchieved) {
        activeDays += 1;
      }
    }

    days.push({
      date: dStr,
      dayNumber: d,
      weekdayIndex,
      isToday,
      isFuture,
      isAchieved,
      completionLevel,
      count: items.length,
      accomplishments: items,
    });
  }

  const consistencyPercentage =
    elapsedDays > 0 ? Math.round((activeDays / elapsedDays) * 100) : 0;
  const missedDays = Math.max(0, elapsedDays - activeDays);

  return {
    year,
    month,
    monthName: AR_MONTHS[month],
    days,
    firstWeekdayOffset,
    totalDaysInMonth: totalDays,
    elapsedDays,
    activeDays,
    consistencyPercentage,
    missedDays,
  };
}

export interface ArchiveAccomplishmentItem extends DailyAccomplishment {
  date: string;
}

export interface MonthlyArchiveItem {
  year: number;
  month: number;
  monthKey: string; // "2026-10"
  monthName: string; // "أكتوبر 2026"
  count: number;
  activeDaysCount: number;
  items: ArchiveAccomplishmentItem[];
}

export interface AllAccomplishmentsArchive {
  totalCount: number;
  totalActiveDays: number;
  months: MonthlyArchiveItem[];
  allAccomplishments: ArchiveAccomplishmentItem[];
  categoryTotals: Record<string, number>;
}

/**
 * Aggregates all accomplishments across the entire platform by month and category.
 */
export function getAllAccomplishmentsArchive(state: BrainState): AllAccomplishmentsArchive {
  const map = getAccomplishmentsByDate(state);
  const sortedDates = Array.from(map.keys()).sort().reverse();

  const allAccomplishments: ArchiveAccomplishmentItem[] = [];
  const monthsMap = new Map<
    string,
    {
      year: number;
      month: number;
      items: ArchiveAccomplishmentItem[];
      activeDays: Set<string>;
    }
  >();
  const categoryTotals: Record<string, number> = {};

  for (const date of sortedDates) {
    const items = map.get(date) || [];
    const [yStr, mStr] = date.split("-");
    const year = parseInt(yStr, 10);
    const month = parseInt(mStr, 10) - 1;
    const monthKey = `${yStr}-${mStr}`;

    if (!monthsMap.has(monthKey)) {
      monthsMap.set(monthKey, { year, month, items: [], activeDays: new Set() });
    }
    const mData = monthsMap.get(monthKey)!;
    mData.activeDays.add(date);

    for (const item of items) {
      const fullItem: ArchiveAccomplishmentItem = { ...item, date };
      allAccomplishments.push(fullItem);
      mData.items.push(fullItem);
      categoryTotals[item.category] = (categoryTotals[item.category] || 0) + 1;
    }
  }

  const months: MonthlyArchiveItem[] = Array.from(monthsMap.entries()).map(([monthKey, val]) => ({
    year: val.year,
    month: val.month,
    monthKey,
    monthName: `${AR_MONTHS[val.month]} ${val.year}`,
    count: val.items.length,
    activeDaysCount: val.activeDays.size,
    items: val.items,
  }));

  return {
    totalCount: allAccomplishments.length,
    totalActiveDays: map.size,
    months,
    allAccomplishments,
    categoryTotals,
  };
}

