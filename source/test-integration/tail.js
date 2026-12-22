
const T=(i)=>els[i].innerHTML.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const clic=(i,d)=>els[i].onclick({target:{closest:()=>({dataset:d})}});
const attendre=()=>new Promise(r=>setTimeout(r,30));
let nbOk=0; const ok=(c,m)=>{ if(!c){console.log("ÉCHEC",m);process.exitCode=1}else console.log("ok",++nbOk,"-",m) };
await attendre();
ok(!els['v-connexion'].hidden && T('x-out').includes('Ton adresse mail'), 'sans session : seul l\'écran de connexion est visible');
ok(T('x-out').includes('Continuer avec Google'),'bouton Google en premier sur l\'écran de connexion'); clic('x-out',{google:'1'}); await attendre(); ok(globalThis.__oauth && globalThis.__oauth.provider==='google' && globalThis.__oauth.options.redirectTo==='o/','connexion Google demandée avec retour vers le site');
els['c-mail']={value:'pas un mail'}; clic('x-out',{lien:'1'}); ok(T('x-out').includes('Écris ton adresse mail'),'adresse invalide refusée');
els['c-mail']={value:'elle@exemple.fr'}; clic('x-out',{lien:'1'}); await attendre(); ok(T('x-out').includes('Regarde tes mails'),'lien demandé');
cb('SIGNED_IN',{user:{id:'inconnu'}}); await attendre(); ok(!pret && T('x-out').length>0 && cloudMsg.includes('pas encore invité'),'compte non invité : bloqué');
cb('SIGNED_IN',{user:{id:'u1'}}); await attendre();
ok(pret && role==='operatrice' && els['v-connexion'].hidden,'opératrice connectée');
ok(config.depart.materiel_eur.valeur===15,'réglage lu dans la base');
ok(els.ring.innerHTML.includes('class="piece"') && T('a-out').includes('Écharpes') && T('a-out').includes('Dernière veille enregistrée') && els.coach.textContent.includes('Piste à vérifier'),'accueil : portant affiché, coach et activité de l\'agent');
ok(T('a-out').includes('finis d') && els['a-out'].innerHTML.includes('#plan'),'accueil : rappel des étapes tant que les démarches ne sont pas faites');
clic('a-out',{annonce:'0'}); ok(location.hash==='#annonce' && els['n-out'].innerHTML.includes('value="Écharpes"'),'« J\'ai trouvé une annonce » ouvre la fiche déjà remplie');
els['an-nom']={value:'Écharpe laine'}; els['an-prix']={value:'abc'}; els['an-port']={value:'0'}; els['an-revente']={value:'12'}; els['an-lien']={value:'javascript:alert(1)'};
clic('n-out',{analyse:'1'}); ok(T('n-out').includes('écris un nombre'),'annonce : prix invalide refusé');
els['an-prix']={value:'5.5'}; clic('n-out',{plateforme:'leboncoin'}); clic('n-out',{anciennete:'mois'}); els['an-prix']={value:'5.5'}; els['an-nom']={value:'Écharpe laine'}; els['an-revente']={value:'12'}; els['an-port']={value:'0'}; els['an-lien']={value:'javascript:alert(1)'};
clic('n-out',{analyse:'1'}); ok(T('n-out').includes('PASSE'),'sans apport : aucune recommandation d’achat');
// Capital fictif uniquement pour tester les conseils, restauré avant les écritures.
const apportsAvant=etat.apports; etat.apports=[{montant:1000,date:auj()}];
clic('n-out',{analyse:'1'}); const rn=T('n-out');
ok(rn.includes('NÉGOCIE') && rn.includes('Propose 3,50 €') && rn.includes('Ne dépasse pas 4,50 €') && rn.includes('Seriez-vous d\'accord pour 3,50 €'),'annonce Leboncoin ancienne à 5,50 € : négocier à 3,50 €, message prêt');
ok(!els['n-out'].innerHTML.includes('javascript:') || !els['n-out'].innerHTML.includes('href="javascript'),'lien dangereux jamais transformé en lien cliquable');
els['an-lien']={value:'https://www.leboncoin.fr/ad/123'}; clic('n-out',{analyse:'1'}); ok(els['n-out'].innerHTML.includes('href="https://www.leboncoin.fr/ad/123"'),'lien https : bouton « Ouvrir l\'annonce »');
clic('n-out',{plateforme:'vinted'}); els['an-prix']={value:'5.5'}; els['an-port']={value:'3'}; clic('n-out',{analyse:'1'}); ok(T('n-out').includes('PASSE') && T('n-out').includes('Vinted ajoute ses frais'),'même annonce sur Vinted avec 3 € de port : passer');
etat.apports=apportsAvant;
location.hash='';
ok(TENDANCES.length===1 && TENDANCES[0].nom==='Écharpes','tendances lues dans la base');
clic('j-out',{form:'apport'}); els['f-prix']={value:'100'}; clic('j-out',{ok:'1'}); await attendre();
ok(DB.apports.length===1 && etat.apports[0].montant===100,'apport écrit dans la base puis relu');
for(const id of ['entreprise','siret','declaration','vintedpro']){ clic('p-out',{fait:id}); await attendre(); }
ok(DB.plan_etapes.length===4 && faites.length===4,'4 démarches écrites dans la base');
clic('j-out',{form:'achat'}); els['f-nom']={value:'Pull'}; els['f-prix']={value:'50'}; els['f-ou']={value:'Brocante'}; els['f-est']={value:''}; clic('j-out',{ok:'1'}); await attendre();
ok(DB.articles.length===0 && T('j-out').includes('pas assez'),'achat refusé : rien n\'est écrit');
els['f-prix']={value:'4'}; clic('j-out',{ok:'1'}); await attendre();
ok(DB.articles.length===1 && DB.articles[0].achat_prix===4 && etat.articles[0].id===DB.articles[0].id,'achat écrit, identifiant de la base repris');
const id=String(etat.articles[0].id); for(let i=0;i<3;i++){ clic('j-out',{avancer:id}); await attendre(); }
els['v'+id]={value:'12'}; clic('j-out',{vendre:id}); await attendre();
ok(DB.articles[0].statut==='vendu' && DB.articles[0].vente_prix===12,'vente écrite dans la base');
panne=true; clic('j-out',{avancer:id}); await attendre(); panne=false;
ok(DB.articles[0].statut==='vendu' && etat.articles[0].statut==='vendu' && T('j-out').includes('Pas enregistré'),'panne réseau : rien ne change et elle est prévenue');
location.hash='#releve'; vue(); clic('r-out',{suite:'1'}); clic('r-out',{offre:'peu'}); clic('r-out',{interet:'beaucoup'}); els['r-prix']={value:'9'}; clic('r-out',{fin:'1'}); await attendre();
ok(DB.releves.length===1 && DB.releves[0].nom==='Écharpes' && releves.length===1,'relevé écrit dans la base');
clic('j-out',{form:'apport'}); els['f-prix']={value:'200'}; clic('j-out',{ok:'1'}); await attendre();
ok(T('j-out').includes('Je me suis trompé') && T('j-out').includes('Argent mis : 200,00'),'erreur de saisie : la correction est proposée');
const cle='apports:'+DB.apports[DB.apports.length-1].id; clic('j-out',{suppr:cle}); ok(T('j-out').includes('Supprimer ?') && T('j-out').includes('définitif'),'confirmation demandée avant de supprimer');
clic('j-out',{suppr:''}); ok(DB.apports.length===2,'« Non, garder » ne supprime rien');
clic('j-out',{suppr:cle}); clic('j-out',{ouisuppr:'1'}); await attendre(); ok(DB.apports.length===1 && etat.apports.length===1,'« Oui, supprimer » retire la ligne de la base');
DB.apports[0].verrou=true; DB.apports[0].cree_le=new Date().toISOString(); clic('j-out',{suppr:'apports:'+DB.apports[0].id}); clic('j-out',{ouisuppr:'1'}); await attendre();
ok(DB.apports.length===1 && T('j-out').includes('Trop tard'),'suppression refusée par la base : elle est prévenue');
ok(!els['j-out'].innerHTML.includes('Dernières saisies'),'opératrice : pas de liste de suppression Admin');
location.hash='#plan'; vue(); ok(!els['p-out'].innerHTML.includes('Décocher'),'opératrice : ne peut pas décocher une étape');
cb('SIGNED_IN',{user:{id:'a1'}}); await attendre(); vue();
ok(role==='admin' && els['p-out'].innerHTML.includes('data-defaire="vintedpro"'),'admin : peut décocher la dernière étape seulement');
clic('p-out',{defaire:'entreprise'}); await attendre(); ok(DB.plan_etapes.length===4,'admin : décocher une étape qui n\'est pas la dernière est ignoré');
clic('p-out',{defaire:'vintedpro'}); await attendre(); ok(DB.plan_etapes.length===3 && faites.length===3 && !achatsAutorises(faites),'admin : étape décochée, les achats se reverrouillent');

