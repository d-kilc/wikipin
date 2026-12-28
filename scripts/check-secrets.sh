#!/bin/sh
# Looks for secrets and personal email addresses, because this repo will be public one day.
# The rules are in .gitleaks.toml.
#
#   scripts/check-secrets.sh                   everything committed so far
#   scripts/check-secrets.sh --staged          the changes about to be committed, and their author
#   scripts/check-secrets.sh --message <file>  the message of a commit
set -eu

if ! command -v gitleaks >/dev/null; then
  echo 'gitleaks is not installed. On a Mac, run: brew install gitleaks' >&2
  exit 1
fi

scan() {
  gitleaks "$@" --config .gitleaks.toml --redact --verbose --no-banner --log-level warn
}

case "${1:-}" in
  --staged)
    scan git --staged
    if ! { git var GIT_AUTHOR_IDENT && git var GIT_COMMITTER_IDENT; } | scan stdin; then
      echo 'Git would publish your email address with this commit. Use the no-reply address from' >&2
      echo 'https://github.com/settings/emails instead: git config user.email <address>' >&2
      exit 1
    fi
    ;;
  --message)
    scan stdin <"$2"
    ;;
  *)
    scan git
    # That reads the files. Authors and messages are published too, so scan them as well.
    git log --all --format='%an <%ae>%n%cn <%ce>%n%B' | scan stdin
    ;;
esac
