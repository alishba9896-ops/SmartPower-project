import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, ErrorBox, Loading, Meter, Notice, PageHeader, Stat, fmt, money, useFetch } from "../ui.jsx";

export default function Dashboard({ go }) {
  const { data, error, loading } = useFetch("/dashboard");
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const empty = data.appliance_count === 0 && data.reading_count === 0;
  const b = data.budget;
  return (
    <>
      <PageHeader title="Energy overview" subtitle="A clear view of your household electricity use.">
        <button className="btn primary" onClick={() => go("readings")}>＋ Add meter reading</button>
      </PageHeader>
      {empty && (
        <Card className="empty welcome-card">
          <div className="welcome-icon">✦</div>
          <span className="eyebrow">GET STARTED</span>
          <h3>Your energy overview starts here</h3>
          <p>Add your appliances and meter readings to see household insights, forecasts and cost estimates.</p>
          <div className="welcome-actions">
            <button className="btn primary" onClick={() => go("appliances")}>Add appliances</button>
            <button className="btn" onClick={() => go("readings")}>Add or import readings</button>
          </div>
        </Card>
      )}
      {b && b.over && <Notice tone="warn"><b>Budget alert:</b> at the current pace {b.month} will reach about {fmt(b.projected, 0)} kWh, above your {fmt(b.budget, 0)} kWh budget.</Notice>}
      {data.attention_count > 0 && (
        <Notice tone="info">{data.attention_count} unusually high day{data.attention_count === 1 ? "" : "s"} in the last 30 days.{" "}
          <button className="btn small" onClick={() => go("anomaly")}>Review</button></Notice>
      )}
      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label="Appliances" value={data.appliance_count} hint="registered" />
        <Stat label="Estimated use / day" value={`${fmt(data.estimated_daily)} kWh`} hint="from appliance list" tone="blue" />
        <Stat label="Average, last 7 readings" value={data.avg_7 === null ? "–" : `${fmt(data.avg_7)} kWh`} hint={data.last_reading ? `latest: ${fmt(data.last_reading.kwh)} kWh on ${data.last_reading.date}` : "no readings yet"} tone="amber" />
        <Stat label="Estimated monthly bill" value={data.monthly_cost === null ? "Set tariff" : money(data.monthly_cost, data.currency)} hint="energy charge only" tone="purple" />
      </div>
      <div className="grid g3" style={{ marginBottom: 20 }}>
        <Card title="Monthly budget">
          {b ? (
            <>
              <Meter label={`${b.month} so far`} used={b.used} total={b.budget} unit="kWh" />
              <p className="muted">{b.days_recorded} of {b.days_in_month} days recorded · projected month-end {fmt(b.projected, 0)} kWh</p>
            </>
          ) : <p className="muted">Set a monthly kWh budget in Settings to track it here.</p>}
        </Card>
        <Card title="Next 7 days (AI forecast)">
          {data.forecast_total === null ? <p className="muted">The forecast appears once about three weeks of readings are stored.</p> : (
            <>
              <p className="big">{fmt(data.forecast_total, 1)} kWh</p>
              <ResponsiveContainer width="100%" height={70}>
                <LineChart data={data.forecast}><Line type="monotone" dataKey="kwh" stroke="#7759c7" strokeWidth={2} dot={false} /><Tooltip /></LineChart>
              </ResponsiveContainer>
              <p className="muted">Linear Regression · <button className="link" onClick={() => go("prediction")}>see details</button></p>
            </>
          )}
        </Card>
        <Card title="Carbon footprint (last 30 readings)">
          {data.co2_month_kg === null ? <p className="muted">No readings yet.</p> : (
            <>
              <p className="big">{fmt(data.co2_month_kg, 0)} kg CO₂</p>
              <p className="muted">Approximation using about 0.45 kg CO₂ per kWh of grid electricity.</p>
            </>
          )}
        </Card>
      </div>
      <div className="grid g2">
        <Card title="Daily consumption (last 30 readings)">
          {data.history.length === 0 ? <p className="muted">No readings yet.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={data.history}>
                <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0fb5a3" stopOpacity={0.5} /><stop offset="95%" stopColor="#0fb5a3" stopOpacity={0.02} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d) => d.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} unit=" kWh" width={70} />
                <Tooltip />
                <Area type="monotone" dataKey="kwh" name="kWh" stroke="#0fb5a3" fill="url(#g)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>
        <Card title="Top appliances (kWh per day)">
          {data.top.length === 0 ? <p className="muted">No appliances yet.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.top} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={120} />
                <Tooltip />
                <Bar dataKey="daily_kwh" name="kWh/day" fill="#8b5cf6" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>
    </>
  );
}