// ----- nouveautés : pictogrammes, budget souple, carte -----
cb('SIGNED_IN',{user:{id:'a1'}}); await attendre();
ok(!/#1e7a3c|#b45309|class="dot"/.test(els['a-out'].innerHTML+els.ring.innerHTML) && els['a-out'].innerHTML.includes('class="sig'),'accueil : pictogrammes en relief, plus de pastilles de couleur');
ok(els['a-out'].innerHTML.includes('href="#carte"'),'accueil : bouton vers la carte');
lieux=[...lieuxDepuisOSM([{type:'node',id:1,lat:48.85,lon:2.37,tags:{name:'Boutique Rebelles',shop:'charity','addr:street':'Rue du Chemin Vert'}},{type:'node',id:2,lat:48.86,lon:2.30,tags:{name:'Bébé Troc',shop:'second_hand'}}]),...evenementsDepuisParis([{id:'e1',title:'Braderie de Noël',date_start:'2099-12-05T10:00:00+00:00',date_end:'2099-12-06T18:00:00+00:00',lat_lon:{lat:48.88,lon:2.34},url:'https://www.paris.fr/x'}],auj())]; lieuxDate=auj(); carteEtat='ok';
location.hash='#carte'; vue();
ok(T('k-top').includes('Pour une sortie, emporte') && T('k-top').includes('Vide-grenier, braderie') && T('k-top').includes('Tout 3'),'carte : budget par type de lieu et filtres');
ok(T('k-out').includes('Braderie de Noël') && T('k-out').includes('Du 05/12 au 06/12') && T('k-out').includes('OpenStreetMap'),'carte : prochains événements et sources affichés');
clic('k-top',{filtre:'bebe'}); ok(T('k-top').includes('Bébé 1') && !T('k-out').includes('Braderie de Noël'),'carte : filtre bébé');
clic('k-top',{filtre:'tout'}); clic('k-out',{lieu:'osm/node/1'}); ok(T('k-out').includes('Boutique Rebelles') && T('k-out').includes('Y aller en transports') && els['k-out'].innerHTML.includes('destination=48.85,2.37'),'carte : fiche du lieu avec itinéraire');
clic('k-out',{visite:'osm/node/1'}); await attendre(); ok(DB.visites.length===1 && DB.visites[0].lieu_nom==='Boutique Rebelles' && T('k-out').includes('Déjà visité le'),'carte : visite enregistrée dans la base');
clic('k-out',{visite:'osm/node/1'}); await attendre(); ok(DB.visites.length===1,'carte : pas deux visites du même lieu le même jour');
DB.plan_etapes=['entreprise','siret','declaration','vintedpro'].map((e,i)=>({id:900+i,etape_id:e})); cb('SIGNED_IN',{user:{id:'u1'}}); await attendre(); location.hash='#carte'; vue(); clic('k-out',{lieu:'osm/node/1'});
clic('k-out',{achatici:'osm/node/1'}); ok(location.hash==='#journal' && els['j-out'].innerHTML.includes('value="Boutique Rebelles"'),'« J\'ai acheté ici » ouvre l\'achat avec le lieu déjà écrit');
const maxI=bilan(etat,config,auj()).maxParArticle, cher=String(Math.ceil(maxI)+1);
els['f-nom']={value:'Manteau'}; els['f-prix']={value:cher}; els['f-ou']={value:'Boutique Rebelles'}; els['f-est']={value:''}; const nA=DB.articles.length;
clic('j-out',{ok:'1'}); await attendre(); ok(DB.articles.length===nA && T('j-out').includes('budget idéal') && els['j-out'].innerHTML.includes('value="Manteau"'),'achat au-dessus de l\'idéal sans prix de revente : refusé, champs gardés');
els['f-est']={value:String((Math.ceil(maxI)+1)*8)}; clic('j-out',{ok:'1'}); await attendre(); ok(DB.articles.length===nA+1 && DB.articles[DB.articles.length-1].achat_force===true,'pépite : achat au-dessus de l\'idéal accepté et marqué');
location.hash='#carte'; vue(); clic('k-out',{lieu:'osm/node/1'}); ok(T('k-out').includes('1 article acheté ici'),'carte : l\'achat est rattaché au lieu');

// carte : copie des boutiques dans la base, événements en direct
DB.lieux_cache=[{id:1,date:auj(),donnees:[{id:'osm/node/9',nom:'Dépôt Test',genre:'friperie',adresse:'',lat:48.85,lon:2.35}]}];
globalThis.fetch=async()=>({ok:true,json:async()=>({results:[{id:'e9',title:'Grande brocante',date_start:'2099-01-02T08:00:00+00:00',date_end:'2099-01-02T18:00:00+00:00',lat_lon:{lat:48.86,lon:2.36}}]})});
location.hash='#journal'; cb('SIGNED_IN',{user:{id:'u1'}}); await attendre(); carteEtat='vide'; lieux=[]; await chargerLieux();
ok(carteEtat==='ok' && lieux.length===2 && lieux[0].nom==='Grande brocante' && lieux[1].nom==='Dépôt Test' && carteMsg==='','carte : boutiques lues dans la base, événements en direct');
globalThis.fetch=async()=>{throw new Error('panne')}; carteEtat='vide'; lieux=[]; await chargerLieux();
ok(carteEtat==='ok' && lieux.length===1 && carteMsg.includes('vide-greniers'),'carte : si la Ville de Paris ne répond pas, les boutiques restent affichées');
DB.lieux_cache=[]; carteEtat='vide'; lieux=[]; await chargerLieux(); ok(carteEtat==='ko' && carteMsg.includes('ne répond pas'),'carte : tout en panne : message clair et bouton Réessayer');

// DA Korlab : pixels carrés et panneau LED
cb('SIGNED_IN',{user:{id:'a1'}}); await attendre(); location.hash='#aujourdhui'; vue();
ok(els.led.innerHTML.includes('class="on"') && !els['a-out'].innerHTML.includes('<circle') && els['a-out'].innerHTML.includes('class="bande"') && els['n-carte'].innerHTML.includes('<svg'),'DA Korlab : panneau LED allumé, pictogrammes en pixels carrés, bande d\'état, pictos de navigation');
ok(ledSvg('Caisse 49 €').split('class="on"').length>40 && ledMsgs[0]==='BONJOUR' && ledMsgs.some(m=>m.includes('TENDANCE')),'panneau LED : texte tracé en points, messages tirés des vraies données');
location.hash='#journal'; vue(); ok(ledMsgs[0].startsWith('CAISSE ') && /ARTICLE/.test(ledMsgs[1]),'panneau LED : caisse et articles sur le journal');
cb('SIGNED_OUT',null); await attendre(); ok(!pret && !els['v-connexion'].hidden,'déconnexion : retour à l\'écran de connexion');
console.log(journalOps.join(' '));
