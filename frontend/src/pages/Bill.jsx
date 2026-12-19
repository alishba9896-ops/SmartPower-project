import { useEffect, useState } from "react";
import { api } from "../api.js";
import { Card, ErrorBox, Loading, Notice, Stat, fmt, money, useFetch } from "../ui.jsx";

export default function Bill({ go }) {
  const { data, error, loading, reload } = useFetch("/bill");
  const [form, setForm] = useState({ tariff: "", currency: "" });
  const [message, setMessage] = useState(null);
  useEffect(() => { if (data) setForm({ tariff: data.tariff ?? "", currency: data.currency ?? "" }); }, [data]);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;

  const save = async (e) => {
    e.preventDefault();
    try { await api.put("/settings", form); setMessage({ tone: "ok", text: "Tariff saved." }); reload(); }
    catch (err) { setMessage({ tone: "error", text: err.message }); }
  };
  const c = data.currency;
  return (
    <div className="bill-page">
      <header className="bill-hero">
        <div>
          <div className="bill-kicker"><span /> ESTIMATE WORKSPACE</div>
          <h1>Electricity bill <span>estimator</span></h1>
          <p>See how everyday energy use adds up, with a clear cost outlook.</p>
        </div>
        <div className="bill-hero-icon" aria-hidden="true">⚡</div>
      </header>
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <Card title="Your energy rate" className="bill-tariff-card">
        <form className="row bill-form" onSubmit={save}>
          <label>Tariff per kWh<input type="number" step="any" min="0" value={form.tariff} onChange={(e) => setForm({ ...form, tariff: e.target.value })} required /></label>
          <label>Currency (e.g. PKR, $)<input value={form.currency} maxLength="8" onChange={(e) => setForm({ ...form, currency: e.target.value })} /></label>
          <button className="btn primary bill-save" type="submit">Save tariff</button>
        </form>
      </Card>
      {!data.totals ? (
        <Notice tone="warn">{data.tariff === null ? "Enter your tariff above to see the estimate." : "Add appliances to see the estimate."}
          {data.tariff !== null && <> <button className="btn small" onClick={() => go("appliances")}>Add appliances</button></>}</Notice>
      ) : (
        <>
          <div className="grid g3 bill-stats" style={{ marginBottom: 20 }}>
            <Stat label="Estimated daily cost" value={money(data.totals.daily, c)} />
            <Stat label="Estimated weekly cost" value={money(data.totals.weekly, c)} tone="blue" />
            <Stat label="Estimated monthly cost" value={money(data.totals.monthly, c)} hint="30-day month" tone="purple" />
          </div>
          {data.from_readings && <Notice tone="info">Based on your real meter readings ({fmt(data.from_readings.average_kwh)} kWh/day average): about <b>{money(data.from_readings.monthly_cost, c)}</b> per month.</Notice>}
          <Card title="Where your energy cost goes" className="bill-breakdown">
            <div className="scroll"><table>
              <thead><tr><th>Appliance</th><th className="num">kWh/day</th><th className="num">Daily</th><th className="num">Weekly</th><th className="num">Monthly</th><th>Share</th></tr></thead>
              <tbody>{data.rows.map((r, index) => (
                <tr key={r.name} style={{ "--row-index": index }}><td><b>{r.name}</b></td><td className="num">{fmt(r.daily_kwh)}</td><td className="num">{fmt(r.daily_cost)}</td><td className="num">{fmt(r.weekly_cost)}</td><td className="num">{fmt(r.monthly_cost)}</td>
                  <td><div className="share" role="img" aria-label={`${fmt(r.share_pct, 1)}% of total cost`}><div style={{ width: `${r.share_pct}%` }} /></div></td></tr>))}</tbody>
            </table></div>
          </Card>
        </>
      )}
      <Notice tone="warn"><b>Note:</b> {data.disclaimer}</Notice>
    </div>
  );
}
