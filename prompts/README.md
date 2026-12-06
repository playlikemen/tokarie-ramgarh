# Antigravity prompts — how to use

1. Open this repo in Antigravity. It loads `AGENTS.md`, `GEMINI.md` and `.agent/rules/*` on its own.
2. Start a **new agent conversation per phase**. Paste the full prompt file (e.g. `01-foundation.md`) as the message. Or type `/next-phase`.
3. Use Planning mode for phases 01, 07, 10, 11 (big, risky). Fast mode is fine for 13 and 15.
4. Review the agent's plan artifact before it builds. At the end, check that `/verify` passed and `PROGRESS.md` is updated.
5. If a phase runs out of context, start a new conversation with: "Continue phase NN. Read PROGRESS.md notes first." plus the same prompt.

Order: 00 → 15. Do not skip. Phases 09–12 depend on the services built in 05–08.
