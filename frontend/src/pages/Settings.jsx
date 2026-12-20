import { useEffect, useState } from "react";
import { api } from "../api.js";
import { Card, ErrorBox, Loading, Notice, PageHeader, useFetch } from "../ui.jsx";

export default function Settings() {
  const { data, error, loading, reload } = useFetch("/settings");
  const [budget, setBudget] = useState("");
  const [message, setMessage] = useState(null);
  const [confirmText, setConfirmText] = useState("");
  useEffect(() => { if (data) setBudget(data.budget_kwh ?? ""); }, [data]);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;

  const saveBudget = async (e) => {
    e.preventDefault();
    try { await api.put("/settings", { budget_kwh: budget }); setMessage({ tone: "ok", text: "Monthly budget saved." }); reload(); }
    catch (err) { setMessage({ tone: "error", text: err.message }); }
  };
  const exportAll = async () => {
    try {
      const all = await api.get("/export");
      const url = URL.createObjectURL(new Blob([JSON.stringify(all, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url; link.download = "smartpower-my-data.json"; link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { setMessage({ tone: "error", text: err.message }); }
  };
  const eraseAll = async () => {
    try { await api.del("/data"); setConfirmText(""); setMessage({ tone: "ok", text: "All stored data was erased." }); reload(); }
    catch (err) { setMessage({ tone: "error", text: err.message }); }
  };

  return (
    <>
      <PageHeader title="Settings and privacy" subtitle="Your budget, your data, your control" />
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <Card title="Monthly electricity budget">
        <form className="row" onSubmit={saveBudget}>
          <label>Budget (kWh per month)<input type="number" min="0" step="any" value={budget} onChange={(e) => setBudget(e.target.value)} required /></label>
          <button className="btn primary" type="submit">Save budget</button>
        </form>
        <p className="muted">The dashboard compares your month-to-date use with this budget and warns you when the projected total exceeds it.</p>
      </Card>
      <div className="grid g2">
        <Card title="Where your data lives">
          <ul className="clean">
            <li>Your household data is stored as CSV/JSON files on the SmartPower server, in a workspace isolated to your signed-in account.</li>
            <li>Supabase handles account authentication. SmartPower's energy analysis runs in this application; it does not send household data to an AI service.</li>
            <li>Only household totals are stored: no names, addresses or meter numbers.</li>
          </ul>
          <button className="btn" onClick={exportAll}>Download all my data (JSON)</button>
        </Card>
        <Card title="Erase everything">
          <p>This permanently deletes appliances, readings, forecasts and settings. Download a copy first if you may need it.</p>
          <form className="row" onSubmit={(e) => { e.preventDefault(); eraseAll(); }}>
            <label>Type ERASE to confirm<input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" /></label>
            <button className="btn danger" type="submit" disabled={confirmText !== "ERASE"}>Erase all data</button>
          </form>
        </Card>
      </div>
    </>
  );
}
