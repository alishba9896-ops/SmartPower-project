import { useState } from "react";
import { Bar, BarChart, Cell, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api.js";
import { Card, CategoryBadge, ErrorBox, Loading, Notice, PageHeader, Stat, fmt, useFetch } from "../ui.jsx";
import { useLanguage } from "../i18n.jsx";
import { NeedData } from "./Prediction.jsx";

const colors = { High: "#e5484d", Normal: "#2fa36b", Low: "#3b82f6" };

export default function Anomaly() {
  const { t } = useLanguage();
  const { data, error, loading } = useFetch("/anomaly");
  const [value, setValue] = useState("");
  const [check, setCheck] = useState(null);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const head = <PageHeader title={t("Understand your daily electricity use")} subtitle={t("See how each day compares with your usual use. High use is a signal to review, not proof of a fault.")} />;
  if (data.status === "single_class") return <>{head}<Notice tone="warn">{t("The system has only seen one type of usage ({{category}}), so it cannot yet learn to separate low, usual and high days. Add more varied readings.", { category: t(data.only_class) })}</Notice></>;
  if (data.status !== "ok") return <>{head}<NeedData result={data} /></>;

  const thresholds = data.thresholds;
  const runCheck = async (e) => {
    e.preventDefault();
    try { setCheck(await api.post("/anomaly/check", { kwh: value })); } catch (err) { setCheck({ error: t(err.message) }); }
  };
  return (
    <>
      {head}
      <Notice tone="info">
        <strong>{t("What do these categories mean?")}</strong>
        <p>{t("These labels compare readings with your own history. They do not compare your home with other households.")}</p>
        <div className="category-key">
          <span><CategoryBadge value="Low" /> {t("Lower than")} {fmt(thresholds.low)} kWh</span>
          <span><CategoryBadge value="Normal" /> {t("Usual range")}: {fmt(thresholds.low, 1)}–{fmt(thresholds.high, 1)} kWh</span>
          <span><CategoryBadge value="High" /> {t("Above")} {fmt(thresholds.high)} kWh</span>
        </div>
      </Notice>
      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label={t("How often was the category right on past test days")} value={`${(data.accuracy * 100).toFixed(1)}%`} hint={t("out of {{days}} test days", { days: data.test_days })} />
        <Stat label={`${t("Low")} · ${t("Lower than")}`} value={`${fmt(thresholds.low)} kWh`} tone="blue" />
        <Stat label={`${t("Normal")} · ${t("Usual range")}`} value={`${fmt(thresholds.low, 1)}–${fmt(thresholds.high, 1)}`} hint={t("average {{value}} kWh", { value: fmt(thresholds.mean) })} />
        <Stat label={`${t("High")} · ${t("Above")}`} value={`${fmt(thresholds.high)} kWh`} tone="red" />
      </div>
      <Card title={t("Daily readings compared with the high-use level")}>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data.days}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d) => d.slice(5)} />
            <YAxis tick={{ fontSize: 11 }} unit=" kWh" width={70} />
            <Tooltip />
            <ReferenceLine y={thresholds.high} stroke="#e5484d" strokeDasharray="5 4" label={{ value: t("High-use limit"), fontSize: 11, fill: "#e5484d" }} />
            <Bar dataKey="kwh" name="kWh">{data.days.map((d) => <Cell key={d.date} fill={colors[d.category]} />)}</Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <div className="grid g2">
        <Card title={t("Days needing a closer look")}>
          {data.attention.length === 0 ? <p className="muted">{t("No unusually high days in the last 30 days.")}</p> : (
            <table><thead><tr><th>{t("Date")}</th><th className="num">kWh</th><th>{t("Flagged by")}</th><th className="num">{t("Confidence")}</th></tr></thead>
              <tbody>{data.attention.map((d) => (
                <tr key={d.date}><td>{d.date}</td><td className="num"><b>{fmt(d.kwh)}</b></td>
                  <td>{d.category === "High" && d.rule === "High" ? t("Tree + usage limit") : d.category === "High" ? t("Tree") : t("Usage limit")}</td>
                  <td className="num">{fmt(d.confidence, 0)}%</td></tr>))}</tbody></table>
          )}
          <p className="muted">{t("A day is flagged if the tree says High or usage is above the High limit.")}</p>
        </Card>
        <Card title={t("Check a meter reading")}>
          <p className="muted">{t("Enter a reading to compare it with your usual pattern.")}</p>
          <form className="row" onSubmit={runCheck}>
            <label>{t("Today's kWh")}<input type="number" step="any" min="0" value={value} onChange={(e) => setValue(e.target.value)} required /></label>
            <button className="btn primary" type="submit">{t("Check reading")}</button>
          </form>
          {check?.error && <Notice tone="error">{t(check.error)}</Notice>}
          {check?.category && <p style={{ marginTop: 14 }}>{t("Result:")} <CategoryBadge value={check.category} /> ({t("confidence")} {fmt(check.confidence, 0)}%). {t("Usual-use comparison:")} <CategoryBadge value={check.rule} />.</p>}
        </Card>
      </div>
      <details className="technical-details">
        <summary>{t("Technical details (optional)")}</summary>
        <p className="muted">{t("Trained on the older {{days}} days.", { days: data.train_days })}</p>
        <div className="grid g2">
          <Card title={t("Performance on unseen test days")}>
            <table><thead><tr><th>{t("Class")}</th><th className="num">{t("Precision")}</th><th className="num">{t("Recall")}</th><th className="num">{t("Test days")}</th></tr></thead>
              <tbody>{data.classes.map((c) => <tr key={c.name}><td><CategoryBadge value={c.name} /></td><td className="num">{fmt(c.precision)}</td><td className="num">{fmt(c.recall)}</td><td className="num">{c.support}</td></tr>)}</tbody></table>
            <p className="muted">{t("Classes with 0 test days have no meaningful score.")}</p>
          </Card>
          <Card title={t("Confusion matrix (rows = actual, columns = predicted)")}>
            <table className="matrix"><thead><tr><th /><th>{t("Pred Low")}</th><th>{t("Pred Normal")}</th><th>{t("Pred High")}</th></tr></thead>
              <tbody>{data.matrix.map((row, i) => (
                <tr key={i}><th>{t("Actual")} <CategoryBadge value={data.labels[i]} /></th>{row.map((n, j) => <td key={j} className={n > 0 ? (i === j ? "hit" : "miss") : ""}>{n}</td>)}</tr>))}</tbody></table>
            <p className="muted">{t("Feature importance:")} {Object.entries(data.importance).map(([k, v]) => `${t(k)} ${v}`).join(" · ")}</p>
          </Card>
        </div>
      </details>
    </>
  );
}
