"""Reconstruire la version cloud en reprenant uniquement ses paramètres publics."""
import json,re,os,subprocess,sys
from pathlib import Path
root=Path(sys.argv[1]).resolve()
conf=json.loads(re.search(r'^const SB = (\{.*\});$',(root/'index.html').read_text(),re.M)[1])
assert conf['url'].startswith('https://') and conf['cle'].startswith('sb_publishable_')
os.environ.update(SUPABASE_URL=conf['url'],SUPABASE_PUBLISHABLE_KEY=conf['cle'])
subprocess.run([sys.executable,'build.py'],check=True)
for path in sorted(Path('pwa').iterdir()):
 dest=root/path.name
 if '--write' in sys.argv:dest.write_bytes(path.read_bytes())
 assert dest.read_bytes()==path.read_bytes(),path
 print('Identique',path.name)
