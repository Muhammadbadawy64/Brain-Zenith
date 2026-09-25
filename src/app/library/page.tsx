"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  LibraryBig,
  Plus,
  Trash2,
  Pencil,
  FileText,
  Tag as TagIcon,
  Link2,
  Copy,
  Search,
  Download,
  Star,
  Clapperboard,
  Eye,
  Network,
  LayoutGrid,
  Rows3,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { Note } from "@/lib/types";
import {
  GlassCard,
  PageHeader,
  EmptyState,
  GradientButton,
  TagInput,
  celebrate,
  fmtDate,
} from "@/components/ui-extras";
import { ConfirmDialog } from "@/components/confirm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const TEMPLATE_NOTE: Note = {
  id: "tmpl-generalized-specialist",
  title: "قوالب الـ Generalized Specialist",
  content: `١- كيف عمل التصميم في أكثر من ٢٠ سنة، وليه رفض يضيف صور في نفس المكان اللي لازم تصميمها يكون…

(فصل ٢): «الموهبة المتعددة مش تشتيت — دي بوصلة».`,
  tags: ["قالب"],
  interestIds: [],
  problemIds: [],
  skillIds: [],
  isTemplate: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function inlineMd(t: string): string {
  return t
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code class='rounded bg-white/10 px-1 py-0.5 text-[0.8em]'>$1</code>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "<a class='text-violet-300 underline' href='$2' target='_blank' rel='noreferrer'>$1</a>");
}

