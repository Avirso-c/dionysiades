"""L'interface compilée se connecte uniquement aux conteneurs locaux via le routeur de test."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
import urllib.request as web, urllib.error, json, os

def browser(auth,rest,password):
 html=Path(os.environ.get('NACRE_HTML','pwa/index.html')).read_bytes()
 sdk=Path('node_modules/@supabase/supabase-js/dist/umd/supabase.js').read_text()
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
  c=b.new_context(viewport=dict(width=360,height=800),has_touch=True,is_mobile=True,service_workers='block',reduced_motion='reduce')
  p=c.new_page();p.set_default_timeout(12000)
  errors=[]; counts={}; flags={'old':True,'break':False}
  p.on('pageerror',lambda e: errors.append(str(e)))
  def route(r):
   req=r.request;u=urlsplit(req.url)
   if u.hostname=='nacre.test':return r.fulfill(body=html,content_type='text/html')
   if u.hostname=='cdn.jsdelivr.net' and 'supabase-js' in u.path:
    return r.fulfill(body=sdk+'\nexport const createClient=supabase.createClient;',headers={'Access-Control-Allow-Origin':'*'},content_type='text/javascript')
   if not u.hostname.endswith('.supabase.co'):return r.abort()
   base=auth if u.path.startswith('/auth/v1/') else rest
   path=u.path.split('/v1/',1)[-1]
   headers={'access-control-allow-origin':'*','access-control-allow-headers':'*,'+'authorization','access-control-allow-methods':'GET,POST,PATCH,DELETE,OPTIONS','access-control-expose-headers':'content-range'}
   if req.method=='OPTIONS':return r.fulfill(status=204,headers=headers)
   counts[path]=counts.get(path,0)+1
   if path=='rpc/nacre_version' and (flags['old'] or flags['break']):
    return r.fulfill(status=404,headers=headers,content_type='application/json',body='{}')
   h={k:v for k,v in req.headers.items() if k in ('authorization','prefer','accept','content-type','range','range-unit')}
   if h.get('authorization','').startswith('Bearer sb_publishable_'):del h['authorization']
   local=web.Request(base+'/'+path+('?'+u.query if u.query else ''),headers=h,data=req.post_data_buffer,method=req.method)
   try:res=web.urlopen(local,timeout=8)
   except urllib.error.HTTPError as e:res=e
   with res:
    if 'Content-Range' in res.headers:headers['content-range']=res.headers['Content-Range']
    if path=='articles' and req.method=='PATCH' and res.status<300:flags['break']=True
    return r.fulfill(status=res.status,headers=headers,content_type='application/json',body=res.read())
  c.route('**/*',route)
  try:
   p.goto('https://nacre.test/#journal')
   p.wait_for_function('!!sb')
   code=p.evaluate("async password=>(await sb.auth.signInWithPassword({email:'op@example.org',password})).error?.status||200",password)
   assert code==200
   p.wait_for_function("cloudMsg.includes('migrations')")
   assert not p.is_visible('#v-journal')
   flags['old']=False;p.reload();p.wait_for_selector('[data-avancer]')
   assert counts['reglages']>=8 and p.evaluate('role')=='operatrice'
   assert p.evaluate('etat.articles[0].corrections.length')==4
   print('OK PWA connectée, refus avant migration, session restaurée, pagination par 3 et historique')
   p.tap('[data-avancer]');p.wait_for_function("cloudMsg.includes('Saisie enregistrée')")
   flags['break']=False;p.reload();p.wait_for_selector('[data-avancer]')
   assert p.evaluate('etat.articles[0].statut')=='photographié'
   assert p.evaluate('etat.articles[0].revision')==12
   print('OK interruption après écriture, reprise sans doublon')
   c.set_offline(True);p.wait_for_function('!navigator.onLine')
   p.tap('[data-avancer]');p.wait_for_function("erreur.includes('Connexion requise')")
   assert p.evaluate('etat.articles[0].revision')==12
   c.set_offline(False)
   assert not errors,errors
   print('OK écriture hors ligne refusée, derniers montants conservés')
  except Exception:
   print('Diagnostic',counts,errors,p.locator('body').inner_text()[:250])
   raise
  finally:b.close()
