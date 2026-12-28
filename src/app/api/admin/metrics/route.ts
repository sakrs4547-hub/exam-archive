import { NextRequest, NextResponse } from "next/server";
import { verifyAdminCookie } from "../auth/route";

export async function GET(req: NextRequest) {
  const cookie = req.cookies.get("archive_admin_session")?.value;
  if (!verifyAdminCookie(cookie)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ ok: true, source: "local_only", events: [], reports: [] });
  }

  try {
    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    };
    const [evRes, repRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/telemetry_events?order=created_at.desc&limit=100`, { headers }),
      fetch(`${supabaseUrl}/rest/v1/issue_reports?order=created_at.desc&limit=50`, { headers }),
    ]);

    const events = evRes.ok ? await evRes.json() : [];
    const reports = repRes.ok ? await repRes.json() : [];
    return NextResponse.json({ ok: true, source: "supabase", events, reports });
  } catch {
    return NextResponse.json({ ok: false, error: "db_fetch_failed" }, { status: 502 });
  }
}
