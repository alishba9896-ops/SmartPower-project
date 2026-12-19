import { useEffect, useState } from "react";
import { api } from "../api.js";
import { Card, ErrorBox, Loading, Notice, PageHeader, Stat, fmt, money, useFetch } from "../ui.jsx";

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
    <>
      <PageHeader title="Electricity Bill Estimation" subtitle="Cost = kWh × your tariff per kWh" />
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <Card title="Tariff">
        <form className="row" onSubmit={save}>
          <label>Tariff per kWh<input type="number" step="any" min="0" value={form.tariff} onChange={(e) => setForm({ ...form, tariff: e.target.value })} required /></label>
          <label>Currency (e.g. PKR, $)<input value={form.currency} maxLength="8" onChange={(e) => setForm({ ...form, currency: e.target.value })} /></label>
          <button className="btn primary" type="submit">Save tariff</button>
        </form>
      </Card>
      {!data.totals ? (
        <Notice tone="warn">{data.tariff === null ? "Enter your tariff above to see the estimate." : "Add appliances to see the estimate."}
          {data.tariff !== null && <> <button className="btn small" onClick={() => go("appliances")}>Add appliances</button></>}</Notice>
      ) : (
        <>
          <div className="grid g3" style={{ marginBottom: 20 }}>
            <Stat label="Estimated daily cost" value={money(data.totals.daily, c)} />
            <Stat label="Estimated weekly cost" value={money(data.totals.weekly, c)} tone="blue" />
            <Stat label="Estimated monthly cost" value={money(data.totals.monthly, c)} hint="30-day month" tone="purple" />
          </div>
          {data.from_readings && <Notice tone="info">Based on your real meter readings ({fmt(data.from_readings.average_kwh)} kWh/day average): about <b>{money(data.from_readings.monthly_cost, c)}</b> per month.</Notice>}
          <Card title="Cost contribution of each appliance">
            <div className="scroll"><table>
              <thead><tr><th>Appliance</th><th className="num">kWh/day</th><th className="num">Daily</th><th className="num">Weekly</th><th className="num">Monthly</th><th>Share</th></tr></thead>
              <tbody>{data.rows.map((r) => (
                <tr key={r.name}><td><b>{r.name}</b></td><td className="num">{fmt(r.daily_kwh)}</td><td className="num">{fmt(r.daily_cost)}</td><td className="num">{fmt(r.weekly_cost)}</td><td className="num">{fmt(r.monthly_cost)}</td>
                  <td><div className="share"><div style={{ width: `${r.share_pct}%` }} /></div></td></tr>))}</tbody>
            </table></div>
          </Card>
        </>
      )}
      <Notice tone="warn"><b>Note:</b> {data.disclaimer}</Notice>
    </>
  );
}
