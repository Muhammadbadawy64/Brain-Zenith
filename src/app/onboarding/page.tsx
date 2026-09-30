"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { BrainCircuit, Sparkles, Flame, Puzzle, Wand2, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useBrain } from "@/components/store";
import { useAuth } from "@/components/auth-provider";
import { INTEREST_CATALOG } from "@/lib/db";
import { GradientButton, celebrate } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const STEPS = [
  { title: "مين أنت؟", en: "Identify", icon: Sparkles },
  { title: "اختر شغفك", en: "Passions", icon: Flame },
  { title: "أكبر مشكلة", en: "Problem", icon: Puzzle },
  { title: "ليش ده مهم؟", en: "Message", icon: Wand2 },
];

export default function Onboarding() {
  const router = useRouter();
  const { state, actions } = useBrain();
  const { user, updateProfile } = useAuth();

  const [step, setStep] = useState(0);
  const [name, setName] = useState(user?.name ?? "");
  const [gender, setGender] = useState<"male" | "female" | undefined>(user?.gender);
  const [birthdate, setBirthdate] = useState(user?.birthdate ?? "");
  const [selected, setSelected] = useState<string[]>([]);
  const [customInterest, setCustomInterest] = useState("");
  const [problemTitle, setProblemTitle] = useState("");
  const [problemArea, setProblemArea] = useState("عام");
  const [problemStory, setProblemStory] = useState("");
  const [why, setWhy] = useState("");

  useEffect(() => {
    if (user?.onboardingCompleted && state.onboarded) router.replace("/app");
  }, [user?.onboardingCompleted, state.onboarded, router]);

  const go = async () => {
    const ids = selected.map((name) => {
      const cat = INTEREST_CATALOG.find((c) => c.name === name);
      return actions.addInterest({
        name,
        category: cat?.category ?? "عام",
        color: cat?.color ?? "#8b5cf6",
        enthusiasm: 7,
      })!;
    });
    
    actions.completeOnboarding({
      name: name.trim() || "أنا",
      interestNames: selected,
      problemTitle: problemTitle.trim() || "التشتت والبدء في كذا حاجة من غير ما أكمل",
      problemArea: problemArea.trim() || "عام",
      problemStory,
      why: why.trim() || "أنا عايز أساعد حد زيّي يلاقي توازن بين شغفه الكتير",
    });
    const res = await updateProfile({ 
      name: name.trim() || user?.name || "أنا", 
      gender,
      birthdate,
      onboardingCompleted: true 
    });
    if (res.error) {
      alert("Error: " + res.error.message);
      return;
    }
    celebrate("solve");
    // Allow React state (user and brain) to settle before navigating
    setTimeout(() => {
      router.replace("/app");
    }, 100);
  };

  const canNext =
    step === 0
      ? name.trim().length >= 2 && !!gender && !!birthdate
      : step === 1
        ? selected.length >= 2
        : true;

  const next = () => {
    if (step < 3) setStep(step + 1);
    else go();
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-8">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 right-1/4 h-[420px] w-[420px] rounded-full bg-violet-600/25 blur-[130px] animate-blob" />
        <div className="absolute bottom-0 -left-24 h-[380px] w-[380px] rounded-full bg-fuchsia-600/20 blur-[130px] animate-blob" style={{ animationDelay: "-6s" }} />
      </div>

      <div className="w-full max-w-lg">
        <div className="mb-8 flex items-center justify-center gap-3">
          <div className="grid size-12 place-items-center rounded-2xl bg-brain-gradient text-white shadow-[0_10px_30px_-8px_rgba(217,70,239,0.8)]">
            <BrainCircuit className="size-6" />
          </div>
          <div>
            <div className="text-xl font-black">
              Brain <span className="text-brain-gradient">Zenith</span>
            </div>
            <div className="text-xs text-zinc-500">نظام تشغيل شغفك الشخصي</div>
          </div>
        </div>

        <div className="mb-6 flex items-center justify-between gap-2">
          {STEPS.map((s, i) => (
            <div key={i} className="flex flex-1 items-center gap-2">
              <div
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold transition",
                  i < step
                    ? "bg-brain-gradient text-white"
                    : i === step
                      ? "bg-violet-500/25 text-fuchsia-300 ring-1 ring-violet-400/40"
                      : "bg-white/5 text-zinc-600"
                )}
              >
                {i < step ? <Check className="size-4" /> : <s.icon className="size-4" />}
              </div>
              {i < STEPS.length - 1 && (
                <div className={cn("h-px flex-1 transition", i < step ? "bg-violet-400/50" : "bg-white/10")} />
              )}
            </div>
          ))}
        </div>

        <div className="glass-strong relative overflow-hidden rounded-3xl p-6 shadow-2xl sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
            >
              {step === 0 && (
                <div className="flex flex-col gap-5">
                  <div className="text-3xl">👋</div>
                  
                  <div>
                    <Label htmlFor="name" className="text-sm font-bold">إيه اسمك؟</Label>
                    <Input
                      id="name"
                      autoFocus
                      placeholder="أكتب اسمك الأول"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1.5 h-11"
                    />
                  </div>

                  <div>
                    <Label className="text-sm font-bold">النوع</Label>
                    <div className="mt-1.5 flex gap-4">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          value="male"
                          checked={gender === "male"}
                          onChange={() => setGender("male")}
                          className="accent-fuchsia-400"
                        />
                        ذكر
                      </label>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          value="female"
                          checked={gender === "female"}
                          onChange={() => setGender("female")}
                          className="accent-fuchsia-400"
                        />
                        أنثى
                      </label>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="birthdate" className="text-sm font-bold">تاريخ الميلاد</Label>
                    <Input
                      id="birthdate"
                      type="date"
                      value={birthdate}
                      onChange={(e) => setBirthdate(e.target.value)}
                      className="mt-1.5 h-11 [color-scheme:dark]"
                    />
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="flex flex-col gap-4">
                  <div>
                    <div className="text-lg font-bold">اختار 2-4 اهتمامات</div>
                    <p className="mt-1 text-sm text-zinc-500">
                      اللي بتحس إنهم مسمّييينك. (ده جهازك اللي هيشغّل محرك الشغف)
                    </p>
                  </div>
                  
                  <div className="flex flex-wrap gap-2">
                    {/* Render standard catalog */}
                    {INTEREST_CATALOG.map((item) => {
                      const on = selected.includes(item.name);
                      return (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() =>
                            setSelected((prev) =>
                              on
                                ? prev.filter((x) => x !== item.name)
                                : prev.length >= 4
                                  ? prev
                                  : [...prev, item.name]
                            )
                          }
                          className={cn(
                            "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition",
                            on
                              ? "border-transparent bg-brain-gradient text-white shadow-[0_6px_20px_-8px_rgba(217,70,239,0.8)]"
                              : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-violet-400/40"
                          )}
                        >
                          <span className="size-2.5 rounded-full" style={{ background: item.color }} />
                          {item.name}
                        </button>
                      );
                    })}
                    {/* Render custom user-added items */}
                    {selected.filter(s => !INTEREST_CATALOG.some(c => c.name === s)).map(customName => (
                        <button
                          key={customName}
                          type="button"
                          onClick={() =>
                            setSelected((prev) => prev.filter((x) => x !== customName))
                          }
                          className="flex items-center gap-2 rounded-full border border-transparent px-4 py-2 text-sm font-bold transition bg-brain-gradient text-white shadow-[0_6px_20px_-8px_rgba(217,70,239,0.8)]"
                        >
                          <span className="size-2.5 rounded-full" style={{ background: "#8b5cf6" }} />
                          {customName}
                        </button>
                    ))}
                  </div>
                  
                  <div className="mt-4 flex items-center gap-2">
                    <Input
                      placeholder="مش لاقي شغفك؟ اكتبه هنا واضغط إنتر..."
                      value={customInterest}
                      onChange={(e) => setCustomInterest(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && customInterest.trim()) {
                          const val = customInterest.trim();
                          if (!selected.includes(val) && selected.length < 4) {
                            setSelected((prev) => [...prev, val]);
                          }
                          setCustomInterest("");
                        }
                      }}
                      className="bg-white/[0.03] border-white/10"
                    />
                    <Button 
                      variant="outline" 
                      className="shrink-0"
                      onClick={() => {
                        if (customInterest.trim()) {
                          const val = customInterest.trim();
                          if (!selected.includes(val) && selected.length < 4) {
                            setSelected((prev) => [...prev, val]);
                          }
                          setCustomInterest("");
                        }
                      }}
                    >إضافة</Button>
                  </div>

                  {selected.length === 4 && (
                    <div className="text-xs text-amber-300">خلصت الأربعة — تقدر تكمل 👌</div>
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="flex flex-col gap-4">
                  <div>
                    <div className="text-lg font-bold">أكبر مشكلة قدامك دلوقتي؟</div>
                    <p className="mt-1 text-sm text-zinc-500">
                      متقلقش من الرد... ده أول قالب رسالتك. متقولش &quot;عندي مشكلة&quot; — قل إيه بالتحديد؟
                    </p>
                  </div>
                  <div className="flex flex-col gap-3">
                    <Label htmlFor="ptitle" className="text-sm">
                      المشكلة (مثال: لو بتعاني من التشتت...)
                    </Label>
                    <Input
                      id="ptitle"
                      placeholder="مثلاً: بتشتت بين كذا شغف وبلاقيش نفسي"
                      value={problemTitle}
                      onChange={(e) => setProblemTitle(e.target.value)}
                    />
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <div className="flex-1">
                        <Label htmlFor="parea" className="text-sm">
                          التصنيف
                        </Label>
                        <Input
                          id="parea"
                          placeholder="مثلاً: الهوية المهنية"
                          value={problemArea}
                          onChange={(e) => setProblemArea(e.target.value)}
                        />
                      </div>
                    </div>
                    <Label htmlFor="pstory" className="text-sm">
                      ليه بتوجعك؟ (اختياري)
                    </Label>
                    <Textarea
                      id="pstory"
                      rows={3}
                      placeholder="إيه القصة اللي وراها؟"
                      value={problemStory}
                      onChange={(e) => setProblemStory(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="flex flex-col gap-4">
                  <div>
                    <div className="text-lg font-bold">ليه ده مهم أصلاً؟</div>
                    <p className="mt-1 text-sm text-zinc-500">
                      اكتب سطر واحد من القلب — ده هيبقى &quot;بذرة رسالتك&quot; اللي هتشيلها معاك.
                    </p>
                  </div>
                  <Textarea
                    autoFocus
                    rows={4}
                    placeholder="مثلاً: أنا عايز أُثبت إن الواحد ممكن يحب كذا حاجة وانجح فيهم كلهم من غير ما يضيّع نفسه"
                    value={why}
                    onChange={(e) => setWhy(e.target.value)}
                    className="text-base leading-relaxed"
                  />
                  <div className="rounded-xl bg-violet-500/10 p-3 text-xs leading-relaxed text-violet-200">
                    💡 ده هيترسم في لوحة &quot;الرسالة&quot; ويكون بداية الرسالة — وكل مشكلة تحلها بعد كده بتضيف
                    دليل على صدقها.
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              onClick={() => setStep(Math.max(0, step - 1))}
              disabled={step === 0}
              className="gap-1"
            >
              <ArrowRight className="size-4 rtl:-scale-x-100" />
              رجوع
            </Button>
            <GradientButton onClick={next} disabled={!canNext} className="gap-1 px-6">
              {step === 3 ? "ابدأ الرحلة" : "متابعة"}
              <ArrowLeft className="size-4 rtl:-scale-x-100" />
            </GradientButton>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-zinc-600">
          بياناتك محفوظة على جهازك فقط — مفيش سيرفر، ومفيش فيسبوك.
        </p>
      </div>
    </div>
  );
}
