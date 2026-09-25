"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MailOpen } from "lucide-react";
import { AuthSplit } from "@/components/auth-shell";

export default function VerifyEmailPage() {
  return (
    <AuthSplit>
      <Suspense>
        <CheckInbox />
      </Suspense>
    </AuthSplit>
  );
}

function CheckInbox() {
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  return (
    <div className="w-full max-w-md text-center">
      <div className="mx-auto mb-4 grid size-16 place-items-center rounded-2xl bg-violet-500/15 text-violet-300">
        <MailOpen className="size-8" />
      </div>
      <h1 className="text-2xl font-black">روح على بريدك ✉️</h1>
      <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-zinc-400">
        بعتنالك رسالة تأكيد{email ? ` على ${email}` : ""}. افتحها واضغط «أكّد» — وساعتها هنوصلك جوه على طول.
      </p>
      <p className="mt-4 text-xs text-zinc-600">ملقتش الرسالة؟ بص في السبام قبل ما تعيد الطلب.</p>
      <Link
        href="/login"
        className="mt-6 inline-block text-sm font-bold text-fuchsia-300 transition hover:text-fuchsia-200"
      >
        → رجّعني للتسجيل الدخول
      </Link>
    </div>
  );
}
