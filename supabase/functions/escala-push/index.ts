import {createClient} from 'npm:@supabase/supabase-js@2.49.4';
import webpush from 'npm:web-push@3.6.7';
const allowed=(endpoint:string)=>{try{const u=new URL(endpoint);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&(['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','wns.windows.com'].includes(u.hostname)||u.hostname.endsWith('.notify.windows.com'))}catch{return false}};
Deno.serve(async req=>{
if(req.method!=='POST')return new Response('Method not allowed',{status:405});
const secret=Deno.env.get('PUSH_WORKER_SECRET');if(!secret||req.headers.get('Authorization')!=='Bearer '+secret)return new Response('Unauthorized',{status:401});
try{
webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT')!,Deno.env.get('VAPID_PUBLIC_KEY')!,Deno.env.get('VAPID_PRIVATE_KEY')!);
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
const check=(r:any)=>{if(r.error)throw Error('Database operation failed');return r.data};
const since=new Date(Date.now()-86400000).toISOString();
const notices=check(await db.from('escala_notificacoes').select('id,destinatario_id,publicar_em,expira_em').gte('publicar_em',since).lte('publicar_em',new Date().toISOString()).order('publicar_em').limit(100));
const members=check(await db.from('escala_members').select('user_id,role'));
const people=check(await db.from('escala_colaboradores').select('user_id,ativo'));
const subs=check(await db.from('escala_push_subscriptions').select('*').limit(500));
let sent=0,failed=0;
for(const n of notices)for(const s of subs){if((n.expira_em&&Date.parse(n.expira_em)<=Date.now())||s.criado_em>n.publicar_em||(n.destinatario_id&&n.destinatario_id!==s.user_id))continue;const member=members.find((m:any)=>m.user_id===s.user_id);if(!member||!['admin','tecnico'].includes(member.role)||(member.role!=='admin'&&people.some((p:any)=>p.user_id===s.user_id&&!p.ativo))||!allowed(s.endpoint))continue;
const claim=await db.from('escala_push_deliveries').insert({notificacao_id:n.id,subscription_id:s.id});if(claim.error?.code==='23505')continue;if(claim.error)throw Error('Claim failed');
try{await webpush.sendNotification({endpoint:s.endpoint,keys:{p256dh:s.p256dh,auth:s.auth}},JSON.stringify({type:'notice'}),{TTL:300,timeout:10000});check(await db.from('escala_push_deliveries').update({status:'sent'}).eq('notificacao_id',n.id).eq('subscription_id',s.id));sent++}catch(e:any){failed++;if([404,410].includes(e?.statusCode))check(await db.from('escala_push_subscriptions').delete().eq('id',s.id));else check(await db.from('escala_push_deliveries').update({status:'failed'}).eq('notificacao_id',n.id).eq('subscription_id',s.id))}
}
return Response.json({sent,failed});
}catch{return Response.json({error:'Push worker failed'},{status:500})}
});
