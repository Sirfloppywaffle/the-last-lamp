# Changes waiting for the next release

Every PR adds its history note here as its own file, not to `docs/HISTORY.md`, so two PRs never clash on the same lines.

- **Name:** the branch without `claude/` (`claude/ci-shards` → `ci-shards.md`).
- **Content:** one line, in the shape of the entries in `docs/HISTORY.md`: `- **What changed** (who asked and when; who built it; the version, or "docs only"). One to three sentences.`
- A later push to the same PR edits its own file.
- **At a release** (or whenever the notes should join the history), `python tools/changes.py` folds them into the **Unreleased** list of `docs/HISTORY.md`, newest first, and deletes them. Use `python3` on Linux and macOS.
- `python tools/changes.py --list` prints what's waiting. `npm run check` fails on a note that isn't a single `- **…` line.
