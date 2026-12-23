import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, ErrorBox, Loading, PageHeader, Stat, fmt, useFetch } from "../ui.jsx";
import { useLanguage } from "../i18n.jsx";

const pct = (v, t) => (v === null || v === undefined ? t("not enough data") : `${v > 0 ? "+" : ""}${fmt(v, 1)}%`);

function Periods({ rows, title }) {
  const { t } = useLanguage();
  return (
    <Card title={t(title)}>
      <table><thead><tr><th>{t("Period")}</th><th className="num">{t("Total kWh")}</th><th className="num">{t("Avg/day")}</th><th className="num">{t("Days")}</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.period}><td>{r.period}</td><td className="num">{fmt(r.total)}</td><td className="num">{fmt(r.average)}</td><td className="num">{r.days}</td></tr>)}</tbody></table>
    </Card>
  );
}

export default function Reports() {
  const { t } = useLanguage();
  const { data, error, loading } = useFetch("/reports");
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const head = <PageHeader title={t("Reports and Statistics")} subtitle={t("Summaries calculated from your meter readings")} />;
  if (!data.has_readings) return <>{head}<Card className="empty"><h3>{t("No readings yet")}</h3><p>{t("Add readings to see your household consumption reports.")}</p></Card></>;
  const s = data.stats, c = data.comparisons;
  return (
    <>
      {head}
      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label={t("Total consumed")} value={`${fmt(s.total, 1)} kWh`} hint={t("{{days}} readings · {{first}} → {{last}}", { days: s.days, first: s.first, last: s.last })} />
        <Stat label={t("Average per day")} value={`${fmt(s.average)} kWh`} tone="blue" />
        <Stat label={t("Highest day")} value={`${fmt(s.highest_kwh)} kWh`} hint={s.highest_date} tone="red" />
        <Stat label={t("Lowest day")} value={`${fmt(s.lowest_kwh)} kWh`} hint={s.lowest_date} tone="amber" />
      </div>
      <div className="grid g2">
        <Card title={t("Daily consumption (last 60 readings)")}>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={data.history}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d) => d.slice(5)} /><YAxis tick={{ fontSize: 11 }} width={50} /><Tooltip />
              <Line type="monotone" dataKey="kwh" name="kWh" stroke="#0fb5a3" strokeWidth={2} dot={false} /></LineChart>
          </ResponsiveContainer>
        </Card>
        <Card title={t("Average by day of week")}>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data.weekday_average.map((row) => ({ ...row, day: t(row.day) }))}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="day" /><YAxis tick={{ fontSize: 11 }} width={50} /><Tooltip />
              <Bar dataKey="kwh" name="kWh" fill="#8b5cf6" radius={[6, 6, 0, 0]} /></BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
      <Card title={t("Consumption comparisons")}>
        <ul className="clean">
          <li>{t("Last 7 days vs previous 7 days:")} {c.last7_avg === null ? t("not enough data") : `${fmt(c.last7_avg)} vs ${fmt(c.prev7_avg)} kWh/day (${pct(c.week_change_pct, t)})`}</li>
          <li>{t("Latest month vs previous month:")} {pct(c.month_change_pct, t)}</li>
          <li>{t("Weekdays vs weekends:")} {c.weekday_avg === null ? t("not enough data") : `${fmt(c.weekday_avg)} vs ${fmt(c.weekend_avg)} kWh/day`}</li>
          <li>{t("Days above the overall average:")} {c.days_above_average} {t("of")} {s.days}</li>
          <li>{t("Estimated carbon footprint, last 30 readings:")} {fmt(data.co2.last30_kg, 0)} kg CO₂ ({t("about {{factor}} kg per kWh, an approximation", { factor: data.co2.factor })})</li>
        </ul>
      </Card>
      <div className="grid g2"><Periods rows={data.weekly} title="Weekly summary" /><Periods rows={data.monthly} title="Monthly summary" /></div>
      {data.top_appliances.length > 0 && (
        <Card title={t("Top 5 electricity-consuming appliances")}>
          <table><thead><tr><th>{t("Appliance")}</th><th className="num">{t("kWh/day")}</th><th className="num">{t("kWh/month")}</th><th className="num">{t("Share")}</th></tr></thead>
            <tbody>{data.top_appliances.map((a) => <tr key={a.name}><td><b>{a.name}</b></td><td className="num">{fmt(a.daily_kwh)}</td><td className="num">{fmt(a.monthly_kwh, 1)}</td><td className="num">{fmt(a.share_pct, 1)}%</td></tr>)}</tbody></table>
        </Card>
      )}
    </>
  );
}
