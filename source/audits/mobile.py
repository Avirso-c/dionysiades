import os
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 for w,h in [(320,640),(360,800),(390,844),(412,915)]:
  c=b.new_context(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True,reduced_motion='reduce')
  c.route('https://**/*',lambda route:route.abort())
  c.add_init_script("Object.defineProperty(window,'LanguageModel',{value:undefined});Object.defineProperty(window,'BarcodeDetector',{value:undefined})")
  p=c.new_page(); p.set_default_timeout(12000)
  errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto('http://127.0.0.1:8765/')
  p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
  if w==390:p.screenshot(path='audits/accueil.png')
  for route in ['journal','aujourdhui','carte','annonce','releve','chercher','plan','argent']:
   if route in ['journal','aujourdhui','carte']: p.tap('#n-'+route)
   else:p.evaluate('(r)=>location.hash=r',route)
   p.wait_for_selector('#v-'+route)
   p.wait_for_function("document.activeElement?.tagName==='H1'")
   assert p.evaluate("document.getAnimations().length===0")
   width=p.evaluate('document.documentElement.scrollWidth')
   print(w,route,width,errors,flush=True)
   assert width<=w and not errors
  p.tap('#n-journal');p.tap('[data-form=apport]');p.fill('#f-prix','100');p.tap('[data-ok]');p.wait_for_function('!transactionLocale')
  p.wait_for_selector('.wallet-card')
  p.evaluate("location.hash='annonce'");p.set_input_files('#scan','pwa/icon-192.png');p.wait_for_function("!document.getElementById('lecture').textContent.startsWith('Analyse')")
  assert 'Lecture de code indisponible' in p.text_content('#lecture')
  p.locator('#v-annonce summary',has_text='Scanner une étiquette').tap()
  p.tap('#vision')
  p.wait_for_function("document.getElementById('lecture').textContent.includes('Vision locale indisponible')")
  if w==390:
   p.fill('#an-nom','Test');p.fill('#an-prix','3');p.fill('#an-revente','24')
   p.fill('#gtin','3760226260493')
   c.route('https://data.economie.gouv.fr/**',lambda r:r.fulfill(json={'total_count':1,'results':[dict(gtin=3760226260493,date_publication='2021-04-02',lien_vers_la_fiche_rappel='https://rappel.conso.gouv.fr/fiche-rappel/62/interne')]},headers={'Access-Control-Allow-Origin':'*'}))
   p.tap('#verifierGTIN');p.wait_for_selector('#rappel a')
   p.tap('[data-analyse]');assert 'Vérifie le rappel' in p.inner_text('#n-out')
   p.fill('#gtin','');print('Rappel GTIN avec réponse de test, recommandation suspendue OK')
   p.tap('[data-analyse]');assert 'Frais de port' in p.inner_text('#n-out')
   p.fill('#an-port','0');p.tap('[data-analyse]');p.wait_for_selector('#an-msg')
   standard=p.inner_text('#an-msg')
   p.tap('#negocierIA');p.wait_for_function("document.getElementById('aideIA').textContent.includes('message standard')")
   assert p.inner_text('#an-msg')==standard
   print('Sans IA ni lecteur de code, luminosité et offre manuelle disponibles')
   p.fill('#an-port','50');assert not p.is_visible('#resultat')
   p.tap('[data-analyse]');assert 'PASSE' in p.inner_text('#n-out')
   p.evaluate("localStorage.setItem(PKEY,JSON.stringify(ETAPES.slice(0,4).map(x=>x.id)))")
   p.reload();p.tap('#n-journal');p.tap('[data-form=achat]')
   for field,val in [('nom','Test'),('prix','4'),('ou','Essai')]:p.fill('#f-'+field,val)
   p.tap('[data-ok]');p.wait_for_function('!transactionLocale');p.set_input_files('[data-stock-photo]','pwa/icon-192.png');p.wait_for_selector('.stock-photo img')
   p.reload();p.wait_for_selector('.stock-photo img');assert p.locator('.stock-photo img').evaluate('e=>e.naturalWidth>0')
   p.tap('[data-photo-remove]');assert not p.is_visible('.stock-photo img')
   for _ in range(3):p.tap('[data-avancer]');p.wait_for_function('!transactionLocale')
   p.fill('#v1','12');p.tap('[data-vendre]');p.wait_for_function('!transactionLocale')
   assert p.evaluate('bilan(etat,config).aRecevoir')==12
   for _ in range(3):p.tap('[data-avancer]');p.wait_for_function('!transactionLocale')
   for montant,ret in [('3',False),('9',True)]:
    p.locator('summary',has_text='Corriger un encaissement').tap()
    p.fill('#deb1',montant)
    if ret:p.check('#ret1')
    p.tap('[data-debit]');p.wait_for_function('!transactionLocale')
   assert p.evaluate('bilan(etat,config).tresorerie')==96
   print('Annonce, frais, photo, vente, encaissement, débit partiel et retour OK')
   p.wait_for_function('!transactionLocale')
   other=c.new_page();other.goto(p.url);other.wait_for_function("etat.apports.length>0")
   ajout="v=>enregistrerJournal(ajouterApport(etat,{montant:v,date:auj()}))"
   p.evaluate(ajout,1);other.wait_for_selector("#journal-perime");other.evaluate(ajout,2)
   assert other.evaluate("erreur.includes('autre onglet') && JSON.parse(localStorage.getItem(JKEY)).apports.at(-1).montant===1")
   other.close()
   p.evaluate("Storage.prototype.setItem=()=>{throw new DOMException('Quota','QuotaExceededError')};true")
   p.evaluate(ajout,3)
   assert p.evaluate("erreur.includes('Stockage indisponible') && etat.apports.at(-1).montant===1 && JSON.stringify(etat)===localStorage.getItem(JKEY)")
   print('Écriture périmée et quota dépassé refusés sans modifier le solde OK')
  c.set_offline(True);p.reload();p.tap('#n-journal');p.wait_for_selector('.wallet-card')
  assert p.evaluate("etat.apports[0].montant")==100 and not errors
  print(w,'tactile, scanner, rechargement hors ligne OK',flush=True)
  if w==390:
   p.evaluate("localStorage.setItem(JKEY,JSON.stringify({...etat,apports:[{montant:'illisible'}]}))")
   p.reload();p.wait_for_function('lectureInvalide')
   p.evaluate(ajout,5)
   assert p.evaluate("erreur.includes('illisible') && JSON.parse(localStorage.getItem(JKEY)).apports[0].montant==='illisible'")
   print('Journal invalide conservé sans écrasement OK')
  c.close()
 b.close()
