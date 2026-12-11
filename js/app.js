const $=id=>document.getElementById(id);let role='',tab=1,rows=[],busy=false,account='',uid='',people=[],redrawCalendar=()=>{};
const msg=t=>$('msg').textContent=t;
const options=[['17:00','18:00'],['16:30','18:00'],['16:00','18:00','18:00*']];
const hours={'17:00':8,'16:30':7.5,'16:00':7,'18:00':9,'18:00*':8};
const titles=['Escala 1 · 42h','Escala 2 · 42h','Escala 3 · 2027 / 40h','Escala fim de ano'];
const dayNames=['Segunda','Terça','Quarta','Quinta','Sexta'];
const yearEnd={
  titulo:'Escala de folgas — Natal e Ano-Novo',
  natal:{label:'Semana do Natal',inicio:'2026-12-21',fim:'2026-12-25',folgam:['Arão','Rendrix','Adriano']},
  anoNovo:{label:'Semana do Ano-Novo',inicio:'2026-12-28',fim:'2027-01-01',folgam:['Kalil','Nayhan']},
  trabalham:[
    {nome:'João Pedro',motivo:'por ter menos de um ano de empresa'},
    {nome:'Douglas',motivo:'por estar com férias programadas para janeiro'}
  ]
};
function el(tag,text,parent){const e=document.createElement(tag);e.textContent=text;parent.append(e);return e}
function inRange(date,inicio,fim){return date>=inicio&&date<=fim}
function weekdayIndex(date){const wd=new Date(date+'T12:00:00').getDay();return wd>=1&&wd<=5?wd-1:null}
function formatDateBR(date){const [y,m,d]=date.split('-');return d+'/'+m+'/'+y}
function hourClass(v){return v==='18:00'?'late':v==='18:00*'?'extended':'early'}
function yearEndPeriod(date){
  if(inRange(date,yearEnd.natal.inicio,yearEnd.natal.fim))return 'natal';
  if(inRange(date,yearEnd.anoNovo.inicio,yearEnd.anoNovo.fim))return 'anoNovo';
  return null;
}
function yearEndStatus(nome,date){
  const period=yearEndPeriod(date);
  if(!period)return null;
  if(yearEnd.trabalham.some(t=>t.nome===nome))return {status:'trabalha',label:'Trabalha nas duas semanas'};
  if(yearEnd[period].folgam.includes(nome))return {status:'folga',label:'Folga · '+yearEnd[period].label};
  return {status:'trabalha',label:'Trabalha · '+yearEnd[period].label};
}
function absenceFor(nome,events){
  return events.find(e=>{
    if(e.tipo==='feriado')return true;
    const person=people.find(p=>p.id===e.colaborador_id);
    return person?.nome===nome;
  });
}

function renderYearEnd(){
  const tableRoot=$('table');tableRoot.replaceChildren();
  const intro=el('div','',tableRoot);intro.className='year-end-summary';
  el('h3',yearEnd.titulo,intro);
  el('p','Folgas de fim de ano conforme combinação da equipe. João Pedro e Douglas permanecem nas duas semanas.',intro);
  const table=el('table','',tableRoot);
  const head=el('tr','',table);el('th','Grupo',head);el('th','Técnicos',head);

  const cards=$('scheduleCards');cards.replaceChildren();
  const groups=[
    {title:yearEnd.natal.label+' ('+formatDateBR(yearEnd.natal.inicio)+' a '+formatDateBR(yearEnd.natal.fim)+')',items:yearEnd.natal.folgam.map(n=>({nome:n,extra:'Folga'}))},
    {title:yearEnd.anoNovo.label+' ('+formatDateBR(yearEnd.anoNovo.inicio)+' a '+formatDateBR(yearEnd.anoNovo.fim)+')',items:yearEnd.anoNovo.folgam.map(n=>({nome:n,extra:'Folga'}))},
    {title:'Trabalham nas duas semanas',items:yearEnd.trabalham.map(t=>({nome:t.nome,extra:t.motivo}))}
  ];
  groups.forEach((g,i)=>{
    const c=el('article','',cards);c.className='schedule-card year-end-card';
    const h=el('h3','',c);
    const toggle=el('button','',h);toggle.type='button';toggle.className='schedule-card-toggle';
    el('span',g.title,toggle);
    const arrow=el('span','',toggle);arrow.className='schedule-card-chevron';arrow.setAttribute('aria-hidden','true');
    const body=el('div','',c);body.className='schedule-card-body year-end-body';
    body.id='year-end-group-'+i;
    toggle.setAttribute('aria-controls',body.id);
    const open=i===0;
    toggle.setAttribute('aria-expanded',String(open));
    body.hidden=!open;
    toggle.onclick=()=>{
      const next=toggle.getAttribute('aria-expanded')!=='true';
      toggle.setAttribute('aria-expanded',String(next));
      body.hidden=!next;
    };
    const list=el('ul','',body);list.className='year-end-list';
    for(const item of g.items){
      const li=el('li','',list);
      el('strong',item.nome,li);
      el('span',item.extra,li);
    }
    const tr=el('tr','',table);
    el('th',g.title,tr);
    el('td',g.items.map(i=>i.nome+(i.extra&&i.extra!=='Folga'?' — '+i.extra:'')).join('; '),tr);
  });
}

