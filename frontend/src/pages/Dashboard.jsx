import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api.js";
import { Card, ErrorBox, Loading, Meter, Notice, PageHeader, Stat, fmt, money, useFetch } from "../ui.jsx";

const tooltipStyle = {
  contentStyle: { border: "1px solid #33475e", borderRadius: 8, background: "#111d2e", color: "#e5edf5" },
  labelStyle: { color: "#aebdd0" },
  itemStyle: { color: "#e5edf5" },
};

export default function Dashboard({ go }) {
  const { data, error, loading, reload } = useFetch("/dashboard");
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoMessage, setDemoMessage] = useState(null);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const empty = data.appliance_count === 0 && data.reading_count === 0;
  const b = data.budget;
  const loadDemoData = async () => {
    setDemoLoading(true);
    setDemoMessage(null);
    try {
      const result = await api.post("/sample-data");
      setDemoMessage({
        tone: "ok",
        text: `Loaded ${result.appliance_count} sample appliances and ${result.reading_count} synthetic meter readings.`,
      });
      reload();
    } catch (loadError) {
      setDemoMessage({ tone: "error", text: loadError.message });
    } finally {
      setDemoLoading(false);
    }
  };
  return (
    <>
      <PageHeader title="Energy overview" subtitle="A clear view of your household electricity use.">
        <button className="btn primary" onClick={() => go("readings")}>＋ Add meter reading</button>
      </PageHeader>
      {demoMessage && <Notice tone={demoMessage.tone}>{demoMessage.text}</Notice>}
      {empty && (
        <Card className="empty welcome-card">
          <div className="welcome-icon">✦</div>
          <span className="eyebrow">GET STARTED</span>
          <h3>Your energy overview starts here</h3>
          <p>Add your appliances and meter readings to see household insights, forecasts and cost estimates.</p>
          <div className="welcome-actions">
            <button className="btn primary" onClick={() => go("appliances")}>Add appliances</button>
            <button className="btn" onClick={() => go("readings")}>Add or import readings</button>
            <button className="btn" type="button" onClick={loadDemoData} disabled={demoLoading}>
              {demoLoading ? "Loading demo data…" : "Load demo data"}
            </button>
          </div>
          <p className="muted">Demo data includes 13 example appliances and about 120 days of synthetic readings. It is added only to an empty workspace.</p>
        </Card>
      )}
      {!empty && (
        <section className="dashboard-hero">
          <div>
            <span className="dashboard-hero-kicker"><i /> HOME ENERGY STATUS</span>
            <h2>Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}.</h2>
            <p>Here is what SmartPower found in your household today.</p>
          </div>
          <div className="dashboard-hero-metrics">
            <div><span>Current estimate</span><strong>{fmt(data.estimated_daily)} <small>kWh/day</small></strong></div>
            <div><span>7-day forecast</span><strong>{data.forecast_total === null ? "—" : fmt(data.forecast_total, 1)} <small>kWh</small></strong></div>
          </div>
        </section>
      )}
      {b && b.over && <Notice tone="warn"><b>Budget alert:</b> at the current pace {b.month} will reach about {fmt(b.projected, 0)} kWh, above your {fmt(b.budget, 0)} kWh budget.</Notice>}
      {data.attention_count > 0 && (
        <Notice tone="info">{data.attention_count} unusually high day{data.attention_count === 1 ? "" : "s"} in the last 30 days.{" "}
          <button className="btn small" onClick={() => go("anomaly")}>Review</button></Notice>
      )}
      <div className="grid dashboard-stats">
        <Stat label="Appliances" value={data.appliance_count} hint="registered" />
        <Stat label="Estimated use / day" value={`${fmt(data.estimated_daily)} kWh`} hint="from appliance list" tone="blue" />
        <Stat label="Average, last 7 readings" value={data.avg_7 === null ? "–" : `${fmt(data.avg_7)} kWh`} hint={data.last_reading ? `latest: ${fmt(data.last_reading.kwh)} kWh on ${data.last_reading.date}` : "no readings yet"} tone="amber" />
        <Stat label="Estimated monthly bill" value={data.monthly_cost === null ? "Set tariff" : money(data.monthly_cost, data.currency)} hint="energy charge only" tone="purple" />
      </div>
      <div className="grid dashboard-insights">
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
                <LineChart data={data.forecast}><Line type="monotone" dataKey="kwh" stroke="#a78bfa" strokeWidth={2} dot={false} /><Tooltip {...tooltipStyle} /></LineChart>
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
      <div className="grid g2 dashboard-charts">
        <Card title="Daily consumption (last 30 readings)">
          {data.history.length === 0 ? <p className="muted">No readings yet.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={data.history}>
                <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0fb5a3" stopOpacity={0.5} /><stop offset="95%" stopColor="#0fb5a3" stopOpacity={0.02} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#29394d" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#91a1b5" }} tickFormatter={(d) => d.slice(5)} />
                <YAxis tick={{ fontSize: 11, fill: "#91a1b5" }} unit=" kWh" width={70} />
                <Tooltip {...tooltipStyle} />
                <Area type="monotone" dataKey="kwh" name="kWh" stroke="#0fb5a3" fill="url(#g)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>
        <Card title="Top appliances (kWh per day)">
          {data.top.length === 0 ? <p className="muted">No appliances yet.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.top} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#29394d" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#91a1b5" }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#b7c4d4" }} width={120} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="daily_kwh" name="kWh/day" fill="#8b7ae8" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>
    </>
  );
}
