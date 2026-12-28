# 5. Go public early, and protect `main` on GitHub

2026-12-28. Replaces [decision 1](001-private-until-ready.md).

**What we chose.** The repo is public before the game is finished. GitHub now protects `main`: every change needs a pull request, both test jobs have to pass, and nobody can force-push to the branch or delete it.

**Why.** GitHub offers these protections for free on public repos. It's the same for requiring the owner's approval before each deployment, which Milestone 2 needs. This is also a portfolio project, so its history is part of what it shows.

**Before the switch** we scanned every commit, pull request and test log for secrets and private addresses, and found none. The only puzzle answers here are the ten practice rounds, which never become daily puzzles.

**What else we considered**

- **Wait until launch.** Until then, only a local hook would protect `main`, and `git push --no-verify` skips it.
- **Pay for GitHub Pro.** It adds branch protection to private repos, but not approvals for deployments.
- **Remove the brief first.** It has notes on similar games and on the AWS plan. None of that is secret, and it shows how the project was planned.

**What it costs us.** A mistake in a pushed commit is public straight away. That's why the hooks scan for secrets before each commit, and GitHub checks again when we push.
