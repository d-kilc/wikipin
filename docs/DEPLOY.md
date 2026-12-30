# Putting the site online

[How Wikipin works](ARCHITECTURE.md) explains the setup. Every step that changes something in AWS or on GitHub needs the owner's OK first.

## A new version of the game

1. Merge to `main`. GitHub builds the site and then waits.
2. The owner opens the run under [Actions](https://github.com/d-kilc/wikipin/actions/workflows/deploy.yml) and approves it.
3. GitHub uploads the files and looks at the live site from outside: the pages and today's puzzle load, a puzzle three days ahead doesn't, the security headers are there, a wrong address gives an error, and the buckets can't be opened directly.

## New puzzles

GitHub uploads the next 14 days every day, without anyone's approval. When fewer are ready, the job fails and GitHub writes to the owner. This makes another month and sends it to the private repo:

```bash
pnpm puzzles 30
```

The next upload takes them along. To upload at once, run "Upload" under Actions in the private repo.

## Back to an older version

Open the last run that was good, press "Re-run all jobs", and approve it. GitHub allows this for 30 days. For anything older, revert the change on `main`.

Versions from before [pull request 26](https://github.com/d-kilc/wikipin/pull/26) can't come back. They look for their puzzles at an address that no longer works.

This hasn't been practised yet. That happens before the launch.

## A change to the AWS setup

The setup is changed from the owner's computer. The sign-in and the stacks still have [the game's first name](decisions/014-a-better-name.md). Sign in first, and look at what would change:

```bash
aws sso login --profile wikiplace
cd infra
pnpm cdk diff --method=template --profile wikiplace
```

After the owner's OK, the same with `deploy` instead of `diff`:

```bash
pnpm cdk deploy WikiplaceBudget --profile wikiplace
pnpm cdk deploy WikipinDomain --profile wikiplace
pnpm cdk deploy WikiplaceSite --profile wikiplace
```

## The first time

1. On GitHub, add an environment called `live`. The owner has to approve its jobs, and only `main` may use it. This has to be there before AWS trusts it.
2. Create the budget alerts, and then the domain. The commands are above. The second one prints four name servers.
3. Where the domain was bought, replace the name servers with those four. This shows when it has worked:

```bash
dig +short NS wikipin.app
```

4. Create the site. This waits for the certificate, which AWS only hands out once the name servers are right.
5. Copy what the command for the site printed to GitHub:

| Printed as           | Goes to                                                  |
| -------------------- | -------------------------------------------------------- |
| `UploaderRole`       | A secret of the environment, called `AWS_ROLE`           |
| `BucketName`         | A variable of the repo, called `SITE_BUCKET`             |
| `PuzzleBucketName`   | A variable of the repo, called `PUZZLE_BUCKET`           |
| `DistributionId`     | A variable of the repo, `SITE_DISTRIBUTION`              |
| `Address`            | A variable of the repo, called `SITE_ADDRESS`            |
| `PuzzleUploaderRole` | A secret of the **private** repo, also called `AWS_ROLE` |

Until `SITE_ADDRESS` is there, GitHub skips the upload. The roles contain the number of the AWS account, which doesn't belong in a public repo.

6. In the private repo, add `.github/workflows/upload.yml`, and run it once. The game needs a puzzle before it goes online. From then on, it calls the job in this repo every day:

```yaml
name: Upload
on:
  schedule:
    - cron: "37 5 * * *"
  workflow_dispatch:

permissions:
  contents: read
  id-token: write

jobs:
  puzzles:
    uses: d-kilc/wikipin/.github/workflows/upload-puzzles.yml@main
    with:
      address: # SITE_ADDRESS
      bucket: # PUZZLE_BUCKET
    secrets:
      role: ${{ secrets.AWS_ROLE }}
```
