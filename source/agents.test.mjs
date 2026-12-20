import test from 'node:test';
import assert from 'node:assert/strict';
import {veille,chasser} from './agents.mjs';
import {config,gainArticle} from './calc.mjs';
import {analyserAnnonce} from './annonce.mjs';
const date='2026-10-10', ligne={nom:'test',date,score:10,confiance:'faible',raison:'test',source:'https://example.org'};
test('veille rejette doublons, protocole, date future et date impossible',()=>{
 assert.equal(veille([ligne],date).length,1);assert.throws(()=>veille([ligne,ligne],date));
 for(const x of [{source:'javascript:alert(1)'},{date:'2026-10-11'},{date:'2026-02-31'}])assert.throws(()=>veille([{...ligne,...x}],date));
});
test('chasse sans budget et frais obligatoires',()=>{
 const offre={...ligne,lien:ligne.source,prix:3,port:1,revente:30,plateforme:'autre'};
 const liste=(disponible,x=offre)=>chasser([x],date,{disponible,maxParArticle:4},a=>analyserAnnonce(a,config,gainArticle));
 assert.equal(liste(0).length,0);assert.equal(liste(4).length,1);assert.throws(()=>liste(4,{...offre,port:undefined}));
});
test('toutes les offres restent financées, frais inclus',()=>{
 for(const plateforme of ['vinted','autre'])for(let i=0;i<1000;i++){
 const disponible=i/100, r=analyserAnnonce({plateforme,prix:6.25,port:1.55,disponible,revente:40,maxParArticle:3},config,gainArticle);
 if(r.offre!==null)assert.ok(r.coutOffre<=disponible);
 if(r.verdict==='acheter')assert.ok(r.coutAffiche<=disponible);
 }
});
import {urlRappels,fichesRappels} from './agents.mjs';
test('GTIN valide, clé incorrecte et entrée hostile',()=>{
 assert.ok(urlRappels('3760226260493').endsWith('gtin%3D3760226260493&limit=10'));
 for(const code of ['3760226260494','00000000','1 or true',''])assert.throws(()=>urlRappels(code));
});
test('RappelConso vérifie le code, la provenance et la réponse',()=>{
 const code='3760226260493',x={gtin:Number(code),date_publication:'2021-04-02',lien_vers_la_fiche_rappel:'https://rappel.conso.gouv.fr/fiche-rappel/62/interne'};
 const lire=y=>fichesRappels(code,{total_count:1,results:[{...x,...y}]});
 assert.equal(lire({})[0].date,'2021-04-02');
 assert.throws(()=>lire({gtin:1}));assert.throws(()=>lire({lien_vers_la_fiche_rappel:'https://example.org'}));
 assert.throws(()=>fichesRappels(code,{total_count:1,results:[]}));
 assert.deepEqual(fichesRappels(code,{total_count:0,results:[]}),[]);
});
test('Une annonce ne peut pas usurper le nom de la plateforme',()=>{
 const x={nom:'test',date,lien:'https://vinted.fr.example.org/1',plateforme:'vinted',port:0};
 assert.throws(()=>chasser([x],date,{disponible:1},()=>({offre:null})),/plateforme/);
});
