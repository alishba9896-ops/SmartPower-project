import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";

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
  return (
    <div className="page-head">
      <div><h1>{title}</h1>{subtitle && <p className="muted">{subtitle}</p>}</div>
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

export const categoryTone = { High: "red", Normal: "green", Low: "blue", Essential: "purple", Important: "amber", Optional: "teal" };
export const CategoryBadge = ({ value }) => <Badge tone={categoryTone[value] || "gray"}>{value}</Badge>;

export const SyntheticNotice = () => (
  <Notice tone="warn"><b>Demo data in use.</b> Some readings are DUMMY (synthetic) records for demonstration. They are not real household readings.</Notice>
);

export function Loading() { return <div className="loading"><span className="spinner" /> Loading…</div>; }
export const ErrorBox = ({ message }) => <Notice tone="error">{message}</Notice>;

// Shown when a feature has no data yet; offers to load the dummy dataset.
export function LoadDummy({ onDone, label = "Load dummy dataset" }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const run = async () => {
    setBusy(true); setError(null);
    try { await api.post("/sample", {}); onDone(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  return (
    <div>
      <button className="btn primary" onClick={run} disabled={busy}>{busy ? "Loading…" : label}</button>
      {error && <ErrorBox message={error} />}
    </div>
  );
}

export const Meter = ({ label, used, total, unit }) => {
  const pct = total > 0 ? Math.min((used / total) * 100, 100) : 0;
  const tone = pct < 70 ? "green" : pct < 90 ? "amber" : "red";
  return (
    <div className="meter">
      <div className="meter-top"><span>{label}</span><span>{fmt(used, unit === "kWh" ? 2 : 0)} / {fmt(total, unit === "kWh" ? 2 : 0)} {unit} ({pct.toFixed(0)}%)</span></div>
      <div className="meter-bar"><div className={`meter-fill ${tone}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
};
