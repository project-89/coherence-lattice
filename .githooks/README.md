# Release hygiene

Each clone needs one local setup step. Check `git config --show-origin --get
core.hooksPath` and any existing hooks first. If another hook manager is in use,
call `.githooks/pre-commit` from its pre-commit script and propagate failures.
Otherwise run `make install-hooks` at the repository root. This sets the local
Git configuration for all worktrees sharing the repository.

- `make hygiene-test` exercises the hook and history scanner in temporary Git
  repositories. Git and Python 3.9+ are sufficient.
- `.githooks/pre-commit` checks newly staged lines, filenames and sensitive
  files. Diagnostics give the location and rule without showing matching text.
  Use repository-relative paths, read credentials from the environment, and
  stage the corrected files.
- `python3 -I -B .githooks/hygiene.py --range origin/main HEAD` checks each
  introduced commit, including commit messages, merge resolutions and lines
  removed in subsequent commits. Substitute the actual base ref as needed.

The **Release hygiene** workflow runs on pull requests and pushes. It excludes
history reachable from the PR base or the previous tip. New branches and tags
use the default branch as baseline. The first default-branch push scans its
whole reachable history. Missing revisions fail the job. Make the check
required in branch protection to block merges on failure.

Only the exact synthetic bytes defined in `FIXTURES` at
`tests/fixtures/hygiene/synthetic.txt` are exempt. Environment templates
(`.env.example`, `.env.sample`, `.env.template`) still undergo content checks.
These pattern checks cannot detect every secret or unpack archives. Keep private
artifacts outside Git. If a credential was pushed, revoke it immediately and
notify its owner. Removing it from the latest revision leaves earlier commits
readable.

## Leaf repository template

Copy `.githooks/`, preserving the executable bit on `pre-commit`, and
`.github/workflows/hygiene.yml` into the leaf. Copy the `install-hooks` and
`hygiene-test` targets and their `.PHONY` entries from the mother Makefile.
Leaves without Make can run `python3 -I -B .githooks/test_hygiene.py` and
`git config --local core.hooksPath .githooks` directly. Each submodule needs
its own installation because the mother repository stores only its commit ID.
