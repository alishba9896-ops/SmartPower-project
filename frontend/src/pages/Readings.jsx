import { useState } from "react";
import { api } from "../api.js";
import { Badge, Card, ErrorBox, Loading, LoadDummy, Notice, PageHeader, SyntheticNotice, fmt, useFetch } from "../ui.jsx";

const today = () => new Date().toISOString().slice(0, 10);

export default function Readings() {
  const { data, error, loading, reload } = useFetch("/readings");
  const [form, setForm] = useState({ date: today(), kwh: "" });
  const [message, setMessage] = useState(null);
  const [showAll, setShowAll] = useState(false);

  const save = async (overwrite = false) => {
    try {
      await api.post("/readings", { ...form, overwrite });
      setMessage({ tone: "ok", text: `Saved ${form.date}: ${form.kwh} kWh.` });
      setForm({ date: form.date, kwh: "" }); reload();
    } catch (err) {
      if (err.conflict && window.confirm(`${err.message}\n\nReplace the existing record?`)) return save(true);
      setMessage({ tone: "error", text: err.message });
    }
  };
  const remove = async (day) => {
    if (!window.confirm(`Delete the reading for ${day}?`)) return;
    try { await api.del(`/readings/${day}`); reload(); } catch (err) { setMessage({ tone: "error", text: err.message }); }
  };
  const importFile = async (e) => {
    const file = e.target.files[0]; e.target.value = "";
    if (!file) return;
    const csv = await file.text();
    try {
      let result = await api.post("/readings/import", { csv });
      setMessage({ tone: "ok", text: `Imported ${result.imported} reading(s); skipped ${result.skipped_invalid} invalid row(s). Existing dates were kept.` });
      reload();
    } catch (err) { setMessage({ tone: "error", text: err.message }); }
  };
  const removeDummy = async () => {
    if (!window.confirm("Remove all dummy (synthetic) readings? Real and imported readings are kept.")) return;
    const r = await api.del("/sample"); setMessage({ tone: "ok", text: `Removed ${r.removed} dummy readings.` }); reload();
  };

  const rows = data ? [...data.readings].reverse() : [];
  const shown = showAll ? rows : rows.slice(0, 20);
  const sourceTone = { real: "green", imported: "blue", synthetic: "amber" };

  return (
    <>
      <PageHeader title="Daily Electricity Readings" subtitle="Record the kWh shown on your meter each day">
        <label className="btn" style={{ flexDirection: "row", cursor: "pointer", color: "inherit" }}>Import CSV<input type="file" accept=".csv" hidden onChange={importFile} /></label>
        {data && data.synthetic_count > 0 && <button className="btn danger" onClick={removeDummy}>Remove dummy data</button>}
      </PageHeader>
      {data && data.synthetic_count > 0 && <SyntheticNotice />}
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <Card title="Add a reading">
        <form className="row" onSubmit={(e) => { e.preventDefault(); setMessage(null); save(); }}>
          <label>Date<input type="date" max={today()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></label>
          <label>Electricity used (kWh)<input type="number" step="any" min="0" value={form.kwh} onChange={(e) => setForm({ ...form, kwh: e.target.value })} required /></label>
          <button className="btn primary" type="submit">Save reading</button>
        </form>
        <p className="muted">CSV import needs a <code>date</code> column and a <code>kwh</code> column. A sample file is in the <code>sample_data</code> folder.</p>
      </Card>
      {loading ? <Loading /> : error ? <ErrorBox message={error} /> : data.count === 0 ? (
        <Card className="empty"><h3>No readings yet</h3><p>Add readings above, import a CSV, or load the clearly labelled dummy dataset.</p><LoadDummy onDone={reload} /></Card>
      ) : (
        <Card title={`Stored readings (${data.count})`}>
          <div className="scroll"><table>
            <thead><tr><th>Date</th><th className="num">kWh</th><th>Source</th><th /></tr></thead>
            <tbody>{shown.map((r) => (
              <tr key={r.date}><td>{r.date}</td><td className="num">{fmt(r.kwh)}</td>
                <td><Badge tone={sourceTone[r.source]}>{r.source}</Badge></td>
                <td><button className="btn small danger" onClick={() => remove(r.date)}>Delete</button></td></tr>
            ))}</tbody>
          </table></div>
          {rows.length > 20 && <p><button className="btn small" onClick={() => setShowAll(!showAll)}>{showAll ? "Show latest 20" : `Show all ${rows.length}`}</button></p>}
        </Card>
      )}
    </>
  );
}
