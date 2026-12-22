const $=id=>document.getElementById(id);let role='',tab=1,rows=[],busy=false,account='',uid='',people=[],redrawCalendar=()=>{};
const msg=t=>$('msg').textContent=t;
const options=[['17:00','18:00','09:00-18:00'],['16:30','18:00'],['16:00','18:00','18:00*']];
const hours={'09:00-18:00':8,'17:00':8,'16:30':7.5,'16:00':7,'18:00':9,'18:00*':8};
const titles=['Escala 1 · 42h','Escala 2 · 42h','Escala 3 · 2027 / 40h','Escala fim de ano'];
const dayNames=['Segunda','Terça','Quarta','Quinta','Sexta'];
const yearEnd={titulo:'Escala de folgas — Natal e Ano-Novo',natal:{label:'Semana do Natal',inicio:'2026-12-21',fim:'2026-12-25'},anoNovo:{label:'Semana do Ano-Novo',inicio:'2026-12-28',fim:'2027-01-01'}};
const yearEndTitle='Folga de fim de ano';
let yearEndEvents=[],yearEndLoaded=false,calendarWindow=[];
const isYearEnd=e=>e.tipo==='folga'&&e.titulo===yearEndTitle;
function participants(){const names=new Set(rows.filter(r=>[1,2,3].includes(r.escala)).map(r=>r.tecnico));return people.filter(p=>p.ativo&&names.has(p.nome))}
function plannedOff(p,period){return yearEndEvents.some(e=>e.colaborador_id===p.id&&isYearEnd(e)&&e.inicio<=period.fim&&e.fim>=period.inicio)}
async function loadYearEnd(){yearEndLoaded=false;yearEndEvents=[];const q=await db.from('escala_calendario').select('*').eq('tipo','folga').eq('titulo',yearEndTitle).lte('inicio',yearEnd.anoNovo.fim).gte('fim',yearEnd.natal.inicio);if(q.error)return false;yearEndEvents=q.data||[];yearEndLoaded=true;return true}
function el(tag,text,parent){const e=document.createElement(tag);e.textContent=text;parent.append(e);return e}
function inRange(date,inicio,fim){return date>=inicio&&date<=fim}
function weekdayIndex(date){const wd=new Date(date+'T12:00:00').getDay();return wd>=1&&wd<=5?wd-1:null}
function formatDateBR(date){const [y,m,d]=date.split('-');return d+'/'+m+'/'+y}
function entrada(v){return String(v).includes('-')?String(v).split('-')[0]:'08:00'}
function saida(v){return String(v).includes('-')?String(v).split('-')[1]:String(v).replace('*','')}
function rotulo(v){return entrada(v)+' – '+saida(v)}
function hourClass(v){return saida(v)==='18:00'?(String(v).endsWith('*')?'extended':'late'):'early'}
function yearEndPeriod(date){
  if(inRange(date,yearEnd.natal.inicio,yearEnd.natal.fim))return 'natal';
  if(inRange(date,yearEnd.anoNovo.inicio,yearEnd.anoNovo.fim))return 'anoNovo';
  return null;
}
function absenceFor(nome,events){const person=people.find(p=>p.nome===nome);return events.find(e=>e.tipo==='feriado'&&!e.colaborador_id)||events.find(e=>e.colaborador_id===person?.id&&['folga','ferias','ausencia','feriado'].includes(e.tipo));}
function yearEndGroups(){const team=participants();return [{title:yearEnd.natal.label,items:team.filter(p=>plannedOff(p,yearEnd.natal)).map(p=>p.nome)},{title:yearEnd.anoNovo.label,items:team.filter(p=>plannedOff(p,yearEnd.anoNovo)).map(p=>p.nome)},{title:'Sem folga de fim de ano registrada',items:team.filter(p=>!plannedOff(p,yearEnd.natal)&&!plannedOff(p,yearEnd.anoNovo)).map(p=>p.nome)}]}
function renderYearEnd(){
 const tableRoot=$('table'),cards=$('scheduleCards');tableRoot.replaceChildren();cards.replaceChildren();
 if(!yearEndLoaded){for(const root of [tableRoot,cards])el('p','Não foi possível consultar as folgas. Atualize a página.',root);return}
 if(!yearEndEvents.length){for(const root of [tableRoot,cards])el('p','Nenhuma folga de fim de ano cadastrada.',root);return}
 el('p','Folgas cadastradas no calendário. Feriados e outros eventos podem alterar o expediente diário.',tableRoot);
 const table=el('table','',tableRoot),head=el('tr','',table);el('th','Grupo',head);el('th','Técnicos',head);
 for(const [i,g] of yearEndGroups().entries()){const tr=el('tr','',table);el('th',g.title,tr);el('td',g.items.join(', ')||'Nenhum',tr);const card=el('article','',cards);card.className='schedule-card';const h=el('h3',g.title,card);const list=el('ul','',card);for(const name of g.items)el('li',name,list);if(!g.items.length)el('p','Nenhum',card)}
}
function renderDayRoster(target,date,events){
 const box=el('div','',target);box.className='day-roster';const period=yearEndPeriod(date),idx=weekdayIndex(date);
 el('h3','Expediente · '+formatDateBR(date),box);if(idx===null){el('p','Sem expediente semanal (fim de semana).',box);return}
 if(tab===4&&!period){el('p','Fora do período de fim de ano. Selecione uma escala semanal.',box);return}
 const selected=tab===4?1:tab,rr=rows.filter(r=>r.escala===selected);if(!rr.length){el('p','Nenhum técnico nesta escala.',box);return}
 el('p',titles[selected-1]+(period?' · eventos do calendário têm prioridade sobre o horário semanal.':''),box);
 const list=el('ul','',box);
 for(const r of rr){const li=el('li','',list);li.className='day-roster-item';el('span',r.tecnico,li);const abs=absenceFor(r.tecnico,events);if(abs){const badge=el('span',abs.tipo==='feriado'?'Feriado':abs.tipo==='folga'?'Folga':abs.tipo==='ferias'?'Férias':'Ausência',li);badge.className='roster-off'}else{const v=r.dias[idx];const badge=el('span',typeof v==='string'?rotulo(v)+(v.endsWith('*')?' · almoço 2h':''):'Horário não informado',li);badge.className=hourClass(v)}}
}
function render(){
  $('heading').textContent=titles[tab-1];
  $('tabs').replaceChildren();
  titles.forEach((t,i)=>{let b=el('button',t,$('tabs'));b.setAttribute('aria-selected',i+1===tab);b.onclick=()=>{if(busy)return;tab=i+1;render()}});
  $('table').replaceChildren();
  $('scheduleCards').replaceChildren();

  if(tab===4){
    renderYearEnd();$('validation').textContent='Folgas consultadas no calendário protegido; horários semanais permanecem nas Escalas 1 a 3.';
    $('save').hidden=true;$('history').hidden=role!=='admin';
    const dash=$('dashboardContent');dash.replaceChildren();const cards=el('div','',dash);cards.className='cards';
    if(yearEndLoaded&&yearEndEvents.length){for(const g of yearEndGroups()){const c=el('div','',cards);c.className='card';el('strong',String(g.items.length),c);el('span',g.title,c)}}else el('p',yearEndLoaded?'Sem folgas cadastradas.':'Consulta indisponível.',dash);
    const personal=$('personal');personal.replaceChildren();const mine=participants().find(p=>p.user_id===uid);personal.hidden=!mine||!yearEndLoaded||!yearEndEvents.length;
    if(!personal.hidden){el('h2','Minha escala de fim de ano',personal);const list=el('ul','',personal);for(const p of [yearEnd.natal,yearEnd.anoNovo])el('li',p.label+': '+(plannedOff(mine,p)?'Folga registrada':'Sem folga registrada'),list)}
    applyScheduleView();redrawCalendar();return;
  }

  if(role==='admin'){$('save').hidden=false;$('history').hidden=false}
  let table=el('table','',$('table')),head=el('tr','',table);
  ['Técnico','Seg','Ter','Qua','Qui','Sex','Total'].forEach(t=>el('th',t,head));
  let rr=rows.filter(r=>r.escala===tab);
  rr.forEach(r=>{
    let tr=el('tr','',table);el('th',r.tecnico,tr);
    r.dias.forEach((v,i)=>{
      let td=el('td','',tr);
      if(role==='admin'){
        let sel=el('select','',td);options[tab-1].forEach(o=>{let op=el('option',o.includes('-')?rotulo(o):o,sel);op.value=o});sel.value=v;sel.onchange=()=>{r.dias[i]=sel.value;render()}
      }else{
        let span=el('span',String(v).includes('-')?rotulo(v):v,td);span.className=hourClass(v);
      }
    });
    el('td',r.dias.reduce((a,v)=>a+hours[v],0)+'h',tr);
  });
  for(let [label,fn] of [['Saem antes',v=>saida(v)!=='18:00'],['Até 18h',v=>saida(v)==='18:00'],...(tab===3?[['Almoço 2h',v=>v==='18:00*']]:[])]){
    let tr=el('tr','',table);el('th',label,tr);for(let i=0;i<5;i++)el('td',String(rr.filter(r=>fn(r.dias[i])).length),tr);el('td','—',tr);
  }
  let issues=[];
  for(let r of rr){
    if(r.dias.reduce((a,v)=>a+hours[v],0)!==(tab===3?40:42))issues.push(r.tecnico+': carga incorreta');
    if(tab===3&&r.dias.filter(v=>v==='18:00*').length!==1)issues.push(r.tecnico+': almoço estendido incorreto');
  }
  if(tab>1){
    for(let i=0;i<5;i++){
      if(rr.filter(r=>saida(r.dias[i])==='18:00').length<4)issues.push('Cobertura insuficiente no dia '+(i+1));
      if(tab===3&&rr.filter(r=>r.dias[i]==='18:00*').length>2)issues.push('Almoço estendido: dia '+(i+1));
    }
  }
  $('validation').textContent=(tab===3?'Simulação 2027: entrada 08h; * almoço de 2h. Sujeita ao RH. ':'')+(issues.length?issues.join(' | '):'Validação local: sem conflitos.');
  $('save').disabled=busy||issues.length>0;
  renderDashboard(rr,issues);
  renderScheduleCards(rr);
  applyScheduleView();
  redrawCalendar();
}

