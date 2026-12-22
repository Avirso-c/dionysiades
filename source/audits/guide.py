import os
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 c=b.new_context(viewport={'width':360,'height':800},is_mobile=True,has_touch=True,reduced_motion='reduce')
 c.route('https://**/*',lambda r:r.abort())
 p=c.new_page();p.set_default_timeout(12000)
 errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto('http://127.0.0.1:8765/')
 p.evaluate("localStorage.setItem(PKEY,JSON.stringify(ETAPES.slice(0,4).map(x=>x.id)));localStorage.setItem(JKEY,JSON.stringify(ajouterApport(etatVide(),{montant:100,date:auj()})))")
 p.reload()
 buttons=p.locator('[data-destination]')
 assert buttons.count()==60
 for i in range(60):
  p.evaluate("location.hash='aujourdhui'");p.wait_for_selector('#v-aujourdhui')
  x=buttons.nth(i); dest=x.get_attribute('data-destination');route,_,action=dest.partition(':')
  x.evaluate("x=>{for(let a=x;a;a=a.parentElement)if(a.tagName==='DETAILS')a.open=true;x.scrollIntoView({block:'center'})}")
  x.tap();p.wait_for_selector('#v-'+route)
  assert not errors,errors
  if route=='journal' and action:assert p.evaluate('formulaire')==action
  if route=='carte':assert p.evaluate('filtre')==(action or 'tout')
  if action in ('chasse','scan'):assert p.is_visible('#'+action)
  print(i+1,dest,'OK',flush=True)
 p.evaluate("location.hash='aujourdhui'");p.wait_for_selector('#v-aujourdhui')
 def importer(id,data):
  p.set_input_files('#'+id,dict(name='test.json',mimeType='application/json',buffer=json.dumps(data).encode()))
 date=p.evaluate('auj()')
 importer('veille',[dict(date=date,nom='Essai',raison='Test',source='https://example.org/',confiance='faible',score=50)])
 p.wait_for_function("TENDANCES[0].nom==='Essai'");p.reload();assert p.evaluate("TENDANCES[0].nom")== 'Essai'
 importer('chasse',[dict(date=date,nom='Essai',lien='https://example.org/',plateforme='autre',port=0,prix=3,revente=25)])
 p.wait_for_selector('[data-piste]',state='attached')
 p.evaluate("document.querySelector('[data-piste]').click()");p.wait_for_selector('#an-prix')
 assert p.input_value('#an-prix')=='3'
 p.tap('[data-analyse]');p.tap('[data-acheter]');p.wait_for_selector('#f-nom')
 assert p.input_value('#f-nom')=='Essai' and not p.input_value('#f-prix')
 assert not errors,errors
 print('Veille persistée, chasse, analyse puis saisie sans débit automatique OK')
 b.close()
