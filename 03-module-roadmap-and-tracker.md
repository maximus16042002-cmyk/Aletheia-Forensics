# Aletheia Forensics Platform — Module Roadmap & Completion Tracker

**Baseline date:** July 10, 2026 · **Checkpoint:** 50% by Aug 17, 2026 · **Target:** Complete by Oct 31, 2026
**Current overall completion (weighted): ~11.5%**

---

## Module Breakdown

### MODULE 0 — Infrastructure and Setup
- **Objective:** Reproducible dev environment and CI baseline so every later module ships against a stable foundation.
- **Features:** Repo setup, frontend scaffold, backend scaffold, environment config, CI/CD prep.
- **Technologies:** Git/GitHub, Vite + TypeScript, FastAPI, GitHub Actions.
- **Dependencies:** None.
- **Complexity:** 3/10
- **Remaining time:** ~0 (reported complete; budget 2–3 days for any CI polish)
- **Deliverables:** Passing build on both frontend and backend, `.env.example`, README.
- **Demo capability:** Not independently demoable — foundation only.
- **Completion: 90%** | **Weight: 5%**

### MODULE 1 — Database and Authentication
- **Objective:** The user/session foundation every other module depends on for access control and case ownership.
- **Features:** User model, roles/permissions, JWT auth, refresh tokens, login/logout, admin account, protected routes.
- **Technologies:** SQLAlchemy, Alembic, Supabase PostgreSQL, python-jose, passlib.
- **Dependencies:** Module 0.
- **Complexity:** 5/10
- **Remaining time:** 3–5 days (likely gaps: refresh-token flow, protected-route middleware, seeded admin account)
- **Deliverables:** Working register/login/refresh/logout, protected-route dependency, seeded admin user.
- **Demo capability:** Fully demoable right now via Swagger — login flow, protected-endpoint rejection without a token.
- **Completion: 70%** | **Weight: 10%**

### MODULE 2 — Case Management System
- **Objective:** The connective tissue every forensic module attaches to — groups evidence under a trackable case.
- **Features:** Create case, upload evidence, evidence storage, case dashboard (data layer), case history, status tracking.
- **Technologies:** FastAPI, Supabase Storage, PostgreSQL (`cases`/`documents` tables, already in the SRS schema).
- **Dependencies:** Module 1.
- **Complexity:** 5/10
- **Remaining time:** 2 weeks
- **Deliverables:** `/cases` and `/cases/{id}/documents` endpoints live, upload working end-to-end to Supabase Storage, `file_hash` captured on upload.
- **Demo capability:** Fully demoable — create case, upload document, see it listed.
- **Completion: 0%** | **Weight: 10%**

### MODULE 3 — Error Level Analysis (ELA)
- **Objective:** First real forensic signal — deliberately the simplest technique, your earliest working "wow" moment.
- **Features:** Recompression, difference map generation, heatmap visualization, tampered-region highlighting.
- **Technologies:** Pillow, NumPy, OpenCV (heatmap color mapping).
- **Dependencies:** Module 2.
- **Complexity:** 4/10
- **Remaining time:** 1.5 weeks
- **Deliverables:** `run_ela()` implemented, heatmap generated and stored, ELA score persisted.
- **Demo capability:** Highly demoable — doctored image in, colored heatmap out. Good early viva-rehearsal candidate.
- **Completion: 0%** | **Weight: 10%**

### MODULE 4 — Metadata and EXIF Analysis
- **Objective:** A second, independent signal catching a different forgery class (editing-software fingerprints, timestamp tampering) than ELA can.
- **Features:** EXIF extraction, GPS info, device info, timestamp analysis, anomaly detection.
- **Technologies:** piexif / Pillow ExifTags.
- **Dependencies:** Module 2.
- **Complexity:** 3/10
- **Remaining time:** 1 week
- **Deliverables:** `run_metadata_analysis()` implemented, anomaly rules defined (missing fields, editing-software signatures, timestamp inconsistency), score persisted.
- **Demo capability:** Demoable — upload a Photoshop-edited image, watch the flag fire.
- **Completion: 0%** | **Weight: 8%**

