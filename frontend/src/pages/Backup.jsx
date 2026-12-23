import { useState } from "react";
import { api } from "../api.js";
import { Card, CategoryBadge, Meter, Notice, PageHeader, Stat, fmt } from "../ui.jsx";
import { useLanguage } from "../i18n.jsx";

function Plan({ plan, inverter, battery }) {
  const { t } = useLanguage();
  return (
    <Card title={t(plan.title)}>
      {plan.selected.length === 0 ? <p className="muted">{t("No appliance can be supported with these limits.")}</p> : (
        <div className="scroll"><table>
          <thead><tr><th>{t("Appliance")}</th><th>{t("Importance")}</th><th className="num">{t("Qty")}</th><th className="num">{t("Watts")}</th><th className="num">kWh</th></tr></thead>
          <tbody>{plan.selected.map((i) => <tr key={i.name}><td><b>{i.name}</b></td><td><CategoryBadge value={i.importance} /></td><td className="num">{i.quantity}</td><td className="num">{fmt(i.power_w, 0)}</td><td className="num">{fmt(i.energy_kwh)}</td></tr>)}</tbody>
        </table></div>
      )}
      <Meter label="Inverter" used={plan.total_w} total={inverter} unit="W" />
      <Meter label="Battery" used={plan.energy_kwh} total={battery} unit="kWh" />
      <p>{t("Remaining:")} <b>{fmt(plan.remaining_w, 0)} W</b> {t("inverter headroom")} · <b>{fmt(plan.remaining_kwh)} kWh</b> {t("battery energy")}
        {plan.max_runtime_h !== null && <> · {t("max runtime at this load ≈")} <b>{fmt(plan.max_runtime_h, 1)} h</b> {t("(ideal)")}</>}</p>
      {plan.essentials_total > 0 && <p>{t("Essential appliances covered:")} <b>{plan.essentials_covered} {t("of")} {plan.essentials_total}</b></p>}
      {plan.excluded.length > 0 && (
        <details><summary><b>{t("Excluded appliances ({{count}})", { count: plan.excluded.length })}</b></summary>
          <ul className="clean">{plan.excluded.map((x) => <li key={x.name}><b>{x.name}</b> ({t(x.importance)}): {t(x.reason)}</li>)}</ul></details>
      )}
      <p className="muted">{t("Limits respected:")} {t(plan.valid ? "YES" : "NO (internal error)")}</p>
    </Card>
  );
}

export default function Backup() {
  const { t } = useLanguage();
  const [form, setForm] = useState({ inverter_w: "1000", battery_kwh: "3", hours: "4" });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const run = async (e) => {
    e.preventDefault(); setError(null);
    try { setResult(await api.post("/backup", form)); } catch (err) { setResult(null); setError(t(err.message)); }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <>
      <PageHeader title={t("Power Outage Backup Planner")} subtitle={t("Knapsack search: pick the best appliances within your inverter and battery limits")} />
      <Card title={t("Your backup system")}>
        <form className="row" onSubmit={run}>
          <label>{t("Inverter power (W)")}<input type="number" step="any" min="0" value={form.inverter_w} onChange={set("inverter_w")} required /></label>
          <label>{t("Battery energy (kWh)")}<input type="number" step="any" min="0" value={form.battery_kwh} onChange={set("battery_kwh")} required /></label>
          <label>{t("Backup duration (hours)")}<input type="number" step="any" min="0" value={form.hours} onChange={set("hours")} required /></label>
          <button className="btn primary" type="submit">{t("Create plans")}</button>
        </form>
      </Card>
      {error && <Notice tone="error">{error}</Notice>}
      {result && (
        <>
          <div className="grid g3" style={{ marginBottom: 20 }}>
            <Stat label={t("Usable load limit")} value={`${fmt(result.usable_w, 0)} W`} hint={t("limited by {{binding}}", { binding: t(result.binding) })} />
            <Stat label={t("Inverter")} value={`${fmt(result.inverter_w, 0)} W`} tone="blue" />
            <Stat label={t("Battery")} value={`${fmt(result.battery_kwh)} kWh for ${fmt(result.hours, 1)} h`} tone="purple" />
          </div>
          {result.essential_shortfall_w !== null && <Notice tone="warn"><b>{t("Warning:")}</b> {t("your Essential appliances together need about {{watts}} W more than the usable limit. Consider a larger inverter or battery, or a shorter duration.", { watts: fmt(result.essential_shortfall_w, 0) })}</Notice>}
          <div className="grid g2">{result.plans.map((p) => <Plan key={p.title} plan={p} inverter={result.inverter_w} battery={result.battery_kwh} />)}</div>
          <Notice tone="warn"><b>{t("Safety notes")}</b><ul className="clean">{result.safety_notes.map((n) => <li key={n}>{t(n)}</li>)}</ul>{t("Appliances are assumed to run non-stop for the whole backup time.")}</Notice>
        </>
      )}
    </>
  );
}
