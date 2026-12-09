"""Verify AFTERSHOCK frozen integration source hashes."""
from hashlib import sha256
from pathlib import Path
import json
import sys

ROOT=Path(__file__).resolve().parents[1]
MANIFEST=ROOT/'FROZEN_SHA256.json'

def check():
    if not MANIFEST.exists():
        print('FROZEN CHECK FAILED: missing manifest');return False
    data=json.loads(MANIFEST.read_text(encoding='utf-8'))
    failures=[]
    for rel,expected in data['protected_files'].items():
        path=ROOT/rel
        if not path.exists():failures.append(rel+' MISSING');continue
        digest=sha256(path.read_bytes()).hexdigest()
        if digest!=expected:failures.append(rel+' MODIFIED')
    if failures:
        for x in failures:print('FROZEN CHECK FAILED:',x)
        return False
    print(f'FROZEN CHECK PASS: {len(data["protected_files"])} immutable interface files match v1.0')
    return True

if __name__=='__main__':sys.exit(0 if check() else 1)
