"""Scan the Git index or an introduced commit range without logging source text."""

import argparse
import os
import re
import subprocess
import sys

# These exact bytes are the only intentional negative fixture. Never exempt
# whole test directories or allow an inline comment to suppress a finding.
FIXTURES = {
    b"tests/fixtures/hygiene/synthetic.txt": b"/Users/" + b"fixture/sample.txt\n",
}

_ENV_READ = (
    rb"""(?:process(?:\?\.|\.)env(?:(?:\?\.|\.)[a-z0-9_$]+|\[[^\]\n]*\])+"""
    rb"""|os\.environ(?:(?:\.[a-z0-9_]+|\[[^\]\n]*\])+(?:\([^)\n]*\))?)?"""
    rb"""|os\.getenv\([^,)\n]*\))"""
)
_FALLBACK_OP = rb"""(?:\|\||\?\?|\bor\b)"""
_ENV_DEFAULT = rb"""os\.(?:getenv|environ\.get)\([^,)\n]*,[ \t]*"""
_SECRET_LITERAL = rb"""(?:["'][^"'\s$<>{}]{8,}["']|[a-z0-9_+./=-]{8,}(?=[\s,;]|$))"""

RULES = {
    "workstation path": re.compile(
        rb"/(?:Users|home)/[a-zA-Z0-9_.@+ \x80-\xff-]+/|(?i:[a-z]:[\\/]+users[\\/])"
    ),
    "private key": re.compile(rb"-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----"),
    "provider token": re.compile(
        rb"(?<![a-zA-Z0-9])(?:"
        rb"(?:gh[pousr]_|github_pat_|glpat-|hf_|npm_|pypi-|sk-|xai-|sk_live_|rk_live_|"
        rb"xox[baprs]-|ya29\.)[a-zA-Z0-9_.-]{16,}"
        rb"|(?:AKIA|ASIA)[A-Z0-9]{16}|AIza[0-9A-Za-z_-]{35}"
        rb"|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,})"
    ),
    "credential": re.compile(
        rb"""(?i)\b(?:bearer|authorization:[ \t]*basic)[ \t]+[a-z0-9._~+/=-]{12,}"""
        rb"""|[a-z][a-z0-9+.-]{1,15}://[^/\s:@]+:[^/\s@]+@"""
    ),
    "secret assignment": re.compile(
        rb"""(?i)(?<![a-z0-9])(?:api[_-]?key|(?:api|auth|access|refresh|private)?[_-]?token"""
        rb"""|(?:client[_-]?)?secret(?:[_-]?(?:access[_-]?)?key)?"""
        rb"""|password|passwd)["']?[ \t]*[:=][ \t]*(?:"""
        rb"""(?:(?:""" + _ENV_READ + rb""")[ \t]*""" + _FALLBACK_OP + rb"""[ \t]*)+"""
        + _SECRET_LITERAL
        + rb"""|""" + _ENV_DEFAULT + rb"""["'][^"'\s$<>{}]{8,}["']"""
        + rb"""|(?!process\.env\.|os\.environ|os\.getenv)"""
        + _SECRET_LITERAL
        + rb""")"""
    ),
}
SENSITIVE_FILE = re.compile(
    rb"(?i)(?:\.env(?:\..+)?|\.netrc|id_(?:rsa|dsa|ecdsa|ed25519)|"
    rb"credentials\.json|.+\.(?:p12|pfx|pem|key))"
)
ENV_TEMPLATES = {b".env.example", b".env.sample", b".env.template"}
HUNK = re.compile(rb"^@@ -\d+(?:,\d+)? \+(\d+)")


def git(*args):
    return subprocess.check_output(["git", *args], stderr=subprocess.PIPE)


def matches(data):
    # Include JSON-escaped slashes and ASCII text embedded in UTF-16.
    data = data.replace(b"\0", b"").replace(rb"\/", b"/")
    return [rule for rule, pattern in RULES.items() if pattern.search(data)]


def additions(old, new):
    """Read staged/committed blobs by ID. Worktree content is irrelevant."""
    if not old.strip(b"0"):
        yield from enumerate(git("cat-file", "blob", new).split(b"\n"), 1)
        return
    patch = git("diff", "--no-textconv", "--no-ext-diff", "--no-color",
                "--text", "-U0", "--inter-hunk-context=0", old, new)
    number = None
    for line in patch.split(b"\n"):
        if line.startswith(b"@@ "):
            number = int(HUNK.match(line)[1])
        elif number is not None and line.startswith(b"+"):
            yield number, line[1:]
            number += 1


def scan_changes(label, *diff):
    # Raw NUL-delimited names handle spaces, newlines and non-UTF8 filenames.
    changes = git(*diff, "--raw", "-z", "--no-abbrev", "--no-renames",
                  "--diff-filter=AMT", "--ignore-submodules=none").split(b"\0")
    count = 0
    for i in range(0, len(changes) - 1, 2):
        _, mode, old, new, status = changes[i].split()
        path = changes[i + 1]
        name = path.rsplit(b"/", 1)[-1].lower()
        sensitive = (SENSITIVE_FILE.fullmatch(name) and name not in ENV_TEMPLATES
                     or path.lower().endswith(b".aws/credentials"))
        if matches(path):
            print(f"[hygiene] {label} unsafe filename (redacted)", file=sys.stderr)
            count += 1
            continue
        where = f"{label} {ascii(os.fsdecode(path))}"
        if sensitive:
            print(f"[hygiene] {where} sensitive file", file=sys.stderr)
            count += 1
            continue
        if mode == b"160000" or old == new:  # A submodule checks its own blobs.
            continue
        if path in FIXTURES and git("cat-file", "blob", new) == FIXTURES[path]:
            continue
        for number, line in additions(b"0" if status == b"T" else old, new):
            for rule in matches(line):
                print(f"[hygiene] {where}:{number} {rule}", file=sys.stderr)
                count += 1
    return count


def resolve(revision):
    return git("rev-parse", "--verify", "--end-of-options",
               revision + "^{commit}").decode("ascii").strip()


def scan_range(base, head):
    # A zero 'before' on an initial push means there is no trusted baseline.
    head = resolve(head)
    rev = head if re.fullmatch(r"0{40}|0{64}", base) else f"{resolve(base)}..{head}"
    commits = git("rev-list", "--reverse", "--parents", rev, "--").splitlines()
    count = 0
    for entry in commits:
        commit, *parents = entry.decode("ascii").split()
        label = commit[:12]
        for rule in matches(git("show", "-s", "--format=%B", commit)):
            print(f"[hygiene] {label} commit message {rule}", file=sys.stderr)
            count += 1
        # Each side branch is visited. The first-parent diff also checks
        # resolutions introduced solely by a merge.
        count += scan_changes(label, "diff-tree", "-r", "--root", "--no-commit-id",
                              *parents[:1], commit)
    print(f"[hygiene] Checked {len(commits)} introduced commit(s).")
    return count


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group(required=True)
    modes.add_argument("--staged", action="store_true")
    modes.add_argument("--range", nargs=2, metavar=("BASE", "HEAD"))
    args = parser.parse_args()
    try:
        if args.staged:
            count = scan_changes("staged", "diff", "--cached")
        else:
            count = scan_range(*args.range)
    except subprocess.CalledProcessError:
        print("[hygiene] Git could not read the requested changes. Check the index "
              "or fetch the full base and head history.", file=sys.stderr)
        return 2
    if count:
        print(f"[hygiene] Blocked {count} finding(s). Use relative paths and "
              "load credentials from the environment.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
