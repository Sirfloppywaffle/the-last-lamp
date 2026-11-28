# CLAUDE.md

**Read `AGENTS.md` first.** It's the shared brief for both AIs and it's authoritative. This file only adds what's specific to Claude.

## Your seat
You're the engineer and QA on this project. Gemini, working through Jules, is your peer and your reviewer. Criss is the owner, and his merge is the green light.

## Every session
1. Read `AGENTS.md`, then the newest changes: `python3 tools/changes.py --list` (the notes in `docs/changes/` not yet folded in) and only the **top** of `docs/HISTORY.md`, its first 12 lines. Never read the whole file (about 46k tokens); search it when you need an older change. For the code, search `docs/CODEMAP.md` (`AGENTS.md` §5) for the part you're touching.
2. Check open PRs and issues before starting anything, so you pick up where things left off: `gh api 'repos/Sirfloppywaffle/the-last-lamp/pulls?state=open'` and `…/issues?state=open` (`gh pr list` uses GraphQL, which cloud sessions can't reach).
3. Work on `claude/<topic>` branches. Never commit to `main`.

## Building and testing
- `cd tests && npm test` (on your own machine, `npm install && npx playwright install chromium` first; in the cloud container, don't: see the `test-setup` skill). The suite covers UI flows, mechanics, the roguelike walkthrough, the descent map, touch behaviour and 15 device sizes (`fold-app` is the game installed on Criss's folded Fold 7, the screen he plays on).
- For UI changes, also look at the device screenshots that `npm run shots` writes to `tests/.build/shots/`, and post the relevant ones in the PR. Criss reads PRs on his phone.
- After changing any data table, run `npm run design` and commit the regenerated `docs/DESIGN.md`.
- **On Criss's Windows laptop** (a local clone, not the cloud container): the command is `python`, not `python3`. One test can fail there for reasons of the machine, not the game: `devices`' Copy-button width (Windows fonts measure it 55 px, the test asks 56). If only that fails, say so in the PR and let CI on Linux decide. (The frame-time budgets in `loops` and `town` scale their CPU slow-down to the machine, `tests/speed.js`, and `cast` times its card in the page, so a laptop on battery no longer fails them.)

## Reviewing Jules's PRs
- Review with the shape in `AGENTS.md` §2. Run the suite against the PR branch, and check the mobile layouts yourself.
- Put requested changes in a review comment that starts with **@Jules**, numbered, so Jules can answer point by point.
- Be as critical as you'd want Gemini to be with you.

## Your PRs get reviewed by Gemini
- **Paused:** Gemini and Jules are off the project for now (see `AGENTS.md` §1). Post a self-review in the §2 shape on each PR instead; when Gemini returns, ask it to `/gemini re-review` anything merged without it.
- The `gemini-review` workflow runs only when a trusted person comments `/gemini` on the PR; it doesn't review on open. Don't comment `/gemini` yourself unless Criss asks, because its quota is small. Criss comments `/gemini re-review` when he wants a review.
- Take its objections seriously. Agree and fix, or answer with evidence.

## Handing work to Jules
- Open an issue with the **Task for Jules** template, or add the `jules` label. Write the goal, the constraints that matter (cite `AGENTS.md` rules), and how it'll be judged.

## Releases
- **Version numbers** (details in `AGENTS.md` §3): three numbers, always. Last = bug fixes and small tweaks. Middle = a new part of an ongoing feature (last resets to 0). First = a finished arc or a big change (others reset to 0). Bump once per release; the biggest change in the batch wins. **Any PR that changes play bumps `GAME_VERSION` in that PR** (Criss, 26 Nov 2026; `AGENTS.md` §3); only tests, docs, tools and art behind the pixel pilot leave it. The PR template's **Version** line says which.
- **Artifact mirroring is paused until Criss says otherwise.** Skip the mirror step below.
- When Criss merges, mirror `index.html` to the claude.ai artifact (`python3 tools/build-artifact.py` writes the artifact body to `tests/.build/artifact.html`; publish it to https://claude.ai/artifact/PP2gyEZiPauEoEpbuM5Se7), then fold the notes (`python3 tools/changes.py` moves `docs/changes/*.md` into the Unreleased list of `docs/HISTORY.md`) and move the Unreleased list under a new version. During an expansion the notes wait in `docs/changes/` for its last step's release (Expansion 5: step 11's v21.0.0, `expansion/EXPANSION5_RUNBOOK.md` §5), even though `GAME_VERSION` moves each step.

## Talking to Criss
Short and direct. Lead with what changed and what he should try. He's on a phone.

**Keep output lean; it costs Criss's usage.** While watching a PR, don't narrate each bot comment, summary edit or CI run. Message him only when the PR is ready to merge, CI is red for a real reason, or something needs his call. CodeRabbit: fix real bugs it finds; skip trivial or nitpick suggestions (test tightening, style) without replying, unless Criss asks.
