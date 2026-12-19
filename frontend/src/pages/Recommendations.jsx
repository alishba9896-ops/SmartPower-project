import { Card, ErrorBox, Loading, Notice, PageHeader, Stat, SyntheticNotice, fmt, money, useFetch } from "../ui.jsx";

export default function Recommendations({ go }) {
  const { data, error, loading } = useFetch("/recommendations");
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const head = <PageHeader title="Energy-Saving Recommendations" subtitle="Personal advice based on your own appliances and readings" />;
  if (data.status === "no_appliances") {
    return <>{head}<Card className="empty"><h3>No appliances yet</h3><p>Advice is built from your appliance list.</p><button className="btn primary" onClick={() => go("appliances")}>Add appliances</button></Card></>;
  }
  return (
    <>
      {head}
      {data.synthetic && <SyntheticNotice />}
      <div className="grid g3" style={{ marginBottom: 20 }}>
        <Stat label="Estimated use now" value={`${fmt(data.estimated_daily)} kWh/day`} tone="blue" />
        <Stat label="Potential saving" value={`${fmt(data.total_saving_day)} kWh/day`} hint={`≈ ${fmt(data.total_saving_month, 1)} kWh per month`} />
        <Stat label="Money saved per month" value={data.money_per_month === null ? "Set tariff" : money(data.money_per_month, data.currency)} hint="energy charge only" tone="purple" />
      </div>
      <Card>
        {data.recommendations.length === 0 ? <p className="muted">Your usage already looks efficient. Keep your records up to date for new advice.</p> :
          data.recommendations.map((r, i) => (
            <div className="rec" key={i}>
              <h4>{i + 1}. {r.title}</h4>
              <p><b>Why:</b> {r.reason}</p>
              {r.saving !== null && r.saving !== undefined && !r.extra && <p style={{ color: "#16794a" }}><b>Estimated saving: {fmt(r.saving)} kWh/day</b> (about {fmt(r.saving * 30, 1)} kWh/month)</p>}
            </div>
          ))}
      </Card>
      <Notice tone="info">Savings are estimates from your recorded appliances and hours. Only the best saving per appliance is counted, so nothing is counted twice.</Notice>
    </>
  );
}
