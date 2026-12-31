import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { apiFetch } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { Icon } from "./Icons.jsx";

export function Layout({ children }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [quickQuery, setQuickQuery] = useState("");
  const [collections, setCollections] = useState([]);

  useEffect(() => {
    let active = true;
    apiFetch("/api/collections")
      .then((rows) => {
        if (active) setCollections(rows.slice(0, 5));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const initials = (user?.name || "U")
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  function handleQuickSearch(e) {
    e.preventDefault();
    const q = quickQuery.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  }

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <Icon name="book" size={22} />
          ResearchLens
        </Link>

        <nav aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            <Icon name="home" size={16} /> Overview
          </NavLink>
          <NavLink to="/collections" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            <Icon name="folder" size={16} /> Collections
          </NavLink>
          <NavLink to="/search" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            <Icon name="search" size={16} /> Search &amp; Filter
          </NavLink>
          <NavLink to="/papers" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            <Icon name="file" size={16} /> Papers &amp; PDFs
          </NavLink>
          <NavLink to="/comparisons" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            <Icon name="compare" size={16} /> Comparisons
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            <Icon name="user" size={16} /> Profile
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <Icon name="shield" size={16} /> Admin Panel
            </NavLink>
          )}
        </nav>

        <div className="side-section-head">
          <span>Collections</span>
          <Link to="/collections" aria-label="Manage collections">
            <Icon name="plus" size={14} />
          </Link>
        </div>
        <ul className="sidebar-collections">
          {collections.map((c) => (
            <li key={c.id}>
              <Link to={`/search?collection_id=${c.id}`}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {c.name}
                </span>
                <code>{c.paper_count}</code>
              </Link>
            </li>
          ))}
          {!collections.length && (
            <li style={{ padding: "4px 8px", fontSize: 12, color: "var(--muted)" }}>
              No collections yet
            </li>
          )}
        </ul>

        <div className="who">
          <div className="avatar">{initials}</div>
          <div className="who-info">
            <strong>{user?.name}</strong>
            <small>{user?.role === "admin" ? "Administrator" : user?.email}</small>
          </div>
          <button type="button" className="btn btn-sm" onClick={handleLogout} title="Log out">
            <Icon name="logout" size={14} />
          </button>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <form className="topbar-search" onSubmit={handleQuickSearch}>
            <Icon name="search" size={15} />
            <input
              type="search"
              placeholder="Search papers, authors, venues, or DOIs…"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              aria-label="Global paper search"
            />
          </form>
          <div className="topbar-actions">
            <span className={`badge ${isAdmin ? "accent" : "ok"}`}>
              {isAdmin ? "Admin" : "Researcher"}
            </span>
            <Link to="/collections" className="btn btn-primary btn-sm">
              <Icon name="plus" size={14} /> New collection
            </Link>
          </div>
        </header>

        <main className="content">{children}</main>
      </div>
    </div>
  );
}
