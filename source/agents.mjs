function reference(source,date,limite) {
  const u=new URL(source);
  if(u.protocol!=='https:'||u.username||u.password||!/^\d{4}-\d\d-\d\d$/.test(date)||new Date(date).toISOString().slice(0,10)!==date||date>limite) throw Error('Vérifie le lien HTTPS et la date.');
  return u.href;
}
export function veille(rows,limite){
  if(!Array.isArray(rows)||!rows.length||rows.length>100) throw Error('Il faut entre 1 et 100 pistes.');
  const noms=new Set();
  return rows.map(({nom,recherche,score,confiance,raison,date,source})=>{
    if(![nom,raison,recherche||nom].every(x=>typeof x==='string'&&x.trim()&&x.length<=600)||!Number.isInteger(score)||score<0||score>100||!['faible','moyenne','forte'].includes(confiance)||date!==rows[0].date||noms.has(nom.trim())) throw Error('Lot incohérent ou doublon.');
    noms.add(nom.trim());
    return {nom:nom.trim(),recherche:recherche||nom,score,confiance,raison,date,source:reference(source,date,limite)};
  });
}
export function chasser(rows,jour,budget,analyse){
  if(!Array.isArray(rows)||rows.length>100) throw Error('100 annonces maximum.');
  return rows.map(x=>{
    const lien=reference(x.lien,x.date,jour);
    if(!x.nom?.trim()||!['vinted','leboncoin','autre'].includes(x.plateforme)||!Number.isFinite(x.port)) throw Error('Nom, plateforme et frais explicites requis.');
    const domaine=new URL(lien).hostname;
    if(x.plateforme==='vinted'&&!/(^|\.)vinted\.(fr|com)$/.test(domaine)||x.plateforme==='leboncoin'&&!/(^|\.)leboncoin\.fr$/.test(domaine))throw Error('Lien incompatible avec la plateforme.');
    const r=analyse({prix:x.prix,port:x.port,plateforme:x.plateforme,revente:x.revente,disponible:budget.disponible,maxParArticle:budget.maxParArticle});
    return {...x,lien,r};
  }).filter(x=>x.r.offre!==null && x.r.coutOffre<=budget.disponible)
    .sort((a,b)=>Number(b.port===0)-Number(a.port===0)||b.r.gainOffre-a.r.gainOffre);
}

export function urlRappels(code){
  if(!/^(?:\d{8}|\d{12,14})$/.test(code)||!Number(code)||
     [...code].reverse().reduce((s,c,i)=>s+Number(c)*(i%2?3:1),0)%10)throw Error('Vérifie les chiffres du code GTIN.');
  return 'https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/rappelconso-v2-gtin-trie/records?where=gtin%3D'+Number(code)+'&limit=10';
}
export function fichesRappels(code,lot){
  urlRappels(code);
  if(!Array.isArray(lot.results)||!Number.isInteger(lot.total_count)||lot.results.length!==Math.min(10,lot.total_count))throw Error('Réponse incomplète.');
  return lot.results.map(x=>{
    if(Number(x.gtin)!==Number(code)||!/^https:\/\/rappel\.conso\.gouv\.fr\/fiche-rappel\/\d+\/interne$/.test(x.lien_vers_la_fiche_rappel)||!Number.isFinite(Date.parse(x.date_publication)))throw Error('Fiche invalide.');
    return {url:x.lien_vers_la_fiche_rappel,date:x.date_publication.slice(0,10)};
  });
}