async function load(){
  let {data:r,error}=await db.rpc('escala_role');
  if(error||!['admin','tecnico'].includes(r)){$('login').hidden=false;msg('Conta sem autorização. Solicite acesso ao administrador.');await db.auth.signOut();return}
  role=r;
  const session=await db.auth.getSession();
  account=session.data.session?.user?.email||'';
  uid=session.data.session?.user?.id;
  const p=await db.from('escala_colaboradores').select('*');
  if(p.error){msg(p.error.message);return}
  people=p.data;
  let result=await db.from('escala_rows').select('*').order('id');
  if(result.error){msg(result.error.message);return}
  rows=result.data;
  await loadYearEnd();
  const winStart=new Date();winStart.setHours(12,0,0,0);winStart.setDate(winStart.getDate()-((winStart.getDay()+6)%7));
  const winEnd=new Date(winStart);winEnd.setDate(winStart.getDate()+62);
  const cw=await db.from('escala_calendario').select('*').lte('inicio',winEnd.toISOString().slice(0,10)).gte('fim',winStart.toISOString().slice(0,10));
  calendarWindow=cw.error?[]:(cw.data||[]);
  $('login').hidden=true;$('app').hidden=false;$('headerBell').hidden=false;
  $('role').textContent=role==='admin'?'Administrador':'Técnico';
  $('save').hidden=$('history').hidden=role!=='admin';
  $('adminLink').hidden=role!=='admin';
  wireDrawer($('dashboard'),true);
  wireDrawer($('scale'),true);
  render();msg('');await modules();
}

