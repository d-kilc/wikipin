# Putting the site online

[Decision 10](decisions/010-hosting.md) explains the setup. Every step that changes something in AWS or on GitHub needs the owner's OK first.

## A new version of the game

1. Merge to `main`. GitHub builds the site and then waits.
2. The owner opens the run under [Actions](https://github.com/d-kilc/wikipin/actions/workflows/deploy.yml) and approves it.
3. GitHub uploads the files and looks at the live site from outside: the pages and a puzzle load, the security headers are there, a wrong address gives an error, and the bucket can't be opened directly.

## Back to an older version

Open the last run that was good, press "Re-run all jobs", and approve it. GitHub allows this for 30 days. For anything older, revert the change on `main`.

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
pnpm cdk deploy WikiplaceSite --profile wikiplace
```

## The first time

1. On GitHub, add an environment called `live`. The owner has to approve its jobs, and only `main` may use it. This has to be there before AWS trusts it.
2. Create the budget alerts, and then the site. Both commands are above.
3. Copy what the command for the site printed to GitHub:

| Printed as       | Goes to                                        |
| ---------------- | ---------------------------------------------- |
| `UploaderRole`   | A secret of the environment, called `AWS_ROLE` |
| `BucketName`     | A variable of the repo, called `SITE_BUCKET`   |
| `DistributionId` | A variable of the repo, `SITE_DISTRIBUTION`    |
| `Address`        | A variable of the repo, called `SITE_ADDRESS`  |

Until `SITE_ADDRESS` is there, GitHub skips the upload. The role contains the number of the AWS account, which doesn't belong in a public repo.