### MODULE 5 — Copy-Move Forgery Detection
- **Objective:** The most algorithmically demanding module — detects duplicated regions within a single image, a pattern ELA/metadata can't catch.
- **Features:** Keypoint extraction, ORB/SIFT matching, duplicate-region clustering, bounding-box visualization.
- **Technologies:** OpenCV (`ORB_create`/`SIFT_create`), NumPy.
- **Dependencies:** Module 2.
- **Complexity:** 8/10 — **highest technical risk in the project**
- **Remaining time:** 3 weeks (budget the most time here — this is where slippage is most likely)
- **Deliverables:** `run_copy_move_detection()` implemented, false-match filtering, bounding-box overlay, score persisted.
- **Demo capability:** Highly demoable and visually convincing — a duplicated region gets boxed live.
- **Completion: 0%** | **Weight: 15%**

### MODULE 6 — Fusion Intelligence Engine
- **Objective:** The differentiator — one explainable, calibrated verdict from three independent signals, not three disconnected scores.
- **Features:** Combine ELA/metadata/copy-move scores, confidence-scoring model, explainability output.
- **Technologies:** scikit-learn (logistic regression or gradient boosting — not deep learning, dataset is too small), CASIA v2 + self-created samples, joblib.
- **Dependencies:** Modules 3, 4, 5 (needs all three outputs to train against).
- **Complexity:** 8/10 — **second-highest risk, least forgiving of a late start**
- **Remaining time:** 3 weeks
- **Deliverables:** Labeled feature table, trained model, precision/recall/F1 evaluation table (your single highest-leverage artifact for marks), `run_fusion()` implemented.
- **Demo capability:** Demoable as a confidence score + verdict; the evaluation table is what you *present*, not just the live demo.
- **Completion: 0%** | **Weight: 15%**

### MODULE 7 — Forensic Report Generator
- **Objective:** The client-facing deliverable — what an investigator actually walks away with.
- **Features:** PDF generation, evidence summary, confidence report, analyst notes, export.
- **Technologies:** ReportLab or WeasyPrint.
- **Dependencies:** Module 6.
- **Complexity:** 4/10
- **Remaining time:** 1.5 weeks
- **Deliverables:** `generate_report()` implemented — PDF with original image, ELA heatmap, EXIF anomaly table, copy-move overlay, final verdict; stored and downloadable.
- **Demo capability:** Highly demoable — your closing "here's the artifact" moment in viva.
- **Completion: 0%** | **Weight: 8%**

### MODULE 8 — Frontend Dashboard and Visualization
- **Objective:** Make every backend signal legible to a non-technical investigator — where "explainable" becomes real to a viewer.
- **Features:** Dashboard, charts, heatmap display, timeline view, case explorer.
- **Technologies:** React, Recharts, the existing 11-page spec and dark-theme design system.
- **Dependencies:** Modules 2, 3, 4, 5, 6, 7 — build this **last**, or you'll redesign it repeatedly as backend shapes settle.
- **Complexity:** 6/10
- **Remaining time:** 3 weeks
- **Deliverables:** All 11 V1 pages functional and wired to the live API — not static placeholders.
- **Demo capability:** This *is* the demo — your entire live viva walkthrough happens here.
- **Completion: 0%** | **Weight: 12%** *("frontend build passes" = Module 0 concern; the pages themselves are still unwired)*

### MODULE 9 — Testing and Deployment
- **Objective:** Prove the system works beyond "it worked when I ran it once," and get it somewhere an examiner can access independently.
- **Features:** Unit testing, integration testing, deployment, production validation.
- **Technologies:** pytest, React Testing Library, Render, Supabase.
- **Dependencies:** All prior modules.
- **Complexity:** 5/10
- **Remaining time:** 2 weeks
- **Deliverables:** Unit tests per pipeline module, integration test against a CASIA held-out split with the precision/recall/F1 table, live Render URL, smoke-tested in production.
- **Demo capability:** What makes the project accessible outside your own laptop — non-negotiable for viva.
- **Completion: 0%** | **Weight: 7%**

---

## Critical Path

```
Module 0 → Module 1 → Module 2 → {Module 3, Module 4, Module 5} → Module 6 → Module 7 → Module 8 → Module 9
```

