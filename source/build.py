# Assemble l'application : site/ (page Claude, stockage local) et pwa/ (vraie adresse, base Supabase, installable).
import json, os, hashlib
t=open('page.tpl.html').read()
import base64
from pathlib import Path
styles=Path('epure.css').read_text()
for asset in Path('assets').iterdir():
    if asset.suffix in ('.woff2','.webp'):
        mime='font/woff2' if asset.suffix=='.woff2' else 'image/webp'
        styles=styles.replace('@'+asset.name+'@','data:'+mime+';base64,'+base64.b64encode(asset.read_bytes()).decode())
t=t.replace('</style>',styles+'\n</style>').replace('</script>',Path('epure.js').read_text()+'\n'+Path('lecture.js').read_text()+'\n</script>')
st=lambda f,cut=None:(lambda s:s[s.index(cut):] if cut else s)(open(f).read()).replace('export function','function').replace('export ','')
calc=st('calc.mjs','const v =')
jr=st('journal.mjs').replace("const r2 = (n) => Math.round(n * 100) / 100;\n","")
sy=st('sync.mjs')
sb=dict(url=os.getenv('SUPABASE_URL',''),cle=os.getenv('SUPABASE_PUBLISHABLE_KEY',''))
if sb['url'] or sb['cle']:
    import re
    assert re.fullmatch(r'https://[a-z0-9-]+[.]supabase[.]co',sb['url']) and re.fullmatch(r'sb_publishable_[a-zA-Z0-9_-]+',sb['cle'])
h=t.replace('__PUBLIC_SB__',json.dumps(sb)).replace('__ATELIER__',st('agents.mjs')+'\n'+st('atelier.mjs')).replace('__PARCOURS__',json.dumps([l.split('|') for l in open('parcours.txt').read().splitlines()])).replace('__CONFIG__',open('config.json').read()).replace('__CALC__',calc).replace('__JOURNAL__',jr).replace('__PLAN__',st('plan.mjs')).replace('__RELEVE__',st('releve.mjs')).replace('__TENDANCES__',open('tendances.json').read()).replace('__SYNC__',sy).replace('__ANNONCE__',st('annonce.mjs')).replace('__CARTE__',st('carte.mjs'))
assert 'export ' not in h[h.index('<script>'):], 'export restant'
os.makedirs('site',exist_ok=True); os.makedirs('pwa',exist_ok=True)
open('site/index.html','w').write(h.replace('__HEAD_EXTRA__',''))
open('pwa/index.html','w').write(h.replace('__HEAD_EXTRA__','\n<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#F8F5ED">\n<link rel="apple-touch-icon" href="icon-192.png">'))
json.dump({"name":"Les Dionysiades","short_name":"Dionysiades","start_url":"./","scope":"./","display":"standalone","share_target":{"action":"./","method":"GET","params":{"title":"titre","text":"texte","url":"lien"}},"background_color":"#F8F5ED","theme_color":"#F8F5ED","lang":"fr",
 "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]},open('pwa/manifest.webmanifest','w'),ensure_ascii=False,indent=1)
import shutil
for asset in Path('assets/ocr').iterdir():
    shutil.copyfile(asset, Path('pwa') / asset.name)
open('pwa/sw.js','w').write('''// Service worker : réseau d'abord (pour toujours avoir la dernière version), cache en secours hors connexion.
const CACHE = 'dionysiades-nacre-candidat-6-__CACHE__', FICHIERS = ['./', './index.html', './manifest.webmanifest', './icon-192.png','./icon-512.png','./tesseract.min.js','./worker.min.js','./tesseract-core-lstm.wasm.js','./fra.traineddata.gz'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("dionysiades-nacre-") && k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => { const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // la base de données ne passe jamais par le cache
  const shell = FICHIERS.find(f=>new URL(f,self.registration.scope).pathname===u.pathname);
  if (!shell) return;
  e.respondWith(fetch(e.request,{cache:'no-store'}).catch(()=>caches.match(new URL(shell,self.registration.scope).href))); });
'''.replace("__CACHE__",hashlib.sha256(open("pwa/index.html","rb").read()).hexdigest()[:16]))
from PIL import Image, ImageDraw
D=["#####..","#....#.","#.....#","#.....#","#.....#","#....#.","#####.."]
for s in (192,512):
    im=Image.new('RGB',(s,s)); px=im.load()
    for y in range(s):
        g=lambda a,b:int(a+(b-a)*y/s)
        for x in range(s): px[x,y]=(g(0xd3,0xf1),g(0xd9,0xf3),g(0xdf,0xf5))
    d=ImageDraw.Draw(im); pas=s*0.085; r=pas*0.36; x0=s/2-3*pas; y0=s/2-3*pas
    for j,l in enumerate(D):
        for i,ch in enumerate(l):
            if ch=='#': d.ellipse((x0+i*pas-r,y0+j*pas-r,x0+i*pas+r,y0+j*pas+r),fill=(0x14,0x18,0x1d))
    pearl=Image.open('assets/art0.webp').convert('RGB')
    pearl.resize((s,s),Image.Resampling.LANCZOS).save(f'pwa/icon-{s}.png')
for name in ['manifest.webmanifest','index.html']:
    path=Path('pwa')/name
    path.write_text(path.read_text().replace('#F8F5ED','#15141e'))
print('ok', os.listdir('pwa'))
