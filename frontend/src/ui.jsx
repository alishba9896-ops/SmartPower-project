import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { useLanguage } from "./i18n.jsx";

// Loads data from the API and lets a page reload it after changes.
export function useFetch(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true }));
    api.get(path)
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => setState({ data: null, error: error.message, loading: false }));
  }, [path]);
  useEffect(load, [load]);
  return { ...state, reload: load };
}

export const fmt = (value, digits = 2) =>
  value === null || value === undefined ? "–" : Number(value).toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const money = (value, currency = "") => (value === null || value === undefined ? "–" : `${currency} ${fmt(value)}`.trim());

export function PageHeader({ title, subtitle, children }) {
  const { t } = useLanguage();
  return (
    <div className="page-head">
      <div className="page-heading">
        <span className="page-kicker">{t("SMARTPOWER WORKSPACE")}</span>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}

export const Card = ({ title, children, className = "" }) => (
  <section className={`card ${className}`}>{title && <h3>{title}</h3>}{children}</section>
);

export const Stat = ({ label, value, hint, tone }) => (
  <div className={`stat ${tone || ""}`}><span>{label}</span><strong>{value}</strong>{hint && <small>{hint}</small>}</div>
);

export const Notice = ({ tone = "info", children }) => <div className={`notice ${tone}`}>{children}</div>;
export const Badge = ({ tone = "gray", children }) => <span className={`badge ${tone}`}>{children}</span>;

export function ConfirmDialog({ title, message, confirmLabel = "Confirm", cancelLabel = "Cancel", danger = false, onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);
  const busyRef = useRef(false);
  const onCancelRef = useRef(onCancel);
  const [busy, setBusy] = useState(false);
  onCancelRef.current = onCancel;

  useEffect(() => {
    const previousFocus = document.activeElement;
    cancelRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !busyRef.current) {
        event.preventDefault();
        onCancelRef.current();
      }
      if (event.key === "Tab") {
        event.preventDefault();
        (document.activeElement === cancelRef.current ? confirmRef.current : cancelRef.current)?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus?.();
    };
  }, []);

  const confirm = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await onConfirm();
      onCancel();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="confirm-backdrop">
      <section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message">
        <div className={`confirm-icon${danger ? " danger" : ""}`} aria-hidden="true">{danger ? "!" : "?"}</div>
        <h2 id="confirm-title">{title}</h2>
        <p id="confirm-message">{message}</p>
        <div className="confirm-actions">
          <button ref={cancelRef} className="btn" type="button" onClick={onCancel} disabled={busy}>{cancelLabel}</button>
          <button ref={confirmRef} className={`btn${danger ? " danger" : " primary"}`} type="button" onClick={confirm} disabled={busy}>
            {busy ? "Please wait…" : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}

export const categoryTone = { High: "red", Normal: "green", Low: "blue", Essential: "purple", Important: "amber", Optional: "teal" };
export function CategoryBadge({ value }) {
  const { t } = useLanguage();
  return <Badge tone={categoryTone[value] || "gray"}>{t(value)}</Badge>;
}

export function Loading() {
  const { t } = useLanguage();
  return <div className="loading"><span className="spinner" /> {t("Loading…")}</div>;
}
export const ErrorBox = ({ message }) => <Notice tone="error">{message}</Notice>;

export function Meter({ label, used, total, unit }) {
  const { t } = useLanguage();
  const pct = total > 0 ? Math.min((used / total) * 100, 100) : 0;
  const tone = pct < 70 ? "green" : pct < 90 ? "amber" : "red";
  return (
    <div className="meter">
      <div className="meter-top"><span>{t(label)}</span><span>{fmt(used, unit === "kWh" ? 2 : 0)} / {fmt(total, unit === "kWh" ? 2 : 0)} {unit} ({pct.toFixed(0)}%)</span></div>
      <div className="meter-bar"><div className={`meter-fill ${tone}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}
