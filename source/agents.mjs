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
    const r=analyse({prix:x.prix,port:x.port,plateforme:x.plateforme,revente:x.revente,disponible:budget.disponible,maxParArticle:budget.maxParArticle});
    return {...x,lien,r};
  }).filter(x=>x.r.offre!==null && x.r.coutOffre<=budget.disponible)
    .sort((a,b)=>Number(b.port===0)-Number(a.port===0)||b.r.gainOffre-a.r.gainOffre);
}
