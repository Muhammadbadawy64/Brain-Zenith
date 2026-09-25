"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Loader2, KeyRound } from "lucide-react";
import { PasswordField } from "@/components/auth-shell";
import { useAuth } from "@/components/auth-provider";
import { auth } from "@/lib/auth";

const schema = z
  .object({
    password: z.string().min(8, "كلمة السر محتاجة ٨ حروف على الأقل."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "كلمتي السر مش متطابقين — راجعهم؟",
    path: ["confirm"],
  });

export function ResetForm() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}

function Inner() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const email = params.get("email") ?? "";
  const { confirmPasswordReset } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<{ password: string; confirm: string }>();

  // eslint-disable-next-line react-hooks/incompatible-library
  const password = watch("password");

  const onSubmit = handleSubmit(async (values) => {
    setLoading(true);
    setFormError(null);
    const safe = schema.safeParse(values);
    if (!safe.success) {
      for (const issue of safe.error.issues) {
        const field = (issue.path[0] ?? "root") as "password" | "confirm";
        setError(field, { message: issue.message });
      }
      setLoading(false);
      return;
    }
    if (auth.mode === "local" && !token) {
      setFormError("اللينك ده ناقص — ارجع اطلب واحد جديد من صفحة نسيت كلمة السر؟");
      setLoading(false);
      return;
    }
    const { user, error } = await confirmPasswordReset({ token, email, newPassword: safe.data.password });
    setLoading(false);
    if (error) {
      setFormError(error.message);
      return;
    }
    toast.success("كلمة سرك اتعدّلت 🎉");
    router.replace(user && !user.onboardingCompleted ? "/onboarding" : "/login?reset=1");
  });

  return (
    <div className="w-full max-w-md">
      <div className="mb-6 flex items-center gap-2">
        <KeyRound className="size-6 text-fuchsia-300" />
        <div>
          <h1 className="text-2xl font-black">كلمة سر جديدة</h1>
          <p className="mt-1 text-sm text-zinc-400">اختار كلمة قوية — دي كلمة بتفتح بيه دماغك.</p>
        </div>
      </div>

      {formError && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-bold text-rose-200">
          {formError}
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <PasswordField
          inputProps={register("password")}
          value={password}
          error={errors.password?.message}
          autoComplete="new-password"
          label="كلمة السر الجديدة"
        />
        <PasswordField
          inputProps={register("confirm")}
          value={watch("confirm")}
          error={errors.confirm?.message}
          id="confirm"
          label="تأكيدها تاني"
          autoComplete="new-password"
          showMeter={false}
        />
        <button
          type="submit"
          disabled={loading}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brain-gradient text-sm font-black text-white shadow-[0_8px_24px_-8px_rgba(217,70,239,0.8)] transition hover:opacity-90 disabled:opacity-60"
        >
          {loading && <Loader2 className="size-4 animate-spin" />}
          {loading ? "بعدّل كلمة السر…" : "تعديل كلمة السر"}
        </button>
      </form>
    </div>
  );
}
