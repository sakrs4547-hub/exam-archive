import { NextRequest, NextResponse } from "next/server";
import { TrackEventPayloadSchema } from "@/lib/schema";

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = TrackEventPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "invalid_payload", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && serviceKey) {
      const res = await fetch(`${supabaseUrl}/rest/v1/telemetry_events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          event_type: parsed.data.event_type,
          entity_type: parsed.data.entity_type,
          entity_id: parsed.data.entity_id,
          meta: parsed.data.meta ?? {},
          device: parsed.data.device,
          visitor_id: parsed.data.visitor_id,
          session_id: parsed.data.session_id,
        }),
      });
      if (!res.ok) {
        return NextResponse.json({ ok: false, error: "db_error" }, { status: 502 });
      }
      return NextResponse.json({ ok: true, stored: "supabase" });
    }

    return NextResponse.json({ ok: true, stored: "local_mode" });
  } catch {
    return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
  }
}
