import { useState } from "react";
import { api } from "../api.js";
import { Card, ConfirmDialog, ErrorBox, Loading, Notice, PageHeader, fmt, useFetch } from "../ui.jsx";
import { useLanguage } from "../i18n.jsx";

const today = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

export default function Readings() {
  const { t } = useLanguage();
  const { data, error, loading, reload } = useFetch("/readings");
  const [form, setForm] = useState({ date: today(), kwh: "" });
  const [message, setMessage] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);

  const save = async (overwrite = false) => {
    try {
      await api.post("/readings", { ...form, overwrite });
      setMessage({ tone: "ok", text: t("Saved {{date}}: {{kwh}} kWh.", { date: form.date, kwh: form.kwh }) });
      setForm({ date: form.date, kwh: "" }); reload();
    } catch (err) {
      if (err.conflict) {
        setConfirmAction({
          title: t("Replace existing reading?"),
          message: `${t(err.message)} ${t("Replacing it will overwrite the saved value for this date.")}`,
          confirmLabel: t("Replace reading"),
          onConfirm: () => save(true),
        });
        return;
      }
      setMessage({ tone: "error", text: t(err.message) });
    }
  };
  const remove = async () => {
    try { await api.del(`/readings/${confirmAction.day}`); reload(); } catch (err) { setMessage({ tone: "error", text: t(err.message) }); }
  };
  const importFile = async (e) => {
    const file = e.target.files[0]; e.target.value = "";
    if (!file) return;
    const csv = await file.text();
    try {
      let result = await api.post("/readings/import", { csv });
      setMessage({ tone: "ok", text: t("Imported {{imported}} reading(s); skipped {{skipped}} invalid row(s). Existing dates were kept.", {
        imported: result.imported,
        skipped: result.skipped_invalid,
      }) });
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
      <PageHeader title={t("Daily Electricity Readings")} subtitle={t("Record the kWh shown on your meter each day")}>
        <label className="btn" style={{ flexDirection: "row", cursor: "pointer", color: "inherit" }}>{t("Import CSV")}<input type="file" accept=".csv" hidden onChange={importFile} /></label>
        {data && data.count > 0 && <button className="btn" onClick={exportCsv}>{t("Export CSV")}</button>}
      </PageHeader>
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      {confirmAction && <ConfirmDialog
        title={confirmAction.title || t("Delete reading?")}
        message={confirmAction.message || t("The meter reading for {{date}} will be permanently deleted.", { date: confirmAction.day })}
        confirmLabel={confirmAction.confirmLabel || t("Delete reading")}
        danger={!confirmAction.onConfirm}
        onConfirm={confirmAction.onConfirm || remove}
        onCancel={() => setConfirmAction(null)}
      />}
      <Card title={t("Add a reading")}>
        <form className="row" onSubmit={(e) => { e.preventDefault(); setMessage(null); save(); }}>
          <label>{t("Date")}<input type="date" max={today()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></label>
          <label>{t("Electricity used (kWh)")}<input type="number" step="any" min="0" value={form.kwh} onChange={(e) => setForm({ ...form, kwh: e.target.value })} required /></label>
          <button className="btn primary" type="submit">{t("Save reading")}</button>
        </form>
        <p className="muted">{t("CSV files need a date column and a kwh column. Dates must be in YYYY-MM-DD format; invalid rows are skipped and reported.")}</p>
      </Card>
      {loading ? <Loading /> : error ? <ErrorBox message={error} /> : data.count === 0 ? (
        <Card className="empty"><h3>{t("No readings yet")}</h3><p>{t("Add a meter reading above or import a CSV file to get started.")}</p></Card>
      ) : (
        <Card title={t("Stored readings ({{count}})", { count: data.count })}>
          <div className="table-toolbar">
            <label className="search-field">{t("Search by date")}<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="YYYY-MM-DD" /></label>
            <span className="muted">{t(filtered.length === 1 ? "{{count}} matching reading" : "{{count}} matching readings", { count: filtered.length })}</span>
          </div>
          <div className="scroll"><table>
            <thead><tr><th>{t("Date")}</th><th className="num">kWh</th><th /></tr></thead>
            <tbody>{shown.map((r) => (
              <tr key={r.date}><td>{r.date}</td><td className="num">{fmt(r.kwh)}</td>
                <td><button className="btn small danger" onClick={() => setConfirmAction({ day: r.date })}>{t("Delete")}</button></td></tr>
            ))}</tbody>
          </table></div>
          {filtered.length === 0 && <p className="empty-search">{t("No readings match that date.")}</p>}
          {filtered.length > 20 && !query && <p><button className="btn small" onClick={() => setShowAll(!showAll)}>{t(showAll ? "Show latest 20" : "Show all {{count}}", { count: filtered.length })}</button></p>}
        </Card>
      )}
    </>
  );
}
