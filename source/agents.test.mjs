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
