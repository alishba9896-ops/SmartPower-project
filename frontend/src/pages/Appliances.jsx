import { useState } from "react";
import { api } from "../api.js";
import { Card, CategoryBadge, ConfirmDialog, ErrorBox, Loading, Notice, PageHeader, fmt, useFetch } from "../ui.jsx";

const blank = { name: "", wattage: "", quantity: "1", hours: "", importance: "Important" };

export default function Appliances() {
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
      setMessage({ tone: "ok", text: editing === null ? "Appliance added." : "Appliance updated." });
      setForm(blank); setEditing(null); reload();
    } catch (err) { setMessage({ tone: "error", text: err.message }); }
  };
  const edit = (a) => { setEditing(a.id); setForm({ name: a.name, wattage: a.wattage, quantity: a.quantity, hours: a.hours, importance: a.importance }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const remove = async () => {
    try { await api.del(`/appliances/${deleteTarget.id}`); reload(); } catch (err) { setMessage({ tone: "error", text: err.message }); }
  };

  return (
    <>
      <PageHeader title="Appliance Management" subtitle="Register what your household uses. Consumption = (Wattage × Quantity × Hours) / 1000" />
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      {deleteTarget && <ConfirmDialog
        title="Delete appliance?"
        message={`"${deleteTarget.name}" will be removed from your appliance list. This cannot be undone.`}
        confirmLabel="Delete appliance"
        danger
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />}
      <Card title={editing === null ? "Add an appliance" : "Update appliance"}>
        <form className="row" onSubmit={submit}>
          <label>Name<input value={form.name} onChange={set("name")} placeholder="e.g. Air Conditioner" required /></label>
          <label>Watts (one unit)<input type="number" step="any" min="0" value={form.wattage} onChange={set("wattage")} required /></label>
          <label>Quantity<input type="number" min="1" step="1" value={form.quantity} onChange={set("quantity")} required /></label>
          <label>Hours per day (0–24)<input type="number" step="any" min="0" max="24" value={form.hours} onChange={set("hours")} required /></label>
          <label>Importance
            <select value={form.importance} onChange={set("importance")}><option>Essential</option><option>Important</option><option>Optional</option></select>
          </label>
          <button className="btn primary" type="submit">{editing === null ? "Add" : "Save changes"}</button>
          {editing !== null && <button className="btn" type="button" onClick={() => { setEditing(null); setForm(blank); }}>Cancel</button>}
        </form>
      </Card>
      {loading ? <Loading /> : error ? <ErrorBox message={error} /> : data.appliances.length === 0 ? (
        <Card className="empty"><h3>No appliances yet</h3><p>Add your first appliance using the form above.</p></Card>
      ) : (
        <Card title={`Registered appliances (${data.appliances.length})`}>
          <div className="scroll"><table>
            <thead><tr><th>Appliance</th><th>Importance</th><th className="num">Watts</th><th className="num">Qty</th><th className="num">Hours/day</th><th className="num">kWh/day</th><th className="num">kWh/month</th><th>Share</th><th /></tr></thead>
            <tbody>
              {[...data.appliances].map((a) => (
                <tr key={a.id}>
                  <td><b>{a.name}</b></td><td><CategoryBadge value={a.importance} /></td>
                  <td className="num">{fmt(a.wattage, 0)}</td><td className="num">{a.quantity}</td><td className="num">{fmt(a.hours, 1)}</td>
                  <td className="num">{fmt(a.daily_kwh)}</td><td className="num">{fmt(a.monthly_kwh, 1)}</td>
                  <td><div className="share"><div style={{ width: `${a.share_pct}%` }} /></div></td>
                  <td style={{ whiteSpace: "nowrap" }}><button className="btn small" onClick={() => edit(a)}>Edit</button> <button className="btn small danger" onClick={() => setDeleteTarget(a)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><td colSpan="5"><b>Estimated total</b></td><td className="num"><b>{fmt(data.totals.daily)}</b></td><td className="num"><b>{fmt(data.totals.monthly, 1)}</b></td><td colSpan="2" /></tr></tfoot>
          </table></div>
          <p className="muted">Weekly total: {fmt(data.totals.weekly)} kWh · Monthly uses a 30-day month.</p>
        </Card>
      )}
    </>
  );
}
