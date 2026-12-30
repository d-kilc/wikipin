# 10. The site runs on CloudFront's Free plan

2026-12-29

**What we chose.** The files are in a private S3 bucket, and CloudFront hands them out. A firewall stands in front. All of it is on CloudFront's Free plan: $0 a month, up to 1 million requests and 100 GB, and no charges above that. The setup is code, in `infra/`, and [DEPLOY.md](../DEPLOY.md) says how to use it.

**Why**

- **The price can't surprise anyone.** Far too many visitors would make the site slower, but not more expensive. The firewall alone costs about $9 a month without the plan.
- The site is only files, so there is no server to run, to update or to break into.

**Careful points**

- **The plan allows no headers of our own.** AWS's ready-made ones cover the basics. A small function on CloudFront adds the rest, such as the list of what the page may load.
- **That list is strict:** our own files and the map server, and nothing else. The browser tests run with the same list, so a change that breaks it fails there.
- **CloudFront skips the function when a page doesn't exist.** The error page therefore lacks our own headers. It has no script and shows nothing from the visitor, so there is nothing to protect.
- **GitHub can only add files.** It has no lasting key. AWS lets in one kind of job, which only runs on `main` and only after the owner approves it, and that job can't read or delete anything. [Decision 15](015-no-puzzle-before-its-day.md) adds a second one, which can only add puzzles. The rest of the setup is only changed from the owner's computer.
- **Old files stay in the bucket,** so a tab that was open during an update keeps working. A version of the site is about 2 MB, and 5 GB are included.
- **The budget alerts cover the whole AWS account,** at $1, $5 and $10 a month. It also has other projects, whose costs would count too.

**What else we considered**

- **CloudFront without the plan.** It is free for small sites too, but without a firewall, and a flood of requests would cost money.
- **GitHub Pages, Cloudflare Pages or Netlify.** All are simpler. The owner wanted AWS, and Milestone 3 needs a rule that never hands out tomorrow's puzzle.
- **Letting GitHub change the setup too.** That needs far more rights, in an account that isn't only for this project.
