"""Contrôle d'une base jetable, aucune configuration de la boutique n'est lue."""
from pathlib import Path
import subprocess as sp, secrets, time, urllib.request as web, urllib.error, json, concurrent.futures,os
name='nacre-'+secrets.token_hex(4)
db=name+'-db'
password=secrets.token_hex(18)
jwt=secrets.token_hex(40)
def docker(*args,data=None):
 return sp.check_output(['docker',*args],input=data).decode().strip()
def start(image,service,env,port=None):
 opts=['run','--rm','-d','--name',service,'--network',name]
 if port:opts+=['-p',f'127.0.0.1::{port}']
 for k,v in env.items():opts+=['-e',k+'='+v]
 try:docker(*opts,image)
 except sp.CalledProcessError:raise RuntimeError('Démarrage impossible '+image) from None
 if port:return 'http://'+docker('port',service,str(port)).splitlines()[0]
def sql(cmd,base='postgres'):
 return docker('exec','-i',db,'psql','-XAtq','-U','postgres','-v','ON_ERROR_STOP=1','-d',base,data=cmd.encode())
def wait(url):
 for i in range(80):
  try:
   with web.urlopen(url,timeout=2) as r:
    if r.status==200:return
  except OSError:time.sleep(.25)
 raise RuntimeError('Service local indisponible '+url)
def call(url,body=None,token=None,method=None):
 headers={'Content-Type':'application/json','Prefer':'return=representation'}
 if token:headers['Authorization']='Bearer '+token
 req=web.Request(url,headers=headers,data=None if body is None else json.dumps(body).encode(),method=method)
 try:
  with web.urlopen(req,timeout=10) as r:return r.status,json.loads(r.read() or 'null')
 except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or 'null')
