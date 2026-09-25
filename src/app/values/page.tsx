"use client";

import { useMemo, useState } from "react";
import { Crown, Sparkles, TrendingUp, CheckCircle2 } from "lucide-react";
import { useBrain } from "@/components/store";
import { topValues, valueTraitSuggestions } from "@/lib/derive";
import { GlassCard, PageHeader, SectionLabel, celebrate } from "@/components/ui-extras";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { DEFAULT_VALUES } from "@/lib/db";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ValuesPage() {
  const { state, actions } = useBrain();
  const [search, setSearch] = useState("");
  const [customValue, setCustomValue] = useState("");

  const selectedValues = useMemo(() => state.values.filter(v => v.weight >= 100), [state.values]);
  
  // Mix default values and any custom ones the user added
  const allAvailableValues = useMemo(() => {
    const list = [...DEFAULT_VALUES];
    state.values.forEach(v => {
      if (!list.includes(v.name)) list.push(v.name);
    });
    return list;
  }, [state.values]);

  const displayedValues = useMemo(() => {
    if (!search.trim()) return allAvailableValues;
    return allAvailableValues.filter(v => v.toLowerCase().includes(search.toLowerCase()));
  }, [allAvailableValues, search]);

  const toggle = (name: string) => {
    actions.toggleValue(name);
    const v = state.values.find(x => x.name === name);
    if (!v || v.weight < 100) celebrate("solve");
  };

  const addCustom = () => {
    if (customValue.trim()) {
      actions.toggleValue(customValue.trim());
      setCustomValue("");
      celebrate("solve");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<Crown className="size-6" />}
        title="القيم الجذرية (Core Values)"
        subtitle="اختار قيمك اللي بتعبر عنك بجد. مجرد ما تختارها هتظهر في رسالتك (جدار الأدلة) والذكاء الاصطناعي هيستخدمها كجزء من عقلك عشان يقترحلك أفكار ومشاريع متطابقة معاك."
      />

      {selectedValues.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-fuchsia-400/30 bg-fuchsia-500/[0.08] p-4">
          <Sparkles className="mt-0.5 size-5 shrink-0 text-fuchsia-300" />
          <div>
            <div className="text-sm font-black text-fuchsia-200">
              القيم المختارة كجذور ليك ({selectedValues.length}):{""}
              <span className="mr-1.5 inline-flex flex-wrap gap-1">
                {selectedValues.map((v) => (
                  <Badge key={v.id} className="bg-fuchsia-500/20 text-fuchsia-100">
                    {v.name}
                  </Badge>
                ))}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              القيم دي دلوقتي جزء من "جدار الأدلة" في غرفة الرسالة، وهتكون الأساس اللي الذكاء الاصطناعي بيبني عليه اقتراحاته.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GlassCard className="lg:col-span-2">
          <SectionLabel>
            <TrendingUp className="size-4 text-amber-300" />
            اختار قيمك
          </SectionLabel>
          
          <div className="mb-4 flex flex-col gap-2 sm:flex-row">
            <Input 
              placeholder="ابحث عن قيمة..." 
              value={search} 
              onChange={e => setSearch(e.target.value)}
              className="flex-1"
            />
            <div className="flex gap-2">
              <Input 
                placeholder="أضف قيمة مخصصة" 
                value={customValue} 
                onChange={e => setCustomValue(e.target.value)}
                className="w-40"
              />
              <Button onClick={addCustom} variant="secondary">إضافة</Button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 max-h-[500px] overflow-y-auto pr-2 pb-2">
            {displayedValues.map((v) => {
              const isSelected = selectedValues.some(sv => sv.name === v);
              return (
                <button
                  key={v}
                  onClick={() => toggle(v)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition",
                    isSelected
                      ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200 shadow-[0_0_10px_rgba(52,211,153,0.2)]"
                      : "border-white/10 bg-white/5 text-zinc-400 hover:bg-white/10"
                  )}
                >
                  {isSelected && <CheckCircle2 className="size-3.5" />}
                  {v}
                </button>
              );
            })}
            {displayedValues.length === 0 && (
              <div className="w-full text-center text-xs text-zinc-500 py-4">
                مفيش قيم بالاسم ده. ممكن تضيفها كقيمة مخصصة.
              </div>
            )}
          </div>
        </GlassCard>

        <div className="flex flex-col gap-4">
          <GlassCard>
            <SectionLabel>
              <Crown className="size-4 text-amber-300" />
              أهم قيمك
            </SectionLabel>
            <div className="mt-2 flex flex-col gap-2">
              {topValues(state, 5).filter(v => v.weight >= 100).map((v, i) => (
                <div
                  key={v.id}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl border px-3 py-2",
                    i === 0 ? "border-amber-400/30 bg-amber-500/[0.07]" : "border-white/8 bg-white/[0.02]"
                  )}
                >
                  <span className="flex items-center gap-2 text-sm font-bold">
                    <span className={cn("grid size-6 place-items-center rounded-md text-[0.65rem] font-black", i === 0 ? "bg-amber-500/15 text-amber-200" : "bg-emerald-500/15 text-emerald-200")}>
                      {i + 1}
                    </span>
                    {v.name}
                  </span>
                </div>
              ))}
              {selectedValues.length === 0 && (
                <p className="text-[0.65rem] text-zinc-500">مفيش قيم متسجلة كجذور ليك. اختار من القائمة.</p>
              )}
            </div>
          </GlassCard>

          <GlassCard>
            <SectionLabel>
              <Sparkles className="size-4 text-fuchsia-300" />
              جذورك بتتفارك
            </SectionLabel>
            <div className="mt-2 flex flex-col gap-2">
              {selectedValues.length > 0 &&
                valueTraitSuggestions(state).slice(0, 3).map((t) => (
                  <div key={t} className="rounded-lg border border-fuchsia-400/15 bg-fuchsia-500/[0.06] px-3 py-2 text-xs leading-relaxed text-zinc-300">
                    <span className="font-bold text-fuchsia-200">{t}</span> — جرّب تزرعه كصفة أو سلوك.
                  </div>
                ))}
              {selectedValues.length === 0 && (
                <p className="text-xs leading-relaxed text-zinc-500">
                  لما تختار قيم، اقتراحات التطور هتاخد من جذورك.
                </p>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
