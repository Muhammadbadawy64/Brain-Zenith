import type { Metadata } from "next";
import { AuthSplit } from "@/components/auth-shell";
import { ResetForm } from "@/components/auth/reset-form";

export const metadata: Metadata = {
  title: "كلمة سر جديدة — Brain Zenith",
  description: "أدخل كلمة السر الجديدة — وافتح دماغك من جديد.",
};

export default function ResetPasswordPage() {
  return (
    <AuthSplit>
      <ResetForm />
    </AuthSplit>
  );
}
