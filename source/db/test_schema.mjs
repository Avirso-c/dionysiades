// Teste le schéma dans un vrai Postgres embarqué (PGlite), avec un faux schéma "auth" comme chez Supabase.
import { PGlite } from '@electric-sql/pglite'; import { readFileSync } from 'node:fs'; import assert from 'node:assert/strict';
const db = new PGlite();
await db.exec(`create schema auth; create table auth.users(id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
  create role anon nologin; create role authenticated nologin; grant usage on schema auth to authenticated;`);
await db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('./006.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('./007.sql', import.meta.url), 'utf8'));
await db.exec('grant truncate,trigger,references on all tables in schema public to anon,authenticated;grant execute on all functions in schema public to anon,authenticated');
await db.exec(readFileSync(new URL('./008.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('./seed.sql', import.meta.url), 'utf8'));
// aucun droit ajouté ici : le test s'appuie sur les droits donnés par schema.sql, comme la vraie base
const A = '00000000-0000-0000-0000-00000000000a', O = '00000000-0000-0000-0000-00000000000b', X = '00000000-0000-0000-0000-00000000000c';
await db.exec(`insert into auth.users values ('${A}'),('${O}'),('${X}'); insert into public.membres(user_id,role) values ('${A}','admin'),('${O}','operatrice');`);
const en = async (uid, sql) => { await db.exec(`set role authenticated; set request.jwt.sub = '${uid}';`); try { return await db.query(sql); } finally { await db.exec(`reset role; reset request.jwt.sub;`); } };
const refuse = async (p, msg) => { let ok = false; try { await p; } catch { ok = true; } assert.ok(ok, msg); };
let n = 0; const t = async (nom, f) => { await f(); n++; console.log('ok', n, '-', nom); };
await t('données de départ chargées', async () => { assert.equal((await db.query('select count(*)::int c from reglages')).rows[0].c, 23); assert.equal((await db.query('select count(*)::int c from tendances')).rows[0].c, 7); });
await t('opératrice : lit les réglages et les tendances', async () => { assert.equal((await en(O, 'select * from reglages')).rows.length, 23); assert.equal((await en(O, 'select * from tendances')).rows.length, 7); });
await t('inconnu (connecté mais non membre) : ne voit rien', async () => { assert.equal((await en(X, 'select * from reglages')).rows.length, 0); assert.equal((await en(X, 'select * from articles')).rows.length, 0); });
await t('inconnu : ne peut rien écrire', async () => refuse(en(X, `insert into apports(montant,date) values (100,'2026-12-01')`), 'apport accepté'));
await t('opératrice : ajoute un apport et un achat', async () => { await en(O, `insert into apports(montant,date) values (100,'2026-12-01')`);
  await en(O, `insert into articles(nom,date_statut,achat_prix,achat_date,achat_origine) values ('Pull','2026-12-01',4,'2026-12-01','Brocante')`); assert.equal((await en(A, 'select * from articles')).rows.length, 1); });
await t('opératrice : ne peut pas modifier les réglages', async () => { const r = await en(O, `update reglages set valeur = 99 where cle = 'max_pct_du_stock_par_article'`); assert.equal(r.affectedRows, 0); });
await t('opératrice : ne peut pas écrire de tendance', async () => refuse(en(O, `insert into tendances(date,nom,score,raison,confiance,source) values ('2026-12-01','x',50,'r','forte','s')`), 'tendance acceptée'));
await t('opératrice : ne peut plus supprimer une saisie de plus de 10 minutes', async () => { await db.exec(`update articles set cree_le = now() - interval '11 minutes'; update apports set cree_le = now() - interval '11 minutes'`);
  assert.equal((await en(O, 'delete from articles')).affectedRows, 0); assert.equal((await en(O, 'delete from apports')).affectedRows, 0); });
await t('opératrice : supprime sa saisie récente (erreur de frappe)', async () => { await en(O, `insert into apports(montant,date) values (200,'2026-12-01')`); assert.equal((await en(O, 'delete from apports where montant = 200')).affectedRows, 1); });
await t('opératrice : ne supprime pas la saisie récente de quelqu\'un d\'autre', async () => { await en(A, `insert into depenses(type,montant,date) values ('autre',9,'2026-12-01')`); assert.equal((await en(O, 'delete from depenses')).affectedRows, 0); assert.equal((await en(A, 'delete from depenses')).affectedRows, 1); });
await t('opératrice : ne supprime pas un article déjà avancé, même récent', async () => { await en(O, `insert into articles(nom,statut,date_statut,achat_prix,achat_date,achat_origine) values ('BD','acheté','2026-12-01',3,'2026-12-01','Brocante')`);
  await en(O,"update articles set statut='récupéré' where nom='BD'");
  assert.equal((await en(O, `delete from articles where nom = 'BD'`)).affectedRows, 0); assert.equal((await en(A, `delete from articles where nom = 'BD'`)).affectedRows, 1); });
await t('opératrice : ne peut pas se nommer admin', async () => { const r = await en(O, `update membres set role = 'admin' where user_id = '${O}'`); assert.equal(r.affectedRows, 0); });
await t('admin : modifie un réglage', async () => { const r = await en(A, `update reglages set valeur = 12 where cle = 'max_pct_du_stock_par_article'`); assert.equal(r.affectedRows, 1); });
await t('étapes obligatoires',async()=>{
 await refuse(en(O,"update articles set statut='payé',vente_prix=12,vente_date='2026-12-01'"),'paiement direct');
 for(const st of ['récupéré','photographié','en ligne'])await en(O,`update articles set statut='${st}'`);
});
await t('vendu sans prix refusé', async () => refuse(en(O, `update articles set statut = 'vendu'`), 'vendu sans prix accepté'));
await t('vendu avec prix accepté', async () => { const r = await en(O, `update articles set statut = 'vendu', vente_prix = 12, vente_date = '2026-12-05', date_statut = '2026-12-05'`); assert.equal(r.affectedRows, 1); });
await t('montant négatif refusé', async () => refuse(en(O, `insert into apports(montant,date) values (-5,'2026-12-01')`), 'négatif accepté'));
await t('achat sans origine refusé', async () => refuse(en(O, `insert into articles(nom,date_statut,achat_prix,achat_date,achat_origine) values ('Pull','2026-12-01',4,'2026-12-01',' ')`), 'origine vide acceptée'));
await t('deux relevés du même article le même jour refusés', async () => { await en(O, `insert into releves(date,nom,offre,interet,prix) values ('2026-12-01','BD','peu','beaucoup',5)`); await refuse(en(O, `insert into releves(date,nom,offre,interet,prix) values ('2026-12-01','BD','peu','peu',6)`), 'doublon accepté'); });
await t('réglage vérifié sans source refusé', async () => refuse(en(A, `insert into reglages(domaine,cle,valeur) values ('x','y',1)`), 'sans source accepté'));
await db.exec(`insert into public.invitations(email, role) values ('invitee@exemple.fr','operatrice')`);
const I = '00000000-0000-0000-0000-00000000000d', J = '00000000-0000-0000-0000-00000000000e';
await t('adresse invitée : reçoit son rôle à l\'inscription, même écrite en majuscules', async () => { await db.exec(`insert into auth.users(id,email) values ('${I}','Invitee@Exemple.fr')`); assert.equal((await db.query(`select role from membres where user_id='${I}'`)).rows[0].role, 'operatrice'); });
await t('adresse non invitée : inscrite mais sans aucun rôle', async () => { await db.exec(`insert into auth.users(id,email) values ('${J}','intrus@exemple.fr')`); assert.equal((await db.query(`select * from membres where user_id='${J}'`)).rows.length, 0); assert.equal((await en(J, 'select * from articles')).rows.length, 0); });
await t('opératrice : ne voit pas et ne peut pas créer d\'invitation', async () => { assert.equal((await en(O, 'select * from invitations')).rows.length, 0); await refuse(en(O, `insert into invitations(email,role) values ('ami@exemple.fr','admin')`), 'invitation acceptée'); });

await t('visiteur non connecté : aucun accès aux tables', async () => { await db.exec('set role anon'); let refus = false; try { await db.query('select * from reglages'); } catch { refus = true; } finally { await db.exec('reset role'); } assert.ok(refus); });
await t('écritures immuables',async()=>{
 for(const sql of ['update apports set montant=1','update depenses set montant=1','update articles set achat_prix=1'])await refuse(en(O,sql),'écriture modifiable');
});
await t('concurrence et suppression payée',async()=>{
 for(const st of ['expédié','livré'])await en(O,`update articles set statut='${st}'`);
 const v=(await en(O,'select revision from articles')).rows[0].revision;
 const sql="update articles set statut='payé' where revision="+v;
 assert.equal((await en(O,sql)).affectedRows,1);assert.equal((await en(O,sql)).affectedRows,0);
 assert.equal((await en(A,'delete from articles')).affectedRows,0);
 await refuse(en(O,'update articles set vente_prix=7'),'débit sans trace');
});
await t('remboursement puis retour contrôlés',async()=>{
 const debit=(d,p,s,type,date='2026-12-10',paiement='date_statut')=>en(O,`update articles set corrections=corrections||jsonb_build_object('type','${type}','date','${date}','paiement',${paiement},'vente',jsonb_build_object('prix',vente_prix,'date',vente_date),'debit',${d}),vente_prix=${p},statut='${s}'${p===null?',vente_date=null':''}`);
 await refuse(debit("'3'",9,'payé','remboursement'),'débit textuel');
 await refuse(debit(3,9,'payé','remboursement','2026-12-10','null'),'date de crédit absente');
 await refuse(debit(2,9,'payé','remboursement'),'débit erroné');
 assert.equal((await debit(3,9,'payé','remboursement')).affectedRows,1);
 await refuse(debit(1,8,'payé','remboursement','2026-12-09'),'date rétroactive');
 assert.equal((await debit(9,null,'récupéré','retour')).affectedRows,1);
 await refuse(en(O,"update articles set corrections='[]'"),'historique supprimé');
});
await t('deux achats cumulés hors budget, lot annulé',async()=>{
 const achat="('Test','2026-12-10',30,'2026-12-10','Test')";
 await refuse(en(O,"insert into articles(nom,date_statut,achat_prix,achat_date,achat_origine) values "+achat+","+achat),'dépassement');
 assert.equal((await en(O,"select * from articles where nom='Test'")).rows.length,0);
 assert.equal((await en(O,"insert into articles(nom,date_statut,achat_prix,achat_date,achat_origine) values "+achat)).affectedRows,1);
});
await t('version de schéma visible par un membre',async()=>{
 assert.equal((await en(O,'select public.nacre_version() as v')).rows[0].v,8);
});
await t('aucun droit structurel résiduel pour les clients des onze tables',async()=>{
 const q=await db.query("select count(*)::int as n from information_schema.table_privileges where table_schema='public' and grantee in ('anon','authenticated') and (grantee='anon' or privilege_type in ('TRUNCATE','TRIGGER','REFERENCES'))");
 assert.equal(q.rows[0].n,0);
});
await t('fonctions privilégiées hors du schéma API et déclencheur privé',async()=>{
 const r=await db.query("select count(*)::int as n from pg_proc where pronamespace='public'::regnamespace and prosecdef");
 assert.equal(r.rows[0].n,0);
 for(const role of ['anon','authenticated']){
  const q=await db.query(`select has_function_privilege('${role}','nacre_prive.accueillir_membre()','EXECUTE') as allowed`);
  assert.equal(q.rows[0].allowed,false);
 }
});
await t('aucune superposition de règles permissives de lecture',async()=>{
 const r=await db.query("select tablename from pg_policies where schemaname='public' and permissive='PERMISSIVE' and cmd in ('ALL','SELECT') group by tablename having count(*)>1");
 assert.equal(r.rows.length,0);
});
await t('visite attribuée au membre connecté uniquement',async()=>{
 await refuse(en(O,`insert into visites(lieu_id,lieu_nom,genre,date,cree_par) values('test','Test','autre',current_date,'${A}')`),'auteur différent');
 assert.equal((await en(O,"insert into visites(lieu_id,lieu_nom,genre,date) values('test','Test','autre',current_date)")).affectedRows,1);
});
console.log(n+' tests réussis sur '+n);
await db.close();
