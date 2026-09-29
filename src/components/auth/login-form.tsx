"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import Link from "next/link";
import { Loader2, LockKeyhole } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Divider, FieldError, GoogleButton, PasswordField } from "@/components/auth-shell";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const schema = z.object({
  email: z.string().regex(emailRe, "البريد مش مكتوب صح — راجعه/راجعيه؟"),
  password: z.string().min(1, "كلمة السر مطلوبة."),
});

type Inputs = z.infer<typeof schema>;

export function LoginForm() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}

function Inner() {
  const router = useRouter();
  const params = useSearchParams();
  const calledByReset = params.get("reset") === "1";
  const { signInEmail, signInGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [remember, setRemember] = useState(true);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<Inputs>({ defaultValues: { email: params.get("email") ?? "", password: "" } });

  // eslint-disable-next-line react-hooks/incompatible-library
  const password = watch("password");

  const onSubmit = handleSubmit(async (values) => {
    setLoading(true);
    setFormError(null);
    const safe = schema.safeParse(values);
    if (!safe.success) {
      setLoading(false);
      return;
    }
    if (!remember) {
      window.localStorage.setItem("brainos.remember", "0");
    } else {
      window.localStorage.setItem("brainos.remember", "1");
    }
    const { user, error } = await signInEmail({ email: values.email, password: values.password });
    setLoading(false);
    if (error) {
      setFormError(error.message);
      if (error.code === "RATE_LIMITED") toast.warning("كده كده في محاولات كتير — خد نفسك 😌");
      return;
    }
    toast.success(calledByReset ? "كلمة سرك اتغيرت — تفضل 😊" : `أهلًا بيك تاني في Brain Zenith 👋`);
    const next = params.get("next");
    const target = user && !user.onboardingCompleted ? "/onboarding" : next || "/app";
    setTimeout(() => { router.replace(target); }, 100);
  });

  const onGoogle = async () => {
    setGoogleLoading(true);
    const { error } = await signInGoogle();
    setGoogleLoading(false);
    if (error) toast.error(error.message);
  };

  return (
    <div className="w-full max-w-md">
      <div className="mb-6">
        <h1 className="text-2xl font-black">أهلًا بيك من تاني 👋</h1>
        <p className="mt-1 text-sm text-zinc-400">التخطيط يعود من حيث توقفت.</p>
      </div>

      {calledByReset && (
        <div className="mb-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs font-bold text-emerald-200">
          كلمة سرك اتعيّدت بنجاح — سجّل دلوقتي بغيرها.
        </div>
      )}

      {formError && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-bold text-rose-200">
          {formError}
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-bold">
            البريد الإلكتروني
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

        <PasswordField
          inputProps={register("password")}
          value={password}
          error={errors.password?.message}
          showMeter={false}
          autoComplete="current-password"
        />

        <div className="flex items-center justify-between gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-zinc-400">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="size-4 accent-fuchsia-500"
            />
            سيبني مسجّل
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-bold text-fuchsia-300 transition hover:text-fuchsia-200"
          >
            نسيت كلمة السر؟
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brain-gradient text-sm font-black text-white shadow-[0_8px_24px_-8px_rgba(217,70,239,0.8)] transition hover:opacity-90 disabled:opacity-60"
        >
          {loading && <Loader2 className="size-4 animate-spin" />}
          {loading ? "بسجّل دخول…" : "تسجيل الدخول"}
        </button>
      </form>

      <div className="my-5">
        <Divider />
      </div>

      <GoogleButton loading={googleLoading} onClick={onGoogle} />

      <p className="mt-6 text-center text-sm text-zinc-500">
        لسه مش معاك حساب؟{" "}
        <Link href="/signup" className="font-black text-fuchsia-300 transition hover:text-fuchsia-200">
          سجّل دلوقتي مجانًا
        </Link>
      </p>

      <p className="mt-3 flex items-center justify-center gap-1.5 text-[0.65rem] text-zinc-600">
        <LockKeyhole className="size-3.5" />
        تقدر تعمل كلمة سر من ٨ حروف على الأقل — عشان نحمي أحلامك 😉
      </p>
    </div>
  );
}
