import type { Metadata } from "next";
import { AuthSplit } from "@/components/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = {
  title: "سجّل مجانًا — Brain Zenith",
  description: "لتعدد الشغف، بيت من غير أسوار: سجّل وقدر كل شغفانك اللي الناصحين قالوا تختار واحد بس.",
};

export default function SignupPage() {
  return (
    <AuthSplit>
      <SignupForm />
    </AuthSplit>
  );
}
