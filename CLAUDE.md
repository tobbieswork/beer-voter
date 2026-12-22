# CLAUDE.md

Claude Code: the source of truth for this repository is [AGENTS.md](AGENTS.md). Read it first. It covers commands, architecture (Express + WebSocket server, Supabase or local JSON, React 19 + Tailwind v4 frontend), auth and PIN rules, env vars and key files.

Also read before changing code:

- [docs/GOLDEN_RULES.md](docs/GOLDEN_RULES.md): no `any`, never disable lint rules, no sync `setState` in `useEffect`, tests first.
- [design.md](design.md): UI rulebook.
- `.kiro/steering/` (`ui-standard.md`, `known-gotchas.md`, `deploy.md`): short rules for UI, known traps and Cloud Run deploy.

Verify in order: `npm run lint`, `npx tsc --noEmit`, `npm run format:check`, `npx vitest run`, `npm run ui:audit`, and `npm run e2e` for UI changes. Deploy is run by the user, never by an agent.
