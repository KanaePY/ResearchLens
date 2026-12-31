import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api/client.js";
import { ConfirmModal } from "../components/ConfirmModal.jsx";
import { ErrorState, LoadingState } from "../components/States.jsx";
import { Banner } from "../components/Toast.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export function AdminPage() {
  const { user: me } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState({ type: "success", text: "" });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [s, u] = await Promise.all([apiFetch("/api/admin/stats"), apiFetch("/api/admin/users")]);
      setStats(s);
      setUsers(u);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleRole(target) {
    const nextRole = target.role === "admin" ? "researcher" : "admin";
    try {
      await apiFetch(`/api/admin/users/${target.id}`, { method: "PATCH", body: { role: nextRole } });
      setNotice({ type: "success", text: `Updated ${target.email} role to ${nextRole}.` });
      await load();
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    }
  }

  async function toggleActive(target) {
    try {
      await apiFetch(`/api/admin/users/${target.id}`, {
        method: "PATCH",
        body: { is_active: !target.is_active },
      });
      setNotice({
        type: "success",
        text: `${target.email} is now ${!target.is_active ? "active" : "deactivated"}.`,
      });
      await load();
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await apiFetch(`/api/admin/users/${deleteTarget.id}`, { method: "DELETE" });
      setNotice({ type: "success", text: `Deleted account ${deleteTarget.email}.` });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setNotice({ type: "error", text: err.message });
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingState label="Loading admin console…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Admin panel</h1>
          <p>System-wide database statistics and user account management (admin-only route).</p>
        </div>
      </div>

      <Banner
        message={notice.text}
        type={notice.type}
        onDismiss={() => setNotice({ type: "success", text: "" })}
      />

      {stats && (
        <section className="stats-grid">
          <div className="panel stat-card">
            <h3>Users</h3>
            <strong>{stats.total_users}</strong>
            <small>{stats.active_users} active</small>
          </div>
          <div className="panel stat-card">
            <h3>Collections</h3>
            <strong>{stats.total_collections}</strong>
            <small>across all users</small>
          </div>
          <div className="panel stat-card">
            <h3>Papers</h3>
            <strong>{stats.total_papers}</strong>
            <small>{stats.total_notes} notes</small>
          </div>
          <div className="panel stat-card">
            <h3>Comparisons</h3>
            <strong>{stats.total_comparisons}</strong>
            <small>saved matrices</small>
          </div>
        </section>
      )}

      <div className="section-head">
        <h2>User accounts</h2>
      </div>
      <div className="panel table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name &amp; email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <strong>{u.name}</strong>
                  <div style={{ color: "var(--muted)" }}>
                    <code>{u.email}</code>
                  </div>
                </td>
                <td>
                  <span className={`badge ${u.role === "admin" ? "accent" : "ok"}`}>{u.role}</span>
                </td>
                <td>
                  <span className={`badge ${u.is_active ? "ok" : "failed"}`}>
                    {u.is_active ? "Active" : "Disabled"}
                  </span>
                </td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => toggleRole(u)}
                      disabled={u.id === me?.id}
                    >
                      Make {u.role === "admin" ? "researcher" : "admin"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => toggleActive(u)}
                      disabled={u.id === me?.id}
                    >
                      {u.is_active ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setDeleteTarget(u)}
                      disabled={u.id === me?.id}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete user account?"
        message={
          deleteTarget
            ? `This will permanently delete "${deleteTarget.email}" and all their collections, papers, and comparisons.`
            : ""
        }
        confirmLabel="Delete user"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
