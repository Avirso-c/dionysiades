"""Captures synthétiques, reconnaissance locale et comparaison multi-plateforme."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'), args=['--no-sandbox'])
    page = browser.new_page(viewport=dict(width=390,height=844))
    page.route('https://**/*',lambda route:route.abort())
    def exemple(site,prix):
        page.set_content(f'<div style="font:40px Arial;padding:30px;width:620px">{site}<br>Bottes Essai Alba<br>{prix}<br>Livraison 4,00 €</div>')
        return dict(name=site+'.png',mimeType='image/png',buffer=page.locator('div').screenshot())
    lot=[exemple('Vinted','35,00 €'),exemple('Leboncoin','28,00 €')]
    ambigu=exemple('Vinted','30,00 €<br>40,00 €')
    page.goto(os.getenv('URL_TEST','http://127.0.0.1:8765/')+'#annonce')
    page.locator('#v-annonce summary').first.click()
    page.locator('.library').click()
    page.set_input_files('#scan',lot)
    page.wait_for_function("document.querySelector('#lecture-auto').textContent.includes('2 sur 2')",timeout=120000)
    assert page.input_value('#an-prix')=='35'
    assert page.input_value('#an-nom')=='Bottes Essai Alba'
    rows=page.locator('#lecture-auto li').all_text_contents()
    print(rows)
    assert len(rows)==2 and '28,00' in rows[0] and '35,00' in rows[1]
    assert page.input_value('#an-revente')==''
    page.set_input_files('#scan',ambigu)
    page.wait_for_function("document.querySelector('#lecture-auto').textContent.includes('Plusieurs prix')",timeout=60000)
    assert page.input_value('#an-prix')==''
    print('OK · frais exclus, deux captures triées, prix ambigu laissé vide')
    browser.close()
