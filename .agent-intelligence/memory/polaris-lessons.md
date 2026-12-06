# POLARIS long-term lessons — evidence-backed and reviewable

- 2026-12-06: The repo's existing `AGENTS.md` is the effective repository entry point, but a repository skill folder alone is not auto-activated in Arena. Link a short, high-priority bootstrap there and keep deep skills opt-in. Evidence: repo inspection and absence of a runtime skill-discovery setting.
- 2026-12-06: Do not claim token reduction from bytes/characters. Only provider telemetry can establish model token counts; report local byte/file selection metrics separately. Evidence: no model API/usage telemetry exposed to repo scripts.
- 2026-12-06: A content-hash cache only prevents repeat work when callers supply complete deterministic inputs and a version string; it must not be described as caching arbitrary tool/model operations.
- Review these lessons against current runtime and APIs before reuse; never treat them as universal truths.
