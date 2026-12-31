# Handoff Guide — Hanan Irfran (`F2024266965`)

**Feature:** Papers & PDF Upload / Management CRUD  
**Branch:** `feat/papers-pdf-crud`  
**Goal:** Complete end-to-end CRUD (`screen → backend → database → disk storage`) for research papers & PDF uploads, enforcing per-user isolation and validation.

---

## 1. Files You Own (Minimizes Merge Conflicts)

- **Backend (new files):**
  - `backend/app/schemas/paper.py`
  - `backend/app/routers/papers.py`
- **Backend (1-line register only):**
  - `backend/app/main.py` — import `papers` and call `app.include_router(papers.router)`
- **Frontend (edit existing placeholder):**
  - `frontend/src/pages/PapersPage.jsx`

> **Already built for you:**
> - SQLAlchemy model `Paper` (`backend/app/models/paper.py`) with `file_path`, `original_filename`, `file_size_bytes`, `file_hash`, `page_count`, `status`, `failure_reason`.
> - Storage helper `storage` (`backend/app/storage/__init__.py`) with `storage.save(user_id, data, ".pdf") -> (rel_key, sha256)`, `storage.resolve_path(key)`, and `storage.delete(key)`.
> - Auth helpers: `get_current_user` in `backend/app/core/security.py`.
> - Frontend helpers: `apiFetch(path, { method, body, isForm })` in `frontend/src/api/client.js`, `ConfirmModal`, `Banner`, `LoadingState`, `EmptyState`, `ErrorState`.

---

## 2. Backend API Spec (`/api/papers`)

All routes require `user: User = Depends(get_current_user)`. Users may only access **their own** papers (admins may access all). Return `403` on cross-user access and `404` if missing.

1. `GET /api/papers` — list accessible papers (optional `?collection_id=`).
2. `GET /api/papers/{paper_id}` — return full paper metadata.
3. `POST /api/papers` *(multipart/form-data)* — upload a PDF into a collection:
   - Fields: `collection_id` (required), `title` (required), `authors`, `year`, `venue`, `identifier`, `summary_note`, `file` (`UploadFile`, optional or required for PDF upload).
   - **Validation:**
     - Verify `collection_id` exists and belongs to the current user.
     - Check file extension is `.pdf` AND starts with PDF magic bytes `b"%PDF-"`.
     - Check file size `<= MAX_UPLOAD_BYTES` (25 MB from `app.config`).
     - Compute SHA-256 via `storage.save(user.id, data, ".pdf")` and warn/reject duplicate `file_hash` within the same user's library (`409 Conflict`).
   - Also insert a matching `ProcessingJob` row with `status="queued"`.
4. `GET /api/papers/{paper_id}/download` — stream stored PDF using `FileResponse` (return `404` if no file on disk).
5. `PUT /api/papers/{paper_id}` — edit metadata (`title`, `authors`, `year`, `venue`, `identifier`, `summary_note`, `collection_id`, `status`).
6. `DELETE /api/papers/{paper_id}` — delete file via `storage.delete(paper.file_path)` **and** delete the DB row (cascades notes/jobs/comparison links).

---

## 3. Frontend UI Requirements (`PapersPage.jsx`)

- Use existing CSS classes (`panel`, `btn`, `btn-primary`, `btn-danger`, `badge`, `form-grid`, `form-row-2`, `data-table`) so it matches the Figma theme automatically.
- **Upload / Add Paper form:** collection dropdown (from `GET /api/collections`), title, authors, year, venue, DOI/arXiv ID, summary note, and `<input type="file" accept="application/pdf">`. Submit via `FormData` with `apiFetch("/api/papers", { method: "POST", body: fd, isForm: true })`.
- **Edit Paper modal/panel:** edit metadata and save via `PUT /api/papers/{id}`.
- **Download button:** opens/downloads `/api/papers/{id}/download` (fetch blob with `Authorization: Bearer <token>` so auth works!).
- **Delete button:** must open `<ConfirmModal />` before calling `DELETE /api/papers/{id}`.
- Show loading, empty, error, and success `<Banner />` states.

---

## 4. Git Workflow (Run on Your Own GitHub Account)

```bash
git pull origin main
git checkout -b feat/papers-pdf-crud
# ... implement backend + frontend above, test locally ...
git status
git add backend/app/schemas/paper.py backend/app/routers/papers.py backend/app/main.py frontend/src/pages/PapersPage.jsx
git commit -m "Implement Papers and PDF upload CRUD"
git push -u origin feat/papers-pdf-crud
```
Then open a Pull Request on GitHub targeting `main` and request review from Inshal or Nayab.

---

## 5. Verification Checklist Before Opening PR

- [ ] Upload a valid PDF → appears in list + row exists in PostgreSQL + file saved under `backend/storage/uploads/`
- [ ] Upload a non-PDF or >25 MB file → rejected with clear 400 error message
- [ ] Upload duplicate PDF in same account → rejected with clear 409 error
- [ ] Edit metadata → persists after page refresh
- [ ] Delete paper → asks for confirmation modal, removes DB row + file on disk
- [ ] Another researcher account gets `403` when trying to edit/delete your paper
- [ ] `npm run build` in `frontend/` succeeds cleanly
