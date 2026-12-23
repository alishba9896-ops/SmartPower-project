import { CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Card, ErrorBox, Loading, Notice, PageHeader, Stat, fmt, money, useFetch } from "../ui.jsx";
import { useLanguage } from "../i18n.jsx";

export function NeedData({ result }) {
  const { t } = useLanguage();
  if (result.status === "no_data") {
    return <Card className="empty"><h3>{t("No readings yet")}</h3><p>{t("Record daily meter readings (or import a CSV) so the model has history to learn from.")}</p></Card>;
  }
  return (
    <Notice tone="warn">
      {t("Not enough history yet: {{usable}} usable day(s), at least {{needed}} needed ({{readings}} readings stored). Add about 3 weeks of consecutive daily readings.", {
        usable: result.usable,
        needed: result.needed,
        readings: result.readings,
      })}
    </Notice>
  );
}

export default function Prediction() {
  const { t } = useLanguage();
  const { data, error, loading } = useFetch("/prediction");
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const head = <PageHeader title={t("Your electricity forecast")} subtitle={t("A simple estimate for the next 7 days, based on your past meter readings. It is not a guaranteed bill or a promise of exact usage.")} />;
  if (data.status !== "ok") return <>{head}<NeedData result={data} /></>;

  const chart = [
    ...data.history.map((h) => ({ date: h.date, [t("Recorded use")]: h.kwh })),
    ...data.forecast.map((f) => ({ date: f.date, [t("Estimated use")]: f.kwh })),
  ];
  const tone = { Good: "green", Moderate: "amber", Low: "red" }[data.reliability];
  return (
    <>
      {head}
      <Notice tone="info">
        <strong>{t("How to read this page")}</strong>
        <p>{t("The chart shows your recorded daily use first, then the estimated use for the next seven days. The table gives the estimate for each day. These are estimates, not actual meter readings.")}</p>
      </Notice>
      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label={t("Average forecast difference")} value={`${fmt(data.metrics.mae)} kWh`} hint={t("On average, how many kWh the model's past predictions were away from the real reading. Lower usually means closer.")} />
        <Stat label={t("Large-miss score")} value={`${fmt(data.metrics.rmse)} kWh`} hint={t("This score gives extra weight to days when the estimate was far off. Lower is better.")} tone="blue" />
        <Stat label={t("Simple comparison")} value={`${fmt(data.metrics.naive_mae)} kWh`} hint={t("A basic guess that tomorrow will use the same electricity as the previous day.")} tone="amber" />
        <Stat label={t("Estimated use, next 7 days")} value={`${fmt(data.total)} kWh`} hint={data.cost !== null ? money(data.cost, data.currency) + ` · ${t("energy charge only")}` : `${fmt(data.average)} kWh/day · ${t("total across all 7 days")}`} tone="purple" />
      </div>
      <Card title={t("Recorded use and estimated use")}>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={chart}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d) => d.slice(5)} />
            <YAxis tick={{ fontSize: 11 }} unit=" kWh" width={70} domain={["auto", "auto"]} />
            <Tooltip /><Legend />
            <Line type="monotone" dataKey={t("Recorded use")} name={t("Recorded use")} stroke="#0fb5a3" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey={t("Estimated use")} name={t("Estimated use")} stroke="#8b5cf6" strokeWidth={3} strokeDasharray="6 4" dot={{ r: 4 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </Card>
      <div className="grid g2">
        <Card title={t("Estimated use by day")}>
          <table><thead><tr><th>{t("Date")}</th><th>{t("Day")}</th><th className="num">{t("Estimated kWh")}</th></tr></thead>
            <tbody>{data.forecast.map((f) => <tr key={f.date}><td>{f.date}</td><td>{t(f.day)}</td><td className="num"><b>{fmt(f.kwh)}</b></td></tr>)}</tbody></table>
        </Card>
        <Card title={t("What does reliability mean?")}>
          <p>{t("This is a guide to how much history and test accuracy the model has—not a guarantee that future use will match.")}</p>
          <p><Badge tone={tone}>{t(data.reliability)}</Badge></p>
          <ul className="clean">{data.notes.map((n) => <li key={n}>{t(n)}</li>)}</ul>
          <details className="technical-details">
            <summary>{t("Model details (optional)")}</summary>
            <p className="muted">{t("Model trained on {{train}} days and tested on the newest {{test}} days (time order, no shuffling).", {
              train: data.metrics.n_train,
              test: data.metrics.n_test,
            })}</p>
          </details>
        </Card>
      </div>
    </>
  );
}
