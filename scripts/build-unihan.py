#!/usr/bin/env python3
"""Generate fallback BMP Mandarin readings from the Unicode 17.0 Unihan.zip.
Usage: python3 scripts/build-unihan.py /path/to/Unihan.zip
"""
import json
import pathlib
import re
import sys
import unicodedata
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]

def normalize(reading):
    reading = unicodedata.normalize('NFD', reading.lower()).replace('u\u0308', 'v')
    return ''.join(c for c in reading if not unicodedata.combining(c))

readings = {}
with zipfile.ZipFile(sys.argv[1]) as archive:
    with archive.open('Unihan_Readings.txt') as handle:
        for raw in handle:
            line = raw.decode('utf-8').strip()
            if not line or line.startswith('#'):
                continue
            code, prop, value = line.split('\t', 2)
            if prop != 'kMandarin':
                continue
            cp = int(code[2:], 16)
            if not (cp == 0x3007 or 0x3400 <= cp <= 0x9FFF or 0xF900 <= cp <= 0xFAFF):
                continue
            pinyin = list(dict.fromkeys(normalize(p) for p in value.split()))
            pinyin = [p for p in pinyin if re.fullmatch('[a-z]{1,8}', p)]
            if pinyin:
                readings[chr(cp)] = pinyin
out = ROOT / 'vendor' / 'unihan-mandarin-17.0.0.js'
out.write_text('/* Unicode 17.0.0 Unihan kMandarin; see unicode-LICENSE.txt. */\n(function(root) {\n  const readings = ' + json.dumps(readings, ensure_ascii=False, separators=(',', ':')) + ';\n  if (typeof module === "object" && module.exports) module.exports = readings;\n  else root.UNIHAN_MANDARIN = readings;\n})(typeof globalThis !== "undefined" ? globalThis : this);\n', encoding='utf-8')
print(f'{len(readings)} readings written to {out.name}')
