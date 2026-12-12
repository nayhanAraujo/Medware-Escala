(()=>{
const area=document.getElementById('adminArea'),adminStatus=document.getElementById('status');let uid,searchTerm='',filterTerm='todos';
document.body.classList.toggle('dark',localStorage.getItem('medware-theme')==='dark');
function el(tag,text,parent){const e=document.createElement(tag);e.textContent=text;parent.append(e);return e}
function btn(p,t,fn){const b=el('button',t,p);b.onclick=async()=>{b.disabled=true;adminStatus.textContent='';try{await fn()}catch(e){adminStatus.textContent=e.message}finally{b.disabled=false}};return b}
function field(p,t,type='text'){const l=el('label',t+' ',p),i=el('input','',l);i.type=type;if(type==='password')i.autocomplete='new-password';return i}
function profile(p,v='tecnico'){const s=el('select','',p);for(const [k,t] of [['tecnico','Técnico'],['admin','Administrador']]){const o=el('option',t,s);o.value=k}s.value=v;return s}
async function call(body){const {data,error}=await db.functions.invoke('escala-admin',{body});if(error){let detail='';try{const j=await error.context?.json();detail=j?.error||j?.message||''}catch{}throw Error(detail||error.message)}if(data?.error)throw Error(data.error);return data}
async function change(body){await call(body);await draw();adminStatus.textContent='Operação concluída.'}

function modal(title,build,submitLabel='Confirmar'){
const d=el('dialog','',document.body);d.className='admin-modal';el('h2',title,d);
const form=el('form','',d);form.noValidate=true;const feedback=el('p','',form);feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');feedback.className='admin-feedback';
const inner=el('div','',form),actions=el('div','',form);actions.className='modal-buttons';
const cancel=el('button','Cancelar',actions);cancel.type='button';const submit=el('button',submitLabel,actions);submit.type='submit';let pending=false;
const commit=build(inner);cancel.onclick=()=>{if(!pending)d.close()};d.addEventListener('cancel',e=>{if(pending)e.preventDefault()});
form.onsubmit=async e=>{e.preventDefault();if(pending)return;let body;try{body=commit()}catch(err){feedback.textContent=err.message||'Confira os campos.';feedback.scrollIntoView({block:'nearest'});return}
pending=true;submit.disabled=true;cancel.disabled=true;submit.textContent='Processando…';feedback.textContent='Enviando ao servidor. Não feche esta tela.';feedback.scrollIntoView({block:'nearest'});
try{await call(body)}catch(err){feedback.textContent=err.message||'Falha de comunicação. Confira o cadastro antes de tentar novamente.';feedback.scrollIntoView({block:'nearest'});return}finally{pending=false;submit.disabled=false;cancel.disabled=false;submit.textContent=submitLabel}
d.close();adminStatus.textContent='Operação concluída.';try{await draw()}catch(err){adminStatus.textContent='Operação concluída, mas não foi possível atualizar a lista. Recarregue a página antes de tentar novamente.'}
};d.addEventListener('close',()=>d.remove(),{once:true});try{d.showModal()}catch(err){d.remove();throw Error('Não foi possível abrir o formulário. Atualize a página ou use um navegador compatível.')}}
async function draw(){const data=await call({action:'list'});area.replaceChildren();
const head=el('div','',area);head.className='admin-head';
el('h2',data.users.length+' usuários',head);
const top=el('div','',head);top.className='admin-actions';
const createBtn=btn(top,'Criar usuário',()=>modal('Novo usuário',p=>{const n=field(p,'Nome'),e=field(p,'E-mail','email'),w=field(p,'Senha (12+ caracteres)','password'),r=profile(p);n.required=true;e.required=true;w.required=true;w.minLength=12;return()=>{if(!n.value.trim()){n.focus();throw Error('Informe o nome.')}if(!e.value.trim()||!e.validity.valid){e.focus();throw Error('Informe um e-mail válido.')}if(w.value.length<12){w.focus();throw Error('A senha deve ter pelo menos 12 caracteres.')}return {action:'create',nome:n.value.trim(),email:e.value.trim(),password:w.value,role:r.value}}},'Cadastrar'));
createBtn.className='primary-action';
btn(top,'Auditoria',async()=>{const a=await call({action:'audit'});const d=el('dialog','',document.body);d.className='admin-modal';el('h2','Auditoria',d);const list=el('div','',d);list.className='audit-list';if(!a.audit.length)el('p','Nenhuma ação registrada.',list);for(const x of a.audit){const item=el('article','',list);el('strong',x.acao,item);el('small',new Date(x.criado_em).toLocaleString('pt-BR')+' · '+(data.users.find(u=>u.id===x.alvo)?.nome||x.alvo||''),item)}const close=el('button','Fechar',d);close.className='audit-close';close.onclick=()=>d.close();d.addEventListener('close',()=>d.remove());d.showModal()});
const cards=el('div','',area);cards.className='cards admin-stats';
for(const [label,n] of [['Total',data.users.length],['Ativos',data.users.filter(u=>u.ativo).length],['Administradores',data.users.filter(u=>u.role==='admin').length],['Inativos',data.users.filter(u=>!u.ativo).length]]){const c=el('div','',cards);c.className='card';el('strong',n,c);el('span',label,c)}
const toolbar=el('div','',area);toolbar.className='admin-toolbar';
const search=field(toolbar,'Pesquisar usuário','search');search.value=searchTerm;search.placeholder='Nome ou e-mail';
const chips=el('div','',toolbar);chips.className='filter-chips';
const list=el('div','',area);list.className='user-grid';
const filters=[['todos','Todos'],['ativos','Ativos'],['inativos','Inativos'],['admin','Administradores'],['tecnico','Técnicos']];
function matches(u){if(filterTerm==='ativos')return u.ativo;if(filterTerm==='inativos')return !u.ativo;if(filterTerm==='admin')return u.role==='admin';if(filterTerm==='tecnico')return u.role!=='admin';return true}
function initials(name){return (name||'?').trim().split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase()}
function show(){list.replaceChildren();const filtered=data.users.filter(u=>matches(u)&&((u.nome||'')+' '+u.email).toLowerCase().includes(search.value.toLowerCase()));if(!filtered.length)el('p','Nenhum usuário encontrado.',list);for(const u of filtered){const a=el('section','',list);a.className='user-card'+(u.ativo?'':' inactive');
const cardHead=el('div','',a);cardHead.className='user-card-head';
const avatar=el('span',initials(u.nome||u.email),cardHead);avatar.className='user-avatar';avatar.setAttribute('aria-hidden','true');
const titleBox=el('div','',cardHead);el('h2',u.nome||'Sem vínculo',titleBox);
const badges=el('div','',titleBox);badges.className='user-badges';
const roleBadge=el('span',u.role==='admin'?'Administrador':'Técnico',badges);roleBadge.className='badge '+(u.role==='admin'?'badge-admin':'badge-tech');
const statusBadge=el('span',u.ativo?'Ativo':'Inativo',badges);statusBadge.className='badge '+(u.ativo?'badge-active':'badge-inactive');
if(u.id===uid){const you=el('span','Você',badges);you.className='badge badge-you'}
el('p',u.email,a).className='user-email';
el('p','Último acesso: '+(u.last_sign_in_at?new Date(u.last_sign_in_at).toLocaleString('pt-BR'):'Nunca'),a).className='user-meta';
const actions=el('details','',a);el('summary','Gerenciar usuário',actions);
const grid=el('div','',actions);grid.className='user-actions';
btn(grid,'Alterar e-mail',()=>modal('Alterar e-mail',p=>{const e=field(p,'E-mail','email');e.value=u.email;return()=>{if(!e.value||!e.validity.valid)throw Error('E-mail inválido');return{action:'update',id:u.id,email:e.value}}}));
btn(grid,'Redefinir senha',()=>modal('Redefinir senha',p=>{const w=field(p,'Nova senha','password');return()=>{if(w.value.length<12)throw Error('Mínimo de 12 caracteres');return{action:'password',id:u.id,password:w.value}}}));
if(u.id!==uid){btn(grid,'Alterar perfil',()=>modal('Alterar perfil',p=>{const r=profile(p,u.role);return()=>({action:'role',id:u.id,role:r.value})}));if(u.role!=='admin'){const toggle=btn(grid,u.ativo?'Desativar':'Ativar',()=>modal('Alterar acesso',p=>{el('p',(u.ativo?'Desativar ':'Ativar ')+(u.nome||u.email)+'?',p);return()=>({action:'active',id:u.id,ativo:!u.ativo})}));if(u.ativo)toggle.className='danger-action'}}}}
for(const [value,label] of filters){const chip=el('button',label,chips);chip.type='button';chip.setAttribute('aria-pressed',String(filterTerm===value));chip.onclick=()=>{filterTerm=value;for(const c of chips.children)c.setAttribute('aria-pressed',String(c===chip));show()}}
search.oninput=()=>{searchTerm=search.value;show()};show()}
(async()=>{try{adminStatus.textContent='Verificando sessão...';if(typeof db==='undefined')throw Error('Biblioteca ou configuração do Supabase não carregada.');const s=await db.auth.getSession();uid=s.data.session?.user?.id;if(!uid)throw Error('Entre pela página principal.');adminStatus.textContent='Verificando permissão...';const r=await db.rpc('escala_role');if(r.error||r.data!=='admin')throw Error('Acesso restrito a administradores.');adminStatus.textContent='Consultando usuários...';await draw();area.hidden=false;adminStatus.textContent=''}catch(e){adminStatus.textContent=e.message}})();

})();