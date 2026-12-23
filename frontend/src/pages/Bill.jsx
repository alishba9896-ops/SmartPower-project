import { useEffect, useState } from "react";
import { api } from "../api.js";
import { Card, ErrorBox, Loading, Notice, Stat, fmt, money, useFetch } from "../ui.jsx";
import { useLanguage } from "../i18n.jsx";

export default function Bill({ go }) {
  const { t } = useLanguage();
  const { data, error, loading, reload } = useFetch("/bill");
  const [form, setForm] = useState({ tariff: "", currency: "" });
  const [message, setMessage] = useState(null);
  useEffect(() => { if (data) setForm({ tariff: data.tariff ?? "", currency: data.currency ?? "" }); }, [data]);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;

  const save = async (e) => {
    e.preventDefault();
    try { await api.put("/settings", form); setMessage({ tone: "ok", text: t("Tariff saved.") }); reload(); }
    catch (err) { setMessage({ tone: "error", text: t(err.message) }); }
  };
  const c = data.currency;
  return (
    <div className="bill-page">
      <header className="bill-hero">
        <div>
          <div className="bill-kicker"><span /> {t("ESTIMATE WORKSPACE")}</div>
          <h1>{t("Electricity bill estimator")}</h1>
          <p>{t("See how everyday energy use adds up, with a clear cost outlook.")}</p>
        </div>
        <div className="bill-hero-icon" aria-hidden="true">⚡</div>
      </header>
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <Card title={t("Your energy rate")} className="bill-tariff-card">
        <form className="row bill-form" onSubmit={save}>
          <label>{t("Tariff per kWh")}<input type="number" step="any" min="0" value={form.tariff} onChange={(e) => setForm({ ...form, tariff: e.target.value })} required /></label>
          <label>{t("Currency (e.g. PKR, $)")}<input value={form.currency} maxLength="8" onChange={(e) => setForm({ ...form, currency: e.target.value })} /></label>
          <button className="btn primary bill-save" type="submit">{t("Save tariff")}</button>
        </form>
      </Card>
      {!data.totals ? (
        <Notice tone="warn">{data.tariff === null ? t("Enter your tariff above to see the estimate.") : t("Add appliances to see the estimate.")}
          {data.tariff !== null && <> <button className="btn small" onClick={() => go("appliances")}>{t("Add appliances")}</button></>}</Notice>
      ) : (
        <>
          <div className="grid g3 bill-stats" style={{ marginBottom: 20 }}>
            <Stat label={t("Estimated daily cost")} value={money(data.totals.daily, c)} />
            <Stat label={t("Estimated weekly cost")} value={money(data.totals.weekly, c)} tone="blue" />
            <Stat label={t("Estimated monthly cost")} value={money(data.totals.monthly, c)} hint={t("30-day month")} tone="purple" />
          </div>
          {data.from_readings && <Notice tone="info">{t("Based on your real meter readings ({{average}} kWh/day average): about {{cost}} per month.", {
            average: fmt(data.from_readings.average_kwh),
            cost: money(data.from_readings.monthly_cost, c),
          })}</Notice>}
          <Card title={t("Where your energy cost goes")} className="bill-breakdown">
            <div className="scroll"><table>
              <thead><tr><th>{t("Appliance")}</th><th className="num">{t("kWh/day")}</th><th className="num">{t("Daily")}</th><th className="num">{t("Weekly")}</th><th className="num">{t("Monthly")}</th><th>{t("Share")}</th></tr></thead>
              <tbody>{data.rows.map((r, index) => (
                <tr key={r.name} style={{ "--row-index": index }}><td><b>{r.name}</b></td><td className="num">{fmt(r.daily_kwh)}</td><td className="num">{fmt(r.daily_cost)}</td><td className="num">{fmt(r.weekly_cost)}</td><td className="num">{fmt(r.monthly_cost)}</td>
                  <td><div className="share" role="img" aria-label={t("{{percent}}% of total cost", { percent: fmt(r.share_pct, 1) })}><div style={{ width: `${r.share_pct}%` }} /></div></td></tr>))}</tbody>
            </table></div>
          </Card>
        </>
      )}
      <Notice tone="warn"><b>{t("Note:")}</b> {t(data.disclaimer)}</Notice>
    </div>
  );
}