$('form').onsubmit=async e=>{
  e.preventDefault();
  let r=await db.auth.signInWithPassword({email:$('email').value,password:$('password').value});
  $('password').value='';
  if(r.error)msg('Não foi possível entrar: '+r.error.message);else await load();
};
$('logout').onclick=async()=>{try{await MedwareNotices.stop({unsubscribe:true})}finally{await db.auth.signOut();location.reload()}};
$('save').onclick=async()=>{
  if(role!=='admin'||busy||tab===4)return;
  busy=true;render();
  const x=await db.rpc('escala_publicar_v2',{p_escala:tab,p_dados:rows.filter(r=>r.escala===tab),p_titulo:'Atualização da escala '+tab});
  busy=false;
  if(x.error){render();msg(x.error.message);return}
  await load();msg('Escala publicada.');
};
$('history').onclick=async()=>{
  if(role!=='admin')return;
  let r=await db.from('escala_history').select('*').order('id',{ascending:false}).limit(30);
  $('audit').textContent=r.error?r.error.message:JSON.stringify(r.data,null,2);
};

function wireDrawer(section,open){
  const toggle=section.querySelector('.app-drawer-toggle');
  const body=section.querySelector('.app-drawer-body');
  if(!toggle||!body)return body;
  if(open!=null)toggle.setAttribute('aria-expanded',String(!!open));
  const sync=()=>{body.hidden=toggle.getAttribute('aria-expanded')!=='true'};
  sync();
  toggle.onclick=()=>{
    const next=toggle.getAttribute('aria-expanded')!=='true';
    toggle.setAttribute('aria-expanded',String(next));
    sync();
  };
  return body;
}
function openDrawer(id){
  const section=document.getElementById(id);
  if(!section?.classList.contains('app-drawer'))return;
  const toggle=section.querySelector('.app-drawer-toggle');
  const body=section.querySelector('.app-drawer-body');
  if(!toggle||!body)return;
  toggle.setAttribute('aria-expanded','true');
  body.hidden=false;
}

