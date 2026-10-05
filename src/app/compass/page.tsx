"use client";

import { useState } from "react";
import {
  Compass,
  Check,
  ArrowRight,
  ArrowLeft,
  History,
  Plus,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Trash2,
} from "lucide-react";
import { useBrain } from "@/components/store";
import { PageHeader, GlassCard, GradientButton, SectionLabel, celebrate, fmtDate } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const QUESTIONS = [
  { id: "q1", q: 'أنت عايز إيه "why" في المرحلة اللي أنت فيها دلوقتي؟' },
  { id: "q2", q: "هو أنت بتهرب من إيه؟ (What are you avoiding?)" },
  { id: "q3", q: "إيه اللي مخلي الخطوة الجاية صعبة؟ لما أقول يلا وبرجع لورا! (الحل: الغي أي أوبشن عامل لك قلق)", hint: "كتر الخيارات اللي قدامي مخلياني مشلول ومخلياني واقف؟" },
  { id: "q4", q: "إيه اللي مأثر عليك في بيئتك ومحتاج تغيره عشان تكون أسهل؟" },
  { id: "q5", q: "إيه مصدر التهديد اللي بتحسه لما بتفكر تاخد خطوة حالياً؟" },
  { id: "q6", q: "إيه العائد اللي بيعود عليك من وجودك في مكانك؟" },
  { id: "q7", q: "إيه الحاجة اللي مش عايز أتخلى عنها في وضعي الحالي؟" },
  { id: "q8", q: "نفسك في المستقبل المفروض تتصرف إزاي في الموقف ده؟" },
  { id: "q9", q: "إيه أصغر خطوة ممكن آخدها النهاردة؟" },
];

