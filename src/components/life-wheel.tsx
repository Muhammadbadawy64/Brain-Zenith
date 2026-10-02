"use client";

import { useMemo, useState } from "react";
import { Sparkles, Save, RotateCcw, RefreshCw } from "lucide-react";
import { useBrain } from "@/components/store";
import { lifeWheelInsights, roleSparks } from "@/lib/derive";
import { GlassCard, SectionLabel, GradientButton, celebrate, Sparkline } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const WHEEL_COLORS = [
  "#8b5cf6",
  "#d946ef",
  "#f59e0b",
  "#34d399",
  "#22d3ee",
  "#fb7185",
  "#6366f1",
  "#38bdf8",
  "#f472b6",
  "#a3e635",
];

const CX = 160;
const CY = 160;
const MAX_R = 118;
const MIN_R = 20;

function pt(cx: number, cy: number, r: number, a: number) {
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function sectorPath(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const p0 = pt(cx, cy, r0, a0);
  const p1 = pt(cx, cy, r1, a0);
  const p2 = pt(cx, cy, r1, a1);
  const p3 = pt(cx, cy, r0, a1);
  return `M${p0.x},${p0.y} L${p1.x},${p1.y} A${r1},${r1} 0 0 1 ${p2.x},${p2.y} L${p3.x},${p3.y} A${r0},${r0} 0 0 0 ${p0.x},${p0.y} Z`;
}

export function LifeWheel({ reviewId, compact = false }: { reviewId?: string; compact?: boolean }) {
  const { state, actions } = useBrain();
  const latest = useMemo(
    () => state.lifeWheel.slice().sort((a, b) => (a.at < b.at ? 1 : -1))[0],
    [state.lifeWheel]
  );
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, number>>(() => {
    const base: Record<string, number> = {};
    for (const r of state.roles) base[r.id] = latest?.values[r.id] ?? 5;
    return base;
  });
  const [selected, setSelected] = useState(state.roles[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [problems, setProblems] = useState<Record<string, string>>({});

  const insights = useMemo(() => lifeWheelInsights(state), [state]);
  const latestSaved = state.lifeWheel.find((s) => s.id === savedAt);

  if (state.roles.length === 0) return null;

  const n = state.roles.length;
  const step = (Math.PI * 2) / n;
  const start = -Math.PI / 2;
  const selectedRole = state.roles.find((r) => r.id === selected);
  const selValue = selectedRole ? values[selectedRole.id] ?? 5 : 5;

  const setVal = (roleId: string, v: number) => {
    setValues((prev) => ({ ...prev, [roleId]: Math.max(0, Math.min(10, v)) }));
  };

  const save = () => {
    const id = actions.saveLifeWheelSnapshot({ values, reviewId, note, problems });
    if (id) {
      setSavedAt(id);
      setNote("");
      setProblems({});
      celebrate("streak");
    }
  };

  const loadLatest = () => {
    const next: Record<string, number> = {};
    for (const r of state.roles) next[r.id] = latest?.values[r.id] ?? 5;
    setValues(next);
  };

  return (
    <div className={cn("flex flex-col gap-4", compact && "gap-3")}>
      <div className={cn("grid items-start gap-4 lg:grid-cols-2", compact && "lg:grid-cols-1")}>
        <GlassCard className="flex flex-col items-center gap-2">
          <div className="flex w-full items-center justify-between">
            <SectionLabel className="mb-0">
              عجلة حياتك — تقييم {latest ? "متجدد" : "ولّ أول مرة"}
            </SectionLabel>
            <div className="flex gap-1">
              <button
                onClick={loadLatest}
                title="حمّل آخر تقييم"
                className="grid size-7 place-items-center rounded-md border border-white/10 text-zinc-400 transition hover:text-white"
              >
                <RotateCcw className="size-3.5" />
              </button>
            </div>
          </div>
          <svg viewBox="0 0 320 320" className="w-full max-w-sm">
            {state.roles.map((role, i) => {
              const a0 = start + i * step;
              const a1 = a0 + step;
              const v = values[role.id] ?? 5;
              const color = WHEEL_COLORS[i % WHEEL_COLORS.length];
              const r1 = MIN_R + ((MAX_R - MIN_R) * v) / 10;
              const isSel = role.id === selected;
              const mid = (a0 + a1) / 2;
              const lp = pt(CX, CY, MAX_R + 15, mid);
              return (
                <g key={role.id} onClick={() => setSelected(role.id)} className="cursor-pointer">
                  <path
                    d={sectorPath(CX, CY, MIN_R, r1, a0, a1)}
                    fill={color}
                    fillOpacity={0.25 + v * 0.06}
                    stroke={isSel ? "#ffffff" : color}
                    strokeOpacity={isSel ? 0.9 : 0.5}
                    strokeWidth={isSel ? 2 : 1}
                  />
                  <text
                    x={lp.x}
                    y={lp.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="11.5"
                    fontWeight={isSel ? 800 : 600}
                    fill={isSel ? "#ffffff" : "#a1a1aa"}
                    className="select-none"
                  >
                    {role.emoji}
                  </text>
                  <text
                    x={lp.x}
                    y={lp.y + 13}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="8.5"
                    fill={isSel ? "#ffffff" : "#71717a"}
                    className="select-none"
                  >
                    {role.name}
                  </text>
                </g>
              );
            })}
            <circle cx={CX} cy={CY} r={MIN_R - 2} fill="#0D0D12" stroke="#27272a" strokeWidth={1} />
          </svg>
          {selectedRole && (
            <div className="flex w-full items-center gap-3">
              <div
                className="grid size-12 shrink-0 place-items-center rounded-xl text-lg"
                style={{ background: `${WHEEL_COLORS[state.roles.indexOf(selectedRole) % WHEEL_COLORS.length]}22` }}
              >
                {selectedRole.emoji}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{selectedRole.name}</span>
                  <span style={{ color: WHEEL_COLORS[state.roles.indexOf(selectedRole) % WHEEL_COLORS.length] }} className="font-feature-latin text-lg font-black tabular-nums">
                    {selValue}/10
                  </span>
                </div>
                <Slider
                  min={0}
                  max={10}
                  step={1}
                  value={[selValue]}
                  onValueChange={(v) => setVal(selectedRole.id, Array.isArray(v) ? (v[0] ?? 5) : v)}
                  className="mt-2"
                />
              </div>
            </div>
          )}
          {selectedRole && (
            <div className="w-full">
              <label className="mb-1 block text-[0.62rem] font-bold text-zinc-500">
                أكبر مشكلة / عنق الزجاجة في «{selectedRole.name}» (اختياري)
              </label>
              <Textarea
                rows={2}
                value={problems[selectedRole.id] ?? ""}
                onChange={(e) =>
                  setProblems((prev) => ({ ...prev, [selectedRole.id]: e.target.value }))
                }
                placeholder={`إيه أكتر حاجة معقّدة في جانب «${selectedRole.name}»؟`}
                className="min-h-16 resize-none text-sm"
              />
            </div>
          )}
          <div className="flex w-full flex-wrap items-center justify-between gap-2 pt-1">
            <Button size="sm" variant="outline" onClick={() => setValues(Object.fromEntries(state.roles.map((r) => [r.id, 5]))) } className="gap-1.5 text-xs">
              <RefreshCw className="size-3.5" />
              إعادة تصفير
            </Button>
            <GradientButton size="sm" onClick={save} className="gap-1.5">
              <Save className="size-4" />
              احفظ تقييم العجلة
            </GradientButton>
          </div>
        </GlassCard>

        <div className="flex flex-col gap-3">
          <GlassCard>
            <SectionLabel>
              <Sparkles className="size-4 text-fuchsia-300" />
              قراءة العجلة
            </SectionLabel>
            <div className="mt-2 space-y-2">
              {insights.map((ins, i) => (
                <div
                  key={i}
                  className={cn(
                    "flex items-start gap-2 rounded-lg border p-2.5 text-xs leading-relaxed",
                    ins.win ? "border-emerald-400/20 bg-emerald-500/[0.06] text-zinc-300" : "border-amber-400/20 bg-amber-500/[0.06] text-zinc-300"
                  )}
                >
                  <span className="text-base leading-none">{ins.emoji}</span>
                  <span>{ins.text}</span>
                </div>
              ))}
            </div>
            {latestSaved && (
              <p className="mt-2 text-[0.65rem] text-emerald-300">
                اتسجّل كتقييم العجلة ✓ — شغّل عليه حكمة: التقييم مش حكم، وده بيان من أنت إيه النهارده.
              </p>
            )}
          </GlassCard>

          {!compact && (
            <GlassCard>
              <SectionLabel>
                نبض كل دور — آخر 5 تقييمات
              </SectionLabel>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {state.roles.map((r, i) => {
                  const spark = roleSparks(state, r.id);
                  const last = spark[spark.length - 1] ?? 0;
                  const color = WHEEL_COLORS[i % WHEEL_COLORS.length];
                  return (
                    <div key={r.id} className="rounded-xl border border-white/8 bg-white/[0.02] p-2.5">
                      <div className="flex items-center justify-between text-[0.68rem] font-bold">
                        <span>
                          {r.emoji} {r.name}
                        </span>
                        <span className="font-feature-latin tabular-nums" style={{ color }}>
                          {last}/10
                        </span>
                      </div>
                      <Sparkline data={spark} height={34} stroke={color} />
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
}
