import { useState } from "react";
import { Bar, BarChart, Cell, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api.js";
import { Card, CategoryBadge, ErrorBox, Loading, Notice, PageHeader, Stat, SyntheticNotice, fmt, useFetch } from "../ui.jsx";
import { NeedData } from "./Prediction.jsx";

const colors = { High: "#e5484d", Normal: "#2fa36b", Low: "#3b82f6" };

export default function Anomaly() {
  const { data, error, loading, reload } = useFetch("/anomaly");
  const [value, setValue] = useState("");
  const [check, setCheck] = useState(null);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const head = <PageHeader title="Unusual Consumption Detection" subtitle="Decision Tree classifies each day as Low, Normal or High" />;
  if (data.status === "single_class") return <>{head}<Notice tone="warn">Usage has been so steady that only one category ({data.only_class}) exists. A decision tree cannot learn to separate categories yet. Record more varied data.</Notice></>;
  if (data.status !== "ok") return <>{head}<NeedData result={{ ...data, needed: data.needed }} reload={reload} /></>;

  const t = data.thresholds;
  const runCheck = async (e) => {
    e.preventDefault();
    try { setCheck(await api.post("/anomaly/check", { kwh: value })); } catch (err) { setCheck({ error: err.message }); }
  };
  return (
    <>
      {head}
      {data.synthetic && <SyntheticNotice />}
      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label="Accuracy (unseen days)" value={`${(data.accuracy * 100).toFixed(1)}%`} hint={`${data.test_days} test days`} />
        <Stat label="Low below" value={`${fmt(t.low)} kWh`} tone="blue" />
        <Stat label="Normal range" value={`${fmt(t.low, 1)}–${fmt(t.high, 1)}`} hint={`average ${fmt(t.mean)} kWh`} />
        <Stat label="High above" value={`${fmt(t.high)} kWh`} tone="red" />
      </div>
      <Card title="Last 30 days by category">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data.days}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d) => d.slice(5)} />
            <YAxis tick={{ fontSize: 11 }} unit=" kWh" width={70} />
            <Tooltip />
            <ReferenceLine y={t.high} stroke="#e5484d" strokeDasharray="5 4" label={{ value: "High limit", fontSize: 11, fill: "#e5484d" }} />
            <Bar dataKey="kwh" name="kWh">{data.days.map((d) => <Cell key={d.date} fill={colors[d.category]} />)}</Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <div className="grid g2">
        <Card title="Dates requiring attention">
          {data.attention.length === 0 ? <p className="muted">No unusually high days in the last 30 days.</p> : (
            <table><thead><tr><th>Date</th><th className="num">kWh</th><th>Flagged by</th><th className="num">Confidence</th></tr></thead>
              <tbody>{data.attention.map((d) => (
                <tr key={d.date}><td>{d.date}</td><td className="num"><b>{fmt(d.kwh)}</b></td>
                  <td>{d.category === "High" && d.rule === "High" ? "tree + threshold" : d.category === "High" ? "tree" : "threshold rule"}</td>
                  <td className="num">{fmt(d.confidence, 0)}%</td></tr>))}</tbody></table>
          )}
          <p className="muted">A day is flagged if the tree says High or usage is above the High limit.</p>
        </Card>
        <Card title="Check a new reading">
          <form className="row" onSubmit={runCheck}>
            <label>Today's kWh<input type="number" step="any" min="0" value={value} onChange={(e) => setValue(e.target.value)} required /></label>
            <button className="btn primary" type="submit">Check</button>
          </form>
          {check?.error && <Notice tone="error">{check.error}</Notice>}
          {check?.category && <p style={{ marginTop: 14 }}>Result: <CategoryBadge value={check.category} /> (confidence {fmt(check.confidence, 0)}%). Threshold rule says <CategoryBadge value={check.rule} />.</p>}
        </Card>
      </div>
      <div className="grid g2">
        <Card title="Performance on unseen test days">
          <table><thead><tr><th>Class</th><th className="num">Precision</th><th className="num">Recall</th><th className="num">Test days</th></tr></thead>
            <tbody>{data.classes.map((c) => <tr key={c.name}><td><CategoryBadge value={c.name} /></td><td className="num">{fmt(c.precision)}</td><td className="num">{fmt(c.recall)}</td><td className="num">{c.support}</td></tr>)}</tbody></table>
          <p className="muted">Classes with 0 test days have no meaningful score. Trained on the older {data.train_days} days.</p>
        </Card>
        <Card title="Confusion matrix (rows = actual, columns = predicted)">
          <table className="matrix"><thead><tr><th /><th>Pred Low</th><th>Pred Normal</th><th>Pred High</th></tr></thead>
            <tbody>{data.matrix.map((row, i) => (
              <tr key={i}><th>Actual {data.labels[i]}</th>{row.map((n, j) => <td key={j} className={n > 0 ? (i === j ? "hit" : "miss") : ""}>{n}</td>)}</tr>))}</tbody></table>
          <p className="muted">Feature importance: {Object.entries(data.importance).map(([k, v]) => `${k} ${v}`).join(" · ")}</p>
        </Card>
      </div>
    </>
  );
}
