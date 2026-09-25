"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { Loader2, Send } from "lucide-react";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function FinalCta() {
  const router = useRouter();
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = () => {
    const v = email.trim();
    if (!emailRe.test(v)) {
      setError("اكتب/ي البريد صح الأول — غلطة مطبعية حلوة برضه 😉");
      return;
    }
    setError(null);
    setBusy(true);
    router.push(`/signup?email=${encodeURIComponent(v)}`);
  };

  return (
    <section className="relative mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
      <div className="relative overflow-hidden rounded-[2rem] bg-brain-gradient px-6 py-14 text-center text-white sm:px-10">
        <div aria-hidden className="absolute -left-20 -top-20 size-64 rounded-full bg-white/10 blur-3xl" />
        <div aria-hidden className="absolute -bottom-24 right-0 size-72 rounded-full bg-black/20 blur-3xl" />

        <div className="relative mx-auto max-w-2xl">
          <h2 className="text-3xl font-black leading-tight sm:text-4xl">
            {user ? "وقتك تستثمره في شغفك" : "رسالتك مش هتستنى لحد ما تتخصص."}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-white/80">
            {user ? "ارجع للمركز وكمّل اللي بدأته." : "سجّل ببريدك — وهنوصّلك جوه بـ٤ خطوات صغيرين."}
          </p>

          {user ? (
            <div className="mx-auto mt-8 flex max-w-sm justify-center">
              <button
                type="button"
                onClick={() => router.push("/app")}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0D0D12] px-6 text-sm font-black text-white transition hover:bg-black"
              >
                افتح التطبيق
              </button>
            </div>
          ) : (
            <form
              className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="you@example.com"
                aria-label="البريد الإلكتروني"
                className="h-12 w-full flex-1 rounded-xl border border-white/20 bg-white/95 px-4 text-sm font-bold text-zinc-900 [text-align:end] placeholder:text-zinc-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              />
              <button
                type="submit"
                disabled={busy}
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0D0D12] px-6 text-sm font-black text-white transition hover:bg-black disabled:opacity-60"
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                {busy ? "بوصّلك…" : "ابدأ مجانًا"}
              </button>
            </form>
          )}
          {error ? (
            <p role="alert" className="mt-2 text-xs font-bold text-amber-100">
              {error}
            </p>
          ) : (
            <p className="mt-2 text-xs text-white/60">من غير بطاقة · احتمال إلغاء في أي وقت (= إزاي يعني ✌️)</p>
          )}
        </div>
      </div>
    </section>
  );
}
