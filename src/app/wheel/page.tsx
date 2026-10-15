"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CircleDot, Plus, Pencil, Trash2, RefreshCw, History, Target, X, ChevronDown } from "lucide-react";
import { useBrain } from "@/components/store";
import { lifeWheelAverage, wheelBalance } from "@/lib/derive";
import { startOfWeek } from "@/lib/db";
import { LifeWheel } from "@/components/life-wheel";
import { GlassCard, PageHeader, SectionLabel, GradientButton, celebrate, fmtDate, TagInput } from "@/components/ui-extras";
import { Badge } from "@/components/ui/badge";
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
import { cn } from "@/lib/utils";

const EMOJI_CATEGORIES = [
  {
    id: "popular",
    name: "شائع",
    icon: "🌟",
    emojis: ["🏃‍♂️", "🏋️", "💼", "💻", "📚", "🧠", "👨‍👩‍👧", "❤️", "☕", "🤝", "💰", "💎", "🕊️", "🤲", "🎮", "🎨", "⏰", "🌿", "🧘", "🚀"],
  },
  {
    id: "health",
    name: "صحة",
    icon: "🏃‍♂️",
    emojis: ["🏃‍♂️", "🏋️", "🥗", "🧘", "🚴", "🏊", "🍎", "🩺", "💤", "🎾", "🥑", "🥊", "🧗", "🚶‍♂️", "💧", "🫀", "💊", "🍵"],
  },
  {
    id: "career",
    name: "عمل ومسار",
    icon: "💼",
    emojis: ["💼", "💻", "📈", "🚀", "💡", "🎯", "🛠️", "📝", "🔬", "📊", "📱", "⚙️", "🖥️", "🧑‍💻", "👔", "🏆", "📁", "🏗️"],
  },
  {
    id: "growth",
    name: "تعلّم ونمو",
    icon: "🧠",
    emojis: ["📚", "🎓", "🧠", "📖", "✍️", "🎨", "🎵", "🗣️", "🌍", "🧪", "📐", "🎹", "🔍", "🧩", "📜", "🎒", "🔭", "🎤"],
  },
  {
    id: "family",
    name: "علاقات وأسرة",
    icon: "👨‍👩‍👧",
    emojis: ["👨‍👩‍👧", "❤️", "☕", "🤝", "🏡", "🫂", "💌", "👶", "💍", "🌻", "🐕", "🐱", "🍵", "🌸", "🧸", "🎉", "💐", "👨‍👦"],
  },
  {
    id: "finance",
    name: "مال واستثمار",
    icon: "💰",
    emojis: ["💰", "💳", "🏦", "💎", "🪙", "💵", "📊", "📈", "🏧", "💸", "🏷️", "💹", "🧾"],
  },
  {
    id: "spirit",
    name: "روح وراحة",
    icon: "🕊️",
    emojis: ["🕊️", "🤲", "🕌", "🌟", "🕯️", "🌿", "☀️", "🌙", "📿", "📖", "🧘", "🤍", "💫", "✨", "🌊", "🪴", "🌅", "⭐"],
  },
  {
    id: "fun",
    name: "ترفيه وهوايات",
    icon: "🎮",
    emojis: ["🎮", "✈️", "🏕️", "⚽", "🎬", "🍕", "🎸", "🏄", "📸", "⛺", "🎳", "🎣", "🍿", "🏖️", "🎧", "🚴", "🎲", "🛹"],
  },
];

