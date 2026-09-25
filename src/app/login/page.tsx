import type { Metadata } from "next";
import { AuthSplit } from "@/components/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "تسجيل الدخول — Brain Zenith",
  description: "ادخل لـ Brain Zenith وكمّل من حيث وقفت — تخطيطك وأهدافك ورسالتك ناقصينك.",
};

export default function LoginPage() {
  return (
    <AuthSplit>
      <LoginForm />
    </AuthSplit>
  );
}
