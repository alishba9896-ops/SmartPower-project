import { useState } from "react";
import { api } from "../api.js";
import { Card, ConfirmDialog, ErrorBox, Loading, Notice, PageHeader, fmt, useFetch } from "../ui.jsx";

const today = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

export default function Readings() {
  const { data, error, loading, reload } = useFetch("/readings");
  const [form, setForm] = useState({ date: today(), kwh: "" });
  const [message, setMessage] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);

  const save = async (overwrite = false) => {
    try {
      await api.post("/readings", { ...form, overwrite });
      setMessage({ tone: "ok", text: `Saved ${form.date}: ${form.kwh} kWh.` });
      setForm({ date: form.date, kwh: "" }); reload();
    } catch (err) {
      if (err.conflict) {
        setConfirmAction({
          title: "Replace existing reading?",
          message: `${err.message} Replacing it will overwrite the saved value for this date.`,
          confirmLabel: "Replace reading",
          onConfirm: () => save(true),
        });
        return;
      }
      setMessage({ tone: "error", text: err.message });
    }
  };
  const remove = async () => {
    try { await api.del(`/readings/${confirmAction.day}`); reload(); } catch (err) { setMessage({ tone: "error", text: err.message }); }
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
  const rows = data ? [...data.readings].reverse() : [];
  const filtered = rows.filter((row) => row.date.includes(query.trim()));
  const shown = showAll || query ? filtered : filtered.slice(0, 20);
  const exportCsv = () => {
    const csvRows = [["date", "kwh"], ...filtered.map((row) => [row.date, row.kwh])];
    const csv = csvRows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `smartpower-readings-${today()}.csv`;
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <PageHeader title="Daily Electricity Readings" subtitle="Record the kWh shown on your meter each day">
        <label className="btn" style={{ flexDirection: "row", cursor: "pointer", color: "inherit" }}>Import CSV<input type="file" accept=".csv" hidden onChange={importFile} /></label>
        {data && data.count > 0 && <button className="btn" onClick={exportCsv}>Export CSV</button>}
      </PageHeader>
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      {confirmAction && <ConfirmDialog
        title={confirmAction.title || "Delete reading?"}
        message={confirmAction.message || `The meter reading for ${confirmAction.day} will be permanently deleted.`}
        confirmLabel={confirmAction.confirmLabel || "Delete reading"}
        danger={!confirmAction.onConfirm}
        onConfirm={confirmAction.onConfirm || remove}
        onCancel={() => setConfirmAction(null)}
      />}
      <Card title="Add a reading">
        <form className="row" onSubmit={(e) => { e.preventDefault(); setMessage(null); save(); }}>
          <label>Date<input type="date" max={today()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></label>
          <label>Electricity used (kWh)<input type="number" step="any" min="0" value={form.kwh} onChange={(e) => setForm({ ...form, kwh: e.target.value })} required /></label>
          <button className="btn primary" type="submit">Save reading</button>
        </form>
        <p className="muted">CSV files need a <code>date</code> column and a <code>kwh</code> column. Dates must be in <code>YYYY-MM-DD</code> format; invalid rows are skipped and reported.</p>
      </Card>
      {loading ? <Loading /> : error ? <ErrorBox message={error} /> : data.count === 0 ? (
        <Card className="empty"><h3>No readings yet</h3><p>Add a meter reading above or import a CSV file to get started.</p></Card>
      ) : (
        <Card title={`Stored readings (${data.count})`}>
          <div className="table-toolbar">
            <label className="search-field">Search by date<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="YYYY-MM-DD" /></label>
            <span className="muted">{filtered.length} matching reading{filtered.length === 1 ? "" : "s"}</span>
          </div>
          <div className="scroll"><table>
            <thead><tr><th>Date</th><th className="num">kWh</th><th /></tr></thead>
            <tbody>{shown.map((r) => (
              <tr key={r.date}><td>{r.date}</td><td className="num">{fmt(r.kwh)}</td>
                <td><button className="btn small danger" onClick={() => setConfirmAction({ day: r.date })}>Delete</button></td></tr>
            ))}</tbody>
          </table></div>
          {filtered.length === 0 && <p className="empty-search">No readings match that date.</p>}
          {filtered.length > 20 && !query && <p><button className="btn small" onClick={() => setShowAll(!showAll)}>{showAll ? "Show latest 20" : `Show all ${filtered.length}`}</button></p>}
        </Card>
      )}
    </>
  );
}
