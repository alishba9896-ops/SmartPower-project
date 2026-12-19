import { CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Card, ErrorBox, Loading, LoadDummy, Notice, PageHeader, Stat, SyntheticNotice, fmt, money, useFetch } from "../ui.jsx";

export function NeedData({ result, reload }) {
  if (result.status === "no_data") {
    return <Card className="empty"><h3>No readings yet</h3><p>Add daily readings or load the dummy dataset to train the model.</p><LoadDummy onDone={reload} /></Card>;
  }
  return (
    <Notice tone="warn">
      Not enough history yet: {result.usable} usable day(s), at least {result.needed} needed ({result.readings} readings stored).
      Add about 3 weeks of consecutive daily readings, or load the dummy dataset.
      <div style={{ marginTop: 10 }}><LoadDummy onDone={reload} label="Load dummy dataset" /></div>
    </Notice>
  );
}

export default function Prediction() {
  const { data, error, loading, reload } = useFetch("/prediction");
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const head = <PageHeader title="AI Demand Prediction" subtitle="Linear Regression forecast for the next 7 days" />;
  if (data.status !== "ok") return <>{head}<NeedData result={data} reload={reload} /></>;

  const chart = [
    ...data.history.map((h) => ({ date: h.date, actual: h.kwh })),
    ...data.forecast.map((f) => ({ date: f.date, forecast: f.kwh })),
  ];
  const tone = { Good: "green", Moderate: "amber", Low: "red" }[data.reliability];
  return (
    <>
      {head}
      {data.synthetic && <SyntheticNotice />}
      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label="MAE (test)" value={`${fmt(data.metrics.mae)} kWh`} hint="average mistake" />
        <Stat label="RMSE (test)" value={`${fmt(data.metrics.rmse)} kWh`} hint="big mistakes count more" tone="blue" />
        <Stat label="Naive baseline MAE" value={`${fmt(data.metrics.naive_mae)} kWh`} hint="'same as yesterday'" tone="amber" />
        <Stat label="Next 7 days" value={`${fmt(data.total)} kWh`} hint={data.cost !== null ? money(data.cost, data.currency) + " (energy only)" : `${fmt(data.average)} kWh/day`} tone="purple" />
      </div>
      <Card title="History and 7-day forecast">
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={chart}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d) => d.slice(5)} />
            <YAxis tick={{ fontSize: 11 }} unit=" kWh" width={70} domain={["auto", "auto"]} />
            <Tooltip /><Legend />
            <Line type="monotone" dataKey="actual" name="Actual" stroke="#0fb5a3" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="forecast" name="Forecast" stroke="#8b5cf6" strokeWidth={3} strokeDasharray="6 4" dot={{ r: 4 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </Card>
      <div className="grid g2">
        <Card title="Forecast table">
          <table><thead><tr><th>Date</th><th>Day</th><th className="num">Predicted kWh</th></tr></thead>
            <tbody>{data.forecast.map((f) => <tr key={f.date}><td>{f.date}</td><td>{f.day}</td><td className="num"><b>{fmt(f.kwh)}</b></td></tr>)}</tbody></table>
        </Card>
        <Card title="How reliable is it?">
          <p>Reliability: <Badge tone={tone}>{data.reliability}</Badge></p>
          <ul className="clean">{data.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          <p className="muted">Model trained on {data.metrics.n_train} days and tested on the newest {data.metrics.n_test} days (time order, no shuffling).</p>
        </Card>
      </div>
    </>
  );
}
