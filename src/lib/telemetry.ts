import type { TrackEventPayload } from "./schema";

const VISITOR_KEY = "archive_anon_visitor_id";
const SESSION_KEY = "archive_anon_session_id";
const SESSION_TS_KEY = "archive_anon_session_ts";
const ADMIN_FLAG_KEY = "is_admin_device";
const LOCAL_LOG_KEY = "archive_telemetry_log_v1";
const IDLE_MS = 30 * 60 * 1000;

function randomId(prefix: string): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return `${prefix}_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

export function getVisitorId(): string {
  if (typeof window === "undefined") return "anon_ssr";
  let id = localStorage.getItem(VISITOR_KEY);
  if (!id) {
    id = randomId("anon");
    localStorage.setItem(VISITOR_KEY, id);
  }
  return id;
}

export function getSessionId(): string {
  if (typeof window === "undefined") return "sess_ssr";
  const now = Date.now();
  const last = Number(sessionStorage.getItem(SESSION_TS_KEY) || "0");
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id || now - last > IDLE_MS) {
    id = randomId("sess");
    sessionStorage.setItem(SESSION_KEY, id);
  }
  sessionStorage.setItem(SESSION_TS_KEY, String(now));
  return id;
}

export interface StoredTelemetryEvent extends TrackEventPayload {
  id: string;
  created_at: string;
}

export function getLocalTelemetry(): StoredTelemetryEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_LOG_KEY);
    return raw ? (JSON.parse(raw) as StoredTelemetryEvent[]) : [];
  } catch {
    return [];
  }
}

export function clearLocalTelemetry(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(LOCAL_LOG_KEY);
}

export function isAdminDevice(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(ADMIN_FLAG_KEY) === "1";
}

export function setAdminDevice(val: boolean): void {
  if (typeof window === "undefined") return;
  if (val) localStorage.setItem(ADMIN_FLAG_KEY, "1");
  else localStorage.removeItem(ADMIN_FLAG_KEY);
}

export function trackEvent(
  event_type: TrackEventPayload["event_type"],
  entity_type: TrackEventPayload["entity_type"],
  entity_id: string,
  meta?: TrackEventPayload["meta"]
): void {
  if (typeof window === "undefined") return;

  const payload: TrackEventPayload = {
    event_type,
    entity_type,
    entity_id,
    meta,
    device: window.innerWidth < 768 ? "mobile" : "desktop",
    visitor_id: getVisitorId(),
    session_id: getSessionId(),
  };

  // Store locally for immediate client-side admin ops preview when Supabase isn't wired yet
  try {
    const list = getLocalTelemetry();
    const record: StoredTelemetryEvent = {
      ...payload,
      id: randomId("ev"),
      created_at: new Date().toISOString(),
    };
    const next = [record, ...list].slice(0, 250);
    localStorage.setItem(LOCAL_LOG_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("archive-telemetry-updated"));
  } catch {
    // ignore storage quota errors
  }

  // Skip remote beacon if owner excluded their own device
  if (isAdminDevice()) return;

  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/track", blob);
    } else {
      void fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      });
    }
  } catch {
    // never block UX
  }
}
