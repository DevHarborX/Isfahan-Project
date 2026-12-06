# POLARIS project memory — stable technical facts

- Repository: Isfahan CityPlay, vanilla JavaScript/CSS web app; Node ESM scripts, esbuild build, Playwright E2E, no application framework.
- Main code: `src/app`, `src/data`, `src/shared`, `src/state`, `src/styles`; tests under `tests/unit` and `tests/e2e`.
- Agent entry point: root `AGENTS.md`; AIPC policies and canonical human/team records remain `.agent-intelligence/`.
- Main project commands: `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`; full `npm run check`.
- Runtime dependencies/toolchain are defined in root `package.json`; don't add POLARIS dependencies.
- Isolated external checkout support is `npm run toolbox`; do not copy or run third-party installers without review.
- Verified 2026-12-06 in this session: Linux x86_64, Node v22.22.3, npm 10.9.8, Python 3.11.2, Git/GitHub CLI. These are session observations, not a guarantee for all members.
- Review staleness when `package.json`, source layout, CI, or agent runtime integration changes.
