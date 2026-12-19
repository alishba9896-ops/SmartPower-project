import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, ErrorBox, Loading, LoadDummy, PageHeader, Stat, SyntheticNotice, fmt, money, useFetch } from "../ui.jsx";

export default function Dashboard({ go }) {
  const { data, error, loading, reload } = useFetch("/dashboard");
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const empty = data.appliance_count === 0 && data.reading_count === 0;
  return (
    <>
      <PageHeader title="Dashboard" subtitle="Your household electricity at a glance">
        <button className="btn" onClick={() => go("readings")}>Add a reading</button>
      </PageHeader>
      {data.synthetic && <SyntheticNotice />}
      {empty && (
        <Card className="empty">
          <h3>Welcome to SmartPower</h3>
          <p>Add your appliances and daily readings, or load the dummy dataset to explore every feature.</p>
          <LoadDummy onDone={reload} />
        </Card>
      )}
      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label="Appliances" value={data.appliance_count} />
        <Stat label="Estimated use / day" value={`${fmt(data.estimated_daily)} kWh`} hint="from appliance list" tone="blue" />
        <Stat label="Average, last 7 readings" value={data.avg_7 === null ? "–" : `${fmt(data.avg_7)} kWh`} hint={data.last_reading ? `latest: ${fmt(data.last_reading.kwh)} kWh on ${data.last_reading.date}` : "no readings yet"} tone="amber" />
        <Stat label="Estimated monthly bill" value={data.monthly_cost === null ? "Set tariff" : money(data.monthly_cost, data.currency)} hint="energy charge only" tone="purple" />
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
