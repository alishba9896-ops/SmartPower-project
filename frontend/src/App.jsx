import { lazy, Suspense, useEffect, useState } from "react";
import AuthPage from "./AuthPage.jsx";
import { LanguageProvider, LanguageSwitch, useLanguage } from "./i18n.jsx";
import { supabase, supabaseConfigured } from "./supabase.js";

const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const Appliances = lazy(() => import("./pages/Appliances.jsx"));
const Readings = lazy(() => import("./pages/Readings.jsx"));
const Prediction = lazy(() => import("./pages/Prediction.jsx"));
const Anomaly = lazy(() => import("./pages/Anomaly.jsx"));
const Recommendations = lazy(() => import("./pages/Recommendations.jsx"));
const Bill = lazy(() => import("./pages/Bill.jsx"));
const Backup = lazy(() => import("./pages/Backup.jsx"));
const Reports = lazy(() => import("./pages/Reports.jsx"));
const ModelLab = lazy(() => import("./pages/ModelLab.jsx"));
const Settings = lazy(() => import("./pages/Settings.jsx"));

const GROUPS = [
  {
    label: "Overview",
    pages: [{ id: "dashboard", label: "Dashboard", view: Dashboard, icon: "dashboard" }],
  },
  {
    label: "Energy management",
    pages: [
      { id: "appliances", label: "Appliances", view: Appliances, icon: "appliances" },
      { id: "readings", label: "Meter readings", view: Readings, icon: "readings" },
      { id: "bill", label: "Bill estimate", view: Bill, icon: "bill" },
      { id: "backup", label: "Backup planner", view: Backup, icon: "backup" },
    ],
  },
  {
    label: "Insights",
    pages: [
      { id: "prediction", label: "Demand forecast", view: Prediction, icon: "prediction" },
      { id: "anomaly", label: "Usage patterns", view: Anomaly, icon: "anomaly" },
      { id: "recommendations", label: "Recommendations", view: Recommendations, icon: "recommendations" },
      { id: "reports", label: "Reports", view: Reports, icon: "reports" },
      { id: "models", label: "Model lab", view: ModelLab, icon: "models" },
    ],
  },
  {
    label: "Account",
    pages: [{ id: "settings", label: "Settings & privacy", view: Settings, icon: "settings" }],
  },
];

const PAGES = GROUPS.flatMap((group) => group.pages);

function Icon({ name }) {
  const paths = {
    dashboard: <><rect x="3" y="3" width="8" height="8" rx="1.5" /><rect x="13" y="3" width="8" height="5" rx="1.5" /><rect x="13" y="10" width="8" height="11" rx="1.5" /><rect x="3" y="13" width="8" height="8" rx="1.5" /></>,
    appliances: <><path d="M8 3v7M16 3v7M5 10h14v2a7 7 0 0 1-7 7h0a7 7 0 0 1-7-7v-2Z" /><path d="M12 19v2" /></>,
    readings: <><path d="M8 4h8M8 8h8M8 12h5" /><path d="M6 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-1" /></>,
    bill: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
    backup: <><path d="M12 2v10" /><path d="m8 6 4-4 4 4" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /><path d="M9 16h6" /></>,
    prediction: <><path d="M3 17 9 11l4 4 8-9" /><path d="M15 6h6v6" /></>,
    anomaly: <><path d="M12 3 2.8 19h18.4L12 3Z" /><path d="M12 9v4M12 16h.01" /></>,
    recommendations: <><path d="M9 18h6M10 22h4" /><path d="M8.2 14.5A7 7 0 1 1 15.8 14.5c-.9.7-1.3 1.4-1.5 2.5h-4.6c-.2-1.1-.6-1.8-1.5-2.5Z" /></>,
    reports: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 6-7" /></>,
    models: <><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="12" cy="18" r="2.5" /><path d="M8 7.5 11 16M16 7.5 13 16M8.5 6h7" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
  };
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}

function AppContent() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(supabaseConfigured);
  const [authError, setAuthError] = useState(null);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") setPasswordRecovery(true);
      setAuthLoading(false);
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAuthError(error.message);
      setSession(data.session);
      setAuthLoading(false);
    }).catch((error) => {
      if (!active) return;
      setAuthError(error.message || "Unable to check your sign-in session.");
      setAuthLoading(false);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (authLoading) {
    return <main className="auth-loading" role="status">{t("Checking your session…")}</main>;
  }
  if (!session || passwordRecovery) {
    return (
      <AuthPage
        configured={supabaseConfigured}
        recoveryMode={passwordRecovery}
        onSignIn={(email, password) => supabase.auth.signInWithPassword({ email, password })}
        onSignUp={(email, password) => supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        })}
        onResetPassword={(email) => supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        })}
        onUpdatePassword={async (password) => {
          const result = await supabase.auth.updateUser({ password });
          if (!result.error) setPasswordRecovery(false);
          return result;
        }}
      />
    );
  }
  return <Workspace session={session} authError={authError} onSignOut={async () => {
    const { error } = await supabase.auth.signOut();
    if (error) setAuthError(error.message);
  }} />;
}

function Workspace({ session, authError, onSignOut }) {
  const { language, t } = useLanguage();
  const [page, setPage] = useState("dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const currentPage = PAGES.find((item) => item.id === page);
  const Current = currentPage.view;
  const today = new Intl.DateTimeFormat(language === "ur" ? "ur-PK" : undefined, {
    weekday: "long", month: "long", day: "numeric",
  }).format(new Date());

  const navigate = (id) => {
    setPage(id);
    setMenuOpen(false);
  };

  return (
    <div className={`app dark-mode ${page === "bill" ? "bill-mode" : ""}`} dir={language === "ur" ? "rtl" : "ltr"} lang={language}>
      <a className="skip-link" href="#main-content">{t("Skip to content")}</a>
      <button className={`mobile-scrim ${menuOpen ? "visible" : ""}`} onClick={() => setMenuOpen(false)}
        aria-label={t("Close navigation")} tabIndex={menuOpen ? 0 : -1} />
      <aside className={`side ${menuOpen ? "open" : ""}`}>
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); navigate("dashboard"); }}>
          <span className="brand-mark">S</span>
          <span className="brand-name">smart<span>power</span><small>ENERGY MANAGEMENT</small></span>
        </a>
        <div className="nav-groups">
          {GROUPS.map((group) => (
            <section className="nav-group" key={group.label}>
              <p className="nav-label">{t(group.label)}</p>
              {group.pages.map((item) => (
                <button key={item.id} className={`nav-btn ${page === item.id ? "active" : ""}`}
                  onClick={() => navigate(item.id)} aria-current={page === item.id ? "page" : undefined}>
                    <Icon name={item.icon} /><span>{t(item.label)}</span>
                  {page === item.id && <i aria-hidden="true" />}
                </button>
              ))}
            </section>
          ))}
        </div>
        <div className="side-foot">
          <div className="side-foot-mark"><Icon name="dashboard" /></div>
          <div><strong>SmartPower</strong><span>{t("Household energy insights")}</span></div>
        </div>
      </aside>

      <main className="main" id="main-content" tabIndex={-1}>
        <header className="topbar">
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}
            aria-label={t(menuOpen ? "Close menu" : "Open menu")}>
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
          <div className="topbar-context">
            <span className="topbar-section">SMARTPOWER <span>/</span> {t(currentPage.label).toUpperCase()}</span>
            <span className="topbar-date"><Icon name="calendar" />{today}</span>
          </div>
          <div className="topbar-status"><span /> {t("Signed in")}</div>
          <div className="topbar-identity">
            <span title={session.user.email}>{session.user.email}</span>
            <LanguageSwitch />
            <button className="btn small" type="button" onClick={onSignOut}>{t("Sign out")}</button>
          </div>
        </header>
        <div className="content">
          {authError && <div className="notice error" role="alert">{authError}</div>}
          <Suspense fallback={<div className="loading" role="status">{t("Loading view…")}</div>}>
            <Current go={navigate} key={page} />
          </Suspense>
        </div>
        <footer className="app-footer">
          <span>SmartPower <span className="footer-dot">·</span> {t("Household energy management")}</span>
          <span>{t("Estimates are for guidance and may vary from actual usage.")}</span>
        </footer>
      </main>
    </div>
  );
}
