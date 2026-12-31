import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api/client.js";
import { EmptyState, ErrorState, LoadingState } from "../components/States.jsx";

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/dashboard");
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState label="Loading research overview…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const { stats, recent_papers, collections, scope } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Research overview</h1>
          <p>
            {new Date().toLocaleDateString("en-US", { dateStyle: "long" })} ·{" "}
            {scope === "all" ? "Showing system-wide database totals (Admin)" : "Showing your personal library"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link to="/search" className="btn">
            Search library
          </Link>
          <Link to="/collections" className="btn btn-primary">
            Manage collections
          </Link>
        </div>
      </div>

      <section className="stats-grid" aria-label="Library statistics">
        <div className="panel stat-card">
          <h3>Total papers</h3>
          <strong>{stats.total_papers}</strong>
          <small>{stats.indexed_papers} indexed</small>
        </div>
        <div className="panel stat-card">
          <h3>Research collections</h3>
          <strong>{stats.total_collections}</strong>
          <small>{scope === "all" ? "across all users" : "private to you"}</small>
        </div>
        <div className="panel stat-card">
          <h3>Saved comparisons</h3>
          <strong>{stats.total_comparisons}</strong>
          <small>multi-paper matrices</small>
        </div>
        <div className="panel stat-card">
          <h3>In progress / failed</h3>
          <strong>{stats.processing_papers}</strong>
          <small>{stats.failed_papers} failed</small>
        </div>
      </section>

      <div className="dashboard-columns">
        <section>
          <div className="section-head">
            <h2>Recent papers</h2>
            <Link to="/search" className="btn-link">
              View all →
            </Link>
          </div>
          {recent_papers.length ? (
            <div className="panel list-panel">
              {recent_papers.map((p) => (
                <article key={p.id}>
                  <div className="paper-row-head">
                    <h4>{p.title}</h4>
                    <span className={`badge ${p.status}`}>{p.status}</span>
                  </div>
                  <code className="paper-meta">
                    {[p.authors, p.venue, p.year, p.identifier].filter(Boolean).join(" · ")}
                  </code>
                  {p.summary_note && <p className="paper-summary">{p.summary_note}</p>}
                  <div style={{ marginTop: 8, fontSize: 12, color: "var(--muted)" }}>
                    Collection: <Link to={`/search?collection_id=${p.collection_id}`}>{p.collection_name}</Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No papers yet"
              message="Once papers are added to your collections, they will appear here automatically."
              action={
                <Link to="/collections" className="btn btn-primary btn-sm">
                  Create a collection
                </Link>
              }
            />
          )}
        </section>

        <section>
          <div className="section-head">
            <h2>Active collections</h2>
            <Link to="/collections" className="btn-link">
              Manage →
            </Link>
          </div>
          {collections.length ? (
            <div style={{ display: "grid", gap: 14 }}>
              {collections.map((c) => (
                <Link key={c.id} to={`/search?collection_id=${c.id}`} className="panel col-card">
                  <div className="col-card-head">
                    <h3>{c.name}</h3>
                    <span className="badge">{c.field_tag || "General"}</span>
                  </div>
                  <p>{c.description || "No description provided."}</p>
                  <div className="col-card-foot">
                    <code>
                      {c.paper_count} papers · {c.comparison_count} comparisons
                    </code>
                    <span className="btn-link">Open →</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No collections yet"
              message="Organize your research papers into topic collections."
            />
          )}
        </section>
      </div>
    </div>
  );
}
