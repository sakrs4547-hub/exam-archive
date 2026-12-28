import { NextRequest, NextResponse } from "next/server";
import { IssueReportPayloadSchema } from "@/lib/schema";

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = IssueReportPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "invalid_payload", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && serviceKey) {
      const res = await fetch(`${supabaseUrl}/rest/v1/issue_reports`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          material_id: parsed.data.material_id ?? null,
          subject_id: parsed.data.subject_id ?? null,
          page_number: parsed.data.page_number ?? null,
          category: parsed.data.category,
          note: parsed.data.note,
          visitor_id: parsed.data.visitor_id ?? null,
          status: "new",
        }),
      });
      if (!res.ok) {
        return NextResponse.json({ ok: false, error: "db_error" }, { status: 502 });
      }
      return NextResponse.json({ ok: true, stored: "supabase" });
    }

    return NextResponse.json({
      ok: true,
      stored: "local_mode",
      report: {
        id: `rep_${Date.now()}`,
        ...parsed.data,
        status: "new",
        created_at: new Date().toISOString(),
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
  }
}
