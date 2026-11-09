"use client";

import { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Plus,
  Search,
  Check,
  Trash2,
  Pencil,
  X,
  ListChecks,
  Printer,
  RotateCcw,
  GraduationCap,
  Inbox,
  ClipboardPaste,
  Sparkles,
  GripVertical,
  CalendarClock,
  ListPlus,
} from "lucide-react";
import { toast } from "sonner";
import { useBrain } from "@/components/store";
import { Course, Lesson } from "@/lib/types";
import { plannerStats } from "@/lib/derive";
import {
  GlassCard,
  PageHeader,
  GradientButton,
  EmptyState,
  celebrate,
  ARABIC_MONTHS,
} from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/confirm";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];

interface CourseColor {
  key: string;
  label: string;
  hex: string;
  dot: string;
  text: string;
  border: string;
  bg: string;
}

const COURSE_COLORS: CourseColor[] = [
  { key: "emerald", label: "زمردي", hex: "#34d399", dot: "bg-emerald-400", text: "text-emerald-300", border: "border-emerald-400/30", bg: "bg-emerald-500/10" },
  { key: "sky", label: "سماوي", hex: "#38bdf8", dot: "bg-sky-400", text: "text-sky-300", border: "border-sky-400/30", bg: "bg-sky-500/10" },
  { key: "violet", label: "بنفسجي", hex: "#a78bfa", dot: "bg-violet-400", text: "text-violet-300", border: "border-violet-400/30", bg: "bg-violet-500/10" },
  { key: "amber", label: "عسلي", hex: "#fbbf24", dot: "bg-amber-400", text: "text-amber-300", border: "border-amber-400/30", bg: "bg-amber-500/10" },
  { key: "fuchsia", label: "فوشيا", hex: "#e879f9", dot: "bg-fuchsia-400", text: "text-fuchsia-300", border: "border-fuchsia-400/30", bg: "bg-fuchsia-500/10" },
  { key: "rose", label: "وردي", hex: "#fb7185", dot: "bg-rose-400", text: "text-rose-300", border: "border-rose-400/30", bg: "bg-rose-500/10" },
];

function colorOf(key?: string): CourseColor {
  return COURSE_COLORS.find((c) => c.key === key) ?? COURSE_COLORS[2];
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function firstWeekdayOffset(year: number, month: number): number {
  // Egyptian week starts Saturday → getDay(): Sun=0 … Sat=6
  return (new Date(year, month, 1).getDay() + 1) % 7;
}

function dayStr(year: number, month: number, d: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function parseBulk(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(\d+[.)\-:]|[-•*])\s*/, "").trim())
    .filter(Boolean);
}

function localToday(): string {
  const d = new Date();
  return dayStr(d.getFullYear(), d.getMonth(), d.getDate());
}

