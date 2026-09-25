"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CircleDot, Plus, Pencil, Trash2, RefreshCw, History, Target } from "lucide-react";
import { useBrain } from "@/components/store";
import { lifeWheelAverage, wheelBalance } from "@/lib/derive";
import { startOfWeek } from "@/lib/db";
import { LifeWheel } from "@/components/life-wheel";
import { GlassCard, PageHeader, SectionLabel, GradientButton, celebrate, fmtDate, TagInput } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function WheelPage() {
  const { state, actions } = useBrain();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");

  const snapshots = useMemo(
    () => state.lifeWheel.slice().sort((a, b) => (a.at < b.at ? 1 : -1)),
    [state.lifeWheel]
  );
  const latest = snapshots[0];

  const weekKey = startOfWeek(new Date());
  const weekPlan = useMemo(() => {
    if (!latest) return [];
    return state.roles
      .map((r) => ({ role: r, value: latest.values[r.id] ?? 0 }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 2)
      .map(({ role }) => {
        const goal = state.goals.find((g) => g.roleId === role.id && !g.archived);
        return {
          role,
          title: goal ? `ركّز على هدف: ${goal.title}` : `ارفع خانة «${role.name}»`,
        };
      });
  }, [latest, state.roles, state.goals]);

  const isPlanned = (roleId: string) =>
    state.focus.some((f) => f.weekKey === weekKey && f.source === "wheel" && f.sourceId === roleId);

  const addToWeek = (roleId: string, title: string) => {
    actions.addFocus(weekKey, title, "wheel", roleId);
    celebrate("message");
  };

  const openEdit = (id: string) => {
    const role = state.roles.find((r) => r.id === id);
    if (!role) return;
    setEditingId(id);
    setName(role.name);
    setEmoji(role.emoji);
  };

  const openNew = () => {
    setEditingId(null);
    setName("");
    setEmoji("");
  };

  const save = () => {
    if (!name.trim()) return;
    if (editingId) {
      actions.updateRole(editingId, { name, emoji });
      celebrate("message");
    } else {
      actions.addRole({ name, emoji });
      celebrate("message");
    }
    setSettingsOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<CircleDot className="size-6" />}
        title="عجلة الحياة (Dardasha Wheel)"
        subtitle="كل ربع مراجعة أسبوعية، بتقف دقيقة تقيّم أدوارك من 0 لـ 10. مش أرقام تحكم — أرقام لاحظتها ومتقدرش تكذبها."
        actions={
          <Button variant="outline" onClick={() => setSettingsOpen(true)} className="gap-1.5">
            <Pencil className="size-4" />
            إعدادات الأدوار
          </Button>
        }
      />

      <LifeWheel />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GlassCard className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-zinc-500">آخر متوسط</div>
            <div className="mt-1 font-feature-latin text-2xl font-black tabular-nums text-violet-300">
              {latest ? lifeWheelAverage(state, latest) : "—"}
              {latest && <span className="text-sm text-zinc-500"> /10</span>}
            </div>
          </div>
          <div className="text-left text-[0.65rem] leading-relaxed text-zinc-500">
            {latest ? (
              <>
                أعلى {(() => {
                  const b = wheelBalance(latest);
                  return <span className="font-feature-latin tabular-nums">{b.highest}</span>;
                })()}
                {" · "}أبرد {(() => {
                  const b = wheelBalance(latest);
                  return <span className="font-feature-latin tabular-nums">{b.lowest}</span>;
                })()}
                <br />
                تذبذب <span className="font-feature-latin tabular-nums">{latest ? wheelBalance(latest).spread : 0}</span>/10
              </>
            ) : (
              "لسه محفظتش تقييم"
            )}
          </div>
        </GlassCard>

        <GlassCard className="sm:col-span-2">
          <div className="flex items-center gap-2">
            <History className="size-4 text-zinc-500" />
            <span className="text-sm font-black">سجل العجلة</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {snapshots.length === 0 ? (
              <p className="text-xs text-zinc-500">ولا تقييم بعد — العجلة هتتفتح لوحدها كل 4 مراجعات أسبوعية.</p>
            ) : (
              snapshots.slice(0, 6).map((s) => (
                <div key={s.id} className="rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2 text-xs">
                  <div className="font-bold text-zinc-300">{fmtDate(s.at)}</div>
                  <div className="mt-0.5 font-feature-latin tabular-nums text-violet-300">
                    {lifeWheelAverage(state, s)}/10
                  </div>
                </div>
              ))
            )}
          </div>
        </GlassCard>
      </div>

      {weekPlan.length > 0 && (
        <GlassCard className="border-fuchsia-400/20">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Target className="size-4 text-fuchsia-300" />
            <span className="text-sm font-black">خطة الأسبوع من العجلة</span>
            <span className="text-[0.62rem] text-zinc-500">
              أعلى خانيتين قيّمتهم في آخر دورة — ركّز عليهم وبعدها افتح البوصلة.
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {weekPlan.map(({ role, title }) => {
              const planned = isPlanned(role.id);
              return (
                <div
                  key={role.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-lg">{role.emoji}</span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">{title}</div>
                      <div className="font-feature-latin text-[0.62rem] tabular-nums text-violet-300">
                        {latest.values[role.id] ?? 0}/10 في آخر دورة
                      </div>
                    </div>
                  </div>
                  {planned ? (
                    <span className="shrink-0 rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300">
                      ✓ في الخطة
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="shrink-0 gap-1"
                      onClick={() => addToWeek(role.id, title)}
                    >
                      <Plus className="size-3.5" />
                      أضف للخطة
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-3 text-[0.65rem] text-zinc-500">
            الخطة بتتظبط في{" "}
            <Link href="/focus" className="font-bold text-fuchsia-300">
              البوصلة ←
            </Link>{" "}
            وتتحسب من أيامها.
          </div>
        </GlassCard>
      )}

      <div className="mt-4">
        <PageHeader 
          icon={<CircleDot className="size-6 text-indigo-400" />} 
          title="تحليل SWOT" 
          subtitle="نقاط القوة، الضعف، الفرص والتهديدات - واجه نفسك بشفافية للتعرف على محددات نموك." 
        />
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Strengths */}
          <GlassCard className="border-emerald-500/20 bg-emerald-500/[0.02]">
            <SectionLabel className="text-emerald-300">
              <Plus className="size-4" /> نقاط القوة (Strengths)
            </SectionLabel>
            <p className="mt-1 mb-3 text-xs text-zinc-400">إيه المهارات والموارد والمميزات اللي بتخليك تتفوق وتنجز؟</p>
            <TagInput 
              placeholder="أضف نقطة قوة واضغط Enter..."
              value={state.swot?.strengths || []}
              onChange={(v) => actions.updateSwot("strengths", v)}
            />
          </GlassCard>

          {/* Weaknesses */}
          <GlassCard className="border-rose-500/20 bg-rose-500/[0.02]">
            <SectionLabel className="text-rose-300">
              <Trash2 className="size-4" /> نقاط الضعف (Weaknesses)
            </SectionLabel>
            <p className="mt-1 mb-3 text-xs text-zinc-400">إيه العوائق الداخلية أو المهارات اللي ناقصاك وبتبطأك؟</p>
            <TagInput 
              placeholder="أضف نقطة ضعف واضغط Enter..."
              value={state.swot?.weaknesses || []}
              onChange={(v) => actions.updateSwot("weaknesses", v)}
            />
          </GlassCard>

          {/* Opportunities */}
          <GlassCard className="border-sky-500/20 bg-sky-500/[0.02]">
            <SectionLabel className="text-sky-300">
              <Target className="size-4" /> الفرص (Opportunities)
            </SectionLabel>
            <p className="mt-1 mb-3 text-xs text-zinc-400">إيه المتغيرات أو الفرص الخارجية اللي ممكن تستغلها لصالحك؟</p>
            <TagInput 
              placeholder="أضف فرصة واضغط Enter..."
              value={state.swot?.opportunities || []}
              onChange={(v) => actions.updateSwot("opportunities", v)}
            />
          </GlassCard>

          {/* Threats */}
          <GlassCard className="border-amber-500/20 bg-amber-500/[0.02]">
            <SectionLabel className="text-amber-300">
              <CircleDot className="size-4" /> التهديدات (Threats)
            </SectionLabel>
            <p className="mt-1 mb-3 text-xs text-zinc-400">إيه التحديات والمخاطر الخارجية اللي ممكن تأثر على مسارك؟</p>
            <TagInput 
              placeholder="أضف تهديد واضغط Enter..."
              value={state.swot?.threats || []}
              onChange={(v) => actions.updateSwot("threats", v)}
            />
          </GlassCard>
        </div>
      </div>


      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "تعديل دور" : "إضافة دور"} في العجلة</DialogTitle>
            <DialogDescription>
              الأدوار 8 افتراضية وشغالين — لكن عجلتك عجلتك: سمّي اللي له معنى عندك.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>اسم الدور</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً: القهوة مع ماما" autoFocus />
            </div>
            <div className="space-y-1.5">
              <Label>إيموجي</Label>
              <Input value={emoji} onChange={(e) => setEmoji(e.target.value)} placeholder="☕" />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  actions.resetRoles();
                  setSettingsOpen(false);
                }}
                className="gap-1.5 text-xs text-amber-300"
              >
                <RefreshCw className="size-3.5" />
                رجّع الافتراضي
              </Button>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <SectionLabel>الأدوار الحالية</SectionLabel>
                <Button size="sm" variant="ghost" onClick={openNew} className="gap-1 text-[0.65rem] text-violet-300">
                  <Plus className="size-3.5" />
                  جديد
                </Button>
              </div>
              {state.roles.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2">
                  <span className="text-sm font-bold">
                    {r.emoji} {r.name}
                  </span>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(r.id)} className="grid size-7 place-items-center rounded-md text-zinc-400 transition hover:bg-white/10 hover:text-white">
                      <Pencil className="size-3.5" />
                    </button>
                    <button onClick={() => actions.deleteRole(r.id)} className="grid size-7 place-items-center rounded-md text-zinc-400 transition hover:bg-rose-500/15 hover:text-rose-300">
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter className="gap-2 sm:justify-start">
            {editingId ? (
              <Button size="sm" onClick={save} className="gap-1.5">
                <Pencil className="size-4" />
                حفظ التعديل
              </Button>
            ) : (
              <GradientButton size="sm" onClick={save} className="gap-1.5">
                <Plus className="size-4" />
                ضِف الدور
              </GradientButton>
            )}
            <Button size="sm" variant="outline" onClick={() => setSettingsOpen(false)}>
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
