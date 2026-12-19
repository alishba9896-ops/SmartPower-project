import { useState } from "react";
import { api } from "../api.js";
import { Card, CategoryBadge, Meter, Notice, PageHeader, Stat, fmt } from "../ui.jsx";

function Plan({ plan, inverter, battery }) {
  return (
    <Card title={plan.title}>
      {plan.selected.length === 0 ? <p className="muted">No appliance can be supported with these limits.</p> : (
        <div className="scroll"><table>
          <thead><tr><th>Appliance</th><th>Importance</th><th className="num">Qty</th><th className="num">Watts</th><th className="num">kWh</th></tr></thead>
          <tbody>{plan.selected.map((i) => <tr key={i.name}><td><b>{i.name}</b></td><td><CategoryBadge value={i.importance} /></td><td className="num">{i.quantity}</td><td className="num">{fmt(i.power_w, 0)}</td><td className="num">{fmt(i.energy_kwh)}</td></tr>)}</tbody>
        </table></div>
      )}
      <Meter label="Inverter" used={plan.total_w} total={inverter} unit="W" />
      <Meter label="Battery" used={plan.energy_kwh} total={battery} unit="kWh" />
      <p>Remaining: <b>{fmt(plan.remaining_w, 0)} W</b> inverter headroom · <b>{fmt(plan.remaining_kwh)} kWh</b> battery energy
        {plan.max_runtime_h !== null && <> · max runtime at this load ≈ <b>{fmt(plan.max_runtime_h, 1)} h</b> (ideal)</>}</p>
      {plan.essentials_total > 0 && <p>Essential appliances covered: <b>{plan.essentials_covered} of {plan.essentials_total}</b></p>}
      {plan.excluded.length > 0 && (
        <details><summary><b>Excluded appliances ({plan.excluded.length})</b></summary>
          <ul className="clean">{plan.excluded.map((x) => <li key={x.name}><b>{x.name}</b> ({x.importance}): {x.reason}</li>)}</ul></details>
      )}
      <p className="muted">Limits respected: {plan.valid ? "YES" : "NO (internal error)"}</p>
    </Card>
  );
}

export default function Backup() {
  const [form, setForm] = useState({ inverter_w: "1000", battery_kwh: "3", hours: "4" });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const run = async (e) => {
    e.preventDefault(); setError(null);
    try { setResult(await api.post("/backup", form)); } catch (err) { setResult(null); setError(err.message); }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <>
      <PageHeader title="Power Outage Backup Planner" subtitle="Knapsack search: pick the best appliances within your inverter and battery limits" />
      <Card title="Your backup system">
        <form className="row" onSubmit={run}>
          <label>Inverter power (W)<input type="number" step="any" min="0" value={form.inverter_w} onChange={set("inverter_w")} required /></label>
          <label>Battery energy (kWh)<input type="number" step="any" min="0" value={form.battery_kwh} onChange={set("battery_kwh")} required /></label>
          <label>Backup duration (hours)<input type="number" step="any" min="0" value={form.hours} onChange={set("hours")} required /></label>
          <button className="btn primary" type="submit">Create plans</button>
        </form>
      </Card>
      {error && <Notice tone="error">{error}</Notice>}
      {result && (
        <>
          <div className="grid g3" style={{ marginBottom: 20 }}>
            <Stat label="Usable load limit" value={`${fmt(result.usable_w, 0)} W`} hint={`limited by ${result.binding}`} />
            <Stat label="Inverter" value={`${fmt(result.inverter_w, 0)} W`} tone="blue" />
            <Stat label="Battery" value={`${fmt(result.battery_kwh)} kWh for ${fmt(result.hours, 1)} h`} tone="purple" />
          </div>
          {result.essential_shortfall_w !== null && <Notice tone="warn"><b>Warning:</b> your Essential appliances together need about {fmt(result.essential_shortfall_w, 0)} W more than the usable limit. Consider a larger inverter or battery, or a shorter duration.</Notice>}
          <div className="grid g2">{result.plans.map((p) => <Plan key={p.title} plan={p} inverter={result.inverter_w} battery={result.battery_kwh} />)}</div>
          <Notice tone="warn"><b>Safety notes</b><ul className="clean">{result.safety_notes.map((n) => <li key={n}>{n}</li>)}</ul>Appliances are assumed to run non-stop for the whole backup time.</Notice>
        </>
      )}
    </>
  );
}