export default function WheelPage() {
  const { state, actions } = useBrain();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("popular");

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
    setShowEmojiPicker(false);
  };

  const openNew = () => {
    setEditingId(null);
    setName("");
    setEmoji("");
    setShowEmojiPicker(false);
  };

  const save = () => {
    if (!name.trim()) return;
    const finalEmoji = emoji.trim() || "✨";
    if (editingId) {
      actions.updateRole(editingId, { name: name.trim(), emoji: finalEmoji });
      celebrate("message");
      setEditingId(null);
      setName("");
      setEmoji("");
      setShowEmojiPicker(false);
    } else {
      actions.addRole({ name: name.trim(), emoji: finalEmoji });
      celebrate("message");
      setName("");
      setEmoji("");
      setShowEmojiPicker(false);
    }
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


      <Dialog open={settingsOpen} onOpenChange={(o) => {
        setSettingsOpen(o);
        if (!o) {
          setEditingId(null);
          setName("");
          setEmoji("");
          setShowEmojiPicker(false);
        }
      }}>
        <DialogContent className="sm:max-w-[460px] p-5 gap-3.5 max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader className="gap-1">
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <CircleDot className="size-4 text-violet-400" />
              إعدادات أدوار عجلة الحياة
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              الأدوار اللي بتقيّم توازنك فيها أسبوعياً — سمّي اللي له معنى في حياتك.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 overflow-y-auto pr-0.5">
            {/* Input & Form Box */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 flex flex-col gap-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-300">
                  {editingId ? "تعديل الدور الحالي" : "إضافة دور جديد للعجلة"}
                </span>
                {editingId && (
                  <button
                    type="button"
                    onClick={openNew}
                    className="text-[0.68rem] text-violet-400 hover:text-violet-300 underline font-medium"
                  >
                    إلغاء والعودة للإضافة
                  </button>
                )}
              </div>

              {/* Compact Input Row */}
              <div className="flex items-center gap-2">
                {/* Emoji Picker Trigger Button */}
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className={cn(
                    "size-9 shrink-0 rounded-lg border flex items-center justify-center text-lg transition relative group",
                    showEmojiPicker
                      ? "border-violet-500 bg-violet-500/20 text-white ring-2 ring-violet-500/30"
                      : "border-white/10 bg-black/40 hover:bg-white/10 text-zinc-200"
                  )}
                  title="اختر إيموجي للدور"
                >
                  <span>{emoji || "✨"}</span>
                  <span className="absolute -bottom-1 -right-1 size-3.5 rounded-full bg-violet-600 text-[8px] flex items-center justify-center text-white font-bold">
                    ▾
                  </span>
                </button>

                {/* Role Name */}
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="اسم الدور (مثلاً: القهوة مع ماما، اللياقة)..."
                  className="h-9 text-xs flex-1 bg-black/30"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      save();
                    }
                  }}
                />

                {/* Submit button */}
                {editingId ? (
                  <Button
                    size="sm"
                    onClick={save}
                    disabled={!name.trim()}
                    className="h-9 px-3 text-xs bg-violet-600 hover:bg-violet-500 text-white font-bold shrink-0"
                  >
                    حفظ
                  </Button>
                ) : (
                  <GradientButton
                    size="sm"
                    onClick={save}
                    disabled={!name.trim()}
                    className="h-9 px-3 text-xs font-bold gap-1 shrink-0"
                  >
                    <Plus className="size-3.5" />
                    أضف
                  </GradientButton>
                )}
              </div>

              {/* Emoji Picker Dropdown Panel */}
              {showEmojiPicker && (
                <div className="rounded-xl border border-violet-500/30 bg-black/85 p-2.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[0.7rem] text-zinc-400">
                    <span className="font-bold text-violet-300 flex items-center gap-1">
                      <span>😊</span> اختر إيموجي مناسب
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker(false)}
                      className="text-zinc-500 hover:text-white"
                      title="إغلاق القائمة"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>

                  {/* Category Pills */}
                  <div className="flex gap-1 overflow-x-auto pb-1 text-[0.65rem]">
                    {EMOJI_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={cn(
                          "px-2 py-1 rounded-md shrink-0 font-medium transition flex items-center gap-1",
                          selectedCategory === cat.id
                            ? "bg-violet-600 text-white font-bold"
                            : "bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-zinc-200"
                        )}
                      >
                        <span>{cat.icon}</span>
                        <span>{cat.name}</span>
                      </button>
                    ))}
                  </div>

                  {/* Emoji Grid */}
                  <div className="grid grid-cols-8 gap-1.5 p-1 max-h-32 overflow-y-auto pr-1">
                    {(
                      EMOJI_CATEGORIES.find((c) => c.id === selectedCategory)?.emojis ||
                      EMOJI_CATEGORIES[0].emojis
                    ).map((em, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setEmoji(em);
                          setShowEmojiPicker(false);
                        }}
                        className={cn(
                          "size-8 rounded-lg flex items-center justify-center text-lg transition hover:scale-125 cursor-pointer",
                          emoji === em
                            ? "bg-violet-500/30 ring-1 ring-violet-400 scale-110"
                            : "hover:bg-white/10"
                        )}
                      >
                        {em}
                      </button>
                    ))}
                  </div>

                  {/* Manual input fallback */}
                  <div className="flex items-center gap-1.5 pt-1 border-t border-white/5">
                    <span className="text-[0.62rem] text-zinc-500">يدوي:</span>
                    <Input
                      value={emoji}
                      onChange={(e) => setEmoji(e.target.value)}
                      placeholder="أو اكتب أي إيموجي هنا..."
                      className="h-6 text-xs flex-1 bg-black/40 border-white/10"
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowEmojiPicker(false)}
                      className="h-6 px-2 text-[0.65rem] text-violet-300 hover:text-white"
                    >
                      تأكيد
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Existing Roles List */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs px-0.5">
                <span className="font-bold text-zinc-300 flex items-center gap-1.5 text-[0.75rem]">
                  الأدوار الحالية
                  <Badge variant="secondary" className="text-[0.65rem] px-1.5 py-0 h-4 font-mono">
                    {state.roles.length}
                  </Badge>
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    actions.resetRoles();
                    celebrate("message");
                  }}
                  className="h-6 gap-1 text-[0.68rem] text-amber-300/80 hover:text-amber-300 hover:bg-amber-500/10 px-2"
                >
                  <RefreshCw className="size-3" />
                  استرجاع الافتراضي
                </Button>
              </div>

              {/* Roles scroll box */}
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {state.roles.map((r) => (
                  <div
                    key={r.id}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition",
                      editingId === r.id
                        ? "border-violet-500/60 bg-violet-500/15 text-white"
                        : "border-white/5 bg-white/[0.02] hover:bg-white/[0.04] text-zinc-300"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="grid size-6 place-items-center rounded-md bg-white/5 text-sm shrink-0">
                        {r.emoji || "✨"}
                      </span>
                      <span className="font-semibold truncate">{r.name}</span>
                      {editingId === r.id && (
                        <span className="text-[0.6rem] text-violet-300 font-bold bg-violet-500/20 px-1.5 py-0.2 rounded shrink-0">
                          جاري التعديل
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(r.id)}
                        className="grid size-6 place-items-center rounded text-zinc-400 transition hover:bg-white/10 hover:text-white"
                        title="تعديل الدور"
                      >
                        <Pencil className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.deleteRole(r.id)}
                        className="grid size-6 place-items-center rounded text-zinc-500 transition hover:bg-rose-500/20 hover:text-rose-300"
                        title="حذف الدور"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="mt-1 pt-2 border-t border-white/5 sm:justify-between items-center">
            <span className="text-[0.68rem] text-zinc-500">
              تُحفظ التعديلات فورياً في عجلتك الأسبوعية
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSettingsOpen(false)}
              className="h-8 text-xs px-4"
            >
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