function renderDayRoster(target,date,events){
  const box=el('div','',target);box.className='day-roster';
  const period=yearEndPeriod(date);
  const useYearEnd=!!period;
  el('h3','Expediente · '+formatDateBR(date)+' · '+(useYearEnd?titles[3]:titles[tab-1]),box);

  if(useYearEnd){
    const periodInfo=yearEnd[period];
    el('p',periodInfo.label+' · '+formatDateBR(periodInfo.inicio)+' a '+formatDateBR(periodInfo.fim)+' · escala fim de ano.',box);
    const list=el('ul','',box);
    const names=[...new Set([...yearEnd.natal.folgam,...yearEnd.anoNovo.folgam,...yearEnd.trabalham.map(t=>t.nome)])].sort((a,b)=>a.localeCompare(b,'pt-BR'));
    for(const nome of names){
      const st=yearEndStatus(nome,date);
      const li=el('li','',list);li.className='day-roster-item';
      el('span',nome,li);
      const badge=el('span',st.label,li);badge.className=st.status==='folga'?'roster-off':'roster-on';
    }
    return;
  }

  if(tab===4){
    el('p','Fora da janela de Natal/Ano-Novo. Selecione um dia entre '+formatDateBR(yearEnd.natal.inicio)+' e '+formatDateBR(yearEnd.anoNovo.fim)+'.',box);
    return;
  }

  const idx=weekdayIndex(date);
  if(idx===null){el('p','Sem expediente semanal (fim de semana).',box);return}
  const rr=rows.filter(r=>r.escala===tab);
  if(!rr.length){el('p','Nenhum técnico nesta escala.',box);return}
  el('p',dayNames[idx]+' · saída prevista conforme a escala selecionada.',box);
  const list=el('ul','',box);
  for(const r of rr){
    const abs=absenceFor(r.tecnico,events);
    const li=el('li','',list);li.className='day-roster-item';
    el('span',r.tecnico,li);
    if(abs){
      const badge=el('span',(abs.tipo==='feriado'?'Feriado':abs.tipo)+' · '+abs.titulo,li);
      badge.className='roster-off';
    }else{
      const v=r.dias[idx];
      const badge=el('span','08:00 – '+v.replace('*','')+(v.endsWith('*')?' · almoço 2h':''),li);
      badge.className=hourClass(v);
    }
  }
}

