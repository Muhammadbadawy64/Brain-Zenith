import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isWebPushConfigured, sendPushToUser } from "@/lib/web-push-server";

export async function POST() {
  try {
    const sb = await createClient();
    const {
      data: { user },
    } = await sb.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isWebPushConfigured()) {
      return NextResponse.json(
        { ok: false, error: "Server Web Push keys are not configured yet" },
        { status: 503 }
      );
    }

    const result = await sendPushToUser(user.id, {
      title: "Brain Zenith — تجربة إشعار 🔔",
      message: "إشعارات الخلفية شغالة تمام! هتوصلك تذكيراتك حتى لو التطبيق مقفول.",
      url: "/app",
      tag: `test-${Date.now()}`,
      renotify: true,
    });

    return NextResponse.json({ ok: result.sent > 0, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to send push" },
      { status: 500 }
    );
  }
}
