"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, CircleHelp, Check } from "lucide-react";
import { useBrain } from "@/components/store";
import { BrainState, IntersectionCluster, Interest, PaidLevel } from "@/lib/types";
import {
  ikigaiAggregate,
  ikigaiCircles,
  ikigaiProfile,
  ikigaiWeakest,
  intersectionLabel,
  clusterStrength,
} from "@/lib/derive";
import { celebrate, SectionLabel } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const CIRCLE_COLORS: Record<string, string> = {
  love: "#ec4899",
  goodAt: "#22d3ee",
  needs: "#34d399",
  paid: "#fbbf24",
};

const PAID_LABEL: Record<PaidLevel, string> = {
  yes: "نعم واضح",
  local: "نعم محليًا",
  unsure: "مش متأكد",
  no: "لسه لأ",
};

export function IkigaiView({
  brain,
  clusters,
}: {
  brain: BrainState;
  clusters: IntersectionCluster[];
}) {
  const { actions } = useBrain();
  const topClusters = useMemo(() => [...clusters].sort((a, b) => clusterStrength(b, brain) - clusterStrength(a, brain)).slice(0, 3), [clusters, brain]);
  const [sel, setSel] = useState(0);
  const [focusNeedsId, setFocusNeedsId] = useState<string | null>(null);

  const cluster = topClusters[sel];
  const interests = cluster
    ? cluster.interestIds.map((id) => brain.interests.find((i) => i.id === id)).filter((i): i is Interest => !!i)
    : brain.interests.slice(0, 3);

  const agg = useMemo(
    () => ikigaiAggregate(interests.map((i) => i.id), brain),
    [interests, brain]
  );
  const circles = useMemo(() => ikigaiCircles(agg), [agg]);
  const weakest = useMemo(() => ikigaiWeakest(agg), [agg]);
  const label = cluster ? intersectionLabel(cluster, brain) : interests.map((i) => i.name).join(" × ");

  const addSearchNote = () => {
    actions.addNote({
      title: `بحث 15 دقيقة: تقاطع ${label}`,
      content:
        "سؤال البحث: مين بيشتغل في التقاطع ده بالفعل؟ وبيلاقي مين يدفع؟\n\n— اكتب اللي لقيته هنا: روابط، أسماء، أسعار.",
      tags: ["بحث"],
      interestIds: interests.map((i) => i.id),
      problemIds: [],
      skillIds: cluster?.skillIds ?? [],
    });
    celebrate("message");
  };

  if (interests.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <CircleHelp className="size-6 text-zinc-600" />
        <p className="text-sm text-zinc-500">
          ضيف اهتمامات الأول عشان عدسة الإيكيجاي تلاقي تقاطعها.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {topClusters.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[0.62rem] font-bold text-zinc-500">اختر تقاطع:</span>
          {topClusters.map((c, i) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSel(i)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[0.65rem] font-bold transition",
                sel === i
                  ? "border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-200"
                  : "border-white/10 text-zinc-500 hover:text-zinc-300"
              )}
            >
              {intersectionLabel(c, brain)}
            </button>
          ))}
        </div>
      )}

      {topClusters.length === 0 && (
        <p className="rounded-xl border border-white/8 bg-white/[0.02] p-3 text-xs leading-relaxed text-zinc-500">
          لسه مفيش تقاطعات محسوبة (مهارات مشتركة) — العدسة شغالة على الاهتمامات لوحدها دلوقتي.
        </p>
      )}

      {/* Venn */ }
      <div className="relative mx-auto aspect-square w-full max-w-[340px]">
        <svg viewBox="0 0 200 200" className="size-full">
          {([
            { key: "love", cx: 66, cy: 66 },
            { key: "goodAt", cx: 134, cy: 66 },
            { key: "needs", cx: 66, cy: 134 },
            { key: "paid", cx: 134, cy: 134 },
          ] as const).map(({ key, cx, cy }) => {
            const v = agg[key];
            return (
              <circle
                key={key}
                cx={cx}
                cy={cy}
                r={78}
                fill={CIRCLE_COLORS[key]}
                opacity={0.1 + v * 0.45}
                stroke={CIRCLE_COLORS[key]}
                strokeOpacity={0.35}
                strokeWidth={1}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="text-center">
            <div
              className={cn(
                "mx-auto rounded-full px-3 py-2 text-[0.7rem] font-black leading-snug text-white shadow-lg",
                agg.love >= 0.6 && agg.goodAt >= 0.6 && agg.needs >= 0.6 && agg.paid >= 0.6
                  ? "bg-brain-gradient"
                  : "bg-white/10 ring-1 ring-white/15 backdrop-blur"
              )}
            >
              {label}
              <div dir="rtl" className="mt-0.5 text-[0.55rem] font-bold text-amber-300">
                منطقة الإيكيجاي
              </div>
            </div>
          </div>
        </div>
        {[
          { key: "love", label: "تحبه", cls: "right-0 top-0" },
          { key: "goodAt", label: "جيد فيه", cls: "left-0 top-0 text-end" },
          { key: "needs", label: "محتاجينه", cls: "bottom-0 right-0" },
          { key: "paid", label: "يُدفع مقابله", cls: "bottom-0 left-0 text-end" },
        ].map(({ key, label, cls }) => (
          <div
            key={key}
            className={cn("pointer-events-none absolute flex items-center gap-1 px-2 py-1", cls)}
          >
            <span className="size-2 rounded-full" style={{ background: CIRCLE_COLORS[key] }} />
            <span className="text-[0.6rem] font-bold text-zinc-400">{label}</span>
          </div>
        ))}
      </div>

      {/* Aggregate bars */ }
      <div className="grid grid-cols-4 gap-2">
        {circles.map((c) => (
          <div key={c.key} className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[0.6rem] text-zinc-500">
              <span>{c.label}</span>
              <span className="font-feature-latin tabular-nums">{Math.round(c.value * 100)}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${c.value * 100}%`, background: CIRCLE_COLORS[c.key] }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Gap nudge */ }
      <div className="rounded-xl border border-amber-400/25 bg-amber-500/[0.06] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2">
            <Search className="mt-0.5 size-4 shrink-0 text-amber-300" />
            <div>
              <div className="text-sm font-bold text-amber-200">
                أضعف دائرة: {weakest.label}
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">{weakest.tip(label)}</p>
            </div>
          </div>
          {weakest.key === "paid" && (
            <Button size="sm" variant="outline" onClick={addSearchNote} className="gap-1 text-[0.65rem]">
              <Check className="size-3.5" />
              دوّن بحث في المكتبة
            </Button>
          )}
          {weakest.key === "needs" && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1 text-[0.65rem]"
              onClick={() => setFocusNeedsId(interests[0]?.id ?? null)}
            >
              <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
              اكتبها
            </Button>
          )}
          {(weakest.key === "love" || weakest.key === "goodAt") && (
            <Link href="/experiments">
              <Button size="sm" variant="outline" className="gap-1 text-[0.65rem]">
                المختبر أولًا
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Per-interest editors */ }
      <div className="flex flex-col gap-2">
        <SectionLabel className="mb-0">ضبط الدائرتين البشريتين لكل اهتمام</SectionLabel>
        {interests.map((i) => {
          const p = ikigaiProfile(i, brain);
          return (
            <div key={i.id} className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ background: i.color }} />
                  <span className="text-sm font-bold">{i.name}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[0.6rem] text-zinc-600">تحبه</span>
                  <span className="text-[0.6rem] font-bold text-pink-300">{p.love >= 0.6 ? "عالية" : p.love >= 0.3 ? "متوسطة" : "ضعيفة"}</span>
                  <span className="text-[0.6rem] text-zinc-600">جيد فيه</span>
                  <span className="text-[0.6rem] font-bold text-cyan-300">{p.goodAt >= 0.6 ? "عالية" : p.goodAt >= 0.3 ? "متوسطة" : "صفر"}</span>
                </div>
              </div>

              <div className="mb-2">
                <Label htmlFor={`wn-${i.id}`} className="text-[0.6rem] text-zinc-500">
                  مين بيستفيد من ده؟
                </Label>
                <Textarea
                  id={`wn-${i.id}`}
                  rows={1}
                  autoFocus={focusNeedsId === i.id}
                  value={i.whoNeeds ?? ""}
                  onChange={(e) => actions.updateInterest(i.id, { whoNeeds: e.target.value })}
                  placeholder="مثلاً: طلاب طب نفسهم معندهمش وقت للتصوير"
                />
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <Label htmlFor={`pf-${i.id}`} className="text-[0.6rem] text-zinc-500">
                    شفت حد بياخد فلوس من ده؟
                  </Label>
                  <Select
                    value={i.paidFor ?? ""}
                    onValueChange={(v) => actions.updateInterest(i.id, { paidFor: v as PaidLevel })}
                  >
                    <SelectTrigger id={`pf-${i.id}`}>
                      <SelectValue placeholder="اختار" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(PAID_LABEL).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {v}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor={`pp-${i.id}`} className="text-[0.6rem] text-zinc-500">
                    دليل (رابط أو مصدر)
                  </Label>
                  <Input
                    id={`pp-${i.id}`}
                    value={i.paidProof ?? ""}
                    onChange={(e) => actions.updateInterest(i.id, { paidProof: e.target.value })}
                    placeholder="مثلاً: صفحة مصمم أكل كسبانة"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {cluster && (
        <div>
          <Button
            className="gap-1.5 bg-brain-gradient text-white font-bold hover:opacity-90"
            onClick={() => {
              actions.promoteCluster(cluster);
              celebrate("message");
            }}
          >
            <ArrowUpRight className="size-4 rtl:-scale-x-100" />
            ضيف كمقترح رسالة
          </Button>
        </div>
      )}
    </div>
  );
}
