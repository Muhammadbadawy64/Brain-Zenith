import { useState } from "react";
import { BrainCircuit, Loader2, Sparkles, ArrowUpRight, AlertCircle, FolderOpen } from "lucide-react";
import { useBrain } from "@/components/store";
import { GlassCard, GradientButton, celebrate } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { AiVaultDialog } from "@/components/ai-vault-dialog";

export function AiIntersectionPanel() {
  const { state, actions } = useBrain();
  const [aiIntersections, setAiIntersections] = useState<any[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState("");
  const [vaultOpen, setVaultOpen] = useState(false);

  const vaultIntersectionsCount = (state.aiVault || []).filter(
    (i) => i.kind === "intersection"
  ).length;

  const generateIntersections = async () => {
    setIsGenerating(true);
    setAiError("");
    setAiIntersections([]);
    try {
      const res = await fetch("/api/ai/intersection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حصل مشكلة في توليد التقاطعات");
      const list = data.intersections || [];
      setAiIntersections(list);
      if (list.length > 0) {
        actions.addAiVaultItems(
          list.map((inter: any) => ({
            title: inter.title,
            description: inter.explanation,
            kind: "intersection",
            source: "مكتشف التقاطعات",
            tags: inter.relatedInterests,
          }))
        );
      }
    } catch (err: any) {
      setAiError(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <GlassCard className="flex flex-col gap-4 border-cyan-400/20 bg-cyan-500/[0.03]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-sm font-black text-cyan-300">
            <BrainCircuit className="size-5" />
            مكتشف التقاطعات الذكي (AI Intersection Finder)
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
            بدل ما تدور على الرابط بين اهتماماتك المشتتة، الذكاء الاصطناعي هيقترح عليك مسارات تميز فريدة تجمعهم.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() => setVaultOpen(true)}
          className="gap-1.5 border-cyan-500/30 bg-cyan-500/10 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20"
        >
          <FolderOpen className="size-3.5" />
          <span>سجل التقاطعات</span>
          {vaultIntersectionsCount > 0 && (
            <span className="rounded-full bg-cyan-500/20 px-1.5 py-0.2 text-[0.65rem] tabular-nums">
              {vaultIntersectionsCount}
            </span>
          )}
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-white/5 bg-black/20 p-4">
        <GradientButton onClick={generateIntersections} disabled={isGenerating || state.interests.length < 2} className="gap-1.5 w-full">
          {isGenerating ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {isGenerating ? "بحلل اهتماماتك..." : state.interests.length < 2 ? "أضف اهتمامين على الأقل لتفعيل الذكاء" : "اكتشف تقاطعاتي"}
        </GradientButton>

        {aiError && (
          <div className="mt-2 flex items-center gap-2 rounded-lg bg-rose-500/10 p-3 text-xs font-bold text-rose-300">
            <AlertCircle className="size-4" />
            <span className="flex-1 leading-relaxed">
              {aiError.includes("API Key") 
                ? "أضف مفتاح OpenAI أو Gemini في إعدادات الخادم (env) لتفعيل الاكتشاف."
                : aiError}
            </span>
          </div>
        )}

        {aiIntersections.length > 0 && (
          <div className="mt-4 flex flex-col gap-3">
            <div className="text-xs font-bold text-zinc-400">التقاطعات المقترحة:</div>
            {aiIntersections.map((intersection, i) => (
              <div
                key={i}
                className="group flex flex-col gap-2 rounded-xl border border-cyan-400/15 bg-cyan-500/[0.05] p-3 transition hover:border-cyan-400/30"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-cyan-100">{intersection.title}</div>
                  <div className="mt-1 text-[0.65rem] leading-relaxed text-zinc-400">
                    {intersection.explanation}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {intersection.relatedInterests?.map((ri: string, idx: number) => (
                      <span key={idx} className="rounded-lg bg-cyan-500/10 px-2 py-1 text-[0.6rem] font-bold text-cyan-300">
                        {ri}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3">
                    <Button
                      size="sm"
                      className="gap-1 bg-brain-gradient text-white font-bold hover:opacity-90"
                      onClick={() => {
                        actions.promoteAiIntersection(intersection.title, intersection.explanation);
                        celebrate("message");
                      }}
                    >
                      <ArrowUpRight className="size-4 rtl:-scale-x-100" />
                      حوّلها لتخصص وابدأ رسالة
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AiVaultDialog
        open={vaultOpen}
        onOpenChange={setVaultOpen}
        defaultKind="intersection"
      />
    </GlassCard>
  );
}