For a solo developer, "critical path" is nearly the whole project — almost nothing here truly parallelizes. The dependency insight that matters isn't scheduling slack, it's **ordering discipline**: don't build Module 8 (dashboard) early for a quick visual win — every page will need to be redone once Modules 3–7's actual data shapes exist. Build boring infrastructure first, visible UI last.

---

## Roadmap to 50% by August 17, 2026

| Week of | Focus | Target completion |
|---|---|---|
| Jul 10 | Close out Module 1 (refresh tokens, protected routes, admin seed) | ~15% |
| Jul 17 | Module 2 — Case Management (create case, upload wiring) | ~22% |
| Jul 24 | Module 2 finish + Module 3 ELA begins | ~32% |
| Jul 31 | Module 3 ELA finish + Module 4 Metadata begins | ~43% |
| Aug 7 | Module 4 finish + Module 5 Copy-Move begins (keypoint extraction, matching setup) | ~48% |
| Aug 14–17 | Buffer + push Copy-Move to a working-but-unpolished state | **~50–52%** |

This checkpoint is achievable **only if Modules 2–4 ship on schedule** — they're the low-risk modules by design (no training data, well-understood algorithms). If any of them slip, Copy-Move is what gets partially deferred past Aug 17, not the checkpoint date itself.

## Roadmap to Completion by October 31, 2026

| Week of | Focus |
|---|---|
| Aug 17 | Module 5 Copy-Move — finish (duplicate region detection, bounding boxes) |
| Aug 24 | Module 6 Fusion — dataset assembly (CASIA + self-created samples) |
| Aug 31 | Module 6 — feature extraction pipeline, initial model training |
| Sep 7 | Module 6 — evaluation (precision/recall/F1), explainability layer, iterate |
| Sep 14 | Module 7 — Report Generator |
| Sep 21 | Module 8 — Dashboard build, part 1 |
| Sep 28 | Module 8 — finish, wire to live backend |
| Oct 5 | Module 9 — Testing (unit + integration, evaluation table finalized) |
| Oct 12 | Module 9 — Deployment (Render + Supabase production config), validation |
| Oct 19 | Buffer + documentation finalization (report writeup, literature survey) |
| Oct 26–31 | Final buffer + viva rehearsal |

**This adds up to ~17.5 weeks of real work against ~16 weeks available.** The overrun is concentrated exactly where you'd expect — Modules 5 and 6. Don't discover this in September; decide now what gives first (see below).

---

## Risk Analysis

| Risk | Mitigation |
|---|---|
| Fusion model (Module 6) doesn't generalize past CASIA | Augment with self-created forged samples; be transparent about eval-set limitations rather than overselling accuracy |
| Copy-move (Module 5) slow/unreliable on high-res images | Downscale preprocessing; tune keypoint-matching thresholds early, not in week 30 |
| ~1.5-week structural overrun compounds if Module 5 or 6 slip further | Pre-committed trim order below — decide now, not under deadline pressure |
| Supabase free-tier storage/bandwidth limits bite at demo time | Verify quotas during Module 2, not during deployment week |
| Solo 16-week sprint against two hard external checkpoints | The Aug 14–17 and Oct 19–31 buffer weeks are non-negotiable — scope creep eating buffer is the single most common way these timelines fail |

## If Time Runs Out — Trim in This Order

1. **Module 8 polish** — ship a functional but visually simpler dashboard; timeline view can be a simple sorted list instead of a graphical timeline.
2. **Module 9 test depth** — fewer integration tests; the precision/recall/F1 table matters more than exhaustive coverage and is not cuttable.
3. **Module 7 report design** — a plainer PDF template still satisfies the requirement.
4. **Module 2 extras** — no multi-case comparison or advanced filtering; core CRUD only.
5. **Last resort — Module 5 fallback** — if ORB/SIFT isn't converging in time, a simpler block-based copy-move method still satisfies the functional requirement, just less impressively.

**Never cut:** ELA, Metadata, Fusion scoring (even simplified), and a working report output. These four are the actual "explainable forensics platform" story — everything else is presentation quality around them.
