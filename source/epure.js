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
    if(e.target.closest('[data-budget]') && !etat.apports.length){
      e.preventDefault();
      location.hash='journal';
      document.querySelector('[data-form="apport"]')?.click();
      requestAnimationFrame(()=>document.querySelector('#f-prix')?.focus());
    }
  });
  mission.className='mission';
  coach.after(mission);
  const title=home.querySelector('h1');
  const welcome=document.createElement('dialog');
  welcome.className='welcome';
  welcome.innerHTML='<div><h1>Les Dionysiades</h1><small>— É P U R E &nbsp; 0 1 —</small><p>Ton alliée pour acheter, revendre et faire grandir ton argent.</p></div><form method="dialog"><button class="go">Commencer →</button></form>';
  document.body.append(welcome);
  const brand=document.querySelector('.app');
  brand.innerHTML='<a href="#bienvenue">Les Dionysiades</a>';
  function showWelcome(){
    if(location.hash==='#bienvenue' && !welcome.open)welcome.showModal();
    else if(location.hash!=='#bienvenue' && welcome.open)welcome.close();
  }
  welcome.onclose=()=>{
    if(location.hash==='#bienvenue')location.replace('#aujourdhui');
  };
  window.addEventListener('hashchange',showWelcome);
  showWelcome();
  const scanner=document.querySelector('#v-annonce details');
  const scan=document.querySelector('#scan');
  scan.insertAdjacentHTML('beforebegin','<label class="viewfinder" for="scan"><img hidden alt="Aperçu de la photo"><span>Prendre une photo</span></label><button type="button" class="btn library">Analyser mes captures</button>');
  const preview=scanner.querySelector('img');
  scanner.querySelector('.library').onclick=()=>{
    scan.multiple=true;
    scan.removeAttribute('capture');
    scan.click();
  };
  scanner.querySelector('label.viewfinder').onclick=()=>{scan.multiple=false;scan.setAttribute('capture','environment');};
  scan.addEventListener('change',()=>{
    if(preview.src)URL.revokeObjectURL(preview.src);
    preview.hidden=true;
    const file=scan.files[0];
    if(file && file.size<=12000000 && /^image\/(jpeg|png|webp)$/.test(file.type)){
      preview.onload=()=>preview.hidden=false;
      preview.src=URL.createObjectURL(file);
    }
  });
  home.querySelector('.quick a').addEventListener('click',()=>scanner.open=true);
  let slide=0;
  function rotate(index){
    const cards=[...mission.querySelectorAll('.hero')];
    slide=(index+cards.length)%cards.length;
    cards.forEach((card,i)=>{
      const offset=(i-slide+4)%3-1;
      card.dataset.offset=offset;
      card.inert=offset!==0;
    });
    mission.querySelectorAll('.steps button').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===slide)));
  }
  let origin=null;
  mission.addEventListener('pointerdown',e=>{
    if(e.isPrimary && e.target.closest('.hero'))origin=[e.clientX,e.clientY];
  });
  mission.addEventListener('pointercancel',()=>origin=null);
  mission.addEventListener('pointerup',e=>{
    if(!origin || !e.isPrimary)return;
    const dx=e.clientX-origin[0], dy=e.clientY-origin[1];
    origin=null;
    if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.4)rotate(slide-Math.sign(dx));
  });
  mission.addEventListener('click',e=>{
    const dot=e.target.closest('[data-slide]');
    if(dot)rotate(Number(dot.dataset.slide));
  });
  mission.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    rotate(slide+(e.key==='ArrowRight'?1:-1));
    mission.querySelector('[data-offset="0"]').focus();
  });
  title.innerHTML='Bonjour Siana <span aria-hidden="true">✦</span>';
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
    else if(!etat.apports.length){ task='Définir mon budget';target='journal';art='bag'; }
    else if(preparation){
      task={'acheté':'Récupérer mon article','récupéré':'Photographier mon article','photographié':'Publier mon annonce'}[preparation.statut];
      target='journal';art=preparation.statut==='récupéré'?'camera':'bag';
    }
    else if(b.dorment.length){task='Revoir une annonce';target='journal';}
    else if(!achatsAutorises(faites)){task='Terminer mes démarches';target='plan';}
    else if(b.disponible<=0){task='Vérifier mes dépenses';target='journal';art='wallet';}
    const money=etat.apports.length?eur(Math.max(0,b.disponible)):'À définir';
    const actions=[[task,target,art,'Mission du jour'],['Explorer les pistes','chercher','shoe','Opportunités'],['Scanner un objet','annonce','camera','Vérification']];
    const actionId=task+target;
    if(mission.dataset.task!==actionId)slide=0;
    mission.dataset.task=actionId;
    mission.innerHTML='<div class="deck">'+actions.map(([label,route,photo,category],i)=>
      '<a class="hero '+photo+'" href="#'+route+'" '+(i===0&&!etat.apports.length?'data-budget':'')+'><span>'+category+'</span><strong>'+label+'</strong><i aria-hidden="true">→</i></a>').join('')+
      '</div><div class="steps">'+actions.map(([label],i)=>'<button data-slide="'+i+'" aria-label="'+label+'"></button>').join('')+'</div>'+
      '<div class="metrics"><a href="#journal"><span>Mon argent</span><b>'+money+'</b></a><a href="#journal"><span>Mon stock</span><b>'+b.nbEnStock+' article'+(b.nbEnStock===1?'':'s')+'</b></a></div>';
    mission.querySelector('.hero.camera:last-child').onclick=()=>scanner.open=true;
    rotate(slide);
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
