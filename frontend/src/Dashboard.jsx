import { useState } from "react";
import "./dashboard.css";

// Sample data from the mockup. Replace with API calls once the endpoints exist.
const collections = [
  { name: "Transformer Efficiency", title: "Transformer Efficiency", count: 18, comparisons: 6, updated: "2h ago",
    text: "Sparse attention kernels, KV-cache compression, and FP8 quantization benchmarks." },
  { name: "Clinical NLP", title: "Clinical NLP Benchmarks", count: 24, comparisons: 9, updated: "3d ago",
    text: "Diagnostic reasoning, discharge summary extraction, and clinical trial matching." },
  { name: "CRISPR Assays", title: "CRISPR Off-Target Assays", count: 31, comparisons: 11, updated: "4m ago",
    text: "Guide-seq, prime editing specificity, and in-vivo delivery vectors." },
  { name: "Federated Privacy", count: 14 },
];
const papers = [
  { id: 1, title: "FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-Precision",
    meta: "Shah et al. · NeurIPS 2024 · arXiv:2407.08608", collection: "Transformer Efficiency", when: "2h ago",
    text: "Key finding: Warp-specialized asynchronous GEMM and FP8 block quantization achieve 1.5–2.0× speedup on H100 GPUs." },
  { id: 2, title: "Ring Attention with Blockwise Transformers for Near-Infinite Context",
    meta: "Liu et al. · ICLR 2024 · arXiv:2310.01889", collection: "Transformer Efficiency", when: "Yesterday",
    text: "Key finding: Overlaps key-value block communication with self-attention computation to scale context length linearly with device count." },
  { id: 3, title: "Towards Expert-Level Medical Question Answering with Large Language Models",
    meta: "Singhal et al. · Nature Medicine 2025 · DOI:10.1038/s41591-024-03423", collection: "Clinical NLP", when: "3 days ago",
    text: "Key finding: Ensemble refinement and medical-domain instruction tuning reach 86.5% accuracy on USMLE-style benchmarks." },
  { id: 4, title: "Genome-Wide Profiling of Prime Editing Off-Target Activity in Primary T Cells",
    meta: "Chen et al. · Cell 2026 · Uploaded 4m ago", collection: "CRISPR Assays", extracting: true,
    text: "Parsing tables, supplementary figures, and statistical methodology from 28-page PDF manuscript…" },
];

export default function Dashboard({ user, onLogout }) {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState([1, 2]);
  const [notice, setNotice] = useState("");
  const soon = (what) => setNotice(`${what} isn’t available yet.`);
  const action = (label, className = "", what = label) => (
    <button className={className} onClick={() => soon(what)}>{label}</button>
  );
  const toggle = (id) =>
    setSelected(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const shown = papers.filter((p) =>
    (filter === "All" || (filter === "Extracting") === !!p.extracting) &&
    `${p.title} ${p.meta}`.toLowerCase().includes(query.toLowerCase()));
  const initials = user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="shell">
      <aside>
        <div className="brand">ResearchLens</div>
        {action("Upload PDF", "solid")}
        <nav>
          <button aria-current="page">Overview</button>
          {["All papers", "Comparisons", "Structured summaries"].map((n) => <span key={n}>{action(n)}</span>)}
        </nav>
        <div className="side-head">Research collections {action("+", "", "New collection")}</div>
        <ul>
          {collections.map((c) => (
            <li key={c.name}><button onClick={() => soon(c.name)}>{c.name}<code>{c.count}</code></button></li>
          ))}
        </ul>
        <div className="who">
          <b>{initials}</b>
          <span>{user.name}<small>{user.email}</small></span>
          <button onClick={onLogout}>Log out</button>
        </div>
      </aside>

      <div>
        <div className="topbar">
          <input type="search" aria-label="Search papers" placeholder="Search papers, authors, or DOIs..."
                 value={query} onChange={(e) => setQuery(e.target.value)} />
          <button onClick={() => soon("Compare")} disabled={selected.length < 2}>
            Compare selected ({selected.length})
          </button>
        </div>
        <main className="content">
          <h1>Research overview</h1>
          <p>{new Date().toLocaleDateString("en-US", { dateStyle: "long" })} · 1 paper currently extracting structured metadata</p>
          <div role="status">{notice}</div>
          <section className="stats">
            {[["Total papers analyzed", 142, "+12 this month"], ["Research collections", 7, "4 active this week"],
              ["Paper comparisons", 29, "Last run 2h ago"]].map(([label, n, sub]) => (
              <div className="panel" key={label}><h3>{label}</h3><strong>{n}</strong><small>{sub}</small></div>
            ))}
          </section>
          <div className="columns">
            <section>
              <div className="head">
                <h2>Recent analysis</h2>
                <div className="filters">
                  {["All", "Analyzed", "Extracting"].map((f) => (
                    <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>
                  ))}
                </div>
              </div>
              <div className="panel list">
                {shown.map((p) => (
                  <article key={p.id}>
                    <input type="checkbox" aria-label={`Select ${p.title}`} disabled={p.extracting}
                           checked={selected.includes(p.id)} onChange={() => toggle(p.id)} />
                    <div>
                      <div className="row">
                        <h4>{p.title}</h4>
                        <span className={p.extracting ? "badge warn" : "badge"}>{p.extracting ? "Extracting" : "Analyzed"}</span>
                      </div>
                      <code>{p.meta}</code>
                      <p>{p.text}</p>
                      <div className="row">
                        <small>Collection: {p.collection}{p.when && ` · ${p.when}`}</small>
                        {p.extracting ? <small>Queued</small> : action("View summary", "link")}
                      </div>
                    </div>
                  </article>
                ))}
                {!shown.length && <article>No papers match your search.</article>}
              </div>
            </section>
            <section>
              <div className="head"><h2>Research collections</h2>{action("View all", "link")}</div>
              {collections.filter((c) => c.text).map((c) => (
                <button className="panel card-link" key={c.name} onClick={() => soon(c.title)}>
                  <b>{c.title}<span aria-hidden="true">→</span></b>
                  <span>{c.text}</span>
                  <span className="row"><code>{c.count} papers · {c.comparisons} comparisons</code><small>Updated {c.updated}</small></span>
                </button>
              ))}
              <button className="drop" onClick={() => soon("PDF upload")} onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => { e.preventDefault(); soon("PDF upload"); }}>
                <b>Drop PDF manuscript here</b>Extracts abstract, methodology, and tables automatically
              </button>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
