#!/usr/bin/env python3
"""Assemble test-integration/pwa_test.mjs = head.js + script de pwa/index.html + tail.js.
Lecture seule sur l'application : ne modifie ni page.tpl.html, ni pwa/index.html."""
import re, pathlib, sys
ici = pathlib.Path(__file__).parent
html = (ici.parent / 'pwa' / 'index.html').read_text(encoding='utf-8')
scripts = re.findall(r'<script>\n(.*?)</script>', html, re.S)
assert len(scripts) == 1, 'attendu : exactement un <script> inline, trouvé %d' % len(scripts)
sortie = ici / 'pwa_test.mjs'
sortie.write_text((ici / 'head.js').read_text(encoding='utf-8') + scripts[0] + (ici / 'tail.js').read_text(encoding='utf-8'), encoding='utf-8')
print('écrit', sortie)
