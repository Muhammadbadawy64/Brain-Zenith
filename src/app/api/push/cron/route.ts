import { NextRequest, NextResponse } from "next/server";
import {
  getAdminSupabase,
  getCairoNow,
  isWebPushConfigured,
  sendPushToUser,
} from "@/lib/web-push-server";
import { computeDueNotifications, BRIEF_ACTION } from "@/lib/reminders";
import { BrainState } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const authHeader = req.headers.get("authorization");
  if (authHeader === `Bearer ${secret}`) return true;
  const querySecret = req.nextUrl.searchParams.get("secret");
  return querySecret === secret;
}

async function handleCron(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isWebPushConfigured()) {
    return NextResponse.json(
      { error: "Web Push environment variables are missing" },
      { status: 503 }
    );
  }

  const admin = getAdminSupabase();
  if (!admin) {
    return NextResponse.json({ error: "Supabase admin unavailable" }, { status: 500 });
  }

  // Distinct users who have at least one push subscription
  const { data: subRows, error: subErr } = await admin
    .from("push_subscriptions")
    .select("user_id");

  if (subErr || !subRows) {
    return NextResponse.json({ error: subErr?.message || "Failed to load subscriptions" }, { status: 500 });
  }

  const userIds = Array.from(new Set(subRows.map((r: { user_id: string }) => r.user_id)));
  const now = getCairoNow();
  let totalSent = 0;
  let totalUsersChecked = 0;

  for (const userId of userIds) {
    totalUsersChecked += 1;
    const { data: stateRow } = await admin
      .from("user_states")
      .select("state_json")
      .eq("user_id", userId)
      .maybeSingle();

    const state = stateRow?.state_json as BrainState | undefined;
    if (!state || state.settings?.enableNotifications === false || state.settings?.enableDevicePush === false) {
      continue;
    }

    const due = computeDueNotifications(state, now);
    if (due.length === 0) continue;

    // Fetch already-sent keys to guarantee zero duplicate pushes
    const { data: sentRows } = await admin
      .from("push_sent_log")
      .select("reminder_key")
      .eq("user_id", userId)
      .in(
        "reminder_key",
        due.map((r) => r.key)
      );

    const alreadySent = new Set((sentRows || []).map((r: { reminder_key: string }) => r.reminder_key));
    const fresh = due.filter((r) => !alreadySent.has(r.key)).slice(0, 3);

    for (const r of fresh) {
      const targetUrl = r.actionUrl === BRIEF_ACTION ? "/app?brief=1" : r.actionUrl || "/app";
      const res = await sendPushToUser(userId, {
        title: r.title,
        message: r.message,
        url: targetUrl,
        tag: r.key,
      });
      if (res.sent > 0) {
        totalSent += res.sent;
        await admin.from("push_sent_log").upsert(
          { user_id: userId, reminder_key: r.key, sent_at: new Date().toISOString() },
          { onConflict: "user_id,reminder_key" }
        );
      }
    }
  }

  return NextResponse.json({
    ok: true,
    checkedUsers: totalUsersChecked,
    sent: totalSent,
    cairoHour: now.getHours(),
  });
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
