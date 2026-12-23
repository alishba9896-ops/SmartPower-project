import { useState } from "react";
import { api } from "../api.js";
import { Card, CategoryBadge, ConfirmDialog, ErrorBox, Loading, Notice, PageHeader, fmt, useFetch } from "../ui.jsx";
import { useLanguage } from "../i18n.jsx";

const blank = { name: "", wattage: "", quantity: "1", hours: "", importance: "Important" };

export default function Appliances() {
  const { t } = useLanguage();
  const { data, error, loading, reload } = useFetch("/appliances");
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setMessage(null);
    try {
      if (editing === null) await api.post("/appliances", form); else await api.put(`/appliances/${editing}`, form);
      setMessage({ tone: "ok", text: t(editing === null ? "Appliance added." : "Appliance updated.") });
      setForm(blank); setEditing(null); reload();
    } catch (err) { setMessage({ tone: "error", text: err.message }); }
  };
  const edit = (a) => { setEditing(a.id); setForm({ name: a.name, wattage: a.wattage, quantity: a.quantity, hours: a.hours, importance: a.importance }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const remove = async () => {
    try { await api.del(`/appliances/${deleteTarget.id}`); reload(); } catch (err) { setMessage({ tone: "error", text: err.message }); }
  };

  return (
    <>
      <PageHeader title={t("Appliance Management")} subtitle={t("Register what your household uses. Consumption = (Wattage × Quantity × Hours) / 1000")} />
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      {deleteTarget && <ConfirmDialog
        title={t("Delete appliance?")}
        message={t('"{{name}}" will be removed from your appliance list. This cannot be undone.', { name: deleteTarget.name })}
        confirmLabel={t("Delete appliance")}
        danger
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />}
      <Card title={t(editing === null ? "Add an appliance" : "Update appliance")}>
        <form className="row" onSubmit={submit}>
          <label>{t("Name")}<input value={form.name} onChange={set("name")} placeholder={t("e.g. Air Conditioner")} required /></label>
          <label>{t("Watts (one unit)")}<input type="number" step="any" min="0" value={form.wattage} onChange={set("wattage")} required /></label>
          <label>{t("Quantity")}<input type="number" min="1" step="1" value={form.quantity} onChange={set("quantity")} required /></label>
          <label>{t("Hours per day (0–24)")}<input type="number" step="any" min="0" max="24" value={form.hours} onChange={set("hours")} required /></label>
          <label>{t("Importance")}
            <select value={form.importance} onChange={set("importance")}><option value="Essential">{t("Essential")}</option><option value="Important">{t("Important")}</option><option value="Optional">{t("Optional")}</option></select>
          </label>
          <button className="btn primary" type="submit">{t(editing === null ? "Add" : "Save changes")}</button>
          {editing !== null && <button className="btn" type="button" onClick={() => { setEditing(null); setForm(blank); }}>{t("Cancel")}</button>}
        </form>
      </Card>
      {loading ? <Loading /> : error ? <ErrorBox message={error} /> : data.appliances.length === 0 ? (
        <Card className="empty"><h3>{t("No appliances yet")}</h3><p>{t("Add your first appliance using the form above.")}</p></Card>
      ) : (
        <Card title={t("Registered appliances ({{count}})", { count: data.appliances.length })}>
          <div className="scroll"><table>
            <thead><tr><th>{t("Appliance")}</th><th>{t("Importance")}</th><th className="num">{t("Watts")}</th><th className="num">{t("Qty")}</th><th className="num">{t("Hours/day")}</th><th className="num">{t("kWh/day")}</th><th className="num">{t("kWh/month")}</th><th>{t("Share")}</th><th /></tr></thead>
            <tbody>
              {[...data.appliances].map((a) => (
                <tr key={a.id}>
                  <td><b>{a.name}</b></td><td><CategoryBadge value={a.importance} /></td>
                  <td className="num">{fmt(a.wattage, 0)}</td><td className="num">{a.quantity}</td><td className="num">{fmt(a.hours, 1)}</td>
                  <td className="num">{fmt(a.daily_kwh)}</td><td className="num">{fmt(a.monthly_kwh, 1)}</td>
                  <td><div className="share"><div style={{ width: `${a.share_pct}%` }} /></div></td>
                  <td style={{ whiteSpace: "nowrap" }}><button className="btn small" onClick={() => edit(a)}>{t("Edit")}</button> <button className="btn small danger" onClick={() => setDeleteTarget(a)}>{t("Delete")}</button></td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><td colSpan="5"><b>{t("Estimated total")}</b></td><td className="num"><b>{fmt(data.totals.daily)}</b></td><td className="num"><b>{fmt(data.totals.monthly, 1)}</b></td><td colSpan="2" /></tr></tfoot>
          </table></div>
          <p className="muted">{t("Weekly total: {{kwh}} kWh · Monthly uses a 30-day month.", { kwh: fmt(data.totals.weekly) })}</p>
        </Card>
      )}
    </>
  );
}