function renderDashboard(rr,issues){
  const root=$('dashboardContent');root.replaceChildren();
  const cards=el('div','',root);cards.className='cards';
  for(const [label,value] of [['Colaboradores',rr.length],['Jornada prevista',tab===3?'40h':'42h'],['Conflitos',issues.length],['Cobertura mínima até 18h',Math.min(...[0,1,2,3,4].map(i=>rr.filter(r=>saida(r.dias[i]||'')==='18:00').length))]]){
    const c=el('div','',cards);c.className='card';el('strong',value,c);el('span',label,c);
  }
  const personal=$('personal');personal.replaceChildren();
  const mine=rr.find(r=>r.tecnico===people.find(p=>p.user_id===uid)?.nome);
  personal.hidden=!mine;
  if(mine){
    el('h2','Minha semana · '+mine.tecnico,personal);
    const today=new Date();today.setHours(12,0,0,0);
    const monday=new Date(today);monday.setDate(today.getDate()-((today.getDay()+6)%7));
    const list=el('ul','',personal);list.className='my-week';
    let total=0;
    mine.dias.forEach((v,i)=>{
      const date=new Date(monday);date.setDate(monday.getDate()+i);
      const isoDate=date.toISOString().slice(0,10);
      const dayEvents=calendarWindow.filter(e=>e.inicio<=isoDate&&e.fim>=isoDate);
      const abs=absenceFor(mine.tecnico,dayEvents);
      const li=el('li','',list);
      if(isoDate===today.toISOString().slice(0,10))li.className='today';
      el('span',dayNames[i]+' '+formatDateBR(isoDate).slice(0,5)+(li.className==='today'?' · hoje':''),li);
      if(abs){const b=el('span',abs.tipo==='feriado'?'Feriado':abs.tipo==='folga'?'Folga':abs.tipo==='ferias'?'Férias':'Ausência',li);b.className='roster-off'}
      else{total+=hours[v]||0;const b=el('span',rotulo(v)+' · almoço '+(v.endsWith('*')?'2h':'1h'),li);b.className=hourClass(v)}
    });
    el('p','Total previsto na semana: '+total+'h (sem contar folgas e feriados).',personal);
    const actions=el('div','',personal);actions.className='personal-actions';
    const person=people.find(p=>p.user_id===uid);
    const bIcs=el('button','Adicionar ao meu calendário',actions);bIcs.type='button';
    bIcs.onclick=()=>{const n=MedwareExport.ics(mine,person?.id,calendarWindow);msg('Arquivo de calendário gerado com '+n+' dias de expediente das próximas 8 semanas. Abra o arquivo para importar.')};
    const bPdf=el('button','Exportar minha semana em PDF',actions);bPdf.type='button';
    bPdf.onclick=()=>{const lines=mine.dias.map((v,i)=>{const date=new Date(monday);date.setDate(monday.getDate()+i);const isoDate=date.toISOString().slice(0,10);const abs=absenceFor(mine.tecnico,calendarWindow.filter(e=>e.inicio<=isoDate&&e.fim>=isoDate));return dayNames[i]+' '+formatDateBR(isoDate)+': '+(abs?(abs.tipo==='feriado'?'Feriado':abs.tipo==='folga'?'Folga':abs.tipo==='ferias'?'Férias':'Ausência'):rotulo(v)+' (almoço '+(v.endsWith('*')?'2h':'1h')+')')});lines.push('','Total previsto na semana: '+total+'h');MedwareExport.pdf('Minha semana · '+mine.tecnico,lines,'minha-semana-medware.pdf')};
  }
}

