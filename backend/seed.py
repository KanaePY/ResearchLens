"""Idempotent database seed script with realistic sample data for Sprint 2.

Populates:
- 3 users (1 admin, 2 researchers)
- 10 research collections
- 12 research papers across collections/years/statuses
- 12 paper notes
- 10 saved comparisons + comparison_papers links
- 12 processing jobs

Run manually:  python seed.py
"""

from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select

from app.core.security import hash_password
from app.db import Base, SessionLocal, engine
from app.models import Collection, Comparison, ComparisonPaper, Paper, PaperNote, ProcessingJob, User


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if (db.scalar(select(func.count(User.id))) or 0) > 0:
            print("Database already seeded — skipping.")
            return

        now = datetime.now(timezone.utc)

        # --- Users ---
        admin = User(
            name="System Admin",
            email="admin@researchlens.edu",
            password_hash=hash_password("AdminPass123!"),
            role="admin",
            institution="UMT Lahore",
            bio="Platform administrator managing users, system health, and OS demonstrations.",
            is_active=True,
        )
        inshal = User(
            name="Inshal Haider",
            email="inshal@researchlens.edu",
            password_hash=hash_password("Research123!"),
            role="researcher",
            institution="UMT Lahore",
            bio="Undergraduate CS researcher focusing on systems, ML efficiency, and literature synthesis.",
            is_active=True,
        )
        hanan = User(
            name="Hanan Irfran",
            email="hanan@researchlens.edu",
            password_hash=hash_password("Research123!"),
            role="researcher",
            institution="UMT Lahore",
            bio="Researching distributed NLP, retrieval-augmented generation, and document indexing.",
            is_active=True,
        )
        db.add_all([admin, inshal, hanan])
        db.flush()

        # --- Collections (10 records) ---
        collection_specs = [
            (inshal, "Transformer Efficiency", "Sparse attention kernels, KV-cache compression, and quantization.", "Machine Learning"),
            (inshal, "Operating Systems & Concurrency", "Lock-free queues, reader-writer synchronization, and scheduling.", "Systems"),
            (inshal, "Clinical NLP Benchmarks", "Diagnostic reasoning, discharge summaries, and clinical QA.", "NLP"),
            (inshal, "Retrieval-Augmented Generation", "Dense retrieval, citation grounding, and hallucination checks.", "NLP"),
            (inshal, "Federated Privacy", "Differential privacy, secure aggregation, and edge training.", "Security"),
            (inshal, "Database Storage Engines", "LSM trees, B+ trees, write amplification, and MVCC.", "Databases"),
            (hanan, "Long-Context Modeling", "Ring attention, RoPE scaling, and memory-efficient training.", "Machine Learning"),
            (hanan, "CRISPR Off-Target Assays", "Guide-seq, prime editing specificity, and delivery vectors.", "Bioinformatics"),
            (hanan, "Multimodal Document Parsing", "Layout-aware transformers, PDF block ordering, and tables.", "Computer Vision"),
            (hanan, "Graph Neural Networks", "Message passing scalability, citation networks, and link prediction.", "Machine Learning"),
        ]
        collections = []
        for owner, name, desc, tag in collection_specs:
            col = Collection(user_id=owner.id, name=name, description=desc, field_tag=tag)
            db.add(col)
            collections.append(col)
        db.flush()

        # --- Papers (12 records) ---
        paper_specs = [
            (collections[0], "FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-Precision", "Shah et al.", 2024, "NeurIPS", "arXiv:2407.08608", "Warp-specialized async GEMM and FP8 block quantization reach 1.5–2.0x speedup on H100 GPUs.", 14, "indexed"),
            (collections[0], "Ring Attention with Blockwise Transformers for Near-Infinite Context", "Liu et al.", 2024, "ICLR", "arXiv:2310.01889", "Overlaps key-value block communication with self-attention to scale context linearly with devices.", 16, "indexed"),
            (collections[0], "Efficient Memory Management for Large Language Model Serving with PagedAttention", "Kwon et al.", 2023, "SOSP", "arXiv:2309.06180", "Virtual-memory-inspired KV-cache paging cuts waste under 4% and lifts throughput 2–4x.", 15, "indexed"),
            (collections[1], "Thread-Modular Verification of Reader-Writer Locks with Writer Preference", "Bhardwaj & Rao", 2023, "OSDI", "DOI:10.5555/osdi.2023.41", "Formalizes fairness guarantees preventing writer starvation in concurrent index managers.", 12, "indexed"),
            (collections[1], "Practical Multiprocessing Pipelines for CPU-Bound Document Ingestion", "Tariq et al.", 2025, "EuroSys", "DOI:10.1145/eurosys.2025.18", "Benchmarks fork vs spawn start methods with pipe-based IPC across 4 to 16 worker processes.", 11, "processing"),
            (collections[2], "Towards Expert-Level Medical Question Answering with Large Language Models", "Singhal et al.", 2025, "Nature Medicine", "DOI:10.1038/s41591-024-03423", "Ensemble refinement and medical instruction tuning reach 86.5% on USMLE-style benchmarks.", 18, "indexed"),
            (collections[3], "Lost in the Middle: How Language Models Use Long Contexts", "Liu et al.", 2024, "TACL", "arXiv:2307.03172", "Shows retrieval accuracy drops sharply when relevant passages sit in the middle of long prompts.", 13, "indexed"),
            (collections[3], "Self-RAG: Learning to Retrieve, Generate, and Critique through Self-Reflection", "Asai et al.", 2024, "ICLR", "arXiv:2310.11511", "Reflection tokens improve factual grounding and citation accuracy across open-domain QA.", 17, "queued"),
            (collections[4], "Communication-Efficient Learning of Deep Networks from Decentralized Data", "McMahan et al.", 2022, "AISTATS", "arXiv:1602.05629", "Introduces FedAvg to train shared models while keeping raw records local to each client.", 10, "indexed"),
            (collections[5], "WiscKey: Separating Keys from Values in SSD-Conscious Storage", "Lu et al.", 2022, "FAST", "DOI:10.5555/fast.2016.13", "Decouples values from the LSM tree to reduce SSD write amplification during compaction.", 14, "failed"),
            (collections[6], "YaRN: Efficient Context Window Extension of Large Language Models", "Peng et al.", 2024, "ICLR", "arXiv:2309.00071", "NTK-by-parts RoPE interpolation extends context lengths to 128k tokens with minimal fine-tuning.", 12, "indexed"),
            (collections[7], "Genome-Wide Profiling of Prime Editing Off-Target Activity in Primary T Cells", "Chen et al.", 2026, "Cell", "DOI:10.1016/cell.2026.012", "Mapping unintended edits across primary T-cell donors using high-sensitivity GUIDE-seq assays.", 22, "processing"),
        ]
        papers = []
        for idx, (col, title, authors, year, venue, ident, summary, pages, st) in enumerate(paper_specs):
            p = Paper(
                collection_id=col.id,
                user_id=col.user_id,
                title=title,
                authors=authors,
                year=year,
                venue=venue,
                identifier=ident,
                summary_note=summary,
                original_filename=f"paper_{idx + 1}.pdf",
                page_count=pages,
                status=st,
                failure_reason="Scanned PDF detected: insufficient extractable text." if st == "failed" else None,
            )
            db.add(p)
            papers.append(p)
        db.flush()

        # --- Paper Notes (12 records) ---
        note_sections = ["Objective", "Methodology", "Dataset", "Metric", "Result", "Limitation"]
        for idx, p in enumerate(papers):
            db.add(
                PaperNote(
                    paper_id=p.id,
                    user_id=p.user_id,
                    section=note_sections[idx % len(note_sections)],
                    page_number=(idx % 8) + 1,
                    content=f"Key takeaway from {p.title.split(':')[0]}: {p.summary_note}",
                )
            )

        # --- Comparisons (10 records) + comparison_papers links ---
        comparison_specs = [
            (collections[0], "FlashAttention-3 vs Ring Attention", "Both avoid materializing the quadratic N×N attention matrix via online softmax.", "Single-GPU Hopper throughput vs distributed device-ring scaling.", "completed", [papers[0], papers[1]]),
            (collections[0], "FlashAttention-3 vs PagedAttention", "Both target GPU memory bottlenecks in modern Transformer workloads.", "Training/kernel tiling vs serving-time KV-cache virtual paging.", "completed", [papers[0], papers[2]]),
            (collections[0], "Ring Attention vs PagedAttention", "Both manage KV-cache tensors efficiently across limited VRAM budgets.", "Sequence-parallel ring communication vs dynamic block allocation.", "draft", [papers[1], papers[2]]),
            (collections[1], "RW Lock Fairness vs IPC Pipelines", "Both address throughput vs latency trade-offs under concurrent load.", "Synchronization policy inside shared index vs process pool dispatch.", "draft", [papers[3], papers[4]]),
            (collections[3], "Lost in the Middle vs Self-RAG", "Both examine how retrieval placement and quality govern LLM accuracy.", "Diagnostic error analysis vs reflection-token training method.", "completed", [papers[6], papers[7]]),
            (collections[2], "Clinical QA vs Grounded RAG", "Both stress factual verification and traceable evidence over fluency.", "Domain-specific medical tuning vs general retrieval critique.", "draft", [papers[5], papers[7]]),
            (collections[4], "Federated Averaging vs Storage Compaction", "Both analyze communication and I/O overhead in distributed systems.", "Client-server gradient rounds vs SSD write amplification.", "draft", [papers[8], papers[9]]),
            (collections[0], "Three-Way Attention Efficiency Review", "All three papers optimize Transformer memory footprint at scale.", "Hardware kernel level vs distributed topology vs serving scheduler.", "completed", [papers[0], papers[1], papers[2]]),
            (collections[6], "YaRN vs Ring Attention", "Both extend effective Transformer context lengths beyond training windows.", "Position-embedding interpolation vs multi-device sequence splitting.", "completed", [papers[10], papers[1]]),
            (collections[7], "CRISPR Assay vs Clinical LLM Benchmarks", "Both emphasize safety evaluation protocols before real-world deployment.", "Wet-lab off-target detection vs benchmark accuracy reporting.", "draft", [papers[11], papers[5]]),
        ]
        for col, title, shared, div, st, p_list in comparison_specs:
            comp = Comparison(
                user_id=col.user_id,
                collection_id=col.id,
                title=title,
                shared_foundations=shared,
                primary_divergence=div,
                notes="Manual comparison created for Sprint 2; ready for AI auto-extraction in Sprint 3.",
                status=st,
            )
            db.add(comp)
            db.flush()
            for p in p_list:
                db.add(
                    ComparisonPaper(
                        comparison_id=comp.id,
                        paper_id=p.id,
                        objective_note=f"Primary goal noted for {p.title.split(':')[0]}.",
                        methodology_note=p.summary_note,
                        benchmark_note=f"{p.venue} ({p.year})",
                        limitation_note="Detailed automated limitation extraction planned for Sprint 3.",
                    )
                )

        # --- Processing Jobs (12 records) ---
        for idx, p in enumerate(papers):
            queued = now - timedelta(minutes=30 - idx * 2)
            started = queued + timedelta(seconds=5) if p.status != "queued" else None
            finished = started + timedelta(seconds=18 + idx) if p.status in ("indexed", "failed") else None
            db.add(
                ProcessingJob(
                    paper_id=p.id,
                    worker_pid=(4200 + idx) if p.status != "queued" else None,
                    status=p.status,
                    error=p.failure_reason,
                    queued_at=queued,
                    started_at=started,
                    finished_at=finished,
                )
            )

        db.commit()
        print("Seeded successfully: 3 users, 10 collections, 12 papers, 12 notes, 10 comparisons, 12 jobs.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
