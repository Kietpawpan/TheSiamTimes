#!/usr/bin/env python3
"""Write lawFinder-acts.json, the statute text that lawFinder.html searches, from the LAW object in
pollutionSourceCheck.html (which scripts/build_law_text.py builds from the official PDFs).
Run it again after build_law_text.py changes that object.

usage: python3 scripts/build_law_finder_acts.py
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARK = 'const LAW = /*LAW*/'
page = open(os.path.join(ROOT, 'pollutionSourceCheck.html'), encoding='utf-8').read()
law, _ = json.JSONDecoder().raw_decode(page, page.index(MARK) + len(MARK))


def flat(par):
    """A paragraph is a string, or a table that becomes one line per row."""
    if isinstance(par, str):
        return par
    return '\n'.join(' · '.join(row) for row in [par['cols'], *par['rows']])


acts = [{
    'key': key,
    'title': doc['name'],
    'src': doc['src'],
    'secs': [[('มาตรา ' if key == 'neqa' else 'ข้อ ') + sec['n'], '\n'.join(map(flat, sec['p']))]
             for sec in doc['secs']],
} for key, doc in law.items()]
with open(os.path.join(ROOT, 'lawFinder-acts.json'), 'w', encoding='utf-8') as f:
    json.dump(acts, f, ensure_ascii=False, separators=(',', ':'))
print({a['key']: len(a['secs']) for a in acts})
