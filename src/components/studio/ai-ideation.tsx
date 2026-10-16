import { useState } from "react";
import { BrainCircuit, Loader2, Sparkles, Plus, AlertCircle, FolderOpen } from "lucide-react";
import { useBrain } from "@/components/store";
import { GlassCard, GradientButton, celebrate } from "@/components/ui-extras";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AiVaultDialog } from "@/components/ai-vault-dialog";
import { cn } from "@/lib/utils";

export function AiIdeationPanel() {
  const { state, actions } = useBrain();
  const [customIdea, setCustomIdea] = useState("");
  const [aiIdeas, setAiIdeas] = useState<any[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState("");
  const [vaultOpen, setVaultOpen] = useState(false);

  const vaultIdeasCount = (state.aiVault || []).filter((i) => i.kind === "idea").length;

  const generateIdeas = async () => {
    setIsGenerating(true);
    setAiError("");
    setAiIdeas([]);
    try {
      const res = await fetch("/api/ai/ideate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state, customIdea }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حصل مشكلة في توليد الأفكار");
      const gen = data.ideas || [];
      setAiIdeas(gen);
      if (gen.length > 0) {
        actions.addStudioIdeas(
          gen.map((idea: { title: string; hint?: string }) => ({
            title: idea.title,
            description: idea.hint,
          }))
        );
        actions.addAiVaultItems(
          gen.map((idea: { title: string; hint?: string }) => ({
            title: idea.title,
            description: idea.hint,
            kind: "idea",
            source: "عصف استوديو الأفكار",
          }))
        );
      }
    } catch (err: any) {
      setAiError(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const addIdeaToBoard = (idea: any) => {
    actions.addContent({
      title: idea.title,
      format: idea.format || "post",
      platform: "Brain AI",
      status: "idea",
      body: idea.hint || "",
    });
    celebrate("message");
    // Remove from list
    setAiIdeas((prev) => prev.filter((i) => i.title !== idea.title));
  };

  return (
    <GlassCard className="flex flex-col gap-4 border-fuchsia-400/20 bg-fuchsia-500/[0.03]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-sm font-black text-fuchsia-300">
            <BrainCircuit className="size-5" />
            مصنع الأفكار (عصف ذهني بالذكاء الاصطناعي)
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
            هنقرأ رسالتك الجوهرية، قيمك، والتقاطعات، وهنولد أفكار محتوى تدعمك بجد، مش مجرد حشو!
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() => setVaultOpen(true)}
          className="gap-1.5 border-fuchsia-500/30 bg-fuchsia-500/10 text-xs font-bold text-fuchsia-300 hover:bg-fuchsia-500/20"
        >
          <FolderOpen className="size-3.5" />
          <span>سجل التوليدات السابقة</span>
          {vaultIdeasCount > 0 && (
            <span className="rounded-full bg-fuchsia-500/20 px-1.5 py-0.2 text-[0.65rem] tabular-nums">
              {vaultIdeasCount}
            </span>
          )}
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-white/5 bg-black/20 p-4">
        <Input
          placeholder="فكرة جاتلك في السريع وعايزه يطورها ليك ويربطها برسالتك؟ (اختياري)"
          value={customIdea}
          onChange={(e) => setCustomIdea(e.target.value)}
          className="border-white/10 bg-white/[0.02]"
        />
        <GradientButton onClick={generateIdeas} disabled={isGenerating} className="gap-1.5 w-full">
          {isGenerating ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {isGenerating ? "بفكر وبقشر الأفكار..." : "ولّد ٥ أفكار محتوى من رسالتي"}
        </GradientButton>

        {aiError && (
          <div className="mt-2 flex items-center gap-2 rounded-lg bg-rose-500/10 p-3 text-xs font-bold text-rose-300">
            <AlertCircle className="size-4" />
            <span className="flex-1 leading-relaxed">
              {aiError.includes("API Key") 
                ? "أضف مفتاح OpenAI أو Gemini في إعدادات الخادم (env) لتفعيل العصف الذهني."
                : aiError}
            </span>
          </div>
        )}

        {aiIdeas.length > 0 && (
          <div className="mt-4 flex flex-col gap-3">
            <div className="text-xs font-bold text-zinc-400">الأفكار المقترحة:</div>
            {aiIdeas.map((idea, i) => (
              <div
                key={i}
                className="group flex flex-col gap-2 rounded-xl border border-fuchsia-400/15 bg-fuchsia-500/[0.05] p-3 transition hover:border-fuchsia-400/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-fuchsia-100">{idea.title}</div>
                    <div className="mt-1 text-[0.65rem] leading-relaxed text-zinc-400">
                      {idea.hint}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    className="shrink-0 gap-1 bg-fuchsia-500/20 text-fuchsia-200 hover:bg-fuchsia-500/30"
                    onClick={() => addIdeaToBoard(idea)}
                  >
                    <Plus className="size-3.5" />
                    أضف
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AiVaultDialog
        open={vaultOpen}
        onOpenChange={setVaultOpen}
        defaultKind="idea"
      />
    </GlassCard>
  );
}
