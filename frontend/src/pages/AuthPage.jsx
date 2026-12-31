import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "../components/Icons.jsx";
import { useAuth } from "../context/AuthContext.jsx";

function Field({ id, label, icon, extra, children, ...input }) {
  return (
    <div className="auth-field">
      <div className="auth-label-row">
        <label htmlFor={id}>{label}</label>
        {extra}
      </div>
      <div className="auth-input">
        <Icon name={icon} size={17} />
        <input id={id} name={id} {...input} />
        {children}
      </div>
    </div>
  );
}

export function AuthPage() {
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isNew, setIsNew] = useState(false);
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={location.state?.from || "/"} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    const institution = String(form.get("institution") || "").trim();

    if (isNew && !name) {
      setMessage("Please enter your full name.");
      return;
    }
    if (!email || !email.includes("@")) {
      setMessage("Please enter a valid email address.");
      return;
    }
    if (isNew && password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }
    if (!password) {
      setMessage("Please enter your password.");
      return;
    }

    setMessage("");
    setBusy(true);
    try {
      if (isNew) {
        await register(name, email, password, institution);
      } else {
        await login(email, password);
      }
      navigate(location.state?.from || "/", { replace: true });
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  const tab = (value, label) => (
    <button
      type="button"
      aria-pressed={isNew === value}
      onClick={() => {
        setIsNew(value);
        setMessage("");
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="auth-page">
      <header className="auth-header">
        <Icon name="book" size={22} />
        ResearchLens
      </header>
      <main className="auth-card">
        <h1 key={isNew ? "new" : "back"}>
          {isNew ? "Start your archive" : "Welcome back to your archive"}
        </h1>
        <p>Upload PDF manuscripts, organize collections, and compare findings across literature.</p>

        <div className={isNew ? "tabs second" : "tabs"}>
          {tab(false, "Sign in")}
          {tab(true, "Create account")}
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className={isNew ? "reveal open" : "reveal"}>
            <div>
              <Field
                id="name"
                label="Full name"
                icon="user"
                placeholder="Inshal Haider"
                maxLength={100}
                autoComplete="name"
                disabled={!isNew}
              />
              <Field
                id="institution"
                label="Institution (optional)"
                icon="book"
                placeholder="UMT Lahore"
                maxLength={150}
                disabled={!isNew}
              />
            </div>
          </div>

          <Field
            id="email"
            label="Academic email"
            icon="mail"
            type="email"
            placeholder="inshal@researchlens.edu"
            autoComplete="email"
            required
          />
          <Field
            id="password"
            label="Password"
            icon="lock"
            type={show ? "text" : "password"}
            placeholder={isNew ? "Minimum 8 characters" : "Enter your password"}
            autoComplete={isNew ? "new-password" : "current-password"}
            required
          >
            <button
              type="button"
              className="text"
              aria-label="Toggle password visibility"
              aria-pressed={show}
              onClick={() => setShow(!show)}
            >
              <Icon name="eye" size={16} />
            </button>
          </Field>

          {message && (
            <div className="auth-message" role="alert">
              {message}
            </div>
          )}

          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Please wait…" : isNew ? "Create account" : "Sign in"}
          </button>
        </form>

        <div className="auth-demo-hint">
          <strong>Seeded demo accounts</strong> (after running <code>python seed.py</code>):
          <br />
          Researcher: <code>inshal@researchlens.edu</code> / <code>Research123!</code>
          <br />
          Admin: <code>admin@researchlens.edu</code> / <code>AdminPass123!</code>
        </div>
      </main>
      <footer className="auth-footer">
        ResearchLens · Operating Systems Course Project · UMT Lahore
      </footer>
    </div>
  );
}
