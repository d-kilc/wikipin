# 1. Stay private for now, and guard `main` with a hook

2026-12-28. Replaced the same day by [decision 5](005-go-public-early.md).

**What we chose.** The repo stays private. A git hook refuses pushes to `main`, so changes arrive through pull requests. GitHub Actions checks each one, and the owner approves each merge.

**Why.** The brief asks for a protected `main`. GitHub offers branch protection on private repos only to paying accounts, and its API confirmed that by refusing the request (error 403).

**What else we considered**

- **Go public now.** Protection would be free, but every commit would be visible from the start. The brief wants the whole history checked for secrets and puzzle answers first.
- **Pay for GitHub Pro.** This is a gap that a hook mostly covers, so it isn't worth a monthly cost.

**What it costs us.** The hook only works on computers where `pnpm install` has run, and `git push --no-verify` skips it. GitHub's own merge button also works when checks have failed.

**Why look again.** Production deployments should need the owner's approval in GitHub. On free accounts, that feature also requires a public repo.
