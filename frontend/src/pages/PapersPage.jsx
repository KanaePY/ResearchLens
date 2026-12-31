import { useCallback, useEffect, useState } from "react";
import { apiFetch, getStoredToken } from "../api/client.js";
import { ConfirmModal } from "../components/ConfirmModal.jsx";
import { EmptyState, ErrorState, LoadingState } from "../components/States.jsx";
import { Banner } from "../components/Toast.jsx";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

const EMPTY_FORM = {
  collection_id: "",
  title: "",
  authors: "",
  year: "",
  venue: "",
  identifier: "",
  summary_note: "",
  status: "queued",
};

function formatBytes(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PapersPage() {
  const [items, setItems] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [pdfFile, setPdfFile] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [paperRows, colRows] = await Promise.all([
        apiFetch("/api/papers"),
        apiFetch("/api/collections"),
      ]);
      setItems(paperRows);
      setCollections(colRows);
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
    setForm({
      ...EMPTY_FORM,
      collection_id: collections[0] ? String(collections[0].id) : "",
    });
    setPdfFile(null);
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(paper) {
    setEditing(paper);
    setForm({
      collection_id: String(paper.collection_id),
      title: paper.title,
      authors: paper.authors || "",
      year: paper.year ? String(paper.year) : "",
      venue: paper.venue || "",
      identifier: paper.identifier || "",
      summary_note: paper.summary_note || "",
      status: paper.status || "queued",
    });
    setPdfFile(null);
    setFormError("");
    setFormOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.collection_id) {
      setFormError("Please select a research collection.");
      return;
    }
    if (!form.title.trim()) {
      setFormError("Paper title is required.");
      return;
    }
    const parsedYear = form.year.trim() ? Number(form.year) : null;
    if (parsedYear !== null && (Number.isNaN(parsedYear) || parsedYear < 1900 || parsedYear > 2100)) {
      setFormError("Publication year must be between 1900 and 2100.");
      return;
    }
    if (!editing && pdfFile && !pdfFile.name.toLowerCase().endsWith(".pdf")) {
      setFormError("Only PDF (.pdf) files are allowed.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      if (editing) {
        await apiFetch(`/api/papers/${editing.id}`, {
          method: "PUT",
          body: {
            collection_id: Number(form.collection_id),
            title: form.title.trim(),
            authors: form.authors.trim(),
            year: parsedYear,
            venue: form.venue.trim() || null,
            identifier: form.identifier.trim() || null,
            summary_note: form.summary_note.trim() || null,
            status: form.status,
          },
        });
        setNotice({ type: "success", text: `Updated "${form.title.trim()}".` });
      } else {
        const fd = new FormData();
        fd.append("collection_id", form.collection_id);
        fd.append("title", form.title.trim());
        fd.append("authors", form.authors.trim());
        if (parsedYear !== null) fd.append("year", String(parsedYear));
        fd.append("venue", form.venue.trim());
        fd.append("identifier", form.identifier.trim());
        fd.append("summary_note", form.summary_note.trim());
        if (pdfFile) fd.append("file", pdfFile);

        await apiFetch("/api/papers", { method: "POST", body: fd, isForm: true });
        setNotice({ type: "success", text: `Added paper "${form.title.trim()}".` });
      }
      setFormOpen(false);
      setPdfFile(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDownload(paper) {
    try {
      const token = getStoredToken();
      const res = await fetch(`${API_BASE}/api/papers/${paper.id}/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.detail || "Could not download PDF.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = paper.original_filename || `paper_${paper.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/papers/${deleteTarget.id}`, { method: "DELETE" });
      setNotice({ type: "success", text: `Deleted "${deleteTarget.title}".` });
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
          <h1>Papers &amp; PDFs</h1>
          <p>Upload PDF manuscripts (max 25 MB, duplicate detection), edit metadata, download, and manage your library.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate} disabled={!collections.length}>
          + Upload / Add paper
        </button>
      </div>

      <Banner
        message={notice.text}
        type={notice.type}
        onDismiss={() => setNotice({ type: "success", text: "" })}
      />

      {!loading && !collections.length && (
        <Banner
          type="info"
          message="Create a research collection first before uploading papers."
        />
      )}

      {formOpen && (
        <section className="panel panel-pad" style={{ marginBottom: 22 }}>
          <div className="section-head">
            <h2>{editing ? "Edit paper metadata" : "Upload / Add paper"}</h2>
            <button type="button" className="btn btn-sm" onClick={() => setFormOpen(false)}>
              Close
            </button>
          </div>
          <form className="form-grid" onSubmit={handleSave} noValidate>
            <div className="form-row-2">
              <div className="field">
                <label htmlFor="paper-title">Paper title *</label>
                <input
                  id="paper-title"
                  maxLength={300}
                  value={form.title}
                  placeholder="e.g. FlashAttention-3"
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="paper-col">Collection *</label>
                <select
                  id="paper-col"
                  value={form.collection_id}
                  onChange={(e) => setForm({ ...form, collection_id: e.target.value })}
                >
                  <option value="">Select collection…</option>
                  {collections.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="paper-authors">Authors</label>
                <input
                  id="paper-authors"
                  maxLength={400}
                  value={form.authors}
                  placeholder="e.g. Shah et al."
                  onChange={(e) => setForm({ ...form, authors: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="paper-venue">Venue / Journal</label>
                <input
                  id="paper-venue"
                  maxLength={150}
                  value={form.venue}
                  placeholder="e.g. NeurIPS, ICLR, IEEE"
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="paper-year">Publication year</label>
                <input
                  id="paper-year"
                  type="number"
                  min={1900}
                  max={2100}
                  value={form.year}
                  placeholder="2025"
                  onChange={(e) => setForm({ ...form, year: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="paper-id">DOI / arXiv ID</label>
                <input
                  id="paper-id"
                  maxLength={120}
                  value={form.identifier}
                  placeholder="e.g. arXiv:2407.08608"
                  onChange={(e) => setForm({ ...form, identifier: e.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="paper-summary">Summary note</label>
              <textarea
                id="paper-summary"
                maxLength={2000}
                value={form.summary_note}
                placeholder="Key findings or notes about this paper…"
                onChange={(e) => setForm({ ...form, summary_note: e.target.value })}
              />
            </div>

            {editing ? (
              <div className="field">
                <label htmlFor="paper-status">Status</label>
                <select
                  id="paper-status"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="queued">Queued</option>
                  <option value="processing">Processing</option>
                  <option value="indexed">Indexed</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
            ) : (
              <div className="field">
                <label htmlFor="paper-pdf">PDF file (optional, max 25 MB)</label>
                <input
                  id="paper-pdf"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                />
                {pdfFile && (
                  <small style={{ color: "var(--muted)" }}>
                    Selected: <code>{pdfFile.name}</code> ({formatBytes(pdfFile.size)})
                  </small>
                )}
              </div>
            )}

            {formError && (
              <div className="field-error" role="alert">
                {formError}
              </div>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving…" : editing ? "Save changes" : "Add paper"}
              </button>
              <button type="button" className="btn" onClick={() => setFormOpen(false)}>
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <LoadingState label="Loading papers…" />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !items.length ? (
        <EmptyState
          title="No papers yet"
          message="Upload a PDF manuscript or add paper metadata to populate your research library."
          action={
            collections.length ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                + Upload / Add paper
              </button>
            ) : null
          }
        />
      ) : (
        <div className="panel table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title &amp; metadata</th>
                <th>Collection</th>
                <th>File</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.title}</strong>
                    <div style={{ marginTop: 4, color: "var(--muted)" }}>
                      <code>{[p.authors, p.venue, p.year, p.identifier].filter(Boolean).join(" · ")}</code>
                    </div>
                    {p.summary_note && (
                      <div style={{ marginTop: 4, fontSize: 12, color: "var(--muted)" }}>
                        {p.summary_note}
                      </div>
                    )}
                  </td>
                  <td>{p.collection_name}</td>
                  <td>
                    {p.has_file ? (
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => handleDownload(p)}
                        title={p.original_filename}
                      >
                        Download PDF
                      </button>
                    ) : (
                      <span style={{ color: "var(--muted)", fontSize: 12 }}>No file</span>
                    )}
                    {p.file_size_bytes ? (
                      <div>
                        <code style={{ color: "var(--muted)" }}>{formatBytes(p.file_size_bytes)}</code>
                      </div>
                    ) : null}
                  </td>
                  <td>
                    <span className={`badge ${p.status}`}>{p.status}</span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" className="btn btn-sm" onClick={() => openEdit(p)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setDeleteTarget(p)}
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
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete paper?"
        message={
          deleteTarget
            ? `This will permanently delete "${deleteTarget.title}" and remove any stored PDF file, notes, and comparison links.`
            : ""
        }
        confirmLabel="Delete paper"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