$('exportPdf').onclick=()=>{
  if(tab===4){const lines=[];for(const g of yearEndGroups()){lines.push('## '+g.title);lines.push(g.items.join(', ')||'Nenhum','')}MedwareExport.pdf('Escala fim de ano',lines,'escala-fim-de-ano.pdf');return}
  const rr=rows.filter(r=>r.escala===tab);
  const lines=['## Técnico · Seg · Ter · Qua · Qui · Sex · Total'];
  for(const r of rr)lines.push(r.tecnico+' · '+r.dias.map(v=>rotulo(v)).join(' · ')+' · '+r.dias.reduce((a,v)=>a+(hours[v]||0),0)+'h');
  lines.push('','Horários por dia (entrada–saída). * = almoço de 2h.');
  MedwareExport.pdf(titles[tab-1],lines,'escala-'+tab+'-medware.pdf');
};
const menuSheet=$('menuSheet');
$('menuOpen').onclick=()=>{$('menuAccount').textContent=(role==='admin'?'Administrador':'Técnico')+(account?' · '+account:'');$('sheetAdmin').hidden=role!=='admin';$('sheetInstall').hidden=$('installApp').hidden;menuSheet.showModal()};
$('menuClose').onclick=()=>menuSheet.close();
menuSheet.addEventListener('click',e=>{if(e.target===menuSheet)menuSheet.close()});
$('sheetTheme').onclick=()=>$('theme').click();
$('sheetInstall').onclick=()=>{menuSheet.close();$('installApp').click()};
$('sheetLogout').onclick=()=>$('logout').click();
$('theme').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem('medware-theme',document.body.classList.contains('dark')?'dark':'light')};
document.body.classList.toggle('dark',localStorage.getItem('medware-theme')==='dark');
db.auth.getSession().then(r=>{if(r.data.session)load();else{$('login').hidden=false;msg('')}}).catch(()=>{$('login').hidden=false;msg('')});

