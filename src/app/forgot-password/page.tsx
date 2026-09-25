import type { Metadata } from "next";
import { AuthSplit } from "@/components/auth-shell";
import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata: Metadata = {
  title: "نسيت كلمة السر — Brain Zenith",
  description: "ابعت لنفسك لينك إعادة تعيين كلمة السر — وارجع تقلب الورق تاني.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthSplit>
      <ForgotForm />
    </AuthSplit>
  );
}
