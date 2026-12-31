# Handoff Guide — Nayab Abbas (`F2024266576`)

**Feature:** Manual Paper Comparisons CRUD  
**Branch:** `feat/comparisons-crud`  
**Goal:** Complete end-to-end CRUD (`screen → backend → database`) for side-by-side paper comparisons (2–5 papers), ready for AI auto-extraction in Sprint 3.

---

## 1. Files You Own (Minimizes Merge Conflicts)

- **Backend (new files):**
  - `backend/app/schemas/comparison.py`
  - `backend/app/routers/comparisons.py`
- **Backend (1-line register only):**
  - `backend/app/main.py` — import `comparisons` and call `app.include_router(comparisons.router)`
- **Frontend (edit existing placeholder):**
  - `frontend/src/pages/ComparisonsPage.jsx`

> **Already built for you:**
> - SQLAlchemy models `Comparison` and `ComparisonPaper` (`backend/app/models/comparison.py`) — already seeded with **10 realistic comparisons** and linked papers!
> - Auth helpers: `get_current_user` in `backend/app/core/security.py`.
> - Existing endpoints you can reuse: `GET /api/collections` (collection picker) and `GET /api/search` (paper picker!).
> - Frontend helpers: `apiFetch`, `ConfirmModal`, `Banner`, `LoadingState`, `EmptyState`, `ErrorState`.

---

## 2. Backend API Spec (`/api/comparisons`)

All routes require `user: User = Depends(get_current_user)`. Users may only access **their own** comparisons (admins may access all). Return `403` on cross-user access and `404` if missing.

1. `GET /api/comparisons` — list accessible comparisons with `collection_name` and linked paper count/titles.
2. `GET /api/comparisons/{comparison_id}` — return full comparison + array of linked papers with their per-paper matrix notes (`objective_note`, `methodology_note`, `benchmark_note`, `limitation_note`).
3. `POST /api/comparisons` — create a new comparison:
   - Required fields: `title`, `collection_id`, `paper_ids` (**validate 2 to 5 unique papers** belonging to the current user!).
   - Optional fields: `shared_foundations`, `primary_divergence`, `notes`, `status` (`"draft"` or `"completed"`), and optional per-paper note objects.
4. `PUT /api/comparisons/{comparison_id}` — update title, `shared_foundations`, `primary_divergence`, `notes`, `status`, and per-paper matrix notes (or replace `paper_ids`, keeping the 2–5 validation).
5. `DELETE /api/comparisons/{comparison_id}` — delete comparison (cascades `comparison_papers` rows automatically).

---

## 3. Frontend UI Requirements (`ComparisonsPage.jsx`)

Match the Figma **Paper comparisons** mockup (`Figma.md`, screen 4) using the existing CSS classes:
- **List view:** cards/table showing comparison title, collection, paper count, status badge (`draft` / `completed`), and `View Matrix`, `Edit`, `Delete` buttons.
- **Side-by-side matrix view:**
  - Two top callout panels: **Shared foundations** (forest green check accent) and **Primary divergence** (terracotta accent `#924a31`).
  - Comparison matrix table: rows = `Objective`, `Methodology`, `Benchmark`, `Limitation`; columns = each selected paper.
- **Create / Edit form:**
  - Title, collection select, status select, shared foundations, primary divergence, multi-select checkboxes for **2–5 papers** (show inline validation error if `< 2` or `> 5`!), and optional per-paper matrix notes.
- **Delete button:** must open `<ConfirmModal />` before calling `DELETE /api/comparisons/{id}`.
- Show loading, empty, error, and success `<Banner />` states.

---

## 4. Git Workflow (Run on Your Own GitHub Account)

```bash
git pull origin main
git checkout -b feat/comparisons-crud
# ... implement backend + frontend above, test locally ...
git status
git add backend/app/schemas/comparison.py backend/app/routers/comparisons.py backend/app/main.py frontend/src/pages/ComparisonsPage.jsx
git commit -m "Implement manual Paper Comparisons CRUD and matrix view"
git push -u origin feat/comparisons-crud
```
Then open a Pull Request on GitHub targeting `main` and request review from Inshal or Hanan.

---

## 5. Verification Checklist Before Opening PR

- [ ] Seeded 10 comparisons load properly when signed in (as `inshal@researchlens.edu` or `admin@researchlens.edu`)
- [ ] Creating a comparison with 1 paper or 6 papers is blocked with a clear validation error
- [ ] Creating a comparison with 2–5 papers saves to PostgreSQL and renders the side-by-side matrix
- [ ] Editing title / shared foundations / divergence / per-paper notes persists after refresh
- [ ] Deleting a comparison asks for confirmation modal and removes it from the DB
- [ ] Cross-user access returns `403`
- [ ] `npm run build` in `frontend/` succeeds cleanly