async function modules(){
  const root=$('modules');root.replaceChildren();const admin=role==='admin';
  function section(t,{id,open=false}={}){
    const e=el('section','',root);e.className='app-drawer';if(id)e.id=id;
    const h=el('h2','',e);
    const toggle=el('button','',h);toggle.type='button';toggle.className='app-drawer-toggle';
    toggle.setAttribute('aria-expanded',String(open));
    el('span',t,toggle);
    const arrow=el('span','',toggle);arrow.className='schedule-card-chevron';arrow.setAttribute('aria-hidden','true');
    const body=el('div','',e);body.className='app-drawer-body';body.hidden=!open;
    toggle.onclick=()=>{
      const next=toggle.getAttribute('aria-expanded')!=='true';
      toggle.setAttribute('aria-expanded',String(next));
      body.hidden=!next;
    };
    return body;
  }
  function btn(p,t,fn){const b=el('button',t,p);b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){await MedwareDialogos.avisar(e.message)}finally{b.disabled=false}};return b}
  function field(p,t,type='text'){const l=el('label',t+' ',p),i=el('input','',l);i.type=type;return i}
  function sel(p,t,opts){const l=el('label',t+' ',p),i=el('select','',l);for(const [v,n] of opts){const o=el('option',n,i);o.value=v}return i}
  async function run(q){const r=await q;if(r.error)throw Error(r.error.message);return r.data}

  const cal=section('Calendário',{id:'calendar',open:false}),month=field(cal,'Mês','month'),now=new Date();
  month.value=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
  const grid=el('div','',cal);grid.className='month-grid';
  const dayPanel=el('div','',cal);dayPanel.className='day-panel';
  const events=el('div','',cal);
  let selectedDay=null;

  async function draw(){
    events.replaceChildren();grid.replaceChildren();dayPanel.replaceChildren();
    try{
      const [y,m]=month.value.split('-').map(Number);
      const list=await run(db.from('escala_calendario').select('*').lte('inicio',month.value+'-'+new Date(y,m,0).getDate()).gte('fim',month.value+'-01').order('inicio'));
      const yearEndDates=new Set();
      for(const p of [yearEnd.natal,yearEnd.anoNovo]){
        for(let d=new Date(p.inicio+'T12:00:00');d<=new Date(p.fim+'T12:00:00');d.setDate(d.getDate()+1)){
          yearEndDates.add(d.toISOString().slice(0,10));
        }
      }
      drawMonthGrid(grid,y,m,list,selectedDay,date=>{selectedDay=selectedDay===date?null:date;draw()},yearEndDates);
      if(selectedDay){
        const dayEvents=list.filter(e=>e.inicio<=selectedDay&&e.fim>=selectedDay);
        renderDayRoster(dayPanel,selectedDay,dayEvents);
        if(!dayEvents.length)el('p','Nenhum evento de agenda neste dia.',events);
        else for(const e of dayEvents){
          const a=el('article',e.titulo+' · '+e.tipo+' · '+e.inicio+' a '+e.fim+' · '+(people.find(p=>p.id===e.colaborador_id)?.nome||'Equipe'),events);
          if(admin)btn(a,'Excluir',async()=>{if(await MedwareDialogos.confirmar('Excluir evento?',{confirmar:'Excluir'})){await run(db.from('escala_calendario').delete().eq('id',e.id));await loadYearEnd();render();await draw()}});
        }
      }else{
        el('p','Selecione um dia para ver técnicos e horários da escala ativa.',dayPanel);
        if(!list.length)el('p','Nenhum evento.',events);
        for(const e of list){
          const a=el('article',e.titulo+' · '+e.tipo+' · '+e.inicio+' a '+e.fim+' · '+(people.find(p=>p.id===e.colaborador_id)?.nome||'Equipe'),events);
          if(admin)btn(a,'Excluir',async()=>{if(await MedwareDialogos.confirmar('Excluir evento?',{confirmar:'Excluir'})){await run(db.from('escala_calendario').delete().eq('id',e.id));await loadYearEnd();render();await draw()}});
        }
      }
    }catch(e){el('p',e.message,events)}
  }

  redrawCalendar=()=>{if(selectedDay)draw()};
  month.onchange=()=>{selectedDay=null;draw()};
  await draw();

  if(admin){
    const t=field(cal,'Título'),k=sel(cal,'Tipo',[['ferias','Férias'],['folga','Folga'],['ausencia','Ausência'],['feriado','Feriado']]),p=sel(cal,'Colaborador',[['','Equipe'],...people.map(x=>[x.id,x.nome])]),a=field(cal,'Início','date'),b=field(cal,'Fim','date');
    btn(cal,'Adicionar',async()=>{
      if(!t.value.trim()||!a.value||!b.value||b.value<a.value||(k.value!=='feriado'&&!p.value))throw Error('Dados incompletos');
      await run(db.from('escala_calendario').insert({titulo:t.value.trim(),tipo:k.value,inicio:a.value,fim:b.value,colaborador_id:k.value==='feriado'?null:p.value}));
      month.value=a.value.slice(0,7);selectedDay=null;await loadYearEnd();render();await draw();
    });
  }

  const team=section('Colaboradores',{open:false});
  for(const p of people)el('article',p.nome+' · '+(p.ativo?'Ativo':'Inativo'),team);

  const notices=section('Central de notificações',{id:'notices',open:false});
  await MedwareNotices.mount(notices,{db,uid,role,people});
  const requests=section('Solicitações',{id:'requests'});await MedwareSolicitacoes.mount(requests,{db,uid,role,people,rows,refresh:modules});
  if(admin){const versions=section('Versões e rascunhos',{id:'versions',open:false});
  try{const list=await run(db.from('escala_versoes').select('*').order('criado_em',{ascending:false}));for(const v of list){const a=el('article','',versions);el('p','Escala '+v.escala+' · '+v.estado+' · '+v.titulo,a);const acts=el('div','',a);acts.className='version-actions';btn(acts,'Visualizar',()=>{const old=a.querySelector('pre');if(old)old.remove();else el('pre',(Array.isArray(v.dados)?v.dados:[]).map(r=>r.tecnico+': '+(r.dias||[]).join(' / ')).join('\n'),a)});if(v.estado==='rascunho'&&[1,2,3].includes(v.escala))btn(acts,'Publicar',async()=>{if(await MedwareDialogos.confirmar('Publicar esta versão?',{confirmar:'Publicar'})){await run(db.rpc('escala_publicar_v2',{p_escala:v.escala,p_dados:v.dados,p_titulo:'Publicação de '+v.titulo}));await load()}})}}catch(e){el('p',e.message,versions)}
  btn(versions,'Salvar rascunho da escala ativa',async()=>{if(![1,2,3].includes(tab))throw Error('Selecione uma escala semanal.');const t=await MedwareDialogos.pedirTexto('Salvar rascunho','Título');if(t?.trim()){await run(db.from('escala_versoes').insert({escala:tab,titulo:t.trim(),estado:'rascunho',dados:rows.filter(r=>r.escala===tab)}));await modules()}});}
  openDrawer((location.hash||'#dashboard').slice(1)||'dashboard');
}