export default function CompassPage() {
  const { state, actions } = useBrain();
  
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0); // 0 = intro, 1-9 = questions, 10 = summary/history
  const [isSummarizing, setIsSummarizing] = useState(false);
  const activeQ = step >= 1 && step <= 9 ? QUESTIONS[step - 1] : null;

  const startSession = () => {
    setAnswers({});
    setStep(1);
  };

  const nextStep = async () => {
    if (step < 9) {
      setStep(step + 1);
      return;
    }

    setIsSummarizing(true);
    try {
      const res = await fetch("/api/ai/compass-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل في استخلاص الرؤى");

      actions.saveClaritySession(answers, {
        actionItems: data.actionItems || [],
        keyInsights: data.keyInsights || [],
      });
      celebrate("streak");
      setStep(10);
    } catch (err) {
      console.error(err);
      alert("⚠️ عذراً، حدث خطأ أثناء استخلاص المهام بالذكاء الاصطناعي: " + ((err instanceof Error ? err.message : String(err))));
      actions.saveClaritySession(answers);
      celebrate("streak");
      setStep(10);
    } finally {
      setIsSummarizing(false);
    }
  };

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  if (step === 0) {
    return (
      <div className="flex flex-col gap-6 max-w-2xl mx-auto items-center text-center mt-10">
        <div className="p-4 rounded-full bg-indigo-500/10 border border-indigo-400/30 text-indigo-300">
          <Compass className="size-10" />
        </div>
        <h1 className="text-2xl font-black">أنا تُهت وعايز أرجع للمسار</h1>
        <p className="text-zinc-400 leading-relaxed text-sm">
          حاسس بتشتت؟ كترت الخيارات والمسارات قدامك لحد ما بقيت مش عارف تبدأ منين؟
          جاوب على الـ 9 أسئلة دي بصدق عشان ترتب أفكارك، وتقلل المشتتات، وتستعيد وضوح الرؤية.
        </p>
        <div className="flex gap-4 mt-4">
          <GradientButton onClick={startSession} className="px-8 text-base">
            أبدأ أسئلة التركيز
          </GradientButton>
          {(state.claritySessions || []).length > 0 && (
             <Button variant="outline" onClick={() => setStep(10)} className="gap-2 border-white/10 text-zinc-300">
               <History className="size-4" />
               سجل الجلسات السابقة
             </Button>
          )}
        </div>
      </div>
    );
  }

  if (step === 10) {
    return (
      <div className="flex flex-col gap-6 max-w-3xl mx-auto">
        <PageHeader
          icon={<Compass className="size-6" />}
          title="سجل استعادة المسار"
          subtitle="سجل إجاباتك السابقة وقت ما كنت حاسس بتشتت، اقرأها عشان تفتكر قراراتك ووعودك لنفسك."
          actions={
             <Button variant="outline" onClick={startSession} className="gap-2 border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/10">
               <Plus className="size-4" />
               جلسة جديدة
             </Button>
          }
        />
        
        {(state.claritySessions || []).length === 0 ? (
          <p className="text-center text-zinc-500 my-10">مفيش جلسات سابقة لسه.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {[...(state.claritySessions || [])].reverse().map((session) => (
              <GlassCard key={session.id} className="flex flex-col gap-4 border-indigo-500/20">
                <div className="flex justify-between items-center pb-2 border-b border-white/5">
                  <div className="text-xs font-bold text-indigo-300">
                    جلسة يوم {fmtDate(session.createdAt)}
                  </div>
                  <button 
                    onClick={() => actions.deleteClaritySession(session.id)}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    title="حذف الجلسة"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                {session.keyInsights && session.keyInsights.length > 0 && (
                  <div className="flex flex-col gap-2 rounded-xl bg-amber-500/10 border border-amber-500/20 p-4">
                    <div className="flex items-center gap-2 text-amber-300 font-bold text-sm mb-1">
                      <Sparkles className="size-4" />
                      استنتاجات رئيسية
                    </div>
                    <ul className="list-disc list-inside text-sm text-amber-100/90 flex flex-col gap-1.5 marker:text-amber-500/50">
                      {session.keyInsights.map((insight, idx) => (
                        <li key={idx} className="leading-relaxed">{insight}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {session.actionItems && session.actionItems.length > 0 && (
                  <div className="flex flex-col gap-3 py-2">
                    <div className="text-sm font-bold text-indigo-200">خطوات عملية:</div>
                    <div className="flex flex-col gap-2">
                      {session.actionItems.map(item => (
                        <label key={item.id} className="flex items-start gap-3 cursor-pointer group">
                          <input
                            type="checkbox"
                            checked={item.done}
                            onChange={() => actions.toggleCompassActionItem(session.id, item.id)}
                            className="mt-0.5 size-4 rounded-md border-white/20 bg-white/5 text-indigo-500 focus:ring-indigo-500/50 transition-colors"
                          />
                          <span className={cn("text-sm transition-colors", item.done ? "text-zinc-500 line-through" : "text-zinc-300 group-hover:text-zinc-100")}>
                            {item.text}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <details className="group mt-2 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between rounded-lg bg-white/5 px-4 py-2.5 text-sm font-bold text-zinc-300 transition hover:bg-white/10">
                    <span>عرض التفاصيل الكاملة</span>
                    <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="flex flex-col gap-4 mt-4 px-2">
                    {QUESTIONS.map((q) => {
                      if (!session.answers[q.id]) return null;
                      return (
                        <div key={q.id} className="flex flex-col gap-1.5">
                           <span className="text-xs font-bold text-zinc-400">{q.q}</span>
                           <span className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">{session.answers[q.id]}</span>
                        </div>
                      );
                    })}
                  </div>
                </details>
              </GlassCard>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full pt-10">
      <div className="flex items-center gap-2 mb-4">
        {QUESTIONS.map((q, i) => (
           <div key={q.id} className={`flex-1 h-1.5 rounded-full transition-colors ${i < step ? "bg-indigo-500" : "bg-white/5"}`} />
        ))}
      </div>
      
      <GlassCard className="flex flex-col gap-6 p-6 sm:p-8 border-indigo-500/30 shadow-lg shadow-indigo-500/5">
        {activeQ && (
          <>
            <div className="flex flex-col gap-2">
              <SectionLabel className="text-indigo-400 font-feature-latin text-sm">
                Question {step} of 9
              </SectionLabel>
              <h2 className="text-xl font-bold leading-relaxed">{activeQ.q}</h2>
              {activeQ.hint && <p className="text-xs text-amber-400/80">{activeQ.hint}</p>}
            </div>

            <textarea
              autoFocus
              value={answers[activeQ.id] || ""}
              onChange={(e) => setAnswers((prev) => ({ ...prev, [activeQ.id]: e.target.value }))}
              placeholder="اكتب إجابتك هنا بصدق..."
              className="w-full min-h-[150px] resize-none rounded-xl border border-white/10 bg-black/20 p-4 text-sm leading-relaxed text-zinc-200 placeholder:text-zinc-600 focus:border-indigo-500/50 focus:outline-none"
            />
          </>
        )}
        
        <div className="flex justify-between items-center pt-2">
          <Button variant="ghost" onClick={prevStep} disabled={step === 1} className="gap-2 text-zinc-400">
             <ArrowRight className="size-4" /> السابق
          </Button>
          
<GradientButton onClick={nextStep} disabled={!(activeQ && answers[activeQ.id]?.trim().length > 0) || isSummarizing} className="gap-2 min-w-[120px]">
              {step === 9 ? (
                isSummarizing ? (
                  <>
                    <Sparkles className="size-4 animate-pulse" />
                    استخلاص المهام والرؤى...
                  </>
                ) : (
                  <>
                    حفظ <Check className="size-4" />
                  </>
                )
              ) : (
                <>
                  التالي <ArrowLeft className="size-4" />
                </>
              )}
            </GradientButton>
        </div>
      </GlassCard>
    </div>
  );
}
