import {createClient} from 'npm:@supabase/supabase-js@2.49.4';
const cors={'Access-Control-Allow-Origin':'https://YOUR_SITE.example','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store'};
const out=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status,headers:cors});
Deno.serve(async req=>{
if(req.method==='OPTIONS')return new Response(null,{headers:cors});
if(req.method!=='POST')return out({error:'Método inválido'},405);
try{
const token=req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!token)return out({error:'Sem sessão'},401);
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
const {data:{user},error}=await db.auth.getUser(token);if(error||!user)return out({error:'Sessão inválida'},401);
const {data:member,error:me}=await db.from('escala_members').select('role').eq('user_id',user.id).maybeSingle();if(me||member?.role!=='admin')return out({error:'Acesso negado'},403);
const body=await req.json();const action=body.action;
const check=(r:any)=>{if(r.error)throw Error(r.error.message);return r.data};
if(action==='list'){
const members=check(await db.from('escala_members').select('user_id,role'));const people=check(await db.from('escala_colaboradores').select('id,user_id,nome,ativo'));const users=[];for(const m of members){const u=check(await db.auth.admin.getUserById(m.user_id)).user;const p=people.find((x:any)=>x.user_id===m.user_id);users.push({id:u.id,email:u.email,last_sign_in_at:u.last_sign_in_at,role:m.role,nome:p?.nome,ativo:p?.ativo??true,colaborador_id:p?.id})}return out({users,available:people.filter((p:any)=>!p.user_id)});
}
if(action==='audit')return out({audit:check(await db.from('escala_admin_auditoria').select('*').order('criado_em',{ascending:false}).limit(100))});
if(!['create','update','password','active','role'].includes(action))return out({error:'Operação inválida'},400);
let id=body.id;const role=body.role;const email=typeof body.email==='string'?body.email.trim().toLowerCase():'';
if(action==='create'){
if(!email||typeof body.password!=='string'||body.password.length<12||!['admin','tecnico'].includes(role))return out({error:'Informe e-mail, perfil e senha de pelo menos 12 caracteres'},400);
const name=String(body.nome??'').trim();if(!name)return out({error:'Informe o nome'},400);
const existing=check(await db.from('escala_colaboradores').select('*').eq('nome',name).maybeSingle());if(existing?.user_id)return out({error:'Colaborador já vinculado'},409);
const created=check(await db.auth.admin.createUser({email,password:body.password,email_confirm:true})).user;id=created.id;
try{check(await db.from('escala_members').insert({user_id:id,role}));if(existing)check(await db.from('escala_colaboradores').update({user_id:id,ativo:true}).eq('id',existing.id));else check(await db.from('escala_colaboradores').insert({user_id:id,nome:name,ativo:true}));}catch(e){await db.from('escala_members').delete().eq('user_id',id);await db.auth.admin.deleteUser(id);throw e}
}else{
if(typeof id!=='string')return out({error:'Usuário inválido'},400);
const target=check(await db.from('escala_members').select('role').eq('user_id',id).maybeSingle());if(!target)return out({error:'Usuário não cadastrado'},404);
if(id===user.id&&['active','role'].includes(action))return out({error:'Não altere seu próprio acesso'},400);
if(action==='active'){if(target.role==='admin')return out({error:'Administradores não podem ser desativados por esta operação'},400);if(typeof body.ativo!=='boolean')return out({error:'Status inválido'},400);check(await db.from('escala_colaboradores').update({ativo:body.ativo}).eq('user_id',id).select('id').single())}
if(action==='role'){if(!['admin','tecnico'].includes(role))return out({error:'Perfil inválido'},400);check(await db.from('escala_members').update({role}).eq('user_id',id));}
if(action==='password'){if(typeof body.password!=='string'||body.password.length<12)return out({error:'Mínimo de 12 caracteres'},400);check(await db.auth.admin.updateUserById(id,{password:body.password}));}
if(action==='update'){if(!email)return out({error:'Informe e-mail'},400);check(await db.auth.admin.updateUserById(id,{email,email_confirm:true}));}
}
check(await db.from('escala_admin_auditoria').insert({ator:user.id,alvo:id,acao:action}));
return out({ok:true});
}catch(e){console.error('Admin operation failed');return out({error:'Não foi possível concluir a operação. Confira os dados e consulte o cadastro antes de tentar novamente.'},400)}
});