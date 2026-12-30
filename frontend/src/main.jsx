import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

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

function AuthForm({ onToken }) {
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    setError("");
    setBusy(true);
    try {
      if (isNew) await api("/api/auth/register", { body });
      const data = await api("/api/auth/login", { body });
      onToken(data.access_token);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h1>ResearchLens</h1>
      <p>{isNew ? "Create your account" : "Log in to your research library"}</p>
      {isNew && (<label>Name<input name="name" required maxLength={100} autoComplete="name" /></label>)}
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <label>Password
        <input name="password" type="password" required minLength={isNew ? 8 : undefined}
               autoComplete={isNew ? "new-password" : "current-password"} />
      </label>
      {error && <div className="error" role="alert">{error}</div>}
      <button disabled={busy}>{busy ? "Please wait…" : isNew ? "Create account" : "Log in"}</button>
      <button type="button" className="link" onClick={() => { setIsNew(!isNew); setError(""); }}>
        {isNew ? "I already have an account" : "Create an account"}
      </button>
    </form>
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
  return (
    <div className="card">
      <h1>Welcome, {user.name}</h1>
      <p>Your dashboard goes here.</p>
      <button onClick={logout}>Log out</button>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
