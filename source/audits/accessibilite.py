from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 c=b.new_context(viewport={'width':360,'height':800},is_mobile=True,has_touch=True,reduced_motion='reduce')
 c.route('https://**/*',lambda r:r.abort())
 p=c.new_page()
 p.goto(os.environ.get('NACRE_LOCAL','http://127.0.0.1:8765/'))
 p.add_script_tag(path='node_modules/axe-core/axe.min.js')
 failures=[]
 for route in ['aujourdhui','annonce','journal','carte','releve','chercher','plan','argent']:
  p.evaluate('(r)=>location.hash=r',route)
  p.wait_for_selector('#v-'+route)
  results=p.evaluate("""async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return {violations:r.violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>n.target)]),manual:r.incomplete.map(x=>x.id)}}""")
  print(route,results,flush=True)
  failures+=results['violations']
 assert not failures
 b.close()
