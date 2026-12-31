import { useEffect, useState } from "react";
import { apiFetch } from "../api/client.js";
import { EmptyState, ErrorState, LoadingState } from "../components/States.jsx";
import { Banner } from "../components/Toast.jsx";

/**
 * Placeholder view displaying real papers from /api/search.
 * Full PDF upload, metadata editing, download, and deletion are assigned to
 * Hanan Irfran (F2024266965) on branch `feat/papers-pdf-crud`.
 */
export function PapersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/api/search")
      .then((res) => setItems(res.items || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Papers &amp; PDFs</h1>
          <p>View manuscripts in your library. Upload, edit, and delete actions land in the Papers CRUD PR.</p>
        </div>
      </div>

      <Banner
        type="info"
        message="Assigned feature branch: feat/papers-pdf-crud — Hanan Irfran (PDF upload, edit metadata, download, delete)."
      />

      {loading ? (
        <LoadingState label="Loading papers…" />
      ) : error ? (
        <ErrorState message={error} />
      ) : !items.length ? (
        <EmptyState title="No papers found" message="Run seed.py or upload a PDF once the Papers PR is merged." />
      ) : (
        <div className="panel table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title &amp; metadata</th>
                <th>Collection</th>
                <th>Pages</th>
                <th>Status</th>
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
                  </td>
                  <td>{p.collection_name}</td>
                  <td><code>{p.page_count ?? "—"}</code></td>
                  <td><span className={`badge ${p.status}`}>{p.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
