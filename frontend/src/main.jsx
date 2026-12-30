import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/crimson-pro/600.css";
import "@fontsource/lato/400.css";
import "@fontsource/lato/700.css";
import "@fontsource/source-code-pro/400.css";
import "./styles.css";
import Dashboard from "./Dashboard.jsx";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function api(path, { body, token } = {}) {
  const res = await fetch(API + path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  }).catch(() => { throw new Error("Can’t reach the server. Is the backend running?"); });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(typeof data.detail === "string" ? data.detail : data.detail[0].msg);
  }
  return data;
}

const icons = {
  book: "M3 5c3-1 6-.7 9 1 3-1.7 6-2 9-1v13c-3-1-6-.7-9 1-3-1.7-6-2-9-1z M12 6v13",
  mail: "M3 5h18v14H3z M3 7l9 6 9-6",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 018 0v3 M12 15v1",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 100 6 3 3 0 000-6",
  user: "M12 4a4 4 0 100 8 4 4 0 000-8 M4 21c0-4 4-6 8-6s8 2 8 6",
  cap: "M2 9l10-5 10 5-10 5z M6 11v5c3 3 9 3 12 0v-5 M22 9v6",
  badge: "M3 7h18v14H3z M10 7V3h4v4 M7 13h3 M7 17h3 M14 14h3",
};

function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
         strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}

function Field({ id, label, icon, extra, children, ...input }) {
  return (
    <div className="field">
      <div className="label-row"><label htmlFor={id}>{label}</label>{extra}</div>
      <div className="input">
        <Icon name={icon} />
        <input id={id} name={id} required {...input} />
        {children}
      </div>
    </div>
  );
}

function AuthForm({ onToken }) {
  const [isNew, setIsNew] = useState(false);
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const soon = (what) => setMessage(`${what} isn’t available yet.`);

  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    setMessage("");
    setBusy(true);
    try {
      if (isNew) await api("/api/auth/register", { body });
      const data = await api("/api/auth/login", { body });
      onToken(data.access_token);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  const tab = (value, text) => (
    <button type="button" aria-pressed={isNew === value}
            onClick={() => { setIsNew(value); setMessage(""); }}>{text}</button>
  );

  return (
    <div className="page">
      <header><Icon name="book" />ResearchLens</header>
      <main className="card">
        <h1 key={isNew ? "new" : "back"}>{isNew ? "Start your archive" : "Welcome back to your archive"}</h1>
        <p>Upload PDF manuscripts, extract structured summaries, and compare findings across literature.</p>
        <div className={isNew ? "tabs second" : "tabs"}>{tab(false, "Sign in")}{tab(true, "Create account")}</div>
        <form onSubmit={submit}>
          <div className={isNew ? "reveal open" : "reveal"}>
            <div>
              <Field id="name" label="Full name" icon="user" placeholder="Eleanor Vance"
                     maxLength={100} autoComplete="name" disabled={!isNew} />
            </div>
          </div>
          <Field id="email" label="Academic email" icon="mail" type="email"
                 placeholder="e.vance@oxford.ac.uk" autoComplete="email" />
          <Field id="password" label="Password" icon="lock" type={show ? "text" : "password"}
                 placeholder="Enter your password" minLength={isNew ? 8 : undefined}
                 autoComplete={isNew ? "new-password" : "current-password"}
                 extra={<button type="button" className={isNew ? "text forgot hidden" : "text forgot"} onClick={() => soon("Password reset")}>Forgot password?</button>}>
            <button type="button" className="text" aria-label="Show password" aria-pressed={show}
                    onClick={() => setShow(!show)}><Icon name="eye" /></button>
          </Field>
          {message && <div className="message" role="alert">{message}</div>}
          <button className="primary" disabled={busy}>
            {busy ? "Please wait…" : isNew ? "Create account" : "Sign in"}
          </button>
        </form>
        <div className="divider">or continue with</div>
        <div className="providers">
          <button type="button" onClick={() => soon("Institutional SSO")}><Icon name="cap" />Institutional SSO</button>
          <button type="button" onClick={() => soon("ORCID sign-in")}><Icon name="badge" />ORCID iD</button>
        </div>
      </main>
      <footer>By continuing, you agree to the <a href="#terms">Terms of Use</a> and <a href="#privacy">Data Privacy Policy</a>.</footer>
    </div>
  );
}

function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem("token"));
  const [user, setUser] = useState(null);

  function logout() {
    sessionStorage.removeItem("token");
    setToken(null);
    setUser(null);
  }

  useEffect(() => {
    if (!token) return;
    sessionStorage.setItem("token", token);
    api("/api/users/me", { token }).then(setUser).catch(logout);
  }, [token]);

  if (!token) return <AuthForm onToken={setToken} />;
  if (!user) return <p>Loading…</p>;
  return <Dashboard user={user} onLogout={logout} />;
}

createRoot(document.getElementById("root")).render(<App />);
