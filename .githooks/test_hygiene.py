"""Exercise the installed hook and history scan against synthetic Git objects."""

import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


HOOKS = Path(__file__).resolve().parent
SAMPLE_PATH = b"/Users/" + b"fixture/sample.txt"
FAKE_TOKEN = b"ghp_" + b"0" * 36


class HygieneTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        # A developer can call the tests from another hook. Never inherit its index.
        self.env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
        self.env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull)
        self.git("init", "-q", "-b", "main")
        self.git("config", "user.name", "Hygiene Test")
        self.git("config", "user.email", "test@example.invalid")
        (self.root / ".githooks").mkdir()
        for name in ("pre-commit", "hygiene.py"):
            shutil.copy2(HOOKS / name, self.root / ".githooks" / name)

    def command(self, *args, code=0):
        result = subprocess.run(args, env=self.env, cwd=self.root, capture_output=True)
        self.assertEqual(result.returncode, code, result.stderr)
        self.assertNotIn(FAKE_TOKEN, result.stderr)
        self.assertNotIn(SAMPLE_PATH, result.stderr)
        return result

    def git(self, *args, code=0):
        return self.command("git", *args, code=code)

    def scan(self, *args, code=0):
        return self.command(sys.executable, "-I", "-B", ".githooks/hygiene.py",
                            *args, code=code).stderr

    def stage(self, name, content):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
        self.git("add", "--", name)
        return path

    def test_hook_uses_index_in_both_directions(self):
        self.git("config", "core.hooksPath", ".githooks")
        path = self.stage("notes.txt", b"public\n")
        path.write_bytes(FAKE_TOKEN)
        self.git("commit", "-qm", "clean initial index")
        self.stage("notes.txt", b"public\n+++" + FAKE_TOKEN)
        path.write_bytes(b"unstaged replacement\n")
        error = self.git("commit", "-qm", "blocked", code=1).stderr
        self.assertIn(b"notes.txt':2 provider token", error)

    def test_paths_tokens_and_credentials(self):
        examples = [
            SAMPLE_PATH, b"/home/" + b"researcher/run.py",
            b"C:" + rb"\Users\researcher\work", b"D:" + rb"\\Users\\other\\work",
            ("/home/" + "review/notes").encode("utf-16-le"),
            FAKE_TOKEN, b"github_pat_" + b"1" * 40, b"sk-proj-" + b"x" * 24,
            b"AKIA" + b"A" * 16, b"AIza" + b"2" * 35,
            b"hf_" + b"B" * 30, b"xoxb-" + b"3" * 30,
            b"-----BEGIN " + b"OPENSSH PRIVATE KEY-----",
            b"Authorization: Bearer " + b"A" * 20,
            b"https://" + b"demo:example@host.invalid",
            b'{"api_key": "' + b"1" * 16 + b'"}',
            b"DB_PASSWORD=" + b"X" * 8,
            b'clientSecret: "' + b"Z" * 12 + b'"',
        ]
        self.stage("examples.txt", b"\n".join(examples))
        errors = self.scan("--staged", code=1)
        for i in range(1, len(examples) + 1):
            self.assertIn(f"examples.txt':{i} ".encode(), errors)

    def test_only_exact_fixture_bytes_are_allowed(self):
        path = "tests/fixtures/hygiene/synthetic.txt"
        self.stage(path, SAMPLE_PATH + b"\n")
        self.stage(".env.example", b"API_KEY=\n")
        self.stage("config.py", b'API_KEY = os.getenv("API_KEY")\n')
        self.scan("--staged")
        self.stage(path, SAMPLE_PATH + b"\n" + FAKE_TOKEN)
        self.stage(".env.example", FAKE_TOKEN)
        self.stage("tests/other.txt", SAMPLE_PATH)
        errors = self.scan("--staged", code=1)
        for name in (path, ".env.example", "tests/other.txt"):
            self.assertIn(name.encode(), errors)

    def test_sensitive_filenames_and_binary_additions(self):
        for name in ("backup/.env", ".env.production", "keys/id_rsa", "key.p12"):
            self.stage(name, b"")
        self.stage("archived\nspace.bin", b"\0" + FAKE_TOKEN)
        errors = self.scan("--staged", code=1)
        self.assertEqual(errors.count(b"sensitive file"), 4)
        self.assertIn(rb"archived\nspace.bin", errors)
        self.assertIn(b"provider token", errors)

    def test_secret_assignment_rejects_env_fallback_literals(self):
        clean = [
            b'API_KEY = os.getenv("API_KEY")',
            b"const apiKey = process.env.API_KEY;",
            b"TOKEN = os.environ['TOKEN']",
            b'token = process.env.API_TOKEN or os.getenv("FALLBACK_TOKEN")',
        ]
        self.stage("clean_env.py", b"\n".join(clean))
        self.scan("--staged")
        fallbacks = [
            b'const token = process.env.API_TOKEN || "abcdefgh12345678";',
            b'const token = process.env.API_TOKEN ?? "abcdefgh12345678";',
            b'password = os.getenv("PASSWORD") or "abcdefgh12345678"',
            b'secret = os.environ.get("SECRET", "abcdefgh12345678")',
            b"apiKey = process.env.API_KEY || abcdefgh12345678",
        ]
        self.stage("fallbacks.js", b"\n".join(fallbacks))
        errors = self.scan("--staged", code=1)
        self.assertNotIn(b"clean_env.py", errors)
        for i in range(1, len(fallbacks) + 1):
            self.assertIn(f"fallbacks.js':{i} secret assignment".encode(), errors)

    def test_history_rejects_transient_leaks_and_checks_messages(self):
        self.stage("archive", SAMPLE_PATH + b"\n")
        self.git("commit", "-qm", "grandfathered archive")
        self.scan("--range", "0" * 40, "HEAD", code=1)
        self.stage("archive", SAMPLE_PATH + b"\npublic addition\n")
        self.scan("--staged")
        self.git("commit", "-qm", "clean change")
        self.scan("--range", "HEAD~1", "HEAD")
        self.stage("archive", SAMPLE_PATH + b"\n" + FAKE_TOKEN)
        self.git("commit", "-qm", "transient fixture")
        self.stage("archive", SAMPLE_PATH + b"\npublic addition\n")
        self.git("commit", "-qm", "repair")
        errors = self.scan("--range", "HEAD~2", "HEAD", code=1)
        self.assertIn(b"provider token", errors)
        self.assertNotIn(b"workstation path", errors)
        self.git("commit", "--allow-empty", "-qm", SAMPLE_PATH.decode())
        errors = self.scan("--range", "HEAD~1", "HEAD", code=1)
        self.assertIn(b"commit message", errors)
        self.scan("--range", "missing-base", "HEAD", code=2)
        self.scan("--range", "", "HEAD", code=2)

    def test_merge_resolution_is_scanned(self):
        self.git("commit", "--allow-empty", "-qm", "common ancestor")
        self.git("checkout", "-qb", "topic")
        self.stage("topic", b"public")
        self.git("commit", "-qm", "contribution")
        self.git("checkout", "-q", "main")
        self.git("merge", "--no-ff", "--no-commit", "topic")
        self.stage("resolution", FAKE_TOKEN)
        self.git("commit", "-qm", "merge")
        errors = self.scan("--range", "HEAD~1", "HEAD", code=1)
        self.assertIn(b"resolution':1 provider token", errors)


if __name__ == "__main__":
    unittest.main()
