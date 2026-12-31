import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api/client.js";
import { ConfirmModal } from "../components/ConfirmModal.jsx";
import { EmptyState, ErrorState, LoadingState } from "../components/States.jsx";
import { Banner } from "../components/Toast.jsx";

const EMPTY_FORM = { name: "", description: "", field_tag: "General" };

export function CollectionsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await apiFetch("/api/collections"));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(col) {
    setEditing(col);
    setForm({
      name: col.name,
      description: col.description || "",
      field_tag: col.field_tag || "General",
    });
    setFormError("");
    setFormOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError("Collection name is required.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        field_tag: form.field_tag.trim() || "General",
      };
      if (editing) {
        await apiFetch(`/api/collections/${editing.id}`, { method: "PUT", body: payload });
        setNotice({ type: "success", text: `Updated "${payload.name}".` });
      } else {
        await apiFetch("/api/collections", { method: "POST", body: payload });
        setNotice({ type: "success", text: `Created collection "${payload.name}".` });
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/collections/${deleteTarget.id}`, { method: "DELETE" });
      setNotice({ type: "success", text: `Deleted "${deleteTarget.name}".` });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setNotice({ type: "error", text: err.message });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Research collections</h1>
          <p>Organize papers into focused libraries. Deleting a collection removes its papers and comparisons.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + New collection
        </button>
      </div>

      <Banner
        message={notice.text}
        type={notice.type}
        onDismiss={() => setNotice({ type: "success", text: "" })}
      />

      {formOpen && (
        <section className="panel panel-pad" style={{ marginBottom: 22 }}>
          <div className="section-head">
            <h2>{editing ? "Edit collection" : "Create collection"}</h2>
            <button type="button" className="btn btn-sm" onClick={() => setFormOpen(false)}>
              Close
            </button>
          </div>
          <form className="form-grid" onSubmit={handleSave} noValidate>
            <div className="form-row-2">
              <div className="field">
                <label htmlFor="col-name">Collection name *</label>
                <input
                  id="col-name"
                  value={form.name}
                  maxLength={120}
                  placeholder="e.g. Transformer Efficiency"
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="col-tag">Research field / tag</label>
                <input
                  id="col-tag"
                  value={form.field_tag}
                  maxLength={60}
                  placeholder="e.g. Machine Learning, Systems, NLP"
                  onChange={(e) => setForm({ ...form, field_tag: e.target.value })}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="col-desc">Description</label>
              <textarea
                id="col-desc"
                value={form.description}
                maxLength={1000}
                placeholder="Briefly describe the scope of papers in this collection."
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            {formError && <div className="field-error" role="alert">{formError}</div>}
            <div style={{ display: "flex", gap: 10 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving…" : editing ? "Save changes" : "Create collection"}
              </button>
              <button type="button" className="btn" onClick={() => setFormOpen(false)}>
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <LoadingState label="Loading collections…" />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !items.length ? (
        <EmptyState
          title="No collections yet"
          message="Create your first collection to start organizing research manuscripts."
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              + New collection
            </button>
          }
        />
      ) : (
        <div className="cards-grid">
          {items.map((col) => (
            <article key={col.id} className="panel col-card">
              <div className="col-card-head">
                <h3>{col.name}</h3>
                <span className="badge">{col.field_tag || "General"}</span>
              </div>
              <p>{col.description || "No description provided."}</p>
              <div className="col-card-foot">
                <code>
                  {col.paper_count} papers · {col.comparison_count} cmp
                </code>
                <div style={{ display: "flex", gap: 6 }}>
                  <Link to={`/search?collection_id=${col.id}`} className="btn btn-sm">
                    View
                  </Link>
                  <button type="button" className="btn btn-sm" onClick={() => openEdit(col)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setDeleteTarget(col)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete collection?"
        message={
          deleteTarget
            ? `This will permanently delete "${deleteTarget.name}" along with its ${deleteTarget.paper_count} paper(s) and ${deleteTarget.comparison_count} comparison(s).`
            : ""
        }
        confirmLabel="Delete collection"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
