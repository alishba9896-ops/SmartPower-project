import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Card, ErrorBox, Loading, Notice, PageHeader, fmt, useFetch } from "../ui.jsx";
import { useLanguage } from "../i18n.jsx";
import { NeedData } from "./Prediction.jsx";

export default function ModelLab() {
  const { t } = useLanguage();
  const { data, error, loading } = useFetch("/models");
  const head = <PageHeader title={t("Model lab")} subtitle={t("Permitted algorithms compared fairly on your own history")} />;
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  if (data.status !== "ok") return <>{head}<NeedData result={data} /></>;

  const f = data.forecasting, c = data.classification;
  return (
    <>
      {head}
      <Notice tone="info">
        {t("Every model sees the same features ({{features}}) and the same split: {{split}}. Trained on {{train}} days, tested on the newest {{test}} days.", {
          features: data.features.map((feature) => t(feature)).join(", "),
          split: t(data.split),
          train: f.n_train,
          test: f.n_test,
        })}
      </Notice>
      <div className="grid g2">
        <Card title={t("Next-day demand: error on unseen days (lower is better)")}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={f.rows} margin={{ bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="model" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} />
              <YAxis tick={{ fontSize: 11 }} unit=" kWh" width={64} />
              <Tooltip formatter={(v) => `${fmt(v)} kWh`} /><Legend verticalAlign="top" />
              <Bar dataKey="mae" name="MAE" radius={[5, 5, 0, 0]}>{f.rows.map((r) => <Cell key={r.model} fill={r.best ? "#0c9b82" : r.baseline ? "#c9d3e0" : "#8b9fc4"} />)}</Bar>
              <Bar dataKey="rmse" name="RMSE" fill="#7759c7" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title={t("Forecasting results")}>
          <table><thead><tr><th>{t("Model")}</th><th className="num">MAE</th><th className="num">RMSE</th><th /></tr></thead>
            <tbody>{f.rows.map((r) => (
              <tr key={r.model}><td><b>{r.model}</b></td><td className="num">{fmt(r.mae)}</td><td className="num">{fmt(r.rmse)}</td>
                <td>{r.best && <Badge tone="green">{t("Best MAE")}</Badge>}{r.baseline && <Badge tone="gray">{t("Baseline")}</Badge>}</td></tr>))}</tbody></table>
          <p className="muted">{t("SmartPower uses Linear Regression for its forecast: it is competitive here, trains instantly and its coefficients can be explained to a household. A neural network needs far more history than a single household produces.")}</p>
        </Card>
      </div>
      {c ? (
        <div className="grid g2">
          <Card title={t("Low / Normal / High classifiers")}>
            <table><thead><tr><th>{t("Model")}</th><th className="num">{t("Accuracy")}</th><th className="num">{t("Macro F1")}</th><th /></tr></thead>
              <tbody>{c.rows.map((r) => (
                <tr key={r.model}><td><b>{t(r.model)}</b></td><td className="num">{fmt(r.accuracy * 100, 1)}%</td><td className="num">{fmt(r.macro_f1)}</td><td>{r.best && <Badge tone="green">{t("Best")}</Badge>}</td></tr>))}</tbody></table>
            <p className="muted">{t("Categories come from simple kWh thresholds (mean ± 1 standard deviation of the training period), so a tree that can cut on kWh recovers them almost exactly. Distance- and linear-based models do worse because the boundaries are sharp.")}</p>
          </Card>
          <Card title={t("Rules learned by the Decision Tree")}>
            <pre className="rules">{data.tree_rules}</pre>
            <p className="muted">{t("Low below {{low}} kWh · High above {{high}} kWh.", { low: fmt(data.thresholds.low), high: fmt(data.thresholds.high) })}</p>
          </Card>
        </div>
      ) : <Notice tone="warn">{t(data.classification_note)}</Notice>}
    </>
  );
}