function render(){
  $('heading').textContent=titles[tab-1];
  $('tabs').replaceChildren();
  titles.forEach((t,i)=>{let b=el('button',t,$('tabs'));b.setAttribute('aria-selected',i+1===tab);b.onclick=()=>{if(busy)return;tab=i+1;render()}});
  $('table').replaceChildren();
  $('scheduleCards').replaceChildren();

  if(tab===4){
    renderYearEnd();
    $('validation').textContent=yearEnd.titulo+'. Escala informativa de folgas; horários semanais permanecem nas Escalas 1 a 3.';
    if(role==='admin'){$('save').hidden=true;$('history').hidden=false}
    const dash=$('dashboardContent');dash.replaceChildren();
    const cards=el('div','',dash);cards.className='cards';
    for(const [label,value] of [['Folga Natal',yearEnd.natal.folgam.length],['Folga Ano-Novo',yearEnd.anoNovo.folgam.length],['Nas duas semanas',yearEnd.trabalham.length],['Período','21/12–01/01']]){
      const c=el('div','',cards);c.className='card';el('strong',String(value),c);el('span',label,c);
    }
    const personal=$('personal');personal.replaceChildren();
    const myName=people.find(p=>p.user_id===uid)?.nome;
    const mine=myName&&([...yearEnd.natal.folgam,...yearEnd.anoNovo.folgam,...yearEnd.trabalham.map(t=>t.nome)].includes(myName));
    personal.hidden=!mine;
    if(mine){
      el('h2','Minha escala · '+myName,personal);
      const list=el('ul','',personal);
      if(yearEnd.natal.folgam.includes(myName))el('li','Folga na semana do Natal ('+formatDateBR(yearEnd.natal.inicio)+' a '+formatDateBR(yearEnd.natal.fim)+')',list);
      if(yearEnd.anoNovo.folgam.includes(myName))el('li','Folga na semana do Ano-Novo ('+formatDateBR(yearEnd.anoNovo.inicio)+' a '+formatDateBR(yearEnd.anoNovo.fim)+')',list);
      const tw=yearEnd.trabalham.find(t=>t.nome===myName);
      if(tw)el('li','Trabalha nas duas semanas — '+tw.motivo,list);
    }
    applyScheduleView();
    redrawCalendar();
    return;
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
        let sel=el('select','',td);options[tab-1].forEach(o=>{let op=el('option',o,sel);op.value=o});sel.value=v;sel.onchange=()=>{r.dias[i]=sel.value;render()}
      }else{
        let span=el('span',v,td);span.className=hourClass(v);
      }
    });
    el('td',r.dias.reduce((a,v)=>a+hours[v],0)+'h',tr);
  });
  for(let [label,fn] of [['Saem antes',v=>!v.startsWith('18')],['Até 18h',v=>v.startsWith('18')],...(tab===3?[['Almoço 2h',v=>v==='18:00*']]:[])]){
    let tr=el('tr','',table);el('th',label,tr);for(let i=0;i<5;i++)el('td',String(rr.filter(r=>fn(r.dias[i])).length),tr);el('td','—',tr);
  }
  let issues=[];
  for(let r of rr){
    if(r.dias.reduce((a,v)=>a+hours[v],0)!==(tab===3?40:42))issues.push(r.tecnico+': carga incorreta');
    if(tab===3&&r.dias.filter(v=>v==='18:00*').length!==1)issues.push(r.tecnico+': almoço estendido incorreto');
  }
  if(tab>1){
    for(let i=0;i<5;i++){
      if(rr.filter(r=>r.dias[i].startsWith('18')).length<4)issues.push('Cobertura insuficiente no dia '+(i+1));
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
  if(error||!['admin','tecnico'].includes(r)){msg('Conta sem autorização. Solicite acesso ao administrador.');await db.auth.signOut();return}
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
  if(busy||tab===4)return;
  busy=true;render();
  const x=await db.rpc('escala_publicar_v2',{p_escala:tab,p_dados:rows.filter(r=>r.escala===tab),p_titulo:'Atualização da escala '+tab});
  busy=false;
  if(x.error){render();msg(x.error.message);return}
  await load();msg('Escala publicada.');
};
$('history').onclick=async()=>{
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
  for(const [label,value] of [['Colaboradores',rr.length],['Jornada prevista',tab===3?'40h':'42h'],['Conflitos',issues.length],['Cobertura mínima até 18h',Math.min(...[0,1,2,3,4].map(i=>rr.filter(r=>r.dias[i]?.startsWith('18')).length))]]){
    const c=el('div','',cards);c.className='card';el('strong',value,c);el('span',label,c);
  }
  const personal=$('personal');personal.replaceChildren();
  const mine=rr.find(r=>r.tecnico===people.find(p=>p.user_id===uid)?.nome);
  personal.hidden=!mine;
  if(mine){
    el('h2','Minha escala · '+mine.tecnico,personal);
    const list=el('ul','',personal);
    mine.dias.forEach((v,i)=>el('li',dayNames[i]+': 08:00 – '+v.replace('*','')+' · almoço '+(v.endsWith('*')?'2h':'1h'),list));
  }
}

$('theme').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem('medware-theme',document.body.classList.contains('dark')?'dark':'light')};
document.body.classList.toggle('dark',localStorage.getItem('medware-theme')==='dark');
db.auth.getSession().then(r=>{if(r.data.session)load()});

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
  function btn(p,t,fn){const b=el('button',t,p);b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){alert(e.message)}finally{b.disabled=false}};return b}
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
          if(admin)btn(a,'Excluir',async()=>{if(confirm('Excluir evento?')){await run(db.from('escala_calendario').delete().eq('id',e.id));await draw()}});
        }
      }else{
        el('p','Selecione um dia para ver técnicos e horários da escala ativa.',dayPanel);
        if(!list.length)el('p','Nenhum evento.',events);
        for(const e of list){
          const a=el('article',e.titulo+' · '+e.tipo+' · '+e.inicio+' a '+e.fim+' · '+(people.find(p=>p.id===e.colaborador_id)?.nome||'Equipe'),events);
          if(admin)btn(a,'Excluir',async()=>{if(confirm('Excluir evento?')){await run(db.from('escala_calendario').delete().eq('id',e.id));await draw()}});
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
      month.value=a.value.slice(0,7);selectedDay=null;await draw();
    });
  }

  const team=section('Colaboradores',{open:false});
  for(const p of people)el('article',p.nome+' · '+(p.ativo?'Ativo':'Inativo'),team);

  const notices=section('Central de notificações',{id:'notices',open:false});
  await MedwareNotices.mount(notices,{db,uid,role,people});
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
        for(const o of options[tab-1]){const op=el('option',o,s);op.value=o}
        s.value=v;s.onchange=()=>{r.dias[i]=s.value;render()};
      }else{
        const s=el('span',v,d);s.className=hourClass(v);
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
