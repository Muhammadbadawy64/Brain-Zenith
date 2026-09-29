"use client";

import { useMemo, useState } from "react";
import { startOfWeek, addDays, today } from "@/lib/db";
import { CheckinStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["سبت", "أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];

const STATUS_COLORS: Record<CheckinStatus, string> = {
  done: "bg-brain-gradient",
  partial: "bg-amber-500",
  missed: "bg-rose-500",
};

export const CHECKIN_LABELS: Record<CheckinStatus, string> = {
  done: "تمام",
  partial: "جزئي",
  missed: "فاتني",
};

function buildWeekDays(weekStart: string): { day: string; status: CheckinStatus | null }[] {
  return Array.from({ length: 7 }, (_, i) => ({
    day: addDays(weekStart, i),
    status: null as CheckinStatus | null,
  }));
}

export function WeekStrip({
  checkins,
  onCheckin,
  weekStart,
  compact = false,
}: {
  checkins: { weekStart: string; status: CheckinStatus }[];
  onCheckin: (status: CheckinStatus, reflection?: string) => void;
  weekStart?: string;
  compact?: boolean;
}) {
  const ws = weekStart ?? startOfWeek(new Date());
  const days = useMemo(
    () =>
      buildWeekDays(ws).map((d) => ({
        ...d,
        status: checkins.find((c) => c.weekStart === ws)?.status ?? null,
      })),
    [ws, checkins]
  );
  const [selected, setSelected] = useState<CheckinStatus | null>(
    checkins.find((c) => c.weekStart === ws)?.status ?? null
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-1.5">
        {days.map((d, i) => (
          <button
            key={d.day}
            type="button"
            className="flex flex-1 flex-col items-center gap-1.5 rounded-xl border border-white/8 bg-white/[0.03] px-1 py-2 transition hover:border-violet-400/30"
            onClick={() => setSelected(selected === d.status && d.status === null ? null : (d.status ?? selected))}
          >
            <span className="text-[0.6rem] text-zinc-500">{WEEKDAYS[i]}</span>
            <span
              className={cn(
                "font-feature-latin grid size-6 place-items-center rounded-full text-xs font-bold tabular-nums",
                d.status ? "text-white" : "text-zinc-500"
              )}
            >
              <span
                className={cn(
                  "grid size-6 place-items-center rounded-full",
                  d.status && STATUS_COLORS[d.status]
                )}
              >
                {d.day.slice(8, 10)}
              </span>
            </span>
          </button>
        ))}
      </div>
      {!compact && (
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(STATUS_COLORS) as CheckinStatus[]).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setSelected(status);
                onCheckin(status);
              }}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition",
                selected === status
                  ? "border-violet-400/50 bg-violet-500/20 text-white"
                  : "border-white/10 text-zinc-400 hover:border-violet-400/30"
              )}
            >
              <span className={cn("size-2.5 rounded-full", STATUS_COLORS[status])} />
              {CHECKIN_LABELS[status]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function HeatGrid({
  checkins,
  weeks = 18,
  onSquareClick,
}: {
  checkins: { date: string; status: CheckinStatus }[];
  weeks?: number;
  onSquareClick?: (date: string, currentStatus: CheckinStatus | null) => void;
}) {
  const grid = useMemo(() => {
    const byDate = new Map(checkins.map((c) => [c.date, c.status]));
    const result: { week: string; days: { date: string; status: CheckinStatus | null }[] }[] = [];
    const end = new Date();
    end.setHours(0, 0, 0, 0);
    for (let i = weeks - 1; i >= 0; i--) {
      const ws = addDays(startOfWeek(end), -7 * i);
      result.push({
        week: ws,
        days: Array.from({ length: 7 }, (_, d) => {
          const day = addDays(ws, d);
          return { date: day, status: day > today() ? null : (byDate.get(day) ?? null) };
        }),
      });
    }
    return result;
  }, [checkins, weeks]);

  return (
    <div className="flex gap-1.5 sm:gap-2 overflow-x-auto thin-scrollbar pb-2 w-full" dir="ltr">
      {grid.map((week) => (
        <div key={week.week} className="flex flex-col gap-1.5 sm:gap-2 flex-1 min-w-[0.75rem]">
          {week.days.map(({ date, status }, i) => {
            const isClickable = onSquareClick && date <= today();
            return (
              <span
                key={i}
                title={`${date} - ${WEEKDAYS[i]}`}
                onClick={isClickable ? () => onSquareClick(date, status) : undefined}
                className={cn(
                  "w-full h-2.5 sm:h-3.5 md:h-4 rounded-[3px] sm:rounded-sm transition",
                  !status && "bg-white/[0.04]",
                  status === "done" && "bg-violet-500",
                  status === "partial" && "bg-violet-500/50",
                  status === "missed" && "bg-amber-500/60",
                  isClickable && "cursor-pointer hover:scale-110 hover:ring-1 hover:ring-white/20"
                )}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function ActivityHeatGrid({
  activities,
  weeks = 12,
}: {
  activities: Record<string, { review: boolean; goal: boolean; problem: boolean; growth: boolean }>;
  weeks?: number;
}) {
  const grid = useMemo(() => {
    const result: { week: string; review: boolean; goal: boolean; problem: boolean; growth: boolean }[] = [];
    const end = new Date();
    end.setHours(0, 0, 0, 0);
    for (let i = weeks - 1; i >= 0; i--) {
      const ws = addDays(startOfWeek(end), -7 * i);
      const acts = activities[ws] || { review: false, goal: false, problem: false, growth: false };
      result.push({ week: ws, ...acts });
    }
    return result;
  }, [activities, weeks]);

  return (
    <div className="flex gap-1.5 sm:gap-2 overflow-x-auto thin-scrollbar pb-2 w-full" dir="ltr">
      {grid.map((week) => (
        <div key={week.week} className="flex flex-col gap-1.5 sm:gap-2 flex-1 min-w-[0.75rem]">
          {["review", "goal", "problem", "growth"].map((kind, i) => {
            const status = week[kind as keyof typeof week] as boolean;
            return (
              <span
                key={i}
                title={kind === "review" ? "مراجعة" : kind === "goal" ? "تسجيل هدف" : kind === "problem" ? "حل مشكلة" : "تطور شخصي"}
                className={cn(
                  "w-full h-4 sm:h-5 md:h-6 rounded-md transition",
                  !status && "bg-white/[0.04]",
                  status && (kind === "review" ? "bg-amber-500" : kind === "goal" ? "bg-violet-500" : kind === "problem" ? "bg-emerald-500" : "bg-fuchsia-500")
                )}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
