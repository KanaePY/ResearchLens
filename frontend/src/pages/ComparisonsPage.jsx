import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api/client.js";
import { ConfirmModal } from "../components/ConfirmModal.jsx";
import { EmptyState, ErrorState, LoadingState } from "../components/States.jsx";
import { Banner } from "../components/Toast.jsx";

const EMPTY_FORM = {
  title: "",
  collection_id: "",
  status: "draft",
  shared_foundations: "",
  primary_divergence: "",
  notes: "",
  paper_ids: [],
};

const MATRIX_ROWS = [
  { key: "objective_note", label: "Primary objective" },
  { key: "methodology_note", label: "Methodology" },
  { key: "benchmark_note", label: "Venue / Benchmark" },
  { key: "limitation_note", label: "Key limitation" },
];

export function ComparisonsPage() {
  const [items, setItems] = useState([]);
  const [collections, setCollections] = useState([]);
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const [selected, setSelected] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [paperNotes, setPaperNotes] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [compRows, colRows, searchRes] = await Promise.all([
        apiFetch("/api/comparisons"),
        apiFetch("/api/collections"),
        apiFetch("/api/search"),
      ]);
      setItems(compRows);
      setCollections(colRows);
      setPapers(searchRes.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function viewMatrix(id) {
    setLoadingDetail(true);
    setError("");
    try {
      const detail = await apiFetch(`/api/comparisons/${id}`);
      setSelected(detail);
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setLoadingDetail(false);
    }
  }

  function openCreate() {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      collection_id: collections[0] ? String(collections[0].id) : "",
    });
    setPaperNotes({});
    setFormError("");
    setFormOpen(true);
    setSelected(null);
  }

  async function openEdit(id) {
    try {
      const detail = await apiFetch(`/api/comparisons/${id}`);
      setEditing(detail);
      setForm({
        title: detail.title,
        collection_id: String(detail.collection_id),
        status: detail.status,
        shared_foundations: detail.shared_foundations || "",
        primary_divergence: detail.primary_divergence || "",
        notes: detail.notes || "",
        paper_ids: detail.papers.map((p) => p.paper_id),
      });
      const notesMap = {};
      for (const p of detail.papers) {
        notesMap[p.paper_id] = {
          objective_note: p.objective_note || "",
          methodology_note: p.methodology_note || "",
          benchmark_note: p.benchmark_note || "",
          limitation_note: p.limitation_note || "",
        };
      }
      setPaperNotes(notesMap);
      setFormError("");
      setFormOpen(true);
      setSelected(null);
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    }
  }

  function togglePaper(pid) {
    const exists = form.paper_ids.includes(pid);
    if (exists) {
      setForm({ ...form, paper_ids: form.paper_ids.filter((id) => id !== pid) });
    } else if (form.paper_ids.length >= 5) {
      setFormError("You can compare at most 5 papers at a time.");
    } else {
      setFormError("");
      setForm({ ...form, paper_ids: [...form.paper_ids, pid] });
    }
  }

  function updatePaperNote(pid, field, value) {
    setPaperNotes((prev) => ({
      ...prev,
      [pid]: {
        objective_note: "",
        methodology_note: "",
        benchmark_note: "",
        limitation_note: "",
        ...prev[pid],
        [field]: value,
      },
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      setFormError("Comparison title is required.");
      return;
    }
    if (!form.collection_id) {
      setFormError("Please select a collection.");
      return;
    }
    if (form.paper_ids.length < 2 || form.paper_ids.length > 5) {
      setFormError("Select between 2 and 5 papers to compare.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      collection_id: Number(form.collection_id),
      status: form.status,
      shared_foundations: form.shared_foundations.trim() || null,
      primary_divergence: form.primary_divergence.trim() || null,
      notes: form.notes.trim() || null,
      paper_ids: form.paper_ids,
      paper_notes: form.paper_ids.map((pid) => ({
        paper_id: pid,
        objective_note: paperNotes[pid]?.objective_note || null,
        methodology_note: paperNotes[pid]?.methodology_note || null,
        benchmark_note: paperNotes[pid]?.benchmark_note || null,
        limitation_note: paperNotes[pid]?.limitation_note || null,
      })),
    };

    setSaving(true);
    setFormError("");
    try {
      let saved;
      if (editing) {
        saved = await apiFetch(`/api/comparisons/${editing.id}`, { method: "PUT", body: payload });
        setNotice({ type: "success", text: `Updated comparison "${saved.title}".` });
      } else {
        saved = await apiFetch("/api/comparisons", { method: "POST", body: payload });
        setNotice({ type: "success", text: `Created comparison "${saved.title}".` });
      }
      setFormOpen(false);
      setSelected(saved);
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
      await apiFetch(`/api/comparisons/${deleteTarget.id}`, { method: "DELETE" });
      setNotice({ type: "success", text: `Deleted comparison "${deleteTarget.title}".` });
      if (selected?.id === deleteTarget.id) setSelected(null);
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
          <h1>Paper comparisons</h1>
          <p>Compare 2–5 papers side by side (manual in Sprint 2; AI auto-extraction arrives in Sprint 3).</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreate}
          disabled={papers.length < 2 || !collections.length}
        >
          + New comparison
        </button>
      </div>

      <Banner
        message={notice.text}
        type={notice.type}
        onDismiss={() => setNotice({ type: "success", text: "" })}
      />

      {!loading && papers.length < 2 && (
        <Banner
          type="info"
          message="Add at least 2 papers to your library to create a side-by-side comparison."
        />
      )}

      {formOpen && (
        <section className="panel panel-pad" style={{ marginBottom: 22 }}>
          <div className="section-head">
            <h2>{editing ? "Edit comparison" : "Create comparison"}</h2>
            <button type="button" className="btn btn-sm" onClick={() => setFormOpen(false)}>
              Close
            </button>
          </div>
          <form className="form-grid" onSubmit={handleSave} noValidate>
            <div className="form-row-2">
              <div className="field">
                <label htmlFor="cmp-title">Comparison title *</label>
                <input
                  id="cmp-title"
                  maxLength={200}
                  value={form.title}
                  placeholder="e.g. FlashAttention-3 vs Ring Attention"
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="cmp-col">Collection *</label>
                <select
                  id="cmp-col"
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
                <label htmlFor="cmp-shared">Shared foundations</label>
                <textarea
                  id="cmp-shared"
                  value={form.shared_foundations}
                  placeholder="What do these papers have in common?"
                  onChange={(e) => setForm({ ...form, shared_foundations: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="cmp-div">Primary divergence</label>
                <textarea
                  id="cmp-div"
                  value={form.primary_divergence}
                  placeholder="Where do their approaches or trade-offs differ?"
                  onChange={(e) => setForm({ ...form, primary_divergence: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="cmp-status">Status</label>
                <select
                  id="cmp-status"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="draft">Draft</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="cmp-notes">Notes</label>
                <input
                  id="cmp-notes"
                  value={form.notes}
                  placeholder="Optional review notes…"
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label>Select 2–5 papers * ({form.paper_ids.length} selected)</label>
              <div
                className="panel"
                style={{ maxHeight: 210, overflowY: "auto", padding: 10, display: "grid", gap: 6 }}
              >
                {papers.map((p) => {
                  const checked = form.paper_ids.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 8,
                        fontSize: 13,
                        fontWeight: checked ? 700 : 400,
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePaper(p.id)}
                        style={{ width: 16, height: 16, marginTop: 2, accentColor: "var(--brand)" }}
                      />
                      <span>
                        {p.title}{" "}
                        <code style={{ color: "var(--muted)" }}>
                          ({p.collection_name}{p.year ? `, ${p.year}` : ""})
                        </code>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {form.paper_ids.length >= 2 && (
              <div className="field">
                <label>Per-paper matrix notes (optional)</label>
                <div style={{ display: "grid", gap: 12 }}>
                  {form.paper_ids.map((pid) => {
                    const p = papers.find((item) => item.id === pid);
                    return (
                      <div key={pid} className="panel panel-pad" style={{ background: "var(--bg)" }}>
                        <strong style={{ display: "block", marginBottom: 8 }}>
                          {p?.title || `Paper #${pid}`}
                        </strong>
                        <div className="form-row-2">
                          {MATRIX_ROWS.map((row) => (
                            <div className="field" key={row.key}>
                              <label>{row.label}</label>
                              <input
                                value={paperNotes[pid]?.[row.key] || ""}
                                placeholder={`Enter ${row.label.toLowerCase()}…`}
                                onChange={(e) => updatePaperNote(pid, row.key, e.target.value)}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {formError && (
              <div className="field-error" role="alert">
                {formError}
              </div>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving…" : editing ? "Save changes" : "Create comparison"}
              </button>
              <button type="button" className="btn" onClick={() => setFormOpen(false)}>
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {loadingDetail && <LoadingState label="Loading comparison matrix…" />}

      {selected && !loadingDetail && (
        <section style={{ marginBottom: 28 }}>
          <div className="section-head">
            <div>
              <h2>{selected.title}</h2>
              <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: 13 }}>
                Comparing {selected.paper_count} papers in {selected.collection_name} ·{" "}
                <span className={`badge ${selected.status}`}>{selected.status}</span>
              </p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn btn-sm" onClick={() => openEdit(selected.id)}>
                Edit
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setSelected(null)}>
                Close matrix
              </button>
            </div>
          </div>

          <div className="form-row-2" style={{ marginBottom: 16 }}>
            <div className="panel panel-pad">
              <strong style={{ display: "block", marginBottom: 6, color: "var(--ok-text)" }}>
                Shared foundations
              </strong>
              <p style={{ margin: 0, color: "var(--muted)", fontSize: 13 }}>
                {selected.shared_foundations || "No shared foundations recorded yet."}
              </p>
            </div>
            <div className="panel panel-pad">
              <strong style={{ display: "block", marginBottom: 6, color: "var(--accent)" }}>
                Primary divergence
              </strong>
              <p style={{ margin: 0, color: "var(--muted)", fontSize: 13 }}>
                {selected.primary_divergence || "No divergence notes recorded yet."}
              </p>
            </div>
          </div>

          <div className="panel table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 170 }}>Dimension</th>
                  {selected.papers.map((p, idx) => (
                    <th key={p.paper_id}>
                      <div style={{ color: idx === 0 ? "var(--accent)" : "var(--muted)", marginBottom: 2 }}>
                        Paper {String.fromCharCode(65 + idx)}
                        {p.venue || p.year ? ` · ${[p.venue, p.year].filter(Boolean).join(" ")}` : ""}
                      </div>
                      <div style={{ color: "var(--text)", textTransform: "none", fontSize: 13 }}>
                        {p.title}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MATRIX_ROWS.map((row) => (
                  <tr key={row.key}>
                    <td>
                      <strong>{row.label}</strong>
                    </td>
                    {selected.papers.map((p) => (
                      <td key={p.paper_id}>{p[row.key] || "—"}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {loading ? (
        <LoadingState label="Loading comparisons…" />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !items.length ? (
        <EmptyState
          title="No comparisons yet"
          message="Select 2 to 5 papers to build your first side-by-side comparison matrix."
          action={
            papers.length >= 2 ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                + New comparison
              </button>
            ) : null
          }
        />
      ) : (
        <div className="cards-grid">
          {items.map((cmp) => (
            <article key={cmp.id} className="panel col-card">
              <div className="col-card-head">
                <h3>{cmp.title}</h3>
                <span className={`badge ${cmp.status}`}>{cmp.status}</span>
              </div>
              <p>{cmp.shared_foundations || cmp.primary_divergence || "Click View Matrix to inspect details."}</p>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                <code>{cmp.collection_name} · {cmp.paper_count} papers</code>
              </div>
              <div className="col-card-foot">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => viewMatrix(cmp.id)}>
                  View matrix
                </button>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" className="btn btn-sm" onClick={() => openEdit(cmp.id)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setDeleteTarget(cmp)}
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
        title="Delete comparison?"
        message={
          deleteTarget
            ? `This will permanently delete "${deleteTarget.title}". The underlying papers will not be affected.`
            : ""
        }
        confirmLabel="Delete comparison"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