def run():
 start('postgres:17-alpine',db,{'POSTGRES_PASSWORD':password})
 for i in range(100):
  if not sp.run(['docker','exec',db,'pg_isready','-h','127.0.0.1','-U','postgres'],stdout=sp.DEVNULL,stderr=sp.DEVNULL).returncode:break
  time.sleep(.25)
 sql(f"""create role anon nologin; create role authenticated nologin;
 create role api login password '{password}' noinherit;
 grant anon,authenticated to api;
 create role auth_admin login password '{password}'; create schema auth authorization auth_admin; alter role auth_admin set search_path=auth,public; grant usage on schema auth to authenticated;
""")
 uri=f'postgres://postgres:{password}@{db}:5432/postgres?sslmode=disable'
 auth=start('supabase/gotrue:v2.170.0',name+'-auth',dict(GOTRUE_DB_DRIVER='postgres',GOTRUE_DB_DATABASE_URL=uri.replace('://postgres:','://auth_admin:'),GOTRUE_DB_NAMESPACE='auth',GOTRUE_API_HOST='0.0.0.0',GOTRUE_API_PORT='9999',API_EXTERNAL_URL='http://localhost:9999',GOTRUE_SITE_URL='http://localhost',GOTRUE_JWT_SECRET=jwt,GOTRUE_JWT_AUD='authenticated',GOTRUE_JWT_DEFAULT_GROUP_NAME='authenticated',GOTRUE_MAILER_AUTOCONFIRM='true',GOTRUE_RATE_LIMIT_EMAIL_SENT='100'),9999)
 wait(auth+'/health')
 sql(""" create or replace function auth.uid() returns uuid language sql stable as $$
 select (nullif(current_setting('request.jwt.claims',true),'')::json->>'sub')::uuid $$;""")
 for f in ['schema','seed']:sql(Path('db/'+f+'.sql').read_text())
 from compatibilite import verifier
 verifier(sql)
 sql("grant truncate,references,trigger on all tables in schema public to anon,authenticated;grant execute on all functions in schema public to anon,authenticated")
 sql("insert into invitations(email,role) values('op@example.org','operatrice'),('admin@example.org','admin');insert into apports(montant,date) values(100,current_date);")
 backup=sp.check_output(['docker','exec',db,'pg_dump','-U','postgres','-Fc','postgres'])
 sql('create database copie')
 docker('exec','-i',db,'pg_restore','-U','postgres','--exit-on-error','-d','copie',data=backup)
 assert sql('select sum(montant) from apports','copie')=='100.00'
 for f in ['006','007','008']:sql(Path('db/'+f+'.sql').read_text(),'copie')
 assert sql("select count(*) from information_schema.columns where table_name='articles' and column_name in ('corrections','revision')",'copie')=='2'
 assert sql("select count(*) from information_schema.columns where table_name='articles' and column_name='revision'")=='0'
 assert sql("select public.nacre_version()",'copie')=='8'
 assert sql(Path('db/verification.sql').read_text(),'copie')=='t|t|t|t|t'
 assert sql("select count(*) from pg_proc where pronamespace='public'::regnamespace and prosecdef",'copie')=='0'
 assert sql("select count(*) from information_schema.table_privileges where table_schema='public' and grantee in ('anon','authenticated') and privilege_type in ('TRUNCATE','TRIGGER','REFERENCES')",'copie')=='0'
 print('OK sauvegarde, restauration et migrations 006/007/008 sur copie synthétique',flush=True)
 for f in ['006','007','008']:sql(Path('db/'+f+'.sql').read_text())
 rest=start('postgrest/postgrest:v12.2.12',name+'-rest',dict(PGRST_DB_URI=uri.replace('://postgres:','://api:'),PGRST_DB_ANON_ROLE='anon',PGRST_JWT_SECRET=jwt,PGRST_DB_MAX_ROWS='3'),3000)
 wait(rest+'/')
 tokens=[]
 for account in ['op','admin','tiers']:
  user=dict(email=account+'@example.org',password=password)
  code,data=call(auth+'/signup',user)
  assert code==200,(code,data.get('msg'))
  code,data=call(auth+'/token?grant_type=password',user)
  assert code==200
  tokens.append(data['access_token'])
 op,admin,tiers=tokens
 assert call(rest+'/apports',token=tiers)==(200,[])
 assert call(rest+'/apports')[0] in (401,403)
 assert call(rest+'/invitations',token=op)==(200,[])
 assert len(call(rest+'/invitations',token=admin)[1])==2
 print('OK Supabase Auth local, trois connexions et droits RLS, visiteur sans accès',flush=True)
 day='2026-12-01'
 def achat(t):
  return call(rest+'/articles',dict(nom='Test',achat_prix=30,achat_date=day,date_statut=day,achat_origine='Essai'),t)
 with concurrent.futures.ThreadPoolExecutor(2) as pool:res=list(pool.map(achat,[op,admin]))
 assert sorted(x[0] for x in res)==[201,400],res
 assert 'Budget' in next(x[1]['message'] for x in res if x[0]==400)
 print('OK deux achats concurrents, un seul admis',flush=True)
 article=next(x[1][0] for x in res if x[0]==201)
 path=rest+'/articles?id=eq.'+str(article['id'])
 def modify(t,revision,fields):return call(path+'&revision=eq.'+str(revision),fields,t,'PATCH')
 with concurrent.futures.ThreadPoolExecutor(2) as pool:res=list(pool.map(lambda t:modify(t,0,dict(statut='récupéré')),[op,admin]))
 assert sorted(len(x[1]) for x in res)==[0,1],res
 print('OK conflit de révision, une seule transition',flush=True)
 for i,st in enumerate(['photographié','en ligne','vendu','expédié','livré','payé'],1):
  x=dict(statut=st)
  if st=='vendu':x.update(vente_date=day,vente_prix=45)
  status,rows=modify(op,i,x);assert status==200 and len(rows)==1,(status,rows)
 corrections=[]
 for i,(before,amt) in enumerate([(45,10),(35,15),(20,20),(0,0)],7):
  corrections.append(dict(date=day,paiement=day,type='remboursement' if amt else 'retour',debit=amt,vente=dict(date=day,prix=before)))
  x=dict(corrections=corrections,vente_prix=before-amt)
  if not amt:x.update(vente_date=None,vente_prix=None,statut='récupéré')
  status,rows=modify(op,i,x);assert status==200 and len(rows)==1,(status,rows)
  row=call(path,token=admin)[1][0]
  assert row['corrections']==corrections and row['vente_prix']==x['vente_prix']
 print('OK débits successifs, remboursement total, retour différé et relecture depuis le second compte',flush=True)
 if __name__=='__main__' and os.path.exists('audits/cloud_ui.py'):
  from cloud_ui import browser
  browser(auth,rest,password)
if __name__=='__main__':
 docker('network','create',name)
 try:run()
 finally:
  for suffix in ['-rest','-auth','-db']:
   sp.run(['docker','rm','-f',name+suffix],stdout=sp.DEVNULL,stderr=sp.DEVNULL)
  docker('network','rm',name)
