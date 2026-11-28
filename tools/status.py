"""
One-screen project status for the lead (cheap check-in, no code reading):

    python tools/status.py              git + tests + stamps + open tasks + latest worker update
    python tools/status.py --no-tests   skip the test runs (fast)

Prints only counts and failures, never full logs.
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HANDOFF = ROOT / "handoff"


def run(cmd, timeout=600):
    try:
        p = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout, shell=isinstance(cmd, str))
        return p.returncode, (p.stdout or "") + (p.stderr or "")
    except Exception as e:  # noqa: BLE001
        return 1, str(e)


def git():
    _, last = run(["git", "log", "--oneline", "-1"])
    _, br = run(["git", "branch", "--show-current"])
    _, st = run(["git", "status", "--short"])
    lines = [l for l in st.splitlines() if l.strip()]
    by_dir = {}
    for l in lines:
        path = l[3:].strip().strip('"')
        top = path.split("/")[0] if "/" in path else "(root)"
        by_dir[top] = by_dir.get(top, 0) + 1
    print("GIT  %s | %s" % (br.strip(), last.strip()))
    print("     uncommitted: %d files %s" % (len(lines), " ".join("%s:%d" % kv for kv in sorted(by_dir.items()))))


def tests():
    for name, cmd in (("server", ["node", "server/test.js"]), ("lab", ["node", "tests/lab.test.js"])):
        code, out = run(cmd)
        ok = len(re.findall(r"^\s*✓", out, re.M))
        bad = re.findall(r"^\s*✗.*$", out, re.M)
        print("TEST %-6s %s  %d✓ %d✗" % (name, "PASS" if code == 0 else "FAIL", ok, len(bad)))
        for b in bad[:5]:
            print("       " + b.strip())


def stamps():
    _, out = run([sys.executable, "tools/stamp.py", "--check"])
    lines = [l for l in out.splitlines() if l.strip()]
    print("STAMP " + (lines[0] if len(lines) == 1 else "%d issue(s): %s" % (len(lines), lines[0] if lines else "")))


def tasks():
    f = HANDOFF / "TASKS.md"
    if not f.exists():
        return
    open_ = [l.strip() for l in f.read_text(encoding="utf-8").splitlines() if re.match(r"^## T\d+", l) and "[x]" not in l]
    print("TASKS open: %d" % len(open_))
    for l in open_[:8]:
        print("       " + l[3:])


def latest_update():
    f = HANDOFF / "UPDATES.md"
    if not f.exists():
        return
    text = f.read_text(encoding="utf-8")
    if "\n---\n" in text:                     # entries start after the template
        text = text.split("\n---\n", 1)[1]
    m = re.search(r"^### .*?(?=^### |\Z)", text, re.M | re.S)
    if not m:
        print("UPDATE none yet")
        return
    block = m.group(0).strip().splitlines()
    print("UPDATE (latest)")
    for l in block[:18]:
        print("       " + l)
    if len(block) > 18:
        print("       … (%d more lines in handoff/UPDATES.md)" % (len(block) - 18))


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa: BLE001
        pass
    git()
    if "--no-tests" not in sys.argv:
        tests()
    stamps()
    tasks()
    latest_update()
