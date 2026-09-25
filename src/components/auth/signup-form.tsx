"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import Link from "next/link";
import { Loader2, PartyPopper } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Divider, FieldError, GoogleButton, PasswordField } from "@/components/auth-shell";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const schema = z
  .object({
    name: z.string().trim().min(2, "اكتب اسمك الأول على الأقل."),
    gender: z.union([z.literal("male"), z.literal("female")], {
      error: "لازم تختار النوع",
    }),
    birthdate: z.string().min(1, "تاريخ الميلاد مطلوب"),
    email: z.string(),
    password: z.string().min(8, "كلمة السر محتاجة ٨ حروف على الأقل."),
    confirm: z.string(),
  })
  .superRefine((val, ctx) => {
    if (!emailRe.test(val.email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: val.gender === "female" ? "البريد مش مكتوب صح — راجعيه؟" : "البريد مش مكتوب صح — راجعه؟",
        path: ["email"],
      });
    }
    if (val.password !== val.confirm) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: val.gender === "female" ? "كلمتي السر مش متطابقين — راجعيهم؟" : "كلمتي السر مش متطابقين — راجعهم؟",
        path: ["confirm"],
      });
    }
  });

type Inputs = z.infer<typeof schema>;

export function SignupForm() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}

function Inner() {
  const router = useRouter();
  const params = useSearchParams();
  const prefilled = params.get("email") ?? "";
  const { signUpEmail, signInGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<Inputs>({
    defaultValues: {
      name: "",
      email: prefilled,
      password: "",
      confirm: "",
      gender: undefined as unknown as "male" | "female",
      birthdate: "",
    },
  });

  // eslint-disable-next-line react-hooks/incompatible-library
  const password = watch("password");

  const onSubmit = handleSubmit(async (values) => {
    setLoading(true);
    setFormError(null);
    const safe = schema.safeParse(values);
    if (!safe.success) {
      for (const issue of safe.error.issues) {
        const field = (issue.path[0] ?? "root") as keyof Inputs;
        setError(field, { message: issue.message });
      }
      setLoading(false);
      return;
    }
    const { user, error } = await signUpEmail({
      name: safe.data.name,
      email: safe.data.email,
      password: safe.data.password,
      gender: safe.data.gender,
      birthdate: safe.data.birthdate,
    });
    setLoading(false);
    if (error) {
      if (error.code === "EMAIL_EXISTS") {
        return router.replace(`/login?email=${encodeURIComponent(safe.data.email)}`);
      }
      setFormError(error.message);
      return;
    }
    toast.success("أهلًا بيك في Brain Zenith 👋");
    if (user && !user.onboardingCompleted) router.replace("/onboarding");
    else router.replace("/app");
  });

  const onGoogle = async () => {
    setGoogleLoading(true);
    const { error } = await signInGoogle();
    setGoogleLoading(false);
    if (error) toast.error(error.message);
  };

  return (
    <div className="w-full max-w-md">
      <div className="mb-6 flex items-center gap-2">
        <PartyPopper className="size-6 text-fuchsia-300" />
        <div>
          <h1 className="text-2xl font-black">سجّل مجانًا</h1>
          <p className="mt-1 text-sm text-zinc-400">٤ خطوات صغيرين ويلا نشغّل دماغك.</p>
        </div>
      </div>

      {formError && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-bold text-rose-200">
          {formError}
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-bold">
            اسمك الأول
          </label>
          <input
            {...register("name")}
            id="name"
            autoComplete="given-name"
            placeholder="مثلاً: عمر"
            aria-invalid={Boolean(errors.name)}
            className="h-11 w-full rounded-xl border bg-white/[0.04] px-3.5 text-sm transition focus:outline-none focus-visible:ring-2 border-white/10 focus-visible:ring-fuchsia-400/50"
          />
          <FieldError message={errors.name?.message} />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-bold">النوع</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" value="male" {...register("gender")} className="accent-fuchsia-400" />
              ذكر
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" value="female" {...register("gender")} className="accent-fuchsia-400" />
              أنثى
            </label>
          </div>
          <FieldError message={errors.gender?.message} />
        </div>

        <div>
          <label htmlFor="birthdate" className="mb-1.5 block text-sm font-bold">تاريخ الميلاد</label>
          <input
            {...register("birthdate")}
            id="birthdate"
            type="date"
            aria-invalid={Boolean(errors.birthdate)}
            className="h-11 w-full rounded-xl border bg-white/[0.04] px-3.5 text-sm transition focus:outline-none focus-visible:ring-2 border-white/10 focus-visible:ring-fuchsia-400/50 [color-scheme:dark]"
          />
          <FieldError message={errors.birthdate?.message} />
        </div>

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
          id="new-pass"
          autoComplete="new-password"
        />

        <PasswordField
          inputProps={register("confirm")}
          value={watch("confirm")}
          error={errors.confirm?.message}
          id="confirm"
          label="تأكيد كلمة السر"
          placeholder="اكتبها تاني عشان نتأكد"
          autoComplete="new-password"
          showMeter={false}
        />

        <button
          type="submit"
          disabled={loading}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brain-gradient text-sm font-black text-white shadow-[0_8px_24px_-8px_rgba(217,70,239,0.8)] transition hover:opacity-90 disabled:opacity-60"
        >
          {loading && <Loader2 className="size-4 animate-spin" />}
          {loading ? "بسجّل…" : "إنشاء الحساب"}
        </button>
      </form>

      <div className="my-5">
        <Divider />
      </div>

      <GoogleButton loading={googleLoading} onClick={onGoogle} />

      <p className="mt-6 text-center text-sm text-zinc-500">
        عندك حساب خلاص؟{" "}
        <Link href="/login" className="font-black text-fuchsia-300 transition hover:text-fuchsia-200">
          ادخل من هنا
        </Link>
      </p>
      <p className="mt-3 text-center text-[0.65rem] text-zinc-600">
        بالتسجيل بتوافق على استخدامنا — وبياناتك محفوظة عندك على جهازك بس.
      </p>
    </div>
  );
}
