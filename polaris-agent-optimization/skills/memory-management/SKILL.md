---
name: memory-management
description: Keep task state, project facts, and reusable lessons in separate lifetimes without conflicts.
---
# Memory management

- Short-term: `.polaris/short-term/` local ignored state for the current task; do not commit private scratch or raw logs.
- Project: `.agent-intelligence/memory/polaris-project.md` for stable architecture/tool facts; source-of-truth business/team records stay in `.agent-intelligence/data/*.json`.
- Long-term: `.agent-intelligence/memory/polaris-lessons.md` for verified reusable lessons and failure patterns, with date/evidence and review-for-staleness note.
- `polaris-agent-optimization/memory/README.md` is only a pointer; do not duplicate AIPC records.
- Before adding a fact, search existing memory; reconcile contradictions against code/tests and mark stale claims rather than duplicating them.
- Store structured facts, source path/hash, date, confidence, and expiry/review trigger. Never store secrets or user-private data in shared memory.
- A summary is a pointer, not a substitute for required evidence; avoid repeated summarization of unchanged facts.
