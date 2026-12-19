import { useState } from "react";
import Dashboard from "./pages/Dashboard.jsx";
import Appliances from "./pages/Appliances.jsx";
import Readings from "./pages/Readings.jsx";
import Prediction from "./pages/Prediction.jsx";
import Anomaly from "./pages/Anomaly.jsx";
import Recommendations from "./pages/Recommendations.jsx";
import Bill from "./pages/Bill.jsx";
import Backup from "./pages/Backup.jsx";
import Reports from "./pages/Reports.jsx";

const PAGES = [
  { id: "dashboard", icon: "🏠", label: "Dashboard", view: Dashboard },
  { id: "appliances", icon: "🔌", label: "Appliances", view: Appliances },
  { id: "readings", icon: "📝", label: "Daily Readings", view: Readings },
  { id: "prediction", icon: "🤖", label: "Demand Prediction", view: Prediction },
  { id: "anomaly", icon: "🔍", label: "Unusual Usage", view: Anomaly },
  { id: "recommendations", icon: "💡", label: "Saving Tips", view: Recommendations },
  { id: "bill", icon: "💰", label: "Bill Estimation", view: Bill },
  { id: "backup", icon: "🔋", label: "Outage Planner", view: Backup },
  { id: "reports", icon: "📈", label: "Reports", view: Reports },
];

export default function App() {
  const [page, setPage] = useState("dashboard");
  const Current = PAGES.find((p) => p.id === page).view;
  return (
    <div className="app">
      <aside className="side">
        <div className="brand">Smart<span>Power</span></div>
        <div className="tag">AI Energy Management</div>
        {PAGES.map((p) => (
          <button key={p.id} className={`nav-btn ${page === p.id ? "active" : ""}`} onClick={() => setPage(p.id)}>
            <span>{p.icon}</span>{p.label}
          </button>
        ))}
        <div className="side-foot">Alishba (245191)<br />Minahil (245177)</div>
      </aside>
      <main className="main"><Current go={setPage} key={page} /></main>
    </div>
  );
}
