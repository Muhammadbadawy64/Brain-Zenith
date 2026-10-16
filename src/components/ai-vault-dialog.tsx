"use client";

import { useMemo, useState } from "react";
import {
  BrainCircuit,
  Search,
  Sparkles,
  Trash2,
  Plus,
  ArrowUpRight,
  Filter,
  Check,
  FolderOpen,
} from "lucide-react";
import { useBrain } from "@/components/store";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { celebrate, fmtDate } from "@/components/ui-extras";
import { cn } from "@/lib/utils";
import { AiVaultItem } from "@/lib/types";

interface AiVaultDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultKind?: "all" | "idea" | "problem" | "intersection";
}

export function AiVaultDialog({
  open,
  onOpenChange,
  defaultKind = "all",
}: AiVaultDialogProps) {
  const { state, actions } = useBrain();
  const [filterKind, setFilterKind] = useState<"all" | "idea" | "problem" | "intersection">(defaultKind);
  const [search, setSearch] = useState("");
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  const vaultItems = state.aiVault || [];

  const filteredItems = useMemo(() => {
    return vaultItems.filter((item) => {
      const matchKind = filterKind === "all" || item.kind === filterKind;
      const matchSearch =
        !search.trim() ||
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(search.toLowerCase()));
      return matchKind && matchSearch;
    });
  }, [vaultItems, filterKind, search]);

  const countByKind = useMemo(() => {
    const counts = { all: vaultItems.length, idea: 0, problem: 0, intersection: 0 };
    for (const item of vaultItems) {
      if (item.kind in counts) {
        counts[item.kind as "idea" | "problem" | "intersection"]++;
      }
    }
    return counts;
  }, [vaultItems]);

  const handleTransferToProblems = (item: AiVaultItem) => {
    actions.addProblem({
      title: item.title,
      personalStory: item.description || "",
      area: "عام",
      priority: "high",
    });
    setAddedIds((prev) => new Set(prev).add(item.id));
    celebrate("solve");
  };

  const handleTransferToStudio = (item: AiVaultItem) => {
    actions.addContent({
      title: item.title,
      format: "post",
      platform: "Brain AI",
      status: "idea",
      body: item.description || "",
    });
    setAddedIds((prev) => new Set(prev).add(item.id));
    celebrate("message");
  };

  const handleTransferIntersection = (item: AiVaultItem) => {
    actions.promoteAiIntersection(item.title, item.description || "");
    setAddedIds((prev) => new Set(prev).add(item.id));
    celebrate("message");
  };

  const handleDelete = (id: string) => {
    actions.deleteAiVaultItem(id);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col p-0 border border-white/10 bg-[#0d0d12] shadow-2xl">
        <DialogHeader className="p-5 border-b border-white/5 pb-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-fuchsia-500/15 text-fuchsia-400">
                <FolderOpen className="size-5" />
              </span>
              <div>
                <DialogTitle className="text-base font-black text-white">
                  سجل توليدات الذكاء الاصطناعي 🗄️ (AI Vault)
                </DialogTitle>
                <DialogDescription className="text-xs text-zinc-400">
                  جميع الأفكار والمشاكل والتقاطعات التي ولدها الذكاء الاصطناعي سابقاً محفوظة هنا لحمايتها من الضياع.
                </DialogDescription>
              </div>
            </div>

            {vaultItems.length > 0 && (
              <Badge variant="outline" className="border-white/10 bg-white/[0.03] text-zinc-300 font-mono text-xs">
                {vaultItems.length} عنصر
              </Badge>
            )}
          </div>

          {/* Search & Kind Filter Controls */}
          <div className="mt-3 flex flex-col gap-2.5">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-3.5 text-zinc-500" />
              <Input
                placeholder="بحث في السجل..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-8 pr-9 text-xs border-white/10 bg-white/[0.03]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
              <button
                type="button"
                onClick={() => setFilterKind("all")}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-bold transition",
                  filterKind === "all"
                    ? "bg-white/15 text-white"
                    : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                )}
              >
                الكل ({countByKind.all})
              </button>

              <button
                type="button"
                onClick={() => setFilterKind("idea")}
                className={cn(
                  "flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition",
                  filterKind === "idea"
                    ? "bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30"
                    : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                )}
              >
                <span>أفكار محتوى</span>
                <span className="text-[0.65rem] tabular-nums">({countByKind.idea})</span>
              </button>

              <button
                type="button"
                onClick={() => setFilterKind("problem")}
                className={cn(
                  "flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition",
                  filterKind === "problem"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                )}
              >
                <span>مشاكل مقترحة</span>
                <span className="text-[0.65rem] tabular-nums">({countByKind.problem})</span>
              </button>

              <button
                type="button"
                onClick={() => setFilterKind("intersection")}
                className={cn(
                  "flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition",
                  filterKind === "intersection"
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                    : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                )}
              >
                <span>تقاطعات شغف</span>
                <span className="text-[0.65rem] tabular-nums">({countByKind.intersection})</span>
              </button>
            </div>
          </div>
        </DialogHeader>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 thin-scrollbar">
          {filteredItems.length === 0 ? (
            <div className="text-center py-12 text-xs text-zinc-500 flex flex-col items-center gap-2">
              <BrainCircuit className="size-8 text-zinc-600 opacity-60" />
              <span>
                {vaultItems.length === 0
                  ? "لا توجد عناصر محفوظة في السجل بعد. أي أفكار أو مشاكل تولدها بالذكاء ستظهر هنا تلقائياً."
                  : "لا توجد نتائج مطابقة لبحثك في هذا القسم."}
              </span>
            </div>
          ) : (
            filteredItems.map((item) => {
              const isAdded = addedIds.has(item.id);

              return (
                <div
                  key={item.id}
                  className="group rounded-xl border border-white/5 bg-white/[0.02] p-4 transition hover:border-white/10 hover:bg-white/[0.04] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {item.kind === "problem" && (
                        <Badge className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[0.65rem]">
                          مشكلة 🧩
                        </Badge>
                      )}
                      {item.kind === "idea" && (
                        <Badge className="bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30 text-[0.65rem]">
                          فكرة محتوى 💡
                        </Badge>
                      )}
                      {item.kind === "intersection" && (
                        <Badge className="bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[0.65rem]">
                          تقاطع شغف 🌐
                        </Badge>
                      )}
                      {item.source && (
                        <span className="text-[0.65rem] text-zinc-500">من {item.source}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[0.65rem] text-zinc-500 font-mono">
                        {fmtDate(item.createdAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="text-zinc-600 hover:text-rose-400 transition"
                        title="حذف من السجل"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-white">{item.title}</h4>
                    {item.description && (
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                        {item.description}
                      </p>
                    )}
                  </div>

                  {/* Transfer Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/5">
                    {item.kind === "problem" && (
                      <Button
                        size="sm"
                        disabled={isAdded}
                        onClick={() => handleTransferToProblems(item)}
                        className="h-7 text-xs font-bold gap-1 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/30"
                      >
                        {isAdded ? <Check className="size-3" /> : <Plus className="size-3" />}
                        <span>{isAdded ? "تم النقل لبنك المشاكل" : "نقل لبنك المشاكل"}</span>
                      </Button>
                    )}

                    {item.kind === "idea" && (
                      <Button
                        size="sm"
                        disabled={isAdded}
                        onClick={() => handleTransferToStudio(item)}
                        className="h-7 text-xs font-bold gap-1 bg-fuchsia-500/15 text-fuchsia-300 hover:bg-fuchsia-500/25 border border-fuchsia-500/30"
                      >
                        {isAdded ? <Check className="size-3" /> : <Plus className="size-3" />}
                        <span>{isAdded ? "تمت الإضافة للاستوديو" : "إضافة لأفكار الاستوديو"}</span>
                      </Button>
                    )}

                    {item.kind === "intersection" && (
                      <Button
                        size="sm"
                        disabled={isAdded}
                        onClick={() => handleTransferIntersection(item)}
                        className="h-7 text-xs font-bold gap-1 bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25 border border-cyan-500/30"
                      >
                        {isAdded ? <Check className="size-3" /> : <ArrowUpRight className="size-3" />}
                        <span>{isAdded ? "تم التحويل لتخصص" : "تحويل لتخصص ورسالة"}</span>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