let scheduleView=localStorage.getItem('medware-view')||(matchMedia('(min-width:800px)').matches?'table':'cards');
function applyScheduleView(){
  const cards=scheduleView==='cards';
  $('scheduleCards').hidden=!cards;
  $('table').hidden=cards;
  $('cardView').setAttribute('aria-pressed',String(cards));
  $('tableView').setAttribute('aria-pressed',String(!cards));
}
for(const [id,view] of [['cardView','cards'],['tableView','table']])$(id).onclick=()=>{scheduleView=view;localStorage.setItem('medware-view',view);applyScheduleView()};

const expandedScheduleCards=new Set();
function renderScheduleCards(rr){
  const root=$('scheduleCards');root.replaceChildren();
  for(const r of rr){
    const c=el('article','',root);c.className='schedule-card';
    const key=tab+':'+r.id;
    const h=el('h3','',c);
    const toggle=el('button','',h);toggle.type='button';toggle.className='schedule-card-toggle';
    el('span',r.tecnico+' · '+r.dias.reduce((a,v)=>a+hours[v],0)+'h',toggle);
    const arrow=el('span','',toggle);arrow.className='schedule-card-chevron';arrow.setAttribute('aria-hidden','true');
    const body=el('div','',c);body.className='schedule-card-body';body.id='schedule-details-'+tab+'-'+r.id;
    toggle.setAttribute('aria-controls',body.id);
    const sync=()=>{const open=expandedScheduleCards.has(key);toggle.setAttribute('aria-expanded',String(open));body.hidden=!open};
    toggle.onclick=()=>{if(expandedScheduleCards.has(key))expandedScheduleCards.delete(key);else expandedScheduleCards.add(key);sync()};
    sync();
    r.dias.forEach((v,i)=>{
      const d=el('div','',body);d.className='schedule-day';
      el('span',dayNames[i],d);
      if(role==='admin'){
        const s=el('select','',d);s.setAttribute('aria-label',r.tecnico+' dia '+(i+1));s.disabled=busy;
        for(const o of options[tab-1]){const op=el('option',o.includes('-')?rotulo(o):o,s);op.value=o}
        s.value=v;s.onchange=()=>{r.dias[i]=s.value;render()};
      }else{
        const s=el('span',String(v).includes('-')?rotulo(v):v,d);s.className=hourClass(v);
      }
    });
  }
}

function drawMonthGrid(grid,y,m,list,selected,onSelect,yearEndDates=new Set()){
  for(const d of ['Seg','Ter','Qua','Qui','Sex']){const x=el('span',d,grid);x.className='weekday'}
  const firstWd=new Date(y,m-1,1).getDay();
  const lead=firstWd===0||firstWd===6?0:firstWd-1;
  for(let i=0;i<lead;i++){const b=el('span','',grid);b.className='blank'}
  for(let d=1;d<=new Date(y,m,0).getDate();d++){
    const date=y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    if(weekdayIndex(date)===null)continue;
    const n=list.filter(e=>e.inicio<=date&&e.fim>=date).length;
    const ye=yearEndDates.has(date);
    const b=el('button',String(d),grid);
    b.className='day'+(n?' has-event':'')+(ye?' year-end-day':'');
    b.setAttribute('aria-label',date+', '+n+' eventos'+(ye?', escala fim de ano':''));
    b.setAttribute('aria-pressed',String(selected===date));
    if(n)el('small',String(n),b);
    else if(ye)el('small','FE',b);
    b.onclick=()=>onSelect(date);
  }
}

function updateNav(){
  const h=location.hash||'#dashboard';
  document.querySelectorAll('.mobile-nav a').forEach(a=>{
    if(a.hash===h)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  });
  openDrawer(h.slice(1)||'dashboard');
}
window.addEventListener('hashchange',updateNav);updateNav();
