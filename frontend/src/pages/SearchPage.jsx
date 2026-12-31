import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiFetch } from "../api/client.js";
import { EmptyState, ErrorState, LoadingState } from "../components/States.jsx";

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [collectionId, setCollectionId] = useState(params.get("collection_id") || "");
  const [status, setStatus] = useState(params.get("status") || "all");
  const [year, setYear] = useState(params.get("year") || "");
  const [sort, setSort] = useState(params.get("sort") || "newest");

  const [collections, setCollections] = useState([]);
  const [result, setResult] = useState({ total: 0, available_years: [], items: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/api/collections")
      .then(setCollections)
      .catch(() => {});
  }, []);

  const runSearch = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams();
      if (q.trim()) qs.set("q", q.trim());
      if (collectionId) qs.set("collection_id", collectionId);
      if (status && status !== "all") qs.set("status", status);
      if (year) qs.set("year", year);
      if (sort) qs.set("sort", sort);
      const data = await apiFetch(`/api/search?${qs.toString()}`);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [q, collectionId, status, year, sort]);

  useEffect(() => {
    const timer = setTimeout(runSearch, 200);
    return () => clearTimeout(timer);
  }, [runSearch]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (q.trim()) next.set("q", q.trim());
    if (collectionId) next.set("collection_id", collectionId);
    if (status && status !== "all") next.set("status", status);
    if (year) next.set("year", year);
    if (sort !== "newest") next.set("sort", sort);
    setParams(next, { replace: true });
  }, [q, collectionId, status, year, sort, setParams]);

  function clearFilters() {
    setQ("");
    setCollectionId("");
    setStatus("all");
    setYear("");
    setSort("newest");
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Search &amp; filter</h1>
          <p>
            Search across titles, authors, venues, DOIs, and notes ·{" "}
            <strong>{result.total}</strong> matching paper{result.total === 1 ? "" : "s"}
          </p>
        </div>
        <button type="button" className="btn" onClick={clearFilters}>
          Reset filters
        </button>
      </div>

      <section className="panel filter-bar" aria-label="Search and filter controls">
        <div className="field">
          <label htmlFor="s-q">Keyword</label>
          <input
            id="s-q"
            type="search"
            placeholder="Title, author, venue, DOI…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="s-col">Collection</label>
          <select id="s-col" value={collectionId} onChange={(e) => setCollectionId(e.target.value)}>
            <option value="">All collections</option>
            {collections.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="s-status">Status</label>
          <select id="s-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="indexed">Indexed</option>
            <option value="processing">Processing</option>
            <option value="queued">Queued</option>
            <option value="failed">Failed</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="s-year">Year</label>
          <select id="s-year" value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="">All years</option>
            {result.available_years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="s-sort">Sort by</label>
          <select id="s-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="newest">Newest added</option>
            <option value="year_desc">Year (newest)</option>
            <option value="year_asc">Year (oldest)</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>
      </section>

      {loading ? (
        <LoadingState label="Searching papers…" />
      ) : error ? (
        <ErrorState message={error} onRetry={runSearch} />
      ) : !result.items.length ? (
        <EmptyState
          title="No matching papers"
          message="Try broadening your keyword or clearing one of the active filters."
          action={
            <button type="button" className="btn btn-sm" onClick={clearFilters}>
              Clear all filters
            </button>
          }
        />
      ) : (
        <div className="panel table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Manuscript &amp; authors</th>
                <th>Collection</th>
                <th>Year</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.title}</strong>
                    <div style={{ marginTop: 4, color: "var(--muted)" }}>
                      <code>{[p.authors, p.venue, p.identifier].filter(Boolean).join(" · ")}</code>
                    </div>
                    {p.summary_note && (
                      <div style={{ marginTop: 4, fontSize: 12, color: "var(--muted)" }}>
                        {p.summary_note}
                      </div>
                    )}
                  </td>
                  <td>{p.collection_name}</td>
                  <td>
                    <code>{p.year ?? "—"}</code>
                  </td>
                  <td>
                    <span className={`badge ${p.status}`}>{p.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
