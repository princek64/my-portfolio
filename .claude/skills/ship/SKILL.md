---
name: ship
description: Check the portfolio and put a branch live. Use when Prince says "merge it", "ship it" or "go live", or asks whether a branch is ready.
---

# Ship

Pushing to `main` puts the site live, so be sure Prince asked for this branch. "Merge it" means the one just shown, and no other waiting branch. What can go live without asking is in `AGENTS.md`, under "Merging to main".

1. `git status` is clean and the branch is pushed.
2. `git fetch origin main`, then `git merge-base --is-ancestor origin/main HEAD`. If that fails, merge `origin/main` into the branch first. Never force-push `main`.
3. `pnpm check` (source tests, build, then the built site in a browser). Then `git checkout HEAD -- AGENTS.md`, because `next build` rewrites it.
4. `pnpm audit --audit-level high`. A new hole doesn't have to stop the merge, but say so.
5. `git push origin origin/<branch>:main`, then `git checkout main && git merge --ff-only origin/main`.
6. Wait for the production deployment on Vercel to say READY. If it failed, the old site is still up: read the build log and say what happened.
7. Say what's live in a few plain sentences, and name one or two things to look at on an iPhone.

If a page got heavier and `test:site` fails on its limit, find what was added before raising the number.
