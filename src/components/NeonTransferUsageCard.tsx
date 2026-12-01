"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Usage = {
  usedBytes: number;
  limitBytes: number;
  warningThresholdBytes: number;
  periodStart: string | null;
  periodEnd: string | null;
  checkedAt: string;
};

type ApiState =
  | { status: "loading" }
  | { status: "ready"; usage: Usage }
  | { status: "setup" }
  | { status: "error"; unauthorized?: boolean };

const numberFormat = new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 1 });
const percentFormat = new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 4 });

function formatBytes(bytes: number) {
  if (bytes < 1_000_000) return `${numberFormat.format(bytes / 1_000)} كيلوبايت`;
  if (bytes < 1_000_000_000) return `${numberFormat.format(bytes / 1_000_000)} ميجابايت`;
  return `${numberFormat.format(bytes / 1_000_000_000)} جيجابايت`;
}

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}

export default function NeonTransferUsageCard() {
  const [state, setState] = useState<ApiState>({ status: "loading" });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const inFlightRef = useRef(false);

  const loadUsage = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/admin/neon-transfer", { cache: "no-store" });
      const payload = await response.json();
      if (response.status === 503 && payload.code === "NEON_API_KEY_NOT_CONFIGURED") {
        setState({ status: "setup" });
        return;
      }
      if (payload.code === "NEON_API_UNAUTHORIZED") {
        setState({ status: "error", unauthorized: true });
        return;
      }
      if (!response.ok || typeof payload.usedBytes !== "number") {
        setState({ status: "error" });
        return;
      }
      setState({ status: "ready", usage: payload as Usage });
    } catch {
      setState({ status: "error" });
    } finally {
      inFlightRef.current = false;
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadUsage();
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadUsage();
    };
    const interval = window.setInterval(refreshWhenVisible, 60 * 1000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [loadUsage]);

  const cardStyle: React.CSSProperties = {
    padding: "18px 20px",
    borderRadius: 16,
    background: "linear-gradient(135deg, rgba(59, 130, 246, 0.10), rgba(15, 23, 42, 0.72))",
    border: "1px solid rgba(148, 163, 184, 0.20)",
    display: "grid",
    gap: 12,
  };

  if (state.status === "setup") {
    return (
      <section className="animate-in" style={cardStyle} aria-label="استهلاك نقل Neon">
        <strong style={{ color: "var(--text-primary)" }}>عداد نقل Neon غير مهيأ</strong>
        <span style={{ color: "var(--text-secondary)", fontSize: 13 }}>
          أضف مفتاح Neon API كـ Cloudflare Secret باسم NEON_API_KEY لتفعيل العداد.
        </span>
      </section>
    );
  }

  if (state.status === "error") {
    return (
      <section className="animate-in" style={{ ...cardStyle, borderColor: "rgba(239, 68, 68, 0.35)" }} aria-label="استهلاك نقل Neon">
        <strong style={{ color: "#fca5a5" }}>تعذر جلب استهلاك نقل Neon</strong>
        <span style={{ color: "var(--text-secondary)", fontSize: 13 }}>
          {state.unauthorized ? "تحقق من صلاحية مفتاح Neon للوصول إلى المشروع." : "سيُعاد التحقق تلقائيًا خلال دقيقة."}
        </span>
        <button type="button" onClick={() => void loadUsage()} className="btn btn-sm btn-secondary" style={{ justifySelf: "start" }}>
          إعادة المحاولة
        </button>
      </section>
    );
  }

  if (state.status === "loading") {
    return (
      <section className="animate-in" style={cardStyle} aria-label="استهلاك نقل Neon" aria-busy="true">
        <strong style={{ color: "var(--text-primary)" }}>استهلاك نقل Neon</strong>
        <span style={{ color: "var(--text-secondary)", fontSize: 13 }}>جارٍ قراءة الاستهلاك الحالي…</span>
      </section>
    );
  }

  const { usage } = state;
  const reachedWarning = usage.usedBytes >= usage.warningThresholdBytes;
  const percent = Math.min(100, (usage.usedBytes / usage.limitBytes) * 100);
  const accent = reachedWarning ? "#ef4444" : "#38bdf8";

  return (
    <section
      className="animate-in"
      style={{
        ...cardStyle,
        borderColor: reachedWarning ? "rgba(239, 68, 68, 0.50)" : "rgba(56, 189, 248, 0.28)",
        background: reachedWarning
          ? "linear-gradient(135deg, rgba(239, 68, 68, 0.16), rgba(15, 23, 42, 0.78))"
          : cardStyle.background,
      }}
      aria-label="استهلاك نقل Neon للفترة الحالية"
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <strong style={{ color: "var(--text-primary)", fontSize: 15 }}>استهلاك نقل Neon</strong>
          <div style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 4 }}>
            الفترة: {formatDate(usage.periodStart)} – {formatDate(usage.periodEnd)}
          </div>
        </div>
        <strong style={{ color: accent, fontSize: 18 }}>
          {formatBytes(usage.usedBytes)} / {formatBytes(usage.limitBytes)}
        </strong>
      </div>

      <div
        role="progressbar"
        aria-label="نسبة استهلاك نقل Neon"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Number(percent.toFixed(4))}
        style={{ height: 10, borderRadius: 999, background: "rgba(148, 163, 184, 0.20)", overflow: "hidden" }}
      >
        <div style={{ width: `${percent}%`, height: "100%", borderRadius: 999, background: accent, transition: "width 300ms ease" }} />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span style={{ color: "var(--text-secondary)", fontSize: 12 }}>
          {percentFormat.format(percent)}% من الحد · آخر قراءة: {new Date(usage.checkedAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
        </span>
        <button
          type="button"
          onClick={() => void loadUsage()}
          disabled={isRefreshing}
          className="btn btn-sm btn-secondary"
        >
          {isRefreshing ? "جارٍ التحديث…" : "تحديث الآن"}
        </button>
      </div>

      {reachedWarning ? (
        <div role="alert" style={{ color: "#fecaca", fontSize: 13, fontWeight: 700 }}>
          تنبيه: وصل استهلاك النقل إلى ٤ جيجابايت. المتبقي حتى حد ٥ جيجابايت نحو {formatBytes(Math.max(0, usage.limitBytes - usage.usedBytes))}.
          قلّل نقل البيانات لتجنب توقف Neon.
        </div>
      ) : (
        <div style={{ color: "var(--text-secondary)", fontSize: 12 }}>
          يظهر تنبيه الحد عند ٤ جيجابايت؛ المؤشر يعرض الاستهلاك الحالي قبلها أيضًا.
        </div>
      )}
      <div style={{ color: "var(--text-muted)", fontSize: 11 }}>
        القراءة من Neon API؛ الواجهة تتحقق كل دقيقة، وقد يتأخر تحديث بيانات Neon نفسها قليلًا.
      </div>
    </section>
  );
}

