---
description: Verify the current phase is really done (lint, types, tests, build, progress log)
---

1. Read `PROGRESS.md` and the current phase prompt in `/prompts` to get its "Done when" list.
// turbo
2. Run `pnpm lint`.
// turbo
3. Run `pnpm typecheck`.
// turbo
4. Run `pnpm test`.
// turbo
5. Run `pnpm build`.
6. Fix every failure from steps 2–5, then run the failing step again. Do not disable rules or skip tests to make them pass.
7. Start `pnpm dev`. Open each route touched in this phase in the browser at 360px and 1280px. Confirm every "Done when" item by hand. Take screenshots of key screens.
8. Search the diff for: `any`, `@ts-ignore`, `TODO`, `console.log`, `lorem`, hardcoded prices, buttons without handlers. Fix what you find.
9. Update `PROGRESS.md`: tick the phase, tick any acceptance criteria now proven, add a dated note listing what changed, what is pending, and known issues.
10. Commit with message `feat(phase-NN): <summary>` as `playlikeboy <108283560+playlikeboy@users.noreply.github.com>`. No AI co-author trailer.
