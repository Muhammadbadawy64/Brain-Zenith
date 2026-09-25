"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import Link from "next/link";
import { Check, Loader2, MailCheck, WandSparkles } from "lucide-react";
import { FieldError } from "@/components/auth-shell";
import { useAuth } from "@/components/auth-provider";
import { auth } from "@/lib/auth";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const schema = z.object({
  email: z.string().regex(emailRe, "البريد مش مكتوب صح — راجعيه؟"),
});

export function ForgotForm() {
  const { requestPasswordReset } = useAuth();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [demoToken, setDemoToken] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ email: string }>();

  const onSubmit = handleSubmit(async (values) => {
    setLoading(true);
    setError(null);
    const safe = schema.safeParse(values);
    if (!safe.success) {
      setError(safe.error.issues[0]?.message ?? "");
      setLoading(false);
      return;
    }
    const res = await requestPasswordReset({ email: safe.data.email });
    setLoading(false);
    setEmail(safe.data.email);
    setSent(true);
    if (res.demoToken) setDemoToken(res.demoToken);
  });

  return (
    <div className="w-full max-w-md">
      {!sent ? (
        <>
          <div className="mb-6">
            <h1 className="text-2xl font-black">نسيت كلمة السر؟</h1>
            <p className="mt-1 text-sm text-zinc-400">
              مفيش مشكلة — نبعثلك لينك تتعيّد بيه كلمة السر على بريدك.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-bold text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-bold">
                البريد الإلكتروني المسجّل بيه
              </label>
              <input
                {...register("email")}
                id="email"
                type="email"
                dir="ltr"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
                className="h-11 w-full rounded-xl border bg-white/[0.04] px-3.5 text-sm transition focus:outline-none focus-visible:ring-2 [text-align:end] border-white/10 focus-visible:ring-fuchsia-400/50"
              />
              <FieldError message={errors.email?.message} />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brain-gradient text-sm font-black text-white shadow-[0_8px_24px_-8px_rgba(217,70,239,0.8)] transition hover:opacity-90 disabled:opacity-60"
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : <WandSparkles className="size-4" />}
              {loading ? "بجهّز اللينك…" : "ابعثلي لينك إعادة التعيين"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-500">
            فجت بتردلي الإيميل؟{" "}
            <Link href="/login" className="font-black text-fuchsia-300 transition hover:text-fuchsia-200">
              رجّعني للتسجيل
            </Link>
          </p>
        </>
      ) : (
        <div className="text-center">
          <div className="mx-auto mb-4 grid size-16 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-300">
            {demoToken ? <MailCheck className="size-8" /> : <Check className="size-8" />}
          </div>
          <h1 className="text-2xl font-black">بعتنالك اللينك</h1>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-zinc-400">
            لو البريد ده مسجّل عندنا، اللينك واصلك في دقايق على <span dir="ltr">{email}</span>.
            افتحه وأكمل إعادة التعيين.
          </p>

          {auth.mode === "local" && demoToken && (
            <div className="mt-5 rounded-xl border border-dashed border-violet-400/40 bg-violet-500/[0.07] p-4 text-start">
              <p className="text-xs font-bold text-violet-200">وضع تجريبي محلي (من غير سيرفر بريد):</p>
              <Link
                href={`/reset-password?token=${demoToken}&email=${encodeURIComponent(email)}`}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-violet-500/20 px-3 py-2 text-xs font-black text-violet-100 transition hover:bg-violet-500/30"
              >
                افتح لينك إعادة التعيين مباشرة →
              </Link>
            </div>
          )}

          <Link
            href="/login"
            className="mt-6 inline-block text-sm font-bold text-fuchsia-300 transition hover:text-fuchsia-200"
          >
            رجّعني للتسجيل الدخول
          </Link>
        </div>
      )}
    </div>
  );
}
