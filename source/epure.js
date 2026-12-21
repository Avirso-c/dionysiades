if (typeof document.createElement === 'function' && document.body?.append) {
  const home = document.querySelector('#v-aujourdhui');
  const coach = document.querySelector('#coach');
  const scene = document.querySelector('#scene');
  const nav = document.querySelector('#nav');
  const positions = new Map();
  const read = key => {
    try { return sessionStorage.getItem('epure-'+key); } catch { return null; }
  };
  const remember = (key,value) => {
    try { sessionStorage.setItem('epure-'+key,value); } catch {}
  };
  const icons = [
    'M3 10 12 3 21 10V21H15V14H9V21H3Z',
    'M20 10C20 15 12 22 12 22S4 15 4 10A8 8 0 1 1 20 10M15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',
    'M3 5H10L12 8H21V20H3ZM7 12H17M7 16H13'
  ];
  [...nav.children].forEach((a,i)=>{
    a.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>');
  });
  const mission = document.createElement('div');
  mission.addEventListener('click',e=>{
    if(e.target.closest('.hero.wallet') && !etat.apports.length){
      e.preventDefault();
      location.hash='journal';
      document.querySelector('[data-form="apport"]')?.click();
      requestAnimationFrame(()=>document.querySelector('#f-prix')?.focus());
    }
  });
  mission.className='mission';
  coach.after(mission);
  const title=home.querySelector('h1');
  title.innerHTML='Bonjour <span aria-hidden="true">✦</span>';
  title.setAttribute('aria-label','Aujourd’hui');
  home.querySelector('.quick').insertAdjacentHTML('afterend','<h2>Opportunités</h2>');
  scene.tabIndex=0;
  scene.setAttribute('aria-label','Pistes à explorer. Utilise les flèches gauche et droite.');
  scene.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      allerA(devant+(e.key==='ArrowLeft'?-1:1));
    }
  });
  function update(){
    if(home.hidden || !pret)return;
    const b=bilan(etat,config,auj());
    const pending=etat.articles.find(a=>a.statut==='vendu');
    const preparation=etat.articles.find(a=>['acheté','récupéré','photographié'].includes(a.statut));
    let task='Vérifier une annonce', target='annonce', art='bag';
    if(pending){ task='Préparer l’expédition';target='journal';art='parcel'; }
    else if(b.aRecevoir>0){ task='Suivre le paiement';target='journal';art='wallet'; }
    else if(!etat.apports.length){ task='Définir mon budget';target='journal';art='wallet'; }
    else if(preparation){
      task={'acheté':'Récupérer mon article','récupéré':'Photographier mon article','photographié':'Publier mon annonce'}[preparation.statut];
      target='journal';art=preparation.statut==='récupéré'?'camera':'bag';
    }
    else if(b.dorment.length){task='Revoir une annonce';target='journal';}
    else if(!achatsAutorises(faites)){task='Terminer mes démarches';target='plan';}
    else if(b.disponible<=0){task='Vérifier mes dépenses';target='journal';art='wallet';}
    const money=etat.apports.length?eur(Math.max(0,b.disponible)):'À définir';
    mission.innerHTML='<a class="hero '+art+'" href="#'+target+'"><span>Mission du jour</span><strong>'+task+'</strong><i aria-hidden="true">→</i></a>'+
      '<div class="metrics"><a href="#journal"><span>Disponible</span><b>'+money+'</b></a><a href="#journal"><span>En stock</span><b>'+b.nbEnStock+' article'+(b.nbEnStock===1?'':'s')+'</b></a></div>';
    coach.textContent=pending?'Une vente à expédier.':b.aRecevoir>0?eur(b.aRecevoir)+' en attente.':'Prête pour ta prochaine action ?';
    const cards=[...document.querySelectorAll('#ring .piece')];
    cards.forEach((card,i)=>{
      const name=portant[i]?.nom||'';
      card.dataset.art=/jouet/i.test(name)?'toys':/livre/i.test(name)?'books':/manteau|pull|vêtement/i.test(name)?'coat':'shell';
      card.setAttribute('aria-hidden',String(i!==devant));
    });
  }
  const ring=document.querySelector('#ring');
  function arrange(){
    const n=portant.length;
    if(!n)return;
    const cursor=-angleP*n/360;
    [...ring.children].forEach((el,i)=>{
      const x=i-cursor-Math.round((i-cursor)/n)*n;
      const side=Math.min(1,Math.abs(x));
      el.style.transform='translateX('+x*83+'%) scale('+(1-.15*side)+') rotateY('+(-10*Math.sign(x)*side)+'deg)';
      el.style.opacity=String(Math.max(0,1-Math.max(0,Math.abs(x)-1)));
      el.style.zIndex=String(100-Math.round(Math.abs(x)*10));
    });
  }
  const initialPosition=poserPortant;
  poserPortant=()=>{initialPosition();arrange();};
  const choose=allerA;
  allerA=i=>{choose(i);remember('piste',portant[devant]?.nom||'');update();};
  const refresh=renderAccueil;
  renderAccueil=()=>{
    refresh();
    const saved=portant.findIndex(t=>t.nom===read('piste'));
    if(saved>=0 && saved!==devant)choose(saved);
    update();arrange();
  };
  if(!CLOUD && read('filtre'))filtre=read('filtre');
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-filtre]'))remember('filtre',filtre);
  });
  document.addEventListener('input',e=>{
    if(!CLOUD && /^an-(nom|revente|prix|port)$/.test(e.target.id)){
      remember(e.target.id,e.target.value);
    }
  });
  if(!CLOUD){
    for(const field of ['nom','revente','prix','port']){
      const value=read('an-'+field);
      if(value!==null && !ann[field])ann[field]=value;
    }
    if(location.hash==='#annonce')renderAnnonce();
  }
  let route=location.hash||'#aujourdhui';
  window.addEventListener('scroll',()=>{
    if(route===(location.hash||'#aujourdhui'))positions.set(route,scrollY);
  },{passive:true});
  window.addEventListener('hashchange',()=>{
    route=location.hash||'#aujourdhui';
    if(!document.querySelector('main section:not([hidden]) details:focus-within')){
      window.scrollTo(0,positions.get(route)||0);
    }
  });
  const status=document.createElement('div');
  status.className='network';
  status.setAttribute('role','status');
  nav.before(status);
  function network(){
    status.hidden=navigator.onLine;
    status.textContent=CLOUD?'Hors ligne · synchronisation interrompue':'Hors ligne · stockage local';
  }
  window.addEventListener('offline',network);
  window.addEventListener('online',network);
  network();
  const zoom=document.createElement('dialog');
  zoom.innerHTML='<form method="dialog"><button class="btn">Fermer</button></form><img alt="Photo de l’article">';
  document.body.append(zoom);
  document.addEventListener('click',event=>{
    const img=event.target.closest('.stock-photo img');
    if(img){zoom.querySelector('img').src=img.src;zoom.showModal();}
  });
  if(pret)renderAccueil();
}
