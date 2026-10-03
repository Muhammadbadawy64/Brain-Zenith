"use client";

import { useState } from "react";
import { Network, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { useBrain } from "@/components/store";
import { uid } from "@/lib/db";
import { GlassCard, SectionLabel, GradientButton, celebrate } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ContentPillar } from "@/lib/types";

const MAX_PILLARS = 3;
const MAX_TOPICS = 3;
const MAX_SUBTOPICS = 5;

interface TopicPatch {
  name?: string;
  subtopics?: string[];
}

function TopicEditor({
  topic,
  onUpdate,
  onRemove,
}: {
  topic: ContentPillar["topics"][number];
  onUpdate: (patch: TopicPatch) => void;
  onRemove: () => void;
}) {
  const [sub, setSub] = useState("");
  const addSub = () => {
    if (!sub.trim() || topic.subtopics.length >= MAX_SUBTOPICS) return;
    onUpdate({ subtopics: [...topic.subtopics, sub.trim()] });
    setSub("");
  };
  return (
    <div className="rounded-lg border border-white/6 bg-black/20 p-2">
      <div className="flex items-center gap-1.5">
        <Input
          value={topic.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          placeholder="اسم الموضوع"
          className="h-7 flex-1 text-xs"
        />
        <button
          onClick={onRemove}
          aria-label="حذف الموضوع"
          className="grid size-6 shrink-0 place-items-center rounded-md text-zinc-600 transition hover:bg-rose-500/10 hover:text-rose-300"
        >
          <X className="size-3.5" />
        </button>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        {topic.subtopics.map((s, si) => (
          <span
            key={si}
            className="inline-flex items-center gap-1 rounded-md border border-white/6 bg-white/[0.04] px-2 py-0.5 text-[0.62rem] text-zinc-300"
          >
            {s}
            <button
              onClick={() => onUpdate({ subtopics: topic.subtopics.filter((_, x) => x !== si) })}
              aria-label="حذف المفردة"
              className="text-zinc-600 transition hover:text-rose-300"
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        <span className="inline-flex items-center gap-1">
          <Input
            value={sub}
            onChange={(e) => setSub(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSub();
              }
            }}
            placeholder="مفردة..."
            disabled={topic.subtopics.length >= MAX_SUBTOPICS}
            className="h-6 w-28 rounded-md text-[0.62rem]"
          />
          <button
            onClick={addSub}
            disabled={!sub.trim() || topic.subtopics.length >= MAX_SUBTOPICS}
            aria-label="إضافة مفردة"
            className="grid size-6 shrink-0 place-items-center rounded-md text-emerald-400 transition hover:bg-emerald-500/10 disabled:opacity-40"
          >
            <Plus className="size-3.5" />
          </button>
        </span>
      </div>
    </div>
  );
}

function PillarEditor({
  pillar,
  onUpdate,
  onRemove,
}: {
  pillar: ContentPillar;
  onUpdate: (patch: Partial<ContentPillar>) => void;
  onRemove: () => void;
}) {
  const [topicInput, setTopicInput] = useState("");
  const addTopic = () => {
    if (!topicInput.trim() || pillar.topics.length >= MAX_TOPICS) return;
    onUpdate({ topics: [...pillar.topics, { id: uid("ptp"), name: topicInput.trim(), subtopics: [] }] });
    setTopicInput("");
  };
  return (
    <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
      <div className="flex items-center gap-2">
        <Input
          value={pillar.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          placeholder="اسم العمود"
          className="flex-1 text-sm"
        />
        <span className="text-[0.6rem] text-zinc-600">{pillar.topics.length}/{MAX_TOPICS} موضوعات</span>
        <button
          onClick={onRemove}
          aria-label="حذف العمود"
          className="grid size-7 shrink-0 place-items-center rounded-md text-zinc-600 transition hover:bg-rose-500/10 hover:text-rose-300"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
      <Input
        value={pillar.description ?? ""}
        onChange={(e) => onUpdate({ description: e.target.value })}
        placeholder="وصف قصير (اختياري)"
        className="mt-2 text-xs"
      />
      <div className="mt-3 space-y-2">
        {pillar.topics.map((t, ti) => (
          <TopicEditor
            key={t.id}
            topic={t}
            onUpdate={(patch) =>
              onUpdate({ topics: pillar.topics.map((x, xi) => (xi === ti ? { ...x, ...patch } : x)) })
            }
            onRemove={() => onUpdate({ topics: pillar.topics.filter((_, xi) => xi !== ti) })}
          />
        ))}
        <div className="flex items-center gap-1.5">
          <Input
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTopic();
              }
            }}
            placeholder="أضف موضوعًا"
            disabled={pillar.topics.length >= MAX_TOPICS}
            className="h-7 flex-1 text-xs"
          />
          <Button
            size="sm"
            variant="outline"
            disabled={!topicInput.trim() || pillar.topics.length >= MAX_TOPICS}
            onClick={addTopic}
            className="gap-1"
          >
            <Plus className="size-3.5" />
            أضف
          </Button>
        </div>
      </div>
    </div>
  );
}

export function PillarsMatrix() {
  const { state, actions } = useBrain();
  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState<ContentPillar[]>([]);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const openEditor = () => {
    setDraft(JSON.parse(JSON.stringify(state.pillars || [])) as ContentPillar[]);
    setNewName("");
    setNewDesc("");
    setEditOpen(true);
  };

  const addPillarDraft = () => {
    if (!newName.trim() || draft.length >= MAX_PILLARS) return;
    setDraft((d) => [
      ...d,
      { id: uid("pil"), name: newName.trim(), description: newDesc.trim() || undefined, topics: [] },
    ]);
    setNewName("");
    setNewDesc("");
  };

  const saveMatrix = () => {
    actions.updatePillars(draft);
    setEditOpen(false);
    celebrate("message");
  };

  const pillars = (state.pillars || []).slice(0, MAX_PILLARS);

  return (
    <GlassCard className="border-violet-400/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionLabel className="mb-0">
          <Network className="size-4 text-violet-300" />
          الأعمدة الأساسية
          <span className="font-feature-latin mr-1 text-[0.62rem] tabular-nums text-zinc-500">
            {state.pillars?.length ?? 0}/{MAX_PILLARS}
          </span>
        </SectionLabel>
        <Button variant="outline" size="sm" onClick={openEditor} className="gap-1.5">
          <Pencil className="size-3.5" />
          عدّل المصفوفة
        </Button>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
        3 أعمدة بتحكم في محتواك، كل عمود ليه 3 موضوعات، وكل موضوع تحته مفردات قصيرة. دي خريطة
        اللي بتحكيه باستمرار.
      </p>

      {pillars.length === 0 ? (
        <div className="mt-3 rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-500">
          مفيش أعمدة بعد — دوس «عدّل المصفوفة» واضبط أول 3 أعمدة لمحتواك.
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          {pillars.map((p) => (
            <div key={p.id} className="rounded-2xl border border-white/8 bg-white/[0.02] p-3">
              <div className="text-sm font-black">{p.name || "عمود"}</div>
              {p.description && (
                <p className="mt-0.5 text-[0.62rem] leading-relaxed text-zinc-500">{p.description}</p>
              )}
              <div className="mt-2 space-y-1.5">
                {p.topics.slice(0, MAX_TOPICS).map((t) => (
                  <div key={t.id} className="rounded-lg border border-white/6 bg-black/20 p-2">
                    <div className="text-[0.68rem] font-bold text-violet-200">{t.name || "موضوع"}</div>
                    {t.subtopics.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {t.subtopics.slice(0, MAX_SUBTOPICS).map((s, si) => (
                          <span
                            key={si}
                            className="rounded bg-white/[0.05] px-1.5 py-0.5 text-[0.58rem] text-zinc-400"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {p.topics.length === 0 && (
                  <div className="text-[0.62rem] text-zinc-600">مفيش موضوعات — ضيفهم من المحرر.</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={editOpen} onOpenChange={(o) => setEditOpen(o)}>
        <DialogContent className="max-h-[calc(100dvh-3rem)] max-w-2xl gap-2 overflow-hidden">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">عدّل مصفوفة الأعمدة</DialogTitle>
            <DialogDescription>
              3 أعمدة، كل واحد ليه 3 موضوعات، وكل موضوع تحته مفردات. بالنسب هنا هيعكسوا على محتواك.
            </DialogDescription>
          </DialogHeader>
          <div className="thin-scrollbar max-h-[52vh] space-y-3 overflow-y-auto p-1">
            {draft.length === 0 && (
              <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-500">
                ابدأ باضافة أول عمود.
              </div>
            )}
            {draft.map((p, pi) => (
              <PillarEditor
                key={p.id}
                pillar={p}
                onUpdate={(patch) => setDraft((d) => d.map((x, xi) => (xi === pi ? { ...x, ...patch } : x)))}
                onRemove={() => setDraft((d) => d.filter((_, xi) => xi !== pi))}
              />
            ))}
            {draft.length < MAX_PILLARS && (
              <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
                <div className="text-[0.62rem] font-bold text-zinc-500">أضف عمودًا جديدًا</div>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="اسم العمود"
                    className="text-xs"
                  />
                  <Input
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="وصف (اختياري)"
                    className="text-xs"
                  />
                  <Button size="sm" variant="outline" disabled={!newName.trim()} onClick={addPillarDraft} className="gap-1">
                    <Plus className="size-3.5" />
                    أضف
                  </Button>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <GradientButton onClick={saveMatrix} className="gap-1.5">
              <Save className="size-4" />
              احفظ المصفوفة
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </GlassCard>
  );
}