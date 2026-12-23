import { useState } from "react";
import { LanguageSwitch, useLanguage } from "./i18n.jsx";

export default function AuthPage({
  configured,
  recoveryMode = false,
  onSignIn,
  onSignUp,
  onResetPassword,
  onUpdatePassword,
}) {
  const { t, language } = useLanguage();
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    setMessage(null);

    if (!configured) {
      setMessage({ tone: "error", text: t("Supabase is not configured yet. Add the project URL and anon key to the server environment, then reload.") });
      return;
    }
    if ((mode === "signup" || recoveryMode) && password !== confirmPassword) {
      setMessage({ tone: "error", text: t("The passwords do not match.") });
      return;
    }

    setBusy(true);
    try {
      let result;
      if (recoveryMode) {
        result = await onUpdatePassword(password);
      } else if (mode === "signup") {
        result = await onSignUp(email, password);
      } else if (mode === "forgot") {
        result = await onResetPassword(email);
      } else {
        result = await onSignIn(email, password);
      }
      if (result.error) throw result.error;

      if (mode === "forgot") {
        setMessage({ tone: "success", text: t("If an account exists for that email, a password reset link has been sent.") });
      } else if (mode === "signup" && !result.data.session) {
        setMessage({ tone: "success", text: t("Account created. Check your email to confirm your address, then sign in.") });
      }
    } catch (error) {
      setMessage({ tone: "error", text: t(error.message || "Authentication failed. Please try again.") });
    } finally {
      setBusy(false);
    }
  };

  const isSignup = !recoveryMode && mode === "signup";
  const isForgot = !recoveryMode && mode === "forgot";
  const title = recoveryMode
    ? t("Set a new password")
    : isForgot
      ? t("Reset your password")
      : isSignup
        ? t("Create your account")
        : t("Welcome back");
  const submitLabel = recoveryMode
    ? t("Update password")
    : isForgot
      ? t("Send reset link")
      : isSignup
        ? t("Create account")
        : t("Sign in");

  return (
    <main className="auth-screen" dir={language === "ur" ? "rtl" : "ltr"} lang={language}>
      <div className="auth-shell">
        <section className="auth-story">
          <a className="auth-brand" href="/" aria-label="SmartPower home">
            <span className="auth-brand-mark">S</span>
            <span>smart<span>power</span></span>
          </a>
          <div className="auth-story-copy">
            <span className="auth-kicker">{t("HOUSEHOLD ENERGY, MADE CLEAR")}</span>
            <h1>{t("Make every unit of energy count.")}</h1>
            <p>{t("Understand your usage, plan ahead, and make informed decisions for your home.")}</p>
            <div className="auth-benefits">
              <span><i>01</i> {t("Follow daily electricity use")}</span>
              <span><i>02</i> {t("Explore forecasts and patterns")}</span>
              <span><i>03</i> {t("Keep your household workspace private")}</span>
            </div>
          </div>
          <span className="auth-footnote">SmartPower · {t("Household energy insights")}</span>
        </section>

        <section className="auth-form-panel" aria-labelledby="auth-title">
          <LanguageSwitch className="auth-language-switch" />
          <div className="auth-form-heading">
            <span className="auth-mobile-brand">SMARTPOWER</span>
            <h2 id="auth-title">{title}</h2>
            <p>{recoveryMode
              ? t("Choose a new password for your account.")
              : isForgot
                ? t("Enter your email and we’ll send a password reset link.")
                : isSignup
                  ? t("Set up your private energy workspace.")
                  : t("Sign in to continue to your energy workspace.")}</p>
          </div>

          {!configured && (
            <div className="auth-message error" role="status">
              {t("Add SUPABASE_URL and SUPABASE_ANON_KEY to the project-root .env file, then restart Flask to enable authentication.")}
            </div>
          )}
          {message && <div className={`auth-message ${message.tone}`} role="alert">{message.text}</div>}

          <form className="auth-form" onSubmit={submit}>
            {!recoveryMode && (
              <>
                <label htmlFor="auth-email">{t("Email address")}</label>
                <input id="auth-email" type="email" autoComplete="email" value={email}
                  onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
              </>
            )}
            {!isForgot && (
              <>
                <label htmlFor="auth-password">{t(recoveryMode ? "New password" : "Password")}</label>
                <input id="auth-password" type="password"
                  autoComplete={isSignup || recoveryMode ? "new-password" : "current-password"}
                  value={password} onChange={(event) => setPassword(event.target.value)}
                  placeholder={t("At least 6 characters")} minLength={6} required />
                {isSignup || recoveryMode ? (
                  <>
                    <label htmlFor="auth-confirm-password">{t("Confirm password")}</label>
                    <input id="auth-confirm-password" type="password" autoComplete="new-password"
                      value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder={t("Re-enter your password")} minLength={6} required />
                  </>
                ) : null}
                {mode === "signin" && !recoveryMode && (
                  <button className="auth-forgot" type="button" onClick={() => { setMode("forgot"); setMessage(null); }}>
                    {t("Forgot password?")}
                  </button>
                )}
              </>
            )}
            <button className="auth-submit" type="submit" disabled={busy || !configured}>
              {busy ? t("Please wait…") : submitLabel}
            </button>
          </form>

          {!recoveryMode && (
            <p className="auth-switch">
              {isForgot
                ? t("Remembered your password?")
                : isSignup
                  ? t("Already have an account?")
                  : t("New to SmartPower?")}{" "}
              <button type="button" onClick={() => { setMode(isSignup || isForgot ? "signin" : "signup"); setMessage(null); }}>
                {t(isSignup || isForgot ? "Sign in" : "Create an account")}
              </button>
            </p>
          )}
          <p className="auth-security">{t("Your household data is kept in a separate workspace for each account.")}</p>
        </section>
      </div>
    </main>
  );
}
