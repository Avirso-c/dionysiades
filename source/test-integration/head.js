const els={};const mk=()=>({style:{},textContent:'',value:'',innerHTML:'',hidden:false,className:'',classList:{add(){},remove(){},toggle(){}},addEventListener(t,f){const prev=this['on'+t];this['on'+t]=e=>{prev?.(e);return f(e)}},});
globalThis.document={getElementById:(i)=>i.startsWith('n-re')||i.startsWith('n-ch')?null:(els[i]??(els[i]=mk())),body:mk()};globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.window={addEventListener(){}};globalThis.location={hash:'',hostname:'x',origin:'o',pathname:'/'};
Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});
// Fausse base en mémoire qui imite l'interface utilisée (from/select/insert/update/eq/maybeSingle, auth)
const DB={membres:[{user_id:'u1',role:'operatrice'},{user_id:'a1',role:'admin'}],apports:[],depenses:[],articles:[],plan_etapes:[],releves:[],visites:[],tendances:[{date:'2026-11-27',nom:'Écharpes',recherche:'écharpe laine',score:90,raison:'Vague de froid',confiance:'forte',source:'s'}],reglages:[{domaine:'depart',cle:'materiel_eur',valeur:'15',hypothese:true}]};
let ids=0, panne=false; const journalOps=[];
function q(table){ let mode='select',ligne=null,filtres=[],single=false; const b={select(){return b},insert(l){mode='insert';ligne=l;return b},update(l){mode='update';ligne=l;return b},delete(){mode='delete';return b},eq(k,v){filtres.push([k,v]);return b},maybeSingle(){single=true;return b},
  then(res){ if(panne) return res({data:null,error:{message:'x',code:'TEST'}}); const rows=DB[table].filter(r=>filtres.every(([k,v])=>r[k]===v));
    if(mode==='insert'){ journalOps.push(table+':insert'); DB[table].push({id:++ids,cree_par:'u1',cree_le:new Date().toISOString(),...ligne}); return res({error:null}); }
    if(mode==='delete'){ journalOps.push(table+':delete'); const ok=rows.filter(r=>!r.verrou); DB[table]=DB[table].filter(r=>!ok.includes(r)); return res({data:ok.map(r=>({id:r.id})),error:null}); }
    if(mode==='update'){ journalOps.push(table+':update'); rows.forEach(r=>Object.assign(r,ligne)); return res({error:null,data:rows}); }
    return res({data:single?(rows[0]||null):rows.map(r=>({...r})),error:null}); } }; return b; }
let cb; globalThis.__SB_TEST={rpc:async()=>({data:7}),from:q,auth:{onAuthStateChange(f){cb=f},signInWithOtp:async()=>({error:null}),signInWithOAuth:async(o)=>{globalThis.__oauth=o;return{error:null}}}};
