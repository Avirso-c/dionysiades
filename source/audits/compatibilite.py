"""Empreintes des métadonnées de référence. Aucun enregistrement métier."""
import hashlib,json
from pathlib import Path
def empreintes(signature):
 return {k:hashlib.sha256(json.dumps(v,sort_keys=True,separators=(',',':')).encode()).hexdigest() for k,v in signature.items()}
def verifier(sql):
 signature=json.loads(sql(Path('audits/schema-reference.sql').read_text()))
 expected=json.loads(Path('audits/reference.json').read_text())
 ecarts=[k for k,v in empreintes(signature).items() if expected.get(k)!=v]
 assert not ecarts, 'Écart du schéma de référence '+str(ecarts)
 print('OK schéma de référence avant migrations, colonnes, contraintes, règles, fonctions et trigger Auth')
