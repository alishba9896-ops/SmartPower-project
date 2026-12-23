import { useEffect, useState } from "react";
import { api } from "../api.js";
import { Card, ErrorBox, Loading, Notice, PageHeader, useFetch } from "../ui.jsx";
import { useLanguage } from "../i18n.jsx";

export default function Settings() {
  const { t } = useLanguage();
  const { data, error, loading, reload } = useFetch("/settings");
  const [budget, setBudget] = useState("");
  const [message, setMessage] = useState(null);
  const [confirmText, setConfirmText] = useState("");
  useEffect(() => { if (data) setBudget(data.budget_kwh ?? ""); }, [data]);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;

  const saveBudget = async (e) => {
    e.preventDefault();
    try { await api.put("/settings", { budget_kwh: budget }); setMessage({ tone: "ok", text: t("Monthly budget saved.") }); reload(); }
    catch (err) { setMessage({ tone: "error", text: t(err.message) }); }
  };
  const exportAll = async () => {
    try {
      const all = await api.get("/export");
      const url = URL.createObjectURL(new Blob([JSON.stringify(all, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url; link.download = "smartpower-my-data.json"; link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { setMessage({ tone: "error", text: t(err.message) }); }
  };
  const eraseAll = async () => {
    try { await api.del("/data"); setConfirmText(""); setMessage({ tone: "ok", text: t("All stored data was erased.") }); reload(); }
    catch (err) { setMessage({ tone: "error", text: t(err.message) }); }
  };

  return (
    <>
      <PageHeader title={t("Settings and privacy")} subtitle={t("Your budget, your data, your control")} />
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <Card title={t("Monthly electricity budget")}>
        <form className="row" onSubmit={saveBudget}>
          <label>{t("Budget (kWh per month)")}<input type="number" min="0" step="any" value={budget} onChange={(e) => setBudget(e.target.value)} required /></label>
          <button className="btn primary" type="submit">{t("Save budget")}</button>
        </form>
        <p className="muted">{t("The dashboard compares your month-to-date use with this budget and warns you when the projected total exceeds it.")}</p>
      </Card>
      <div className="grid g2">
        <Card title={t("Where your data lives")}>
          <ul className="clean">
            <li>{t("Your household data is stored in Supabase in a workspace isolated to your signed-in account.")}</li>
            <li>{t("Supabase handles account authentication. SmartPower's energy analysis runs in this application; it does not send household data to an AI service.")}</li>
            <li>{t("Only household totals are stored: no names, addresses or meter numbers.")}</li>
          </ul>
          <button className="btn" onClick={exportAll}>{t("Download all my data (JSON)")}</button>
        </Card>
        <Card title={t("Erase everything")}>
          <p>{t("This permanently deletes appliances, readings, forecasts and settings. Download a copy first if you may need it.")}</p>
          <form className="row" onSubmit={(e) => { e.preventDefault(); eraseAll(); }}>
            <label>{t("Type ERASE to confirm")}<input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" /></label>
            <button className="btn danger" type="submit" disabled={confirmText !== "ERASE"}>{t("Erase all data")}</button>
          </form>
        </Card>
      </div>
    </>
  );
}
