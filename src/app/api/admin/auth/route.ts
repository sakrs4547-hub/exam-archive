import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "archive_admin_session";

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.ADMIN_PASSCODE ||
    "dev-only-unsalted-key"
  );
}

function signToken(emailOrRole: string): string {
  const payload = `${emailOrRole}.${Date.now()}`;
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminCookie(cookieVal: string | undefined): boolean {
  if (!cookieVal) return false;
  const parts = cookieVal.split(".");
  if (parts.length !== 3) return false;
  const [role, ts, sig] = parts;
  const payload = `${role}.${ts}`;
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
  try {
    const a = Buffer.from(sig, "hex");
    const b = Buffer.from(expected, "hex");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const hasSupabase =
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !!process.env.ADMIN_EMAIL;
  const hasPasscode = !!process.env.ADMIN_PASSCODE;

  const mode = hasSupabase
    ? "supabase"
    : hasPasscode
    ? "passcode"
    : "local_unconfigured";

  const cookie = req.cookies.get(COOKIE_NAME)?.value;
  const authenticated =
    mode === "local_unconfigured" ? false : verifyAdminCookie(cookie);

  return NextResponse.json({
    mode,
    authenticated,
    adminEmailHint: hasSupabase ? process.env.ADMIN_EMAIL : undefined,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      password?: string;
      passcode?: string;
      action?: "login" | "logout";
    };

    if (body.action === "logout") {
      const res = NextResponse.json({ ok: true });
      res.cookies.set(COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
      return res;
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

    if (supabaseUrl && supabaseAnon && adminEmail) {
      const email = (body.email || "").trim().toLowerCase();
      const password = body.password || "";
      if (!email || !password) {
        return NextResponse.json(
          { ok: false, error: "أدخل البريد الإلكتروني وكلمة المرور" },
          { status: 400 }
        );
      }
      if (email !== adminEmail) {
        return NextResponse.json(
          { ok: false, error: "هذا الحساب غير مخوّل للدخول إلى لوحة الإدارة" },
          { status: 403 }
        );
      }

      const authRes = await fetch(
        `${supabaseUrl}/auth/v1/token?grant_type=password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: supabaseAnon,
          },
          body: JSON.stringify({ email, password }),
        }
      );

      if (!authRes.ok) {
        return NextResponse.json(
          { ok: false, error: "بيانات الدخول غير صحيحة" },
          { status: 401 }
        );
      }

      const token = signToken("owner");
      const res = NextResponse.json({ ok: true, mode: "supabase" });
      res.cookies.set(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    const expectedPass = process.env.ADMIN_PASSCODE;
    if (expectedPass) {
      const given = body.passcode || "";
      const a = Buffer.from(given);
      const b = Buffer.from(expectedPass);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return NextResponse.json(
          { ok: false, error: "رمز الدخول غير صحيح" },
          { status: 401 }
        );
      }
      const token = signToken("owner");
      const res = NextResponse.json({ ok: true, mode: "passcode" });
      res.cookies.set(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    return NextResponse.json(
      { ok: false, error: "لم يتم تفعيل متغيرات الحماية بعد" },
      { status: 400 }
    );
  } catch {
    return NextResponse.json({ ok: false, error: "طلب غير صالح" }, { status: 400 });
  }
}
