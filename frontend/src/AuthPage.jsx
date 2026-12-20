import { useState } from "react";

export default function AuthPage({
  configured,
  recoveryMode = false,
  onSignIn,
  onSignUp,
  onResetPassword,
  onUpdatePassword,
}) {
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
      setMessage({ tone: "error", text: "Supabase is not configured yet. Add the project URL and anon key to the server environment, then reload." });
      return;
    }
    if ((mode === "signup" || recoveryMode) && password !== confirmPassword) {
      setMessage({ tone: "error", text: "The passwords do not match." });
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
        setMessage({ tone: "success", text: "If an account exists for that email, a password reset link has been sent." });
      } else if (mode === "signup" && !result.data.session) {
        setMessage({ tone: "success", text: "Account created. Check your email to confirm your address, then sign in." });
      }
    } catch (error) {
      setMessage({ tone: "error", text: error.message || "Authentication failed. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  const isSignup = !recoveryMode && mode === "signup";
  const isForgot = !recoveryMode && mode === "forgot";
  const title = recoveryMode
    ? "Set a new password"
    : isForgot
      ? "Reset your password"
      : isSignup
        ? "Create your account"
        : "Welcome back";
  const submitLabel = recoveryMode
    ? "Update password"
    : isForgot
      ? "Send reset link"
      : isSignup
        ? "Create account"
        : "Sign in";

  return (
    <main className="auth-screen">
      <div className="auth-shell">
        <section className="auth-story">
          <a className="auth-brand" href="/" aria-label="SmartPower home">
            <span className="auth-brand-mark">S</span>
            <span>smart<span>power</span></span>
          </a>
          <div className="auth-story-copy">
            <span className="auth-kicker">HOUSEHOLD ENERGY, MADE CLEAR</span>
            <h1>Make every unit of energy count.</h1>
            <p>Understand your usage, plan ahead, and make informed decisions for your home.</p>
            <div className="auth-benefits">
              <span><i>01</i> Follow daily electricity use</span>
              <span><i>02</i> Explore forecasts and patterns</span>
              <span><i>03</i> Keep your household workspace private</span>
            </div>
          </div>
          <span className="auth-footnote">SmartPower · Household energy insights</span>
        </section>

        <section className="auth-form-panel" aria-labelledby="auth-title">
          <div className="auth-form-heading">
            <span className="auth-mobile-brand">SMARTPOWER</span>
            <h2 id="auth-title">{title}</h2>
            <p>{recoveryMode
              ? "Choose a new password for your account."
              : isForgot
                ? "Enter your email and we’ll send a password reset link."
                : isSignup
                  ? "Set up your private energy workspace."
                  : "Sign in to continue to your energy workspace."}</p>
          </div>

          {!configured && (
            <div className="auth-message error" role="status">
              Add <code>SUPABASE_URL</code> and <code>SUPABASE_ANON_KEY</code> to the project-root <code>.env</code> file, then restart Flask to enable authentication.
            </div>
          )}
          {message && <div className={`auth-message ${message.tone}`} role="alert">{message.text}</div>}

          <form className="auth-form" onSubmit={submit}>
            {!recoveryMode && (
              <>
                <label htmlFor="auth-email">Email address</label>
                <input id="auth-email" type="email" autoComplete="email" value={email}
                  onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
              </>
            )}
            {!isForgot && (
              <>
                <label htmlFor="auth-password">{recoveryMode ? "New password" : "Password"}</label>
                <input id="auth-password" type="password"
                  autoComplete={isSignup || recoveryMode ? "new-password" : "current-password"}
                  value={password} onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 6 characters" minLength={6} required />
                {isSignup || recoveryMode ? (
                  <>
                    <label htmlFor="auth-confirm-password">Confirm password</label>
                    <input id="auth-confirm-password" type="password" autoComplete="new-password"
                      value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Re-enter your password" minLength={6} required />
                  </>
                ) : null}
                {mode === "signin" && !recoveryMode && (
                  <button className="auth-forgot" type="button" onClick={() => { setMode("forgot"); setMessage(null); }}>
                    Forgot password?
                  </button>
                )}
              </>
            )}
            <button className="auth-submit" type="submit" disabled={busy || !configured}>
              {busy ? "Please wait…" : submitLabel}
            </button>
          </form>

          {!recoveryMode && (
            <p className="auth-switch">
              {isForgot
                ? "Remembered your password?"
                : isSignup
                  ? "Already have an account?"
                  : "New to SmartPower?"}{" "}
              <button type="button" onClick={() => { setMode(isSignup || isForgot ? "signin" : "signup"); setMessage(null); }}>
                {isSignup || isForgot ? "Sign in" : "Create an account"}
              </button>
            </p>
          )}
          <p className="auth-security">Your household data is kept in a separate workspace for each account.</p>
        </section>
      </div>
    </main>
  );
}