export default function PlannerPage() {
  const { state, actions } = useBrain();
  const courses = useMemo(() => state.courses ?? [], [state.courses]);
  const lessons = useMemo(() => state.lessons ?? [], [state.lessons]);
  const td = localToday();

  const [currentMonth, setCurrentMonth] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });

  const [courseDialog, setCourseDialog] = useState<{ open: boolean; course: Course | null }>({
    open: false,
    course: null,
  });
  const [bulkCourse, setBulkCourse] = useState<Course | null>(null);
  const [lessonDialog, setLessonDialog] = useState<{
    open: boolean;
    lesson: Lesson | null;
    courseId?: string;
  }>({ open: false, lesson: null });
  const [pickerDay, setPickerDay] = useState<string | null>(null);
  const [deleteCourse, setDeleteCourse] = useState<Course | null>(null);
  const [deleteLesson, setDeleteLesson] = useState<Lesson | null>(null);
  const [backlogOpen, setBacklogOpen] = useState(true);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("all");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("planner_backlog_open");
      if (saved !== null) {
        setBacklogOpen(saved === "true");
      }
      const savedCourse = localStorage.getItem("planner_selected_course_id");
      if (savedCourse && (savedCourse === "all" || courses.some((c) => c.id === savedCourse))) {
        setSelectedCourseId(savedCourse);
      }
    } catch {}
  }, [courses]);

  const handleSelectCourse = (id: string) => {
    setSelectedCourseId(id);
    try {
      localStorage.setItem("planner_selected_course_id", id);
    } catch {}
  };

  const handleToggleBacklog = () => {
    setBacklogOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("planner_backlog_open", String(next));
      } catch {}
      return next;
    });
  };
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [schedulingId, setSchedulingId] = useState<string | null>(null);
  const [shiftDay, setShiftDay] = useState<string | null>(null);

  const stats = useMemo(() => plannerStats(state), [state]);

  const coursesById = useMemo(() => {
    const map = new Map<string, Course>();
    for (const c of courses) map.set(c.id, c);
    return map;
  }, [courses]);

  const lessonsByDay = useMemo(() => {
    const map = new Map<string, Lesson[]>();
    for (const l of lessons) {
      if (!l.scheduledDate) continue;
      const list = map.get(l.scheduledDate) ?? [];
      list.push(l);
      map.set(l.scheduledDate, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.order - b.order);
    }
    return map;
  }, [lessons]);

  const backlog = useMemo(
    () => lessons.filter((l) => !l.scheduledDate).sort((a, b) => a.order - b.order),
    [lessons]
  );

  const overdueCount = useMemo(
    () => lessons.filter((l) => !l.completed && l.scheduledDate && l.scheduledDate < td).length,
    [lessons, td]
  );

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const monthLabel = `${ARABIC_MONTHS[month]} ${year}`;
  const totalDays = daysInMonth(year, month);
  const leading = firstWeekdayOffset(year, month);
  const cells: (number | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const goPrev = () => setCurrentMonth(new Date(year, month - 1, 1));
  const goNext = () => setCurrentMonth(new Date(year, month + 1, 1));
  const goToday = () => {
    const n = new Date();
    setCurrentMonth(new Date(n.getFullYear(), n.getMonth(), 1));
  };

  const doShiftOverdue = () => {
    if (!overdueCount) {
      toast("مفيش دروس متأخرة — أنت ماشي تمام 👌");
      return;
    }
    actions.shiftLessons({});
    toast.success(`تم ترحيل ${overdueCount} درس متأخر للأيام الجاية`);
    celebrate("streak");
  };

  const createExample = () => {
    const id = actions.addCourse({
      title: "أساسيات البرمجة (مثال)",
      color: "sky",
      description: "مثال جاهز — عدّل عليه أو امسحه.",
    });
    if (id) {
      actions.addCourseLessons({
        courseId: id,
        titles: [
          "المتغيرات وأنواع البيانات",
          "الشروط والتحكم في المسار",
          "الحلقات والتكرار",
          "الدوال والوسائط",
          "المصفوفات والكائنات",
          "مشروع صغير تطبيقي",
        ],
      });
    }
    celebrate("message");
  };

  return (
    <>
      <div className="screen-only flex flex-col gap-6">
        <PageHeader
          icon={<CalendarDays className="size-6" />}
          title="مخطط التعلم والدراسة"
          subtitle="فكّك كورساتك لدروس، وزّعها على الشهر، رحّل المتأخرات بضغطة، واطبع خطة مذاكرتك بشكل جميل."
          actions={
            <>
              {overdueCount > 0 && (
                <Button variant="outline" className="gap-1.5 border-amber-400/30 text-amber-300 hover:bg-amber-500/10" onClick={doShiftOverdue}>
                  <CalendarClock className="size-4" />
                  ترحيل المتأخرات
                  <span className="rounded-full bg-amber-500/20 px-1.5 text-[0.65rem] font-black tabular-nums">{overdueCount}</span>
                </Button>
              )}
              <Button variant="outline" className="gap-1.5" onClick={() => window.print()}>
                <Printer className="size-4" />
                طباعة التقويم
              </Button>
              <GradientButton className="gap-1.5" onClick={() => setCourseDialog({ open: true, course: null })}>
                <Plus className="size-4" />
                إضافة كورس
              </GradientButton>
            </>
          }
        />

        {courses.length === 0 ? (
          <EmptyState
            icon={<GraduationCap className="size-7" />}
            title="ابدأ بفكّك أول منهج"
            description="ضيف كورس، والصق الفهرس بتاعه دفعة واحدة — هنحوّله لدروس مرقّمة وزّعها على الأيام."
            action={
              <GradientButton className="gap-1.5" onClick={() => setCourseDialog({ open: true, course: null })}>
                <Plus className="size-4" />
                أضف كورسك الأول
              </GradientButton>
            }
            example={{ label: "جرّب مثال جاهز", text: "" }}
            onLoadExample={createExample}
          />
        ) : (
          <>
            <StatsBar stats={stats} />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectCourse("all")}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition cursor-pointer",
                  selectedCourseId === "all"
                    ? "bg-sky-500/20 text-sky-200 border-sky-400/50 shadow-sm shadow-sky-950/40"
                    : "bg-white/[0.03] text-zinc-400 hover:text-white border-white/10"
                )}
              >
                <span>كل الكورسات</span>
                <span className="font-feature-latin text-[0.65rem] tabular-nums text-zinc-400">({lessons.length})</span>
              </button>

              {courses.map((course) => {
                const c = colorOf(course.color);
                const count = lessons.filter((l) => l.courseId === course.id).length;
                const isSelected = selectedCourseId === course.id;
                return (
                  <div
                    key={course.id}
                    onClick={() => handleSelectCourse(isSelected ? "all" : course.id)}
                    className={cn(
                      "group flex items-center gap-2 rounded-full border py-1 ps-2.5 pe-1.5 transition cursor-pointer",
                      isSelected
                        ? cn("ring-2 ring-sky-400/90 bg-white/10 text-white font-black shadow-md shadow-sky-950/40", c.border)
                        : cn(c.border, "bg-white/[0.03] hover:bg-white/[0.06]")
                    )}
                  >
                    <span className={cn("size-2.5 rounded-full shrink-0", c.dot)} />
                    <span
                      className={cn(
                        "max-w-40 truncate text-xs transition",
                        isSelected ? "text-white font-black" : "text-zinc-200 group-hover:text-white font-bold"
                      )}
                      title={course.description || course.title}
                    >
                      {course.title}
                    </span>
                    <span className="font-feature-latin text-[0.6rem] tabular-nums text-zinc-400 font-mono">{count}</span>
                    <span className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        aria-label="تعديل الكورس"
                        title="تعديل الكورس"
                        onClick={() => setCourseDialog({ open: true, course })}
                        className="grid size-5 place-items-center rounded-md text-zinc-400 transition hover:bg-white/10 hover:text-violet-300"
                      >
                        <Pencil className="size-2.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="لصق الفهرس دفعة واحدة"
                        title="لصق الفهرس دفعة واحدة"
                        onClick={() => setBulkCourse(course)}
                        className="grid size-5 place-items-center rounded-md text-zinc-400 transition hover:bg-white/10 hover:text-sky-300"
                      >
                        <ClipboardPaste className="size-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="حذف الكورس"
                        title="حذف الكورس"
                        onClick={() => setDeleteCourse(course)}
                        className="grid size-5 place-items-center rounded-md text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
              <GlassCard className="flex flex-col gap-4 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Button size="icon-sm" variant="ghost" aria-label="الشهر السابق" onClick={goPrev}>
                      <ChevronRight className="size-4" />
                    </Button>
                    <Button size="icon-sm" variant="ghost" aria-label="الشهر التالي" onClick={goNext}>
                      <ChevronLeft className="size-4" />
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-[0.7rem]" onClick={goToday}>
                      <RotateCcw className="size-3" />
                      اليوم
                    </Button>
                  </div>
                  <div className="text-center">
                    <div className="text-sm font-black text-zinc-100">{monthLabel}</div>
                    <div className="text-[0.6rem] text-zinc-500">
                      {lessonsByDay.size ? "نقرة على يوم لتعديل جدوله" : "ابدأ بجدولة دروس من الدرج"}
                    </div>
                  </div>
                  <div className="w-24" />
                </div>

                <div className="overflow-x-auto thin-scrollbar">
                  <div className="min-w-[640px]">
                    <div className="grid grid-cols-7 gap-1.5 pb-1.5">
                      {WEEKDAYS.map((d) => (
                        <div key={d} className="text-center text-[0.7rem] font-bold text-zinc-500">
                          {d}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1.5">
                      {cells.map((dayNum, i) => {
                        if (dayNum === null) {
                          return <div key={`e-${i}`} className="min-h-[104px] rounded-xl border border-dashed border-white/5" />;
                        }
                        const ds = dayStr(year, month, dayNum);
                        return (
                          <DayCell
                            key={ds}
                            dateNumber={dayNum}
                            isToday={ds === td}
                            isPast={ds < td}
                            lessons={lessonsByDay.get(ds) ?? []}
                            coursesById={coursesById}
                            dragActive={dragOver === ds}
                            onOpenPicker={() => setPickerDay(ds)}
                            onDragOverChange={(over) => setDragOver(over ? ds : null)}
                            onDropLesson={(id) => {
                              actions.scheduleLesson(id, ds);
                              setDragOver(null);
                            }}
                            onToggle={(id) => actions.toggleLessonComplete(id)}
                            onUnschedule={(id) => actions.scheduleLesson(id, null)}
                            onEdit={(lesson) => setLessonDialog({ open: true, lesson })}
                            onShift={() => setShiftDay(ds)}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-white/5 pt-3">
                  {courses.map((course) => {
                    const c = colorOf(course.color);
                    return (
                      <span key={course.id} className="flex items-center gap-1.5 text-[0.65rem] text-zinc-400">
                        <span className={cn("size-2.5 rounded-full", c.dot)} />
                        {course.title}
                      </span>
                    );
                  })}
                </div>
              </GlassCard>

              <BacklogPanel
                open={backlogOpen}
                onToggle={handleToggleBacklog}
                backlog={backlog}
                coursesById={coursesById}
                courses={courses}
                selectedCourseId={selectedCourseId}
                onSelectCourse={handleSelectCourse}
                schedulingId={schedulingId}
                setSchedulingId={setSchedulingId}
                onEdit={(lesson) => setLessonDialog({ open: true, lesson })}
                onDelete={(lesson) => setDeleteLesson(lesson)}
                onAdd={(courseId) => setLessonDialog({ open: true, lesson: null, courseId })}
              />
            </div>
          </>
        )}
      </div>

      {courseDialog.open && (
        <CourseDialog
          key={courseDialog.course?.id ?? "new-course"}
          course={courseDialog.course}
          onClose={() => setCourseDialog({ open: false, course: null })}
        />
      )}

      {bulkCourse && (
        <BulkImportDialog
          key={bulkCourse.id}
          course={bulkCourse}
          onClose={() => setBulkCourse(null)}
        />
      )}

      {lessonDialog.open && (
        <LessonDialog
          key={lessonDialog.lesson?.id ?? "new-lesson"}
          lesson={lessonDialog.lesson}
          defaultCourseId={lessonDialog.courseId}
          courses={courses}
          onClose={() => setLessonDialog({ open: false, lesson: null })}
        />
      )}

      {pickerDay && (
        <DayPickerDialog
          key={pickerDay}
          day={pickerDay}
          courses={courses}
          onClose={() => setPickerDay(null)}
        />
      )}

      <ConfirmDialog
        open={deleteCourse !== null}
        onOpenChange={(o) => !o && setDeleteCourse(null)}
        title="احذف الكورس؟"
        description={deleteCourse ? `«${deleteCourse.title}» وكل دروسه هتتمسح نهائيًا.` : ""}
        confirmLabel="احذف الكورس"
        tone="destructive"
        onConfirm={() => {
          if (deleteCourse) {
            actions.deleteCourse(deleteCourse.id);
            toast("تم حذف الكورس");
          }
        }}
      />

      <ConfirmDialog
        open={deleteLesson !== null}
        onOpenChange={(o) => !o && setDeleteLesson(null)}
        title="احذف الدرس؟"
        description={deleteLesson ? `«${deleteLesson.title}» هيتشال من الخطة.` : ""}
        confirmLabel="احذف الدرس"
        tone="destructive"
        onConfirm={() => deleteLesson && actions.deleteCourseLesson(deleteLesson.id)}
      />

      <ConfirmDialog
        open={shiftDay !== null}
        onOpenChange={(o) => !o && setShiftDay(null)}
        title="ترحيل دروس اليوم؟"
        description="هيتم نقل كل الدروس غير المكتملة في اليوم ده للأيام الجاية بدون ما يبوظ ترتيب المنهج."
        confirmLabel="رحّل"
        tone="brand"
        onConfirm={() => {
          if (shiftDay) {
            actions.shiftLessons({ fromDay: shiftDay });
            toast.success("تم ترحيل دروس اليوم");
          }
        }}
      />

      <PrintCalendar
        monthLabel={monthLabel}
        year={year}
        month={month}
        cells={cells}
        today={td}
        lessonsByDay={lessonsByDay}
        courses={courses}
        stats={stats}
      />
    </>
  );
}

function StatsBar({ stats }: { stats: ReturnType<typeof plannerStats> }) {
  const items = [
    { label: "كورسات", value: stats.courses, tone: "text-sky-300" },
    { label: "كل الدروس", value: stats.lessons, tone: "text-violet-300" },
    { label: "مجدولة", value: stats.scheduled, tone: "text-amber-300" },
    { label: "غير مجدولة", value: stats.unscheduled, tone: "text-zinc-300" },
    { label: "مكتملة", value: stats.completed, tone: "text-emerald-300" },
  ];
  return (
    <GlassCard className="flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          {items.map((it) => (
            <div key={it.label} className="flex flex-col">
              <span className={cn("font-feature-latin text-xl font-extrabold tabular-nums", it.tone)}>{it.value}</span>
              <span className="text-[0.62rem] text-zinc-500">{it.label}</span>
            </div>
          ))}
        </div>
        <div className="min-w-40 flex-1">
          <div className="mb-1 flex items-center justify-between text-[0.65rem] font-bold text-zinc-400">
            <span>التقدّم العام</span>
            <span className="font-feature-latin tabular-nums text-emerald-300">{stats.progress}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full rounded-full bg-brain-gradient"
              initial={false}
              animate={{ width: `${stats.progress}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 22 }}
            />
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

function DayCell({
  dateNumber,
  isToday,
  isPast,
  lessons,
  coursesById,
  dragActive,
  onOpenPicker,
  onDragOverChange,
  onDropLesson,
  onToggle,
  onUnschedule,
  onEdit,
  onShift,
}: {
  dateNumber: number;
  isToday: boolean;
  isPast: boolean;
  lessons: Lesson[];
  coursesById: Map<string, Course>;
  dragActive: boolean;
  onOpenPicker: () => void;
  onDragOverChange: (over: boolean) => void;
  onDropLesson: (id: string) => void;
  onToggle: (id: string) => void;
  onUnschedule: (id: string) => void;
  onEdit: (lesson: Lesson) => void;
  onShift: () => void;
}) {
  const pending = lessons.filter((l) => !l.completed).length;
  return (
    <div
      onClick={onOpenPicker}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOverChange(true);
      }}
      onDragLeave={() => onDragOverChange(false)}
      onDrop={(e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData("text/plain");
        if (id) onDropLesson(id);
      }}
      className={cn(
        "group/day relative flex min-h-[104px] cursor-pointer flex-col gap-1 rounded-xl border p-1.5 transition",
        isToday
          ? "border-violet-400/50 bg-violet-500/10"
          : "border-white/8 bg-white/[0.02] hover:border-violet-400/30",
        isPast && !isToday && "opacity-80",
        dragActive && "border-fuchsia-400/70 bg-fuchsia-500/10 ring-2 ring-fuchsia-400/40"
      )}
    >
      <div className="flex items-center justify-between">
        <span
          className={cn(
            "grid size-6 place-items-center rounded-lg text-[0.7rem] font-black tabular-nums",
            isToday ? "bg-brain-gradient text-white" : isPast ? "text-zinc-500" : "text-zinc-400"
          )}
        >
          {dateNumber}
        </span>
        <div className="flex items-center gap-0.5 opacity-0 transition group-hover/day:opacity-100">
          {pending > 0 && (
            <button
              type="button"
              aria-label="ترحيل دروس اليوم"
              title="ترحيل دروس اليوم"
              onClick={(e) => {
                e.stopPropagation();
                onShift();
              }}
              className="grid size-5 place-items-center rounded-md text-zinc-500 transition hover:bg-amber-500/15 hover:text-amber-300"
            >
              <CalendarClock className="size-3" />
            </button>
          )}
          <button
            type="button"
            aria-label="أضف درس"
            title="أضف درس"
            onClick={(e) => {
              e.stopPropagation();
              onOpenPicker();
            }}
            className="grid size-5 place-items-center rounded-md text-zinc-500 transition hover:bg-violet-500/15 hover:text-violet-200"
          >
            <Plus className="size-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 overflow-y-auto thin-scrollbar">
        {lessons.map((lesson) => (
          <LessonChip
            key={lesson.id}
            lesson={lesson}
            course={coursesById.get(lesson.courseId)}
            onToggle={() => onToggle(lesson.id)}
            onUnschedule={() => onUnschedule(lesson.id)}
            onEdit={() => onEdit(lesson)}
          />
        ))}
      </div>
    </div>
  );
}

function LessonChip({
  lesson,
  course,
  onToggle,
  onUnschedule,
  onEdit,
}: {
  lesson: Lesson;
  course?: Course;
  onToggle: () => void;
  onUnschedule: () => void;
  onEdit: () => void;
}) {
  const c = colorOf(course?.color);
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("group/chip flex items-start gap-1 rounded-md border px-1 py-0.5", c.border, c.bg)}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={lesson.completed}
        aria-label={lesson.completed ? "إلغاء الإنجاز" : "تم"}
        onClick={onToggle}
        className={cn(
          "mt-0.5 grid size-3.5 shrink-0 place-items-center rounded-[4px] border transition",
          lesson.completed ? "border-transparent bg-brain-gradient text-white" : "border-white/30 text-transparent hover:border-white/60"
        )}
      >
        <Check className="size-2.5" />
      </button>
      <span className="relative min-w-0 flex-1 pt-0.5">
        <span className={cn("block truncate text-[0.68rem] leading-tight", lesson.completed ? "text-zinc-500" : "text-zinc-200")}>
          {lesson.title}
        </span>
        <motion.span
          aria-hidden
          initial={false}
          animate={{ scaleX: lesson.completed ? 1 : 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="absolute inset-x-0 top-[0.55rem] h-px origin-right bg-zinc-500"
        />
      </span>
      <span className="hidden shrink-0 items-center gap-0.5 group-hover/chip:flex">
        <button
          type="button"
          aria-label="إزالة الجدولة"
          title="إزالة الجدولة (رجوع للدرج)"
          onClick={onUnschedule}
          className="grid size-4 place-items-center rounded text-zinc-500 hover:text-amber-300"
        >
          <X className="size-3" />
        </button>
        <button
          type="button"
          aria-label="تعديل الدرس"
          title="تعديل"
          onClick={onEdit}
          className="grid size-4 place-items-center rounded text-zinc-500 hover:text-violet-300"
        >
          <Pencil className="size-2.5" />
        </button>
      </span>
    </motion.div>
  );
}

function BacklogPanel({
  open,
  onToggle,
  backlog,
  coursesById,
  courses,
  selectedCourseId = "all",
  onSelectCourse,
  schedulingId,
  setSchedulingId,
  onEdit,
  onDelete,
  onAdd,
}: {
  open: boolean;
  onToggle: () => void;
  backlog: Lesson[];
  coursesById: Map<string, Course>;
  courses: Course[];
  selectedCourseId?: string;
  onSelectCourse?: (id: string) => void;
  schedulingId: string | null;
  setSchedulingId: (id: string | null) => void;
  onEdit: (lesson: Lesson) => void;
  onDelete: (lesson: Lesson) => void;
  onAdd: (courseId: string) => void;
}) {
  const { actions, state } = useBrain();
  const [internalCourseId, setInternalCourseId] = useState<string>("all");
  const activeCourseId = onSelectCourse ? selectedCourseId : internalCourseId;
  const setActiveCourseId = (id: string) => {
    if (onSelectCourse) onSelectCourse(id);
    else setInternalCourseId(id);
  };
  const [searchQuery, setSearchQuery] = useState("");
  const [collapsedCourses, setCollapsedCourses] = useState<Record<string, boolean>>({});

  const toggleCourseCollapse = (courseId: string) => {
    setCollapsedCourses((prev) => ({
      ...prev,
      [courseId]: !prev[courseId],
    }));
  };

  // Filter backlog by search query
  const searchedBacklog = useMemo(() => {
    let list = backlog;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter((l) => l.title.toLowerCase().includes(q));
    }
    return list;
  }, [backlog, searchQuery]);

  // Group by courses
  const grouped = useMemo(() => {
    const listToGroup =
      activeCourseId === "all"
        ? searchedBacklog
        : searchedBacklog.filter((l) => l.courseId === activeCourseId);

    return courses
      .map((course) => ({
        course,
        lessons: listToGroup.filter((l) => l.courseId === course.id),
      }))
      .filter((g) => g.lessons.length > 0);
  }, [courses, searchedBacklog, activeCourseId]);

  const orphans = useMemo(() => {
    const list = activeCourseId === "all" ? searchedBacklog : [];
    return list.filter((l) => !coursesById.has(l.courseId));
  }, [searchedBacklog, activeCourseId, coursesById]);

  // Total lessons count per course for the filter tabs
  const backlogCountsByCourse = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const l of backlog) {
      if (l.courseId) {
        counts[l.courseId] = (counts[l.courseId] || 0) + 1;
      }
    }
    return counts;
  }, [backlog]);

  return (
    <GlassCard className="flex h-fit flex-col p-0">
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-2.5 rounded-2xl px-4 py-3 text-start transition hover:bg-white/[0.02]"
      >
        <span className="grid size-8 place-items-center rounded-lg bg-sky-500/15 text-sky-300">
          <Inbox className="size-4" />
        </span>
        <span className="flex-1">
          <span className="block text-sm font-black text-zinc-100">درج الدروس غير المجدولة</span>
          <span className="text-[0.62rem] text-zinc-500">
            {backlog.length ? `${backlog.length} درس مستني يتحدد له يوم` : "كل الدروس متجدولة 👌"}
          </span>
        </span>
        {open ? <ChevronUp className="size-4 text-zinc-500" /> : <ChevronDown className="size-4 text-zinc-500" />}
      </button>

      {open && (
        <div className="flex flex-col gap-3 border-t border-white/5 p-4">
          {/* Header Controls: Course filter tabs & Search */}
          {backlog.length > 0 && (
            <div className="flex flex-col gap-2.5">
              {/* Filter Tabs by Course */}
              {courses.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 pb-1">
                  <button
                    type="button"
                    onClick={() => setActiveCourseId("all")}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[0.65rem] font-bold transition",
                      activeCourseId === "all"
                        ? "bg-sky-500/20 text-sky-300 border border-sky-500/40"
                        : "bg-white/[0.03] text-zinc-400 hover:text-white border border-white/8"
                    )}
                  >
                    كل الكورسات ({backlog.length})
                  </button>

                  {courses
                    .filter((c) => (backlogCountsByCourse[c.id] || 0) > 0)
                    .map((course) => {
                      const c = colorOf(course.color);
                      const isSelected = activeCourseId === course.id;
                      const count = backlogCountsByCourse[course.id] || 0;
                      return (
                        <button
                          key={course.id}
                          type="button"
                          onClick={() => setActiveCourseId(isSelected ? "all" : course.id)}
                          className={cn(
                            "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.65rem] font-bold transition",
                            isSelected
                              ? cn(c.border, "bg-white/10 text-white ring-1", c.border)
                              : cn(c.border, "bg-white/[0.02] text-zinc-300 hover:text-white")
                          )}
                        >
                          <span className={cn("size-2 rounded-full", c.dot)} />
                          <span>{course.title}</span>
                          <span className="font-feature-latin text-[0.6rem] tabular-nums text-zinc-500 font-mono">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                </div>
              )}

              {/* Quick Search inside backlog (when backlog > 4) */}
              {backlog.length > 4 && (
                <div className="relative">
                  <Search className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-500" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث في الدروس غير المجدولة..."
                    className="h-8 pr-8 pl-8 text-xs bg-black/25 border-white/10 text-zinc-200 placeholder:text-zinc-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                      title="مسح البحث"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Lessons list with Max Height & Internal Scroll */}
          {backlog.length === 0 && orphans.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-6 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-300">
                <Check className="size-5" />
              </span>
              <span className="text-xs font-bold text-zinc-300">مفيش دروس عالقة — كل حاجة متجدولة</span>
              <span className="text-[0.62rem] text-zinc-500">
                اسحب أي درس وارميه على يوم في التقويم، أو استخدم زر + داخل اليوم.
              </span>
            </div>
          ) : grouped.length === 0 && orphans.length === 0 ? (
            <div className="flex flex-col items-center gap-1.5 py-6 text-center">
              <span className="text-xs text-zinc-400">لا توجد دروس تطابق بحثك</span>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCourseId("all");
                }}
                className="text-[0.7rem] text-sky-400 underline hover:text-sky-300"
              >
                مسح التصفية
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5 max-h-[380px] overflow-y-auto pr-1 overscroll-contain">
              {grouped.map(({ course, lessons: list }) => {
                const c = colorOf(course.color);
                const isCollapsed = collapsedCourses[course.id];
                return (
                  <div
                    key={course.id}
                    className="flex flex-col gap-1.5 rounded-xl border border-white/5 bg-white/[0.015] p-2"
                  >
                    {/* Collapsible Accordion Header */}
                    <div className="flex items-center justify-between gap-2 px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() => toggleCourseCollapse(course.id)}
                        className="flex flex-1 items-center gap-2 text-start transition hover:opacity-85"
                        title={isCollapsed ? "عرض الدروس" : "طي الدروس"}
                      >
                        <span className={cn("size-2.5 rounded-full shrink-0", c.dot)} />
                        <span className={cn("text-[0.75rem] font-black", c.text)}>{course.title}</span>
                        {course.skillId && (
                          <span className="text-[0.58rem] font-bold text-sky-300 bg-sky-500/15 border border-sky-500/30 px-1.5 py-0.2 rounded-md">
                            🎯 {(state.skills || []).find((s) => s.id === course.skillId)?.name || "مهارة"}
                          </span>
                        )}
                        <span className="font-feature-latin text-[0.62rem] tabular-nums text-zinc-500 font-mono">
                          ({list.length})
                        </span>
                        {isCollapsed ? (
                          <ChevronDown className="size-3 text-zinc-500 ms-auto" />
                        ) : (
                          <ChevronUp className="size-3 text-zinc-500 ms-auto" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onAdd(course.id)}
                        className={cn(
                          "flex items-center gap-1 rounded-md border px-2 py-0.5 text-[0.62rem] font-bold text-zinc-400 transition hover:text-white shrink-0",
                          c.border
                        )}
                        title="إضافة درس لهذا الكورس"
                      >
                        <Plus className="size-2.5" />
                        <span>درس</span>
                      </button>
                    </div>

                    {/* Lesson Cards */}
                    {!isCollapsed && (
                      <div className="flex flex-col gap-1.5 pt-1">
                        {list.map((lesson) => (
                          <div
                            key={lesson.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData("text/plain", lesson.id);
                              e.dataTransfer.effectAllowed = "move";
                            }}
                            className="group/card flex flex-col gap-1.5 rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2 transition hover:border-violet-400/30 hover:bg-white/[0.04]"
                          >
                            <div className="flex items-start gap-1.5">
                              <GripVertical className="mt-0.5 size-3.5 shrink-0 cursor-grab text-zinc-600" />
                              <span className="min-w-0 flex-1 text-[0.72rem] leading-snug text-zinc-200">
                                {lesson.title}
                              </span>
                              <span className="hidden shrink-0 items-center gap-0.5 group-hover/card:flex">
                                <button
                                  type="button"
                                  aria-label="تعديل"
                                  onClick={() => onEdit(lesson)}
                                  className="grid size-5 place-items-center rounded text-zinc-500 hover:text-violet-300"
                                >
                                  <Pencil className="size-3" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="حذف"
                                  onClick={() => onDelete(lesson)}
                                  className="grid size-5 place-items-center rounded text-zinc-600 hover:text-rose-300"
                                >
                                  <Trash2 className="size-3" />
                                </button>
                              </span>
                            </div>
                            {schedulingId === lesson.id ? (
                              <input
                                type="date"
                                autoFocus
                                defaultValue={localToday()}
                                onChange={(e) => {
                                  if (e.target.value) {
                                    actions.scheduleLesson(lesson.id, e.target.value);
                                    toast.success("تمت جدولة الدرس ✓");
                                  }
                                  setSchedulingId(null);
                                }}
                                onBlur={() => setSchedulingId(null)}
                                className="h-7 w-full rounded-md border border-white/10 bg-white/5 px-2 text-[0.7rem] text-zinc-200 outline-none [color-scheme:dark]"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => setSchedulingId(lesson.id)}
                                className="flex items-center gap-1 self-start rounded-md border border-white/10 px-2 py-1 text-[0.62rem] font-bold text-zinc-400 transition hover:border-sky-400/40 hover:text-sky-300"
                              >
                                <CalendarPlus className="size-3" />
                                حدّد يوم
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {orphans.map((lesson) => (
                <div
                  key={lesson.id}
                  className="flex items-center gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2"
                >
                  <span className="min-w-0 flex-1 text-[0.72rem] text-zinc-300">{lesson.title}</span>
                  <button
                    onClick={() => onDelete(lesson)}
                    className="text-zinc-600 hover:text-rose-300"
                    aria-label="حذف"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </GlassCard>
  );
}

function CourseDialog({
  course,
  onClose,
}: {
  course: Course | null;
  onClose: () => void;
}) {
  const { actions, state } = useBrain();
  const isNew = !course;
  const draftKey = "planner_new_course_draft";

  const savedDraft = useMemo(() => {
    if (!isNew) return null;
    try {
      const raw = sessionStorage.getItem(draftKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [isNew]);

  const [title, setTitle] = useState(course?.title ?? savedDraft?.title ?? "");
  const [color, setColor] = useState(course?.color ?? savedDraft?.color ?? "violet");
  const [description, setDescription] = useState(course?.description ?? savedDraft?.description ?? "");
  const [skillId, setSkillId] = useState(course?.skillId ?? savedDraft?.skillId ?? "");
  const [bulk, setBulk] = useState(savedDraft?.bulk ?? "");
  const [showBulk, setShowBulk] = useState(Boolean(savedDraft?.bulk));

  const saveDraft = (t: string, c: string, d: string, sk: string, b: string) => {
    if (!isNew) return;
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ title: t, color: c, description: d, skillId: sk, bulk: b }));
    } catch {}
  };

  const bulkLines = parseBulk(bulk);

  const submit = () => {
    if (!title.trim()) return;
    if (course) {
      actions.updateCourse(course.id, { title, color, description, skillId: skillId || undefined });
      toast.success("تم تحديث الكورس");
    } else {
      const id = actions.addCourse({ title, color, description, skillId: skillId || undefined });
      if (id && bulkLines.length) actions.addCourseLessons({ courseId: id, titles: bulkLines });
      try {
        sessionStorage.removeItem(draftKey);
      } catch {}
      toast.success(`تمت إضافة الكورس${bulkLines.length ? ` و${bulkLines.length} درس` : ""} ✓`);
      celebrate("message");
    }
    onClose();
  };

  return (
    <Dialog
      open
      disablePointerDismissal
      onOpenChange={(o, details) => {
        if (!o && details?.reason === "outsidePress") return;
        if (!o) onClose();
      }}
    >
      <DialogContent
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="max-h-[86vh] max-w-md overflow-y-auto thin-scrollbar"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GraduationCap className="size-5 text-violet-300" />
            {course ? "تعديل الكورس" : "إضافة كورس جديد"}
          </DialogTitle>
          <DialogDescription>
            {course
              ? "عدّل الاسم أو اللون أو الوصف."
              : "اكتب اسم الكورس واختار لون مميّز — وتقدر تلزق الفهرس كله دفعة واحدة."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <div>
            <Label className="text-xs text-zinc-500">اسم الكورس</Label>
            <Input
              autoFocus
              placeholder="مثلاً: أساسيات التسويق الرقمي"
              value={title}
              onChange={(e) => {
                const val = e.target.value;
                setTitle(val);
                saveDraft(val, color, description, skillId, bulk);
              }}
            />
          </div>

          <div>
            <Label className="mb-1.5 block text-xs text-zinc-500">لون الكورس</Label>
            <div className="flex flex-wrap gap-2">
              {COURSE_COLORS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  aria-label={c.label}
                  onClick={() => {
                    setColor(c.key);
                    saveDraft(title, c.key, description, skillId, bulk);
                  }}
                  className={cn(
                    "grid size-8 place-items-center rounded-xl border transition",
                    color === c.key ? "border-white/60 bg-white/10" : "border-white/10 hover:border-white/30"
                  )}
                >
                  <span className={cn("size-5 rounded-lg", c.dot)} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label className="text-xs text-zinc-500">وصف مختصر (اختياري)</Label>
            <Textarea
              rows={2}
              placeholder="هدف الكورس في سطر..."
              value={description}
              onChange={(e) => {
                const val = e.target.value;
                setDescription(val);
                saveDraft(title, color, val, skillId, bulk);
              }}
            />
          </div>

          <div>
            <Label className="mb-1 block text-xs text-zinc-400">ربط بمهارة (اختياري)</Label>
            <Select
              value={skillId || "none"}
              onValueChange={(val) => {
                const finalSkill = val && val !== "none" ? val : "";
                setSkillId(finalSkill);
                saveDraft(title, color, description, finalSkill, bulk);
              }}
            >
              <SelectTrigger className="h-8 bg-black/40 border-white/10 text-xs">
                <SelectValue placeholder="اختر مهارة لتطويرها..." />
              </SelectTrigger>
              <SelectContent className="bg-[#12111d] border-white/10 text-right">
                <SelectItem value="none" className="text-xs text-zinc-400">
                  بدون ربط (كورس مستقل)
                </SelectItem>
                {(state.skills || []).map((sk) => (
                  <SelectItem key={sk.id} value={sk.id} className="text-xs text-sky-300">
                    🎯 {sk.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-[0.62rem] text-zinc-500 mt-1 block">
              ربط الكورس بمهارة يربطه تلقائياً بجدولك الأسبوعي لتطوير هذه المهارة.
            </span>
          </div>

          {!course && (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <button
                type="button"
                onClick={() => setShowBulk((v) => !v)}
                className="flex w-full items-center gap-2 text-start text-xs font-bold text-sky-300"
              >
                <ClipboardPaste className="size-3.5" />
                لصق الفهرس دفعة واحدة
                {showBulk ? <ChevronUp className="ms-auto size-4" /> : <ChevronDown className="ms-auto size-4" />}
              </button>
              {showBulk && (
                <div className="mt-2">
                  <Textarea
                    rows={7}
                    value={bulk}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBulk(val);
                      saveDraft(title, color, description, skillId, val);
                    }}
                    placeholder={"الصق الفهرس هنا… درس في كل سطر:\nمقدمة\nالمتغيرات\nالشروط\nالحلقات"}
                    className="font-sans text-[0.75rem]"
                  />
                  <div className="mt-1 flex items-center gap-1 text-[0.62rem] text-zinc-500">
                    <ListChecks className="size-3" />
                    هيتضاف {bulkLines.length} درس مرقّم لدرج الكورس.
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <GradientButton onClick={submit} disabled={!title.trim()}>
            {course ? "حفظ" : "أضف الكورس"}
          </GradientButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function BulkImportDialog({
  course,
  onClose,
}: {
  course: Course;
  onClose: () => void;
}) {
  const { actions } = useBrain();
  const draftKey = `planner_bulk_draft_${course.id}`;
  const [text, setText] = useState(() => {
    try {
      return sessionStorage.getItem(draftKey) || "";
    } catch {
      return "";
    }
  });

  const handleTextChange = (val: string) => {
    setText(val);
    try {
      sessionStorage.setItem(draftKey, val);
    } catch {}
  };

  const lines = parseBulk(text);

  const submit = () => {
    if (!lines.length) return;
    actions.addCourseLessons({ courseId: course.id, titles: lines });
    try {
      sessionStorage.removeItem(draftKey);
    } catch {}
    toast.success(`تمت إضافة ${lines.length} درس للكورس ✓`);
    celebrate("message");
    onClose();
  };

  const handleClear = () => {
    setText("");
    try {
      sessionStorage.removeItem(draftKey);
    } catch {}
  };

  return (
    <Dialog
      open
      disablePointerDismissal
      onOpenChange={(o, details) => {
        if (!o && details?.reason === "outsidePress") return;
        if (!o) onClose();
      }}
    >
      <DialogContent
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="max-h-[86vh] max-w-lg overflow-y-auto thin-scrollbar"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardPaste className="size-5 text-sky-300" />
            لصق المنهج دفعة واحدة
          </DialogTitle>
          <DialogDescription>
            الصق فهرس كورس «{course?.title}» — كل سطر بقى درس مرقّم. الأسطر الفاضية والترقيم هيتنضّفوا تلقائيًا.
          </DialogDescription>
        </DialogHeader>

        <Textarea
          autoFocus
          rows={12}
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={"1. مقدمة الكورس\n2. الأدوات والإعداد\n3. الأساسيات\n4. التطبيق العملي\n…"}
          className="text-[0.78rem]"
        />

        <div className="flex items-center justify-between text-[0.65rem] text-zinc-500">
          <span className="flex items-center gap-1">
            <ListChecks className="size-3" />
            {lines.length} درس جاهز للإضافة
          </span>
          <button type="button" className="text-zinc-400 hover:text-zinc-200" onClick={handleClear}>
            مسح الكل
          </button>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <GradientButton onClick={submit} disabled={!lines.length} className="gap-1.5">
            <Plus className="size-4" />
            أضف الدروس
          </GradientButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LessonDialog({
  lesson,
  defaultCourseId,
  courses,
  onClose,
}: {
  lesson: Lesson | null;
  defaultCourseId?: string;
  courses: Course[];
  onClose: () => void;
}) {
  const { actions } = useBrain();
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [courseId, setCourseId] = useState(lesson?.courseId ?? defaultCourseId ?? courses[0]?.id ?? "");

  const submit = () => {
    if (!title.trim() || !courseId) return;
    if (lesson) {
      actions.updateCourseLesson(lesson.id, { title, courseId });
      toast.success("تم تحديث الدرس");
    } else {
      actions.addCourseLesson({ courseId, title });
      toast.success("تمت إضافة الدرس للدرج ✓");
    }
    onClose();
  };

  return (
    <Dialog
      open
      disablePointerDismissal
      onOpenChange={(o, details) => {
        if (!o && details?.reason === "outsidePress") return;
        if (!o) onClose();
      }}
    >
      <DialogContent
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="max-w-sm"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ListPlus className="size-5 text-violet-300" />
            {lesson ? "تعديل الدرس" : "درس جديد"}
          </DialogTitle>
          <DialogDescription>
            الدرس الجديد بيروح للدرج غير المجدول، وبعدها تسحبه على اليوم اللي يناسبك.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <div>
            <Label className="text-xs text-zinc-500">عنوان الدرس</Label>
            <Input autoFocus placeholder="مثلاً: الفصل الثالث — الخوارزميات" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
          </div>
          <div>
            <Label className="text-xs text-zinc-500">الكورس</Label>
            <Select value={courseId} onValueChange={(v) => setCourseId(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="اختار كورس" />
              </SelectTrigger>
              <SelectContent>
                {courses.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <GradientButton onClick={submit} disabled={!title.trim() || !courseId}>
            {lesson ? "احفظ" : "أضف درس"}
          </GradientButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DayPickerDialog({
  day,
  courses,
  onClose,
}: {
  day: string;
  courses: Course[];
  onClose: () => void;
}) {
  const { state, actions } = useBrain();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [newCourseId, setNewCourseId] = useState(courses[0]?.id ?? "");
  const [newTitle, setNewTitle] = useState("");

  const lessons = state.lessons ?? [];
  const backlog = lessons.filter((l) => !l.scheduledDate).sort((a, b) => a.order - b.order);
  const dayLessons = lessons.filter((l) => l.scheduledDate === day).sort((a, b) => a.order - b.order);
  const coursesById = new Map(courses.map((c) => [c.id, c]));

  const grouped = courses
    .map((c) => ({ course: c, list: backlog.filter((l) => l.courseId === c.id) }))
    .filter((g) => g.list.length > 0);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const addToDay = () => {
    if (!newTitle.trim() || !newCourseId) return;
    actions.addCourseLesson({ courseId: newCourseId, title: newTitle, scheduledDate: day });
    setNewTitle("");
    toast.success("تمت إضافة الدرس في اليوم ده");
  };

  const confirm = () => {
    if (selected.size) actions.scheduleLessons(Array.from(selected), day);
    if (selected.size) toast.success(`تمت جدولة ${selected.size} درس`);
    onClose();
  };

  return (
    <Dialog
      open
      disablePointerDismissal
      onOpenChange={(o, details) => {
        if (!o && details?.reason === "outsidePress") return;
        if (!o) onClose();
      }}
    >
      <DialogContent
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="max-h-[88vh] max-w-lg overflow-y-auto thin-scrollbar"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarPlus className="size-5 text-violet-300" />
            جدولة يوم {day && formatDay(day)}
          </DialogTitle>
          <DialogDescription>اختار دروس من الدرج لجدولتها في اليوم ده، أو ضيف درس جديد مباشرة.</DialogDescription>
        </DialogHeader>

        {dayLessons.length > 0 && (
          <div className="flex flex-col gap-1.5 rounded-xl border border-white/8 bg-white/[0.02] p-2.5">
            <div className="text-[0.65rem] font-black text-zinc-400">دروس اليوم ({dayLessons.length})</div>
            {dayLessons.map((l) => {
              const c = colorOf(coursesById.get(l.courseId)?.color);
              return (
                <div key={l.id} className="flex items-center gap-2 text-[0.72rem]">
                  <span className={cn("size-2 rounded-full", c.dot)} />
                  <span className={cn("min-w-0 flex-1 truncate", l.completed ? "text-zinc-500 line-through" : "text-zinc-200")}>{l.title}</span>
                  <button type="button" aria-label="إزالة" onClick={() => actions.scheduleLesson(l.id, null)} className="text-zinc-600 hover:text-amber-300">
                    <X className="size-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div className="rounded-xl border border-white/8 bg-white/[0.02] p-2.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[0.65rem] font-black text-zinc-400">
            <Sparkles className="size-3 text-fuchsia-300" />
            ضيف درس جديد في اليوم ده
          </div>
          <div className="flex flex-col gap-1.5 sm:flex-row">
            <Select value={newCourseId} onValueChange={(v) => setNewCourseId(v ?? "")}>
              <SelectTrigger className="h-8 w-full sm:w-40">
                <SelectValue placeholder="كورس" />
              </SelectTrigger>
              <SelectContent>
                {courses.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              className="h-8 flex-1"
              placeholder="عنوان الدرس..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addToDay()}
            />
            <Button size="sm" variant="outline" className="h-8 gap-1" onClick={addToDay} disabled={!newTitle.trim() || !newCourseId}>
              <Plus className="size-3.5" />
              ضيف
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {grouped.length === 0 ? (
            <div className="py-6 text-center text-xs text-zinc-500">مفيش دروس في الدرج — أضف دروس للكورسات الأول.</div>
          ) : (
            grouped.map(({ course, list }) => {
              const c = colorOf(course.color);
              return (
                <div key={course.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <span className={cn("size-2.5 rounded-full", c.dot)} />
                    <span className={cn("text-[0.7rem] font-black", c.text)}>{course.title}</span>
                  </div>
                  {list.map((l) => {
                    const checked = selected.has(l.id);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => toggle(l.id)}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-start text-[0.72rem] transition",
                          checked ? "border-violet-400/50 bg-violet-500/15 text-white" : "border-white/8 bg-white/[0.02] text-zinc-300 hover:border-violet-400/30"
                        )}
                      >
                        <span className={cn("grid size-4 shrink-0 place-items-center rounded-[4px] border", checked ? "border-transparent bg-brain-gradient text-white" : "border-white/25 text-transparent")}>
                          <Check className="size-3" />
                        </span>
                        <span className="min-w-0 flex-1 truncate">{l.title}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <GradientButton onClick={confirm} disabled={!selected.size} className="gap-1.5">
            <CalendarPlus className="size-4" />
            جدّل المختار ({selected.size})
          </GradientButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function formatDay(day: string): string {
  const d = new Date(day + "T00:00:00");
  if (isNaN(d.getTime())) return day;
  return `${d.getDate()} ${ARABIC_MONTHS[d.getMonth()]}`;
}

function PrintCalendar({
  monthLabel,
  year,
  month,
  cells,
  today,
  lessonsByDay,
  courses,
  stats,
}: {
  monthLabel: string;
  year: number;
  month: number;
  cells: (number | null)[];
  today: string;
  lessonsByDay: Map<string, Lesson[]>;
  courses: Course[];
  stats: ReturnType<typeof plannerStats>;
}) {
  const coursesById = new Map(courses.map((c) => [c.id, c]));
  const plannerUrl = typeof window !== "undefined" && window.location.origin
    ? `${window.location.origin}/planner`
    : "https://brain-zenith.vercel.app/planner";

  return (
    <div className="print-only" dir="rtl">
      <div style={{ padding: "2mm" }}>
        <div className="flex items-end justify-between border-b-2 pb-2" style={{ borderColor: "#111827" }}>
          <div>
            <a
              href={plannerUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "7px",
                textDecoration: "none",
                marginBottom: "4px",
              }}
              title="فتح منصة Brain Zenith"
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "24px",
                  height: "24px",
                  borderRadius: "7px",
                  background: "linear-gradient(110deg, #8b5cf6 0%, #d946ef 100%)",
                  color: "#ffffff",
                }}
              >
                <svg viewBox="0 0 24 24" style={{ width: "15px", height: "15px", overflow: "visible" }}>
                  <path
                    d="M3 12 C7 6, 10 18, 14 12 S21 12 21 12"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <circle cx="14" cy="12" r="2.2" fill="#fbbf24" />
                </svg>
              </span>
              <span style={{ fontSize: "11pt", fontWeight: 900, color: "#6d28d9", letterSpacing: "-0.01em" }}>
                Brain Zenith
              </span>
            </a>
            <h1 style={{ fontSize: "18pt", fontWeight: 900, color: "#111827", lineHeight: 1.1 }}>
              مخطط التعلم والدراسة
            </h1>
            <p style={{ fontSize: "9.5pt", color: "#374151", marginTop: "2px" }}>
              {monthLabel} · {stats.courses} كورس · {stats.lessons} درس ({stats.completed} منجز)
            </p>
          </div>
          <div className="flex flex-wrap justify-end gap-x-3 gap-y-1" style={{ maxWidth: "50%" }}>
            {courses.map((c) => (
              <span key={c.id} className="flex items-center gap-1" style={{ fontSize: "8.5pt", color: "#111827" }}>
                <span style={{ display: "inline-block", width: "9px", height: "9px", borderRadius: "999px", background: colorOf(c.color).hex }} />
                {c.title}
              </span>
            ))}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "3px", marginTop: "6px" }}>
          {WEEKDAYS.map((d) => (
            <div
              key={d}
              style={{ padding: "3px 2px", textAlign: "center", fontSize: "9pt", fontWeight: 800, color: "#374151", borderBottom: "1px solid #9ca3af" }}
            >
              {d}
            </div>
          ))}
          {cells.map((dayNum, i) => {
            if (dayNum === null) {
              return <div key={`pe-${i}`} style={{ minHeight: "82px" }} />;
            }
            const ds = dayStr(year, month, dayNum);
            const list = lessonsByDay.get(ds) ?? [];
            const isToday = ds === today;
            return (
              <div
                key={ds}
                style={{
                  minHeight: "82px",
                  border: isToday ? "1.5px solid #6d28d9" : "1px solid #cbd5e1",
                  borderRadius: "5px",
                  padding: "3px 4px",
                  background: isToday ? "#f5f3ff" : "#ffffff",
                }}
              >
                <div className="flex items-center justify-between" style={{ marginBottom: "2px" }}>
                  <span style={{ fontSize: "9pt", fontWeight: 900, color: isToday ? "#6d28d9" : "#111827" }}>{dayNum}</span>
                  {isToday && <span style={{ fontSize: "6.5pt", fontWeight: 700, color: "#6d28d9" }}>اليوم</span>}
                </div>
                <ul style={{ display: "flex", flexDirection: "column", gap: "2px", margin: 0, padding: 0, listStyle: "none" }}>
                  {list.map((l) => {
                    const hex = colorOf(coursesById.get(l.courseId)?.color).hex;
                    return (
                      <li key={l.id} style={{ display: "flex", alignItems: "flex-start", gap: "3px" }}>
                        <span
                          style={{
                            flexShrink: 0,
                            width: "9px",
                            height: "9px",
                            marginTop: "1px",
                            border: "1px solid #111827",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "7pt",
                            lineHeight: 1,
                            color: "#111827",
                          }}
                        >
                          {l.completed ? "✓" : ""}
                        </span>
                        <span style={{ flexShrink: 0, width: "6px", height: "6px", marginTop: "3px", borderRadius: "999px", background: hex }} />
                        <span style={{ fontSize: "7.5pt", lineHeight: 1.15, color: "#111827", textDecoration: l.completed ? "line-through" : "none" }}>
                          {l.title}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: "8px",
            paddingTop: "6px",
            borderTop: "1px dashed #d1d5db",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "8pt",
            color: "#6b7280",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <a
              href={plannerUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                textDecoration: "none",
                fontWeight: 800,
                color: "#6d28d9",
              }}
              title="فتح المنصة"
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "16px",
                  height: "16px",
                  borderRadius: "5px",
                  background: "linear-gradient(110deg, #8b5cf6 0%, #d946ef 100%)",
                  color: "#ffffff",
                }}
              >
                <svg viewBox="0 0 24 24" style={{ width: "10px", height: "10px" }}>
                  <path
                    d="M3 12 C7 6, 10 18, 14 12 S21 12 21 12"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <circle cx="14" cy="12" r="2.5" fill="#fbbf24" />
                </svg>
              </span>
              <span>Brain Zenith</span>
            </a>
            <span>· نظام تشغيل شغفك</span>
          </div>

          <div>
            علّم على المربّع (✓) جنب كل درس بعد ما تخلصه — وخلّي الخطة قدام عينك على الحيطة.
          </div>
        </div>
      </div>
    </div>
  );
}
