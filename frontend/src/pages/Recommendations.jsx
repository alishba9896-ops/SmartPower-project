import { useState } from "react";
import { Card, ErrorBox, Loading, Notice, PageHeader, Stat, fmt, money, useFetch } from "../ui.jsx";
import { useLanguage } from "../i18n.jsx";

function WhatIf({ currency, tariff }) {
  const { t } = useLanguage();
  const { data } = useFetch("/appliances");
  const [cut, setCut] = useState({});
  if (!data || data.appliances.length === 0) return null;
  const items = [...data.appliances].sort((a, b) => b.daily_kwh - a.daily_kwh).slice(0, 6);
  const saved = items.reduce((sum, a) => sum + a.daily_kwh * ((cut[a.id] || 0) / 100), 0);
  const month = saved * 30;
  return (
    <Card title={t("What-if simulator")}>
      <p className="muted">{t("Drag a slider to see what happens if you run an appliance for fewer hours each day.")}</p>
      {items.map((a) => (
        <label className="slider" key={a.id}>
          <span><b>{a.name}</b> · {t("{{hours}} h/day now", { hours: fmt(a.hours, 1) })}</span>
          <input type="range" min="0" max="100" step="5" value={cut[a.id] || 0} onChange={(e) => setCut({ ...cut, [a.id]: Number(e.target.value) })} aria-label={t("Reduce {{name}} usage", { name: a.name })} />
          <span className="num">−{cut[a.id] || 0}% → {fmt(a.hours * (1 - (cut[a.id] || 0) / 100), 1)} h/day</span>
        </label>
      ))}
      <div className="grid g3" style={{ marginTop: 14 }}>
        <Stat label={t("Saved per day")} value={`${fmt(saved)} kWh`} tone="blue" />
        <Stat label={t("Saved per month")} value={`${fmt(month, 1)} kWh`} />
        <Stat label={t("Money saved per month")} value={tariff ? money(month * tariff, currency) : t("Set tariff")} tone="purple" />
      </div>
    </Card>
  );
}

export default function Recommendations({ go }) {
  const { t } = useLanguage();
  const { data, error, loading, reload } = useFetch("/recommendations");
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const head = (
    <PageHeader title={t("Energy-Saving Recommendations")} subtitle={t("Rule-based advice adapts to your appliances, readings, and monthly budget.")}>
      <button className="btn" type="button" onClick={reload}>{t("Refresh advice")}</button>
    </PageHeader>
  );
  if (data.status === "no_appliances") {
    return <>{head}<Card className="empty"><h3>{t("No appliances yet")}</h3><p>{t("Advice is built from your appliance list.")}</p><button className="btn primary" onClick={() => go("appliances")}>{t("Add appliances")}</button></Card></>;
  }
  return (
    <>
      {head}
      <div className="grid g3" style={{ marginBottom: 20 }}>
        <Stat label={t("Estimated use now")} value={`${fmt(data.estimated_daily)} kWh/day`} tone="blue" />
        <Stat label={t("Potential saving")} value={`${fmt(data.total_saving_day)} kWh/day`} hint={t("≈ {{value}} kWh per month", { value: fmt(data.total_saving_month, 1) })} />
        <Stat label={t("Money saved per month")} value={data.money_per_month === null ? t("Set tariff") : money(data.money_per_month, data.currency)} hint={t("energy charge only")} tone="purple" />
      </div>
      <Card>
        {data.recommendations.length === 0 ? <p className="muted">{t("Your usage already looks efficient. Keep your records up to date for new advice.")}</p> :
          data.recommendations.map((r, i) => (
            <div className="rec" key={i}>
              <h4>{i + 1}. {t(r.title)}</h4>
              <p><b>{t("Why:")}</b> {t(r.reason)}</p>
              {r.saving !== null && r.saving !== undefined && !r.extra && <p style={{ color: "#16794a" }}><b>{t("Estimated saving: {{value}} kWh/day", { value: fmt(r.saving) })}</b> ({t("about {{value}} kWh/month", { value: fmt(r.saving * 30, 1) })})</p>}
            </div>
          ))}
      </Card>
      <WhatIf currency={data.currency} tariff={data.money_per_month !== null && data.total_saving_month > 0 ? data.money_per_month / data.total_saving_month : null} />
      <Notice tone="info">{t("Savings are estimates from your recorded appliances and hours. Only the best saving per appliance is counted, so nothing is counted twice.")}</Notice>
    </>
  );
}
