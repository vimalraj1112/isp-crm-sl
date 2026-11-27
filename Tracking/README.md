# ISP-Flow — Delivery Tracking

This folder is the single place to track **what was asked, what was built, and what was tested**.
Nothing is "done" until it is ✅ in the requirement matrix **and** has passed a test in the UAT results.

| File | Purpose |
| :--- | :--- |
| [01_REQUIREMENTS_MATRIX.md](01_REQUIREMENTS_MATRIX.md) | Every requirement from the handwritten sketch + the basic ERP requirements from `Docs/`, each with an ID, status and the test that proves it |
| [02_IMPLEMENTATION_PLAN.md](02_IMPLEMENTATION_PLAN.md) | End-to-end workflow (Platform Admin → Payment), data model, phases |
| [03_PROGRESS_LOG.md](03_PROGRESS_LOG.md) | Dated log of what changed |
| [04_UAT_TEST_SCRIPT.md](04_UAT_TEST_SCRIPT.md) | Step-by-step script for a **human tester / client** to run in the browser |
| [05_TEST_RESULTS.md](05_TEST_RESULTS.md) | Results of automated end-to-end runs + manual UAT sign-off sheet |
| [06_KNOWN_GAPS_AND_DECISIONS.md](06_KNOWN_GAPS_AND_DECISIONS.md) | Assumptions made while reading the sketch, open questions, deferred items |

Status legend used everywhere: ✅ Done & tested · 🟡 Built, not yet tested · ⬜ Not started · ⏸ Deferred (see gaps file)
