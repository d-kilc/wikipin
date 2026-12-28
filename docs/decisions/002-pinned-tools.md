# 2. Pin Node and pnpm in `package.json`

2026-12-28

**What we chose.** `package.json` names Node 24 and pnpm 11.29.1. pnpm downloads both for this project only, and GitHub Actions reads the same two lines.

**Why Node 24.** The Mac this is built on has Node 23, which the current Vitest doesn't support.

**Why pnpm 11.** The installed pnpm 10 can switch to it by itself. Switching to 12 failed, because 12 ships in a different format.

**What else we considered**

- **A `.nvmrc` file.** It needs a separate version manager, and someone has to remember to switch.
- **pnpm 10.** It works, but pnpm's newer GitHub action, which also sets up Node, needs 11 or later.
- **pnpm 12.** Everyone would have to upgrade by hand first.

**Known limit.** On Intel Macs, pnpm 12 can't switch down to 11. It prints a warning and carries on as version 12, which we haven't tested.

**TypeScript 7** caused no problems with the other tools, so we didn't need an older version.
