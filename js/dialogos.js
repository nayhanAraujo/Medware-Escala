/* Mobile First: diálogos do próprio app (substitui prompt/confirm/alert nativos). */
window.MedwareDialogos=(()=>{
function el(tag,text,parent){const x=document.createElement(tag);x.textContent=text;parent.append(x);return x}
function abrir(titulo,montar){
  return new Promise(resolve=>{
    const d=document.createElement('dialog');
    d.className='app-dialog';
    d.setAttribute('aria-label',titulo);
    el('h2',titulo,d);
    let resolvido=false;
    const fechar=valor=>{if(resolvido)return;resolvido=true;d.close();resolve(valor)};
    montar(d,fechar);
    d.addEventListener('cancel',e=>{e.preventDefault();fechar(null)});
    d.addEventListener('close',()=>d.remove(),{once:true});
    document.body.append(d);
    d.showModal();
    const foco=d.querySelector('input,button');
    if(foco)foco.focus();
  });
}
function botoes(d,fechar,textoConfirmar,valorConfirmar){
  const linha=el('div','',d);linha.className='modal-buttons';
  const cancelar=el('button','Cancelar',linha);cancelar.type='button';
  cancelar.onclick=()=>fechar(null);
  const confirmar=el('button',textoConfirmar,linha);confirmar.type='button';
  confirmar.onclick=()=>fechar(typeof valorConfirmar==='function'?valorConfirmar():valorConfirmar);
  return confirmar;
}
function confirmar(mensagem,opcoes={}){
  return abrir(opcoes.titulo||'Confirmar',(d,fechar)=>{
    el('p',mensagem,d);
    botoes(d,fechar,opcoes.confirmar||'Confirmar',true);
  }).then(v=>v===true);
}
function pedirTexto(titulo,rotulo){
  return abrir(titulo,(d,fechar)=>{
    const form=el('form','',d);
    const label=el('label',rotulo+' ',form);
    const input=el('input','',label);input.type='text';input.autocomplete='off';
    botoes(form,fechar,'Salvar',()=>input.value);
    form.onsubmit=e=>{e.preventDefault();fechar(input.value)};
  });
}
function avisar(mensagem){
  return abrir('Aviso',(d,fechar)=>{
    el('p',mensagem,d);
    const linha=el('div','',d);linha.className='modal-buttons';
    const ok=el('button','Entendi',linha);ok.type='button';
    ok.onclick=()=>fechar(true);
  });
}
return{confirmar,pedirTexto,avisar};
})();
