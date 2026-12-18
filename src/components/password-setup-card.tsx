"use client";

import { useState } from "react";
import { toast } from "sonner";
import { KeyRound, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { GlassCard } from "@/components/ui-extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function PasswordSetupCard() {
  const { user, setPassword } = useAuth();
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const providers = user.providers ?? [user.provider];
  const hasGoogle = providers.includes("google") || user.provider === "google";
  const hasEmail = providers.includes("email");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 8) {
      toast.error("كلمة السر لازم تكون 8 حروف على الأقل.");
      return;
    }
    if (newPass !== confirmPass) {
      toast.error("كلمتا السر غير متطابقتين.");
      return;
    }
    setSaving(true);
    try {
      const res = await setPassword(newPass);
      if (res.error) {
        toast.error(res.error.message);
      } else {
        setNewPass("");
        setConfirmPass("");
        toast.success(
          hasGoogle && !hasEmail
            ? "تم تعيين كلمة السر! دلوقتي تقدر تدخل بـ Google أو بالإيميل وكلمة السر."
            : "تم تحديث كلمة السر بنجاح."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <GlassCard className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-amber-500/15 text-amber-300">
            <KeyRound className="size-4" />
          </span>
          <div>
            <div className="font-black text-sm">طرق الدخول وكلمة السر</div>
            <div className="text-[0.68rem] text-zinc-400">
              {hasGoogle && !hasEmail
                ? "حسابك مرتبط بـ Google — عيّن كلمة سر عشان تدخل بالاتنين."
                : hasGoogle && hasEmail
                  ? "تقدر تدخل بحساب Google أو بالإيميل وكلمة السر."
                  : "غيّر كلمة السر الخاصة بحسابك."}
            </div>
          </div>
        </div>
      </div>

      {/* Connected Sign-in Methods */}
      <div className="flex flex-wrap items-center gap-1.5">
        {hasGoogle && (
          <Badge variant="outline" className="gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-[0.65rem]">
            <CheckCircle2 className="size-3" />
            Google مرتبط
          </Badge>
        )}
        {hasEmail && (
          <Badge variant="outline" className="gap-1 border-sky-500/30 bg-sky-500/10 text-sky-300 text-[0.65rem]">
            <ShieldCheck className="size-3" />
            بريد + كلمة سر
          </Badge>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2 pt-1">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Input
            type="password"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            placeholder={hasGoogle && !hasEmail ? "كلمة سر جديدة (8+ حروف)" : "كلمة السر الجديدة"}
            className="h-9 bg-black/40 border-white/10 text-xs"
            autoComplete="new-password"
          />
          <Input
            type="password"
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            placeholder="تأكيد كلمة السر"
            className="h-9 bg-black/40 border-white/10 text-xs"
            autoComplete="new-password"
          />
        </div>
        <Button
          type="submit"
          size="sm"
          disabled={saving || !newPass || !confirmPass}
          className="w-fit gap-1.5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs h-8 px-4"
        >
          {saving ? <Loader2 className="size-3.5 animate-spin" /> : <KeyRound className="size-3.5" />}
          <span>{hasGoogle && !hasEmail ? "تعيين كلمة سر للحساب" : "تحديث كلمة السر"}</span>
        </Button>
      </form>
    </GlassCard>
  );
}
