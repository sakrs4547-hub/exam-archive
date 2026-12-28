"use client";

import React, { useEffect, useState } from "react";
import { Lock, LogOut, ShieldCheck, KeyRound, Info } from "lucide-react";
import { toast } from "sonner";
import { setAdminDevice } from "@/lib/telemetry";
import { DataPanel, InlineNotice } from "./ui/Primitives";

type AuthMode = "loading" | "supabase" | "passcode" | "local_unconfigured";

export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<AuthMode>("loading");
  const [authenticated, setAuthenticated] = useState(false);
  const [previewUnlocked, setPreviewUnlocked] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passcode, setPasscode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkSession = async () => {
    try {
      const res = await fetch("/api/admin/auth", { cache: "no-store" });
      if (!res.ok) throw new Error("fetch_failed");
      const data = (await res.json()) as {
        mode: AuthMode;
        authenticated: boolean;
      };
      setMode(data.mode);
      setAuthenticated(data.authenticated);
    } catch {
      setMode("local_unconfigured");
    }
  };

  useEffect(() => {
    void checkSession();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "supabase" ? { email, password } : { passcode }
        ),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "تعذّر تسجيل الدخول");
        return;
      }
      setAdminDevice(true);
      setAuthenticated(true);
      toast.success("تم تسجيل دخول المالك بنجاح");
    } catch {
      setError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setAuthenticated(false);
    setPreviewUnlocked(false);
    toast.info("تم تسجيل الخروج من لوحة الإدارة");
  };

  if (mode === "loading") {
    return (
      <div className="py-16 text-center text-[13px]" style={{ color: "var(--text-muted)" }}>
        جاري التحقق من حالة الجلسة…
      </div>
    );
  }

  if (authenticated || previewUnlocked) {
    return (
      <div className="space-y-4">
        {mode !== "local_unconfigured" ? (
          <div className="flex items-center justify-between gap-2 text-[12px] border-b pb-3" style={{ borderColor: "var(--border)" }}>
            <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: "var(--success)" }}>
              <ShieldCheck className="w-4 h-4" /> جلسة مالك موثّقة ({mode === "supabase" ? "Supabase Auth" : "رمز حماية"})
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="ds-btn-ghost px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> تسجيل خروج
            </button>
          </div>
        ) : (
          <InlineNotice tone="gold" icon={<Info className="w-4 h-4" />}>
            <strong>وضع المعاينة المحلية:</strong> لوحة الإدارة مفتوحة حالياً لعدم ضبط متغيرات الحماية بعد. لتأمينها على Vercel أضف{" "}
            <span className="mono">ADMIN_PASSCODE</span> أو متغيرات{" "}
            <span className="mono">Supabase Auth</span> (<span className="mono">ADMIN_EMAIL</span>).
          </InlineNotice>
        )}
        {children}
      </div>
    );
  }

  if (mode === "local_unconfigured") {
    return (
      <DataPanel className="max-w-lg mx-auto p-6 sm:p-8 space-y-5 my-8">
        <div className="space-y-2">
          <div
            className="w-10 h-10 rounded-[6px] border flex items-center justify-center"
            style={{ background: "var(--bg-subtle)", borderColor: "var(--border-strong)", color: "var(--gold-deep)" }}
          >
            <KeyRound className="w-5 h-5" strokeWidth={1.65} />
          </div>
          <h2 className="font-display text-[26px] font-bold">لوحة الإدارة (جاهزة للتأمين)</h2>
          <p className="text-[13.5px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
            لا يوجد قفل مفعّل حالياً لأن متغيرات البيئة غير مضافة بعد. بمجرد إضافة{" "}
            <span className="mono">ADMIN_PASSCODE</span> أو ربط{" "}
            <span className="mono">Supabase Auth</span> على Vercel ستُغلق الصفحة تلقائياً على حسابك فقط.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setAdminDevice(true);
            setPreviewUnlocked(true);
          }}
          className="w-full ds-btn-primary py-2.5 text-[13.5px] font-medium cursor-pointer"
        >
          متابعة إلى المعاينة المحلية للإدارة
        </button>
      </DataPanel>
    );
  }

  return (
    <DataPanel className="max-w-md mx-auto p-6 sm:p-8 space-y-5 my-8">
      <div className="space-y-2">
        <div
          className="w-10 h-10 rounded-[6px] border flex items-center justify-center"
          style={{ background: "var(--bg-subtle)", borderColor: "var(--border-strong)", color: "var(--text-primary)" }}
        >
          <Lock className="w-5 h-5" strokeWidth={1.65} />
        </div>
        <h2 className="font-display text-[26px] font-bold">دخول المالك فقط</h2>
        <p className="text-[13px]" style={{ color: "var(--text-muted)" }}>
          {mode === "supabase"
            ? "سجّل الدخول بحساب الأدمن المعتمد في Supabase Auth. لا يحتاج الطلاب إلى تسجيل أي حساب."
            : "أدخل رمز المرور الخاص بلوحة الإدارة."}
        </p>
      </div>

      <form onSubmit={handleLogin} className="space-y-3">
        {mode === "supabase" ? (
          <>
            <div className="space-y-1">
              <label className="text-[12px] font-medium" htmlFor="adm-email">
                البريد الإلكتروني
              </label>
              <input
                id="adm-email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="ds-input w-full px-3 py-2 text-[14px]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[12px] font-medium" htmlFor="adm-pass">
                كلمة المرور
              </label>
              <input
                id="adm-pass"
                type="password"
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="ds-input w-full px-3 py-2 text-[14px]"
              />
            </div>
          </>
        ) : (
          <div className="space-y-1">
            <label className="text-[12px] font-medium" htmlFor="adm-code">
              رمز الإدارة
            </label>
            <input
              id="adm-code"
              type="password"
              required
              dir="ltr"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              className="ds-input w-full px-3 py-2 text-[14px]"
            />
          </div>
        )}

        {error && (
          <p className="text-[12.5px] font-medium" style={{ color: "var(--danger)" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full ds-btn-primary py-2.5 text-[14px] font-medium cursor-pointer disabled:opacity-50"
        >
          {submitting ? "جاري التحقق…" : "دخول إلى لوحة الإدارة"}
        </button>
      </form>
    </DataPanel>
  );
}
