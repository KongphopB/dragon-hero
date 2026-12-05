"""
One-click check for the owner (run by check.bat): update ?v= stamps, run all tests, print a Thai verdict.

    python tools/check.py            stamp + tests
    python tools/check.py --no-stamp only report stale stamps (changes no file)
"""
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def run(cmd):
    p = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace", shell=isinstance(cmd, str))
    return p.returncode, (p.stdout or "") + (p.stderr or "")


def main():
    ok = True
    if not shutil.which("node"):
        print("[X] ไม่พบ Node.js — ติดตั้งจาก https://nodejs.org แล้วลองใหม่")
        return 1

    print("=== 1/2 เลข ?v= ของไฟล์ js/css (tools/stamp.py) ===")
    code, out = run([sys.executable, "tools/stamp.py"] + (["--check"] if "--no-stamp" in sys.argv else []))
    lines = [l for l in out.splitlines() if l.strip()]
    print("\n".join(lines[-8:]) or "(ไม่มีข้อความ)")
    if code != 0 or any("WARNING" in l for l in lines):
        ok = False
        print("[X] stamp มีปัญหา (ดูบรรทัดข้างบน)")

    print("\n=== 2/2 เทสทั้งหมด (npm test, ประมาณ 1 นาที) ===")
    code, out = run("npm test")
    lines = out.splitlines()
    passed = sum(1 for l in lines if "all passed" in l)
    bad = [l for l in lines if "✗" in l or "FAIL" in l or "Error" in l or "AssertionError" in l]
    print("ชุดเทสที่ผ่าน: %d / 3" % passed)
    if code != 0 or passed < 3:
        ok = False
        print("[X] เทสไม่ผ่าน บรรทัดที่พัง:")
        print("\n".join(bad[:15]) or "\n".join(lines[-15:]))
        log = ROOT / "handoff" / "last-check.log"
        log.write_text(out, encoding="utf-8")
        print("ข้อความเต็มอยู่ที่ handoff/last-check.log")

    print("\n" + "=" * 34)
    print("  ✅ ผ่านทั้งหมด" if ok else "  ❌ ไม่ผ่าน — copy ข้อความข้างบนไปให้ Claude")
    print("=" * 34)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
