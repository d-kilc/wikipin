#!/bin/sh
# Looks for secrets and personal email addresses, because this repo will be public one day.
#
#   scripts/check-secrets.sh            every commit so far
#   scripts/check-secrets.sh --staged   only what is about to be committed
set -eu

if ! command -v gitleaks >/dev/null; then
  echo 'gitleaks is not installed. On a Mac, run: brew install gitleaks' >&2
  exit 1
fi

if [ "${1:-}" = --staged ]; then
  gitleaks git --staged --redact --verbose --no-banner --log-level warn
  emails=$({ git var GIT_AUTHOR_IDENT && git var GIT_COMMITTER_IDENT; } | sed 's/.*<\(.*\)>.*/\1/')
else
  gitleaks git --redact --verbose --no-banner --log-level warn
  emails=$(git log --all --format='%ae%n%ce')
fi

# Git also records an address with every commit, and gitleaks doesn't look at those.
if echo "$emails" | grep -qvE '^noreply@github\.com$|@users\.noreply\.github\.com$'; then
  echo "A commit would publish an address that isn't one of GitHub's no-reply addresses." >&2
  echo 'Find yours at https://github.com/settings/emails, then run:' >&2
  echo '  git config user.email <your no-reply address>' >&2
  exit 1
fi
