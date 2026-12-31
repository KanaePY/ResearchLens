import { EmptyState } from "../components/States.jsx";
import { Banner } from "../components/Toast.jsx";

/**
 * Placeholder view matching the Figma Comparisons screen shell.
 * Full manual side-by-side Comparisons CRUD is assigned to
 * Nayab Abbas (F2024266576) on branch `feat/comparisons-crud`.
 */
export function ComparisonsPage() {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Paper comparisons</h1>
          <p>Build side-by-side comparison matrices for 2–5 papers (manual in Sprint 2; AI-assisted in Sprint 3).</p>
        </div>
      </div>

      <Banner
        type="info"
        message="Assigned feature branch: feat/comparisons-crud — Nayab Abbas (create, view matrix, edit, delete comparisons)."
      />

      <EmptyState
        title="Ready for Comparisons CRUD"
        message="Database tables `comparisons` and `comparison_papers` are already created and seeded with 10 realistic records. See docs/handoff/NAYAB_COMPARISONS.md for the exact endpoint and UI spec."
      />
    </div>
  );
}