function mdToHtml(src: string): string {
  const lines = src.split("\n");
  let html = "";
  let inCode = false;
  let inList = false;
  const closeList = () => {
    if (inList) {
      html += "</ul>";
      inList = false;
    }
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (inCode) {
      if (line.trim().startsWith("```")) {
        html += "</code></pre>";
        inCode = false;
      } else {
        html += escapeHtml(line) + "\n";
      }
      continue;
    }
    if (line.trim().startsWith("```")) {
      closeList();
      html += "<pre class='overflow-x-auto rounded-lg bg-white/5 p-3 text-xs leading-relaxed' dir='ltr'><code>";
      inCode = true;
      continue;
    }
    const t = escapeHtml(line.trim());
    if (/^#{1,3}\s/.test(t)) {
      closeList();
      const level = t.match(/^#+/)![0].length;
      html += `<h${level} class='font-black text-white ${
        level === 1 ? "text-xl mt-3" : level === 2 ? "text-lg mt-2" : "text-base mt-2"
      }'>${inlineMd(t.replace(/^#+\s/, ""))}</h${level}>`;
    } else if (/^&gt;\s?/.test(t)) {
      closeList();
      html += `<blockquote class='border-s-2 border-fuchsia-400/50 ps-3 text-zinc-400'>${inlineMd(t.replace(/^&gt;\s?/, ""))}</blockquote>`;
    } else if (t === "") {
      closeList();
      html += "<div class='h-2'></div>";
    } else if (/^[-*]\s/.test(t)) {
      if (!inList) {
        inList = true;
        html += "<ul class='list-disc space-y-0.5 ps-5'>";
      }
      html += `<li>${inlineMd(t.replace(/^[-*]\s/, ""))}</li>`;
    } else {
      closeList();
      html += `<p class='text-sm leading-relaxed'>${inlineMd(t)}</p>`;
    }
  }
  closeList();
  return html;
}

function noteToMarkdown(n: Note): string {
  return `# ${n.title}\n\n${n.content}\n\ntags: ${n.tags.join(", ") || "—"}`;
}

function downloadFile(name: string, content: string) {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function LibraryPage() {
  const { state, actions } = useBrain();
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [netView, setNetView] = useState(false);
  const [editTarget, setEditTarget] = useState<Note | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(false);

  const [f, setF] = useState({
    title: "",
    content: "",
    tags: [] as string[],
    interestIds: [] as string[],
    problemIds: [] as string[],
    skillIds: [] as string[],
  });

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const n of state.notes) n.tags.forEach((t) => set.add(t));
    return [...set].filter((t) => !["قالب"].includes(t));
  }, [state.notes]);

  const notes = useMemo(() => {
    let list = state.notes.filter((n) => !n.isTemplate);
    if (tag) list = list.filter((n) => n.tags.includes(tag));
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => {
      if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [state.notes, query, tag]);

  const network = useMemo(() => {
    if (!tag) return null;
    const hop1 = state.notes.filter((n) => !n.isTemplate && n.tags.includes(tag));
    const hop2 = {
      tags: new Set<string>(),
      interests: new Set<string>(),
      problems: new Set<string>(),
      skills: new Set<string>(),
    };
    for (const n of hop1) {
      n.tags.forEach((t) => t !== tag && hop2.tags.add(t));
      n.interestIds.forEach((id) => hop2.interests.add(state.interests.find((i) => i.id === id)?.name ?? "؟"));
      n.problemIds.forEach((id) => hop2.problems.add(state.problems.find((p) => p.id === id)?.title ?? "؟"));
      n.skillIds.forEach((id) => hop2.skills.add(state.skills.find((s) => s.id === id)?.name ?? "؟"));
    }
    const hop3Notes = new Map<string, string>();
    for (const n of state.notes) {
      if (n.isTemplate || hop1.some((h) => h.id === n.id)) continue;
      const linked = n.interestIds.some((id) => hop2.interests.has(state.interests.find((i) => i.id === id)?.name ?? "")) ||
        n.problemIds.some((id) => hop2.problems.has(state.problems.find((p) => p.id === id)?.title ?? "")) ||
        n.skillIds.some((id) => hop2.skills.has(state.skills.find((s) => s.id === id)?.name ?? ""));
      if (linked) hop3Notes.set(n.id, n.title);
    }
    return { hop1, hop2, hop3: [...hop3Notes.values()] };
  }, [tag, state]);

  const openNew = () => {
    setF({ title: "", content: "", tags: [], interestIds: [], problemIds: [], skillIds: [] });
    setEditTarget(null);
    setPreview(false);
    setOpen(true);
  };

  const openEdit = (n: Note) => {
    setF({
      title: n.title,
      content: n.content,
      tags: [...n.tags],
      interestIds: [...n.interestIds],
      problemIds: [...n.problemIds],
      skillIds: [...n.skillIds],
    });
    setEditTarget(n);
    setPreview(false);
    setOpen(true);
  };

  const save = () => {
    if (!f.title.trim()) return;
    const patch = {
      title: f.title.trim(),
      content: f.content,
      tags: f.tags,
      interestIds: f.interestIds,
      problemIds: f.problemIds,
      skillIds: f.skillIds,
    };
    if (editTarget) {
      actions.updateNote(editTarget.id, patch);
    } else {
      actions.addNote(patch);
      celebrate("message");
    }
    setOpen(false);
    setEditTarget(null);
  };

  const instanceFromTemplate = () => {
    actions.addNote({
      title: TEMPLATE_NOTE.title.replace("قوالب ", ""),
      content: TEMPLATE_NOTE.content,
      tags: ["نشر"],
      interestIds: [],
      problemIds: [],
      skillIds: [],
    });
    celebrate("message");
  };

  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const toStudio = (note: Note) => {
    actions.addContent({
      title: note.title,
      format: "post",
      platform: "",
      status: "idea",
      body: note.content,
    });
    celebrate("message");
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={<LibraryBig className="size-6" />}
        title="المكتبة (Library)"
        subtitle="دفتر الملاحظات المرتبط بعقلك: كل ملاحظة هتربطها باهتمام أو مشكلة أو مهارة — فتبقى معرفتك قابلة للرجوع وتتحول لمحتوى في ثواني."
        actions={
          <GradientButton onClick={openNew} className="gap-1.5">
            <Plus className="size-4" />
            ملاحظة جديدة
          </GradientButton>
        }
      />

      <div className="rounded-2xl bg-gradient-to-l from-fuchsia-600/15 via-violet-600/15 to-cyan-500/10 p-4 ring-1 ring-white/5">
        <div className="mb-1 flex items-center justify-between gap-2">
          <div className="text-sm font-black">قالب: الـ Generalized Specialist</div>
          <div className="flex gap-1.5">
            <Button size="sm" variant="ghost" className="gap-1" onClick={() => downloadFile("template-specialist.md", TEMPLATE_NOTE.content)}>
              <Download className="size-3.5" />
              تصدير
            </Button>
            <Button size="sm" variant="outline" className="gap-1" onClick={instanceFromTemplate}>
              <Copy className="size-3.5" />
              أنشئ نسخة
            </Button>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-zinc-400">
          القالب الرسمي اللي بنيّي المنشورات بتاعته: مثال بخلفية غنية → قلب مفاجئ للمعنى → افتتاحية توضح
          المنظور الجديد. اعمل منه نسخة واكتب على مزاجك.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {allTags.map((t) => (
            <Button key={t} size="sm" variant={tag === t ? "default" : "outline"} onClick={() => { setTag(tag === t ? "" : t); setNetView(false); }} className="gap-1">
              <TagIcon className="size-3" />
              {t}
            </Button>
          ))}
          {allTags.length === 0 && <span className="text-xs text-zinc-600">حط تاجات على ملاحظاتك عشان تنضّم المكتبة</span>}
          <Button
            size="sm"
            variant="ghost"
            disabled={!tag}
            onClick={() => setNetView((v) => !v)}
            className={cn("gap-1", netView && "text-violet-300")}
          >
            <Network className="size-3" />
            شبكة التاج
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-white/10 p-0.5">
            <button type="button" onClick={() => setView("grid")} aria-label="عرض شبكة" className={cn("grid size-7 place-items-center rounded-md", view === "grid" ? "bg-white/10 text-white" : "text-zinc-500")}>
              <LayoutGrid className="size-3.5" />
            </button>
            <button type="button" onClick={() => setView("list")} aria-label="عرض قائمة" className={cn("grid size-7 place-items-center rounded-md", view === "list" ? "bg-white/10 text-white" : "text-zinc-500")}>
              <Rows3 className="size-3.5" />
            </button>
          </div>
          <Input placeholder="دوّر في الملاحظات..." value={query} onChange={(e) => setQuery(e.target.value)} className="max-w-56" />
        </div>
      </div>

      {netView && network && (
        <GlassCard className="border-violet-400/25">
          <div className="mb-3 flex items-center gap-2">
            <Network className="size-4 text-violet-300" />
            <span className="text-sm font-black">شبكة التاج «{tag}» — لحد ٣ وصلات</span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3" dir="rtl">
            <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <div className="mb-2 text-[0.6rem] font-black text-violet-300">وصلات ١ · ملاحظات بهذا التاج ({network.hop1.length})</div>
              <div className="flex flex-col gap-1">
                {network.hop1.slice(0, 6).map((n) => (
                  <span key={n.id} className="text-xs text-zinc-300">• {n.title}</span>
                ))}
                {network.hop1.length === 0 && <span className="text-[0.62rem] text-zinc-600">مفيش ملاحظات.</span>}
              </div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <div className="mb-2 text-[0.6rem] font-black text-fuchsia-300">وصلات ٢ · ما اللي هذه الملاحظات مربوطة بيه؟</div>
              <div className="flex flex-col gap-1 text-xs">
                {[...network.hop2.tags].slice(0, 4).map((t) => <span key={t} className="text-zinc-300"># {t}</span>)}
                {[...network.hop2.interests].slice(0, 3).map((t) => <span key={t} className="text-violet-300">اهتمام · {t}</span>)}
                {[...network.hop2.problems].slice(0, 3).map((t) => <span key={t} className="text-emerald-300">مشكلة · {t}</span>)}
                {[...network.hop2.skills].slice(0, 3).map((t) => <span key={t} className="text-cyan-300">مهارة · {t}</span>)}
              </div>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <div className="mb-2 text-[0.6rem] font-black text-amber-300">وصلات ٣ · ملاحظات تانية بتلمس نفس العناصر ({network.hop3.length})</div>
              <div className="flex flex-col gap-1 text-xs">
                {network.hop3.slice(0, 6).map((t) => <span key={t} className="text-zinc-300">◈ {t}</span>)}
                {network.hop3.length === 0 && <span className="text-[0.62rem] text-zinc-600">العزل يقدر يبقى مصدرك اللي مفيش حد شافه.</span>}
              </div>
            </div>
          </div>
        </GlassCard>
      )}

      {state.notes.length === 0 ? (
        <EmptyState
          icon={<LibraryBig className="size-7" />}
          title="المعرفة بتتراكم على قد ما بتتربط"
          description="مثال: اكتب فكرة «أعيد صياغة تجربة معماري مهتم بالبصريات» واربطها باهتمام «التصميم» ومهارة «التوصيل». دي بذرة محتوى."
          action={
            <GradientButton onClick={openNew} className="gap-1.5">
              <Plus className="size-4" />
              أول ملاحظة
            </GradientButton>
          }
        />
      ) : notes.length === 0 ? (
        <EmptyState icon={<Search className="size-6" />} title="مفيش نتايج" description="جرّب تاج تاني أو كلمة مختلفة." />
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {notes.map((note) => {
            const interestHits = state.interests.filter((i) => note.interestIds.includes(i.id));
            const problemHits = state.problems.filter((p) => note.problemIds.includes(p.id));
            const skillHits = state.skills.filter((s) => note.skillIds.includes(s.id));
            return (
              <motion.div key={note.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <GlassCard hover className={cn("flex h-full flex-col gap-3 p-4", note.pinned && "border-amber-400/30")}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-violet-500/15 text-violet-300">
                        <FileText className="size-4" />
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5 font-bold leading-tight">
                          {note.title}
                          {note.pinned && <Star className="size-3 fill-amber-400 text-amber-400" />}
                        </div>
                        <div className="font-feature-latin text-[0.6rem] text-zinc-600">{fmtDate(note.updatedAt)}</div>
                      </div>
                    </div>
                    <div className="flex gap-0.5">
                      <button onClick={() => actions.updateNote(note.id, { pinned: !note.pinned })} aria-label="تثبيت" className={cn("transition", note.pinned ? "text-amber-300" : "text-zinc-600 hover:text-amber-300")}>
                        <Star className="size-3.5" />
                      </button>
                      <button onClick={() => openEdit(note)} aria-label="تعديل" className="text-zinc-600 hover:text-violet-300">
                        <Pencil className="size-3.5" />
                      </button>
                      <button onClick={() => setDeleteTarget(note)} aria-label="حذف" className="text-zinc-600 hover:text-rose-400">
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="line-clamp-3 flex-1 whitespace-pre-wrap text-xs leading-relaxed text-zinc-400">
                    {note.content || "بلا محتوى بعد"}
                  </p>

                  {note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {note.tags.map((t) => (
                        <Badge key={t} variant="outline" className="bg-white/[0.02] text-[0.6rem]">
                          #{t}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {(interestHits.length > 0 || problemHits.length > 0 || skillHits.length > 0) && (
                    <div className="flex flex-wrap items-center gap-1 border-t border-white/5 pt-2 text-[0.62rem]">
                      <Link2 className="size-3 text-zinc-600" />
                      {interestHits.slice(0, 2).map((i) => (
                        <span key={i.id} className="text-violet-300">اهتمام: {i.name}</span>
                      ))}
                      {problemHits.slice(0, 2).map((p) => (
                        <span key={p.id} className="text-emerald-300">مشكلة: {p.title}</span>
                      ))}
                      {skillHits.slice(0, 2).map((s) => (
                        <span key={s.id} className="text-cyan-300">مهارة: {s.name}</span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 border-t border-white/5 pt-2">
                    <Button size="sm" variant="ghost" className="gap-1 text-[0.65rem]" onClick={() => toStudio(note)}>
                      <Clapperboard className="size-3" />
                      للاستوديو
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="gap-1 text-[0.65rem]"
                      onClick={() => downloadFile(`note-${note.title}.md`, noteToMarkdown(note))}
                    >
                      <Download className="size-3" />
                      تصدير
                    </Button>
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <GlassCard className="p-0">
          {notes.map((note) => (
            <div key={note.id} className="flex items-center gap-3 border-b border-white/5 px-4 py-3 last:border-0">
              <button onClick={() => actions.updateNote(note.id, { pinned: !note.pinned })} aria-label="تثبيت" className={cn("transition", note.pinned ? "text-amber-300" : "text-zinc-600 hover:text-amber-300")}>
                <Star className="size-3.5" />
              </button>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{note.title}</div>
                <div className="flex items-center gap-1.5 text-[0.6rem] text-zinc-600">
                  <span className="font-feature-latin">{fmtDate(note.updatedAt)}</span>
                  {note.tags.map((t) => (
                    <Badge key={t} variant="outline" className="text-[0.55rem]">#{t}</Badge>
                  ))}
                </div>
              </div>
              <Button size="icon-sm" variant="ghost" aria-label="للستوديو" onClick={() => toStudio(note)}>
                <Clapperboard className="size-3.5" />
              </Button>
              <Button size="icon-sm" variant="ghost" aria-label="تصدير" onClick={() => downloadFile(`note-${note.title}.md`, noteToMarkdown(note))}>
                <Download className="size-3.5" />
              </Button>
              <Button size="icon-sm" variant="ghost" aria-label="تعديل" onClick={() => openEdit(note)}>
                <Pencil className="size-3.5" />
              </Button>
              <Button size="icon-sm" variant="ghost" aria-label="حذف" onClick={() => setDeleteTarget(note)} className="text-zinc-500 hover:text-rose-400">
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          ))}
        </GlassCard>
      )}

      <Dialog open={open} onOpenChange={(o) => !o && setOpen(false)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">{editTarget ? "تعديل الملاحظة" : "ملاحظة جديدة"}</DialogTitle>
            <DialogDescription>
              اربطها بحاجات حقيقية — الاهتمام، المشكلة، المهارة — عشان تفضل في نص المخ، مش في الطواقي.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div>
              <Label className="text-xs text-zinc-500">العنوان</Label>
              <Input autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="مثلاً: فكرة بوست عن قيمة الموهبة المتعددة" />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <Label className="text-xs text-zinc-500">المحتوى (ماركداون)</Label>
                <div className="flex rounded-lg border border-white/10 p-0.5">
                  <button type="button" onClick={() => setPreview(false)} className={cn("rounded-md px-2 py-0.5 text-[0.62rem] font-bold", !preview ? "bg-white/10 text-white" : "text-zinc-500")}>
                    تحرير
                  </button>
                  <button type="button" onClick={() => setPreview(true)} className={cn("rounded-md px-2 py-0.5 text-[0.62rem] font-bold", preview ? "bg-white/10 text-white" : "text-zinc-500")}>
                    <Eye className="inline size-3" /> معاينة
                  </button>
                </div>
              </div>
              {preview ? (
                <div dir="rtl" className="min-h-32 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-sm text-zinc-300" dangerouslySetInnerHTML={{ __html: mdToHtml(f.content) }} />
              ) : (
                <Textarea rows={6} value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} placeholder="اكتب ملاحظتك — تقدر تستخدم **غامق** وحدود وقوائم" />
              )}
            </div>
            <div>
              <Label className="text-xs text-zinc-500">تاجات</Label>
              <TagInput value={f.tags} onChange={(tags) => setF({ ...f, tags })} placeholder="أضف تاج ثم Enter" suggestions={allTags} />
            </div>

            <LinkPicker
              label="اهتمامات"
              items={state.interests.map((i) => ({ id: i.id, label: i.name }))}
              picked={f.interestIds}
              color="violet"
              onToggle={(id) => setF({ ...f, interestIds: toggle(f.interestIds, id) })}
            />
            <LinkPicker
              label="مشاكل"
              items={state.problems.map((p) => ({ id: p.id, label: p.title }))}
              picked={f.problemIds}
              color="emerald"
              onToggle={(id) => setF({ ...f, problemIds: toggle(f.problemIds, id) })}
            />
            <LinkPicker
              label="مهارات"
              items={state.skills.map((s) => ({ id: s.id, label: s.name }))}
              picked={f.skillIds}
              color="cyan"
              onToggle={(id) => setF({ ...f, skillIds: toggle(f.skillIds, id) })}
            />
          </div>
          <DialogFooter>
            <GradientButton onClick={save} disabled={!f.title.trim()} className="gap-1.5">
              <Plus className="size-4" />
              حفظ
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="احذف الملاحظة؟"
        description={deleteTarget ? `«${deleteTarget.title}» هتتمسح من المكتبة نهائيًا.` : ""}
        confirmLabel="احذف"
        tone="destructive"
        onConfirm={() => deleteTarget && actions.deleteNote(deleteTarget.id)}
      />
    </div>
  );
}

function LinkPicker({
  label,
  items,
  picked,
  color,
  onToggle,
}: {
  label: string;
  items: { id: string; label: string }[];
  picked: string[];
  color: "violet" | "emerald" | "cyan";
  onToggle: (id: string) => void;
}) {
  const colorCls = {
    violet: "bg-violet-500/10 text-violet-200 border-violet-400/30",
    emerald: "bg-emerald-500/10 text-emerald-200 border-emerald-400/30",
    cyan: "bg-cyan-500/10 text-cyan-200 border-cyan-400/30",
  }[color];
  return (
    <div>
      <Label className="text-xs text-zinc-500">{label}</Label>
      {items.length === 0 ? (
        <p className="text-[0.65rem] text-zinc-600">لسه مفيش عناصر تربطها.</p>
      ) : (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {items.map((it) => {
            const on = picked.includes(it.id);
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => onToggle(it.id)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[0.65rem] font-bold transition",
                  on ? cn("border-transparent", colorCls) : "border-white/10 text-zinc-500 hover:text-zinc-300"
                )}
              >
                {it.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
