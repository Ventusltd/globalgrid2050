#!/usr/bin/env python3
"""Refuse to deploy if a protected dated Grid Explorer release has changed."""
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "energy-transition-simulator" / "protected-releases.json"

def tree(path):
    result = subprocess.run(["git", "rev-parse", "HEAD:" + path], cwd=ROOT, text=True, capture_output=True)
    return result.stdout.strip() if result.returncode == 0 else None

def main():
    data = json.loads(MANIFEST.read_text())
    rows = data["releases"]
    if len(rows) < 12 or len({r["path"] for r in rows}) != len(rows):
        raise SystemExit("Missing or duplicate historical release identities")
    bad = []
    for row in rows:
        actual = tree(row["path"])
        if actual != row["tree"]:
            bad.append(f'{row["path"]}: expected {row["tree"]}, got {actual}')
    if bad:
        print("\n".join(bad), file=sys.stderr)
        return 1
    print(f"Protected release trees verified: {len(rows)}")
    return 0

if __name__ == "__main__":
    sys.exit(main())
