window.MedwareSolicitacoes = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = d => d ? d.split('-').reverse().join('/') : '';
  const tipoLabel = {folga:'Folga', ferias:'Férias', troca:'Troca de horário'};
  const statusLabel = {pendente_colega:'Aguardando colega', pendente_admin:'Aguardando aprovação',
    aprovada:'Aprovada', recusada:'Recusada', cancelada:'Cancelada'};

  async function mount(root, {db, uid, role, people, rows, refresh}) {
    const me = people.find(p => p.user_id === uid);
    const nameOf = id => people.find(p => p.id === id)?.nome || '—';
    const {data, error} = await db.from('escala_solicitacoes').select('*')
      .order('criado_em', {ascending:false}).limit(50);
    if (error) { root.innerHTML = '<p>Não foi possível carregar as solicitações.</p>'; return; }
    const list = data || [];
    const minDate = new Date(Date.now() + 3*864e5).toISOString().slice(0,10);
    const colegas = people.filter(p => p.ativo && p.user_id && p.id !== me?.id);

    root.innerHTML = `
      <form id="solForm" class="sol-form">
        <label>Tipo
          <select id="solTipo">
            <option value="folga">Folga</option>
            <option value="ferias">Férias</option>
            <option value="troca">Troca de horário com colega</option>
          </select>
        </label>
        <label id="solColegaWrap" hidden>Colega
          <select id="solColega">${colegas.map(p=>`<option value="${p.id}">${esc(p.nome)}</option>`).join('')}</select>
        </label>
        <div class="sol-dates">
          <label>Início<input type="date" id="solInicio" min="${minDate}" required></label>
          <label id="solFimWrap">Fim<input type="date" id="solFim" min="${minDate}" required></label>
        </div>
        <label>Motivo (opcional)<input type="text" id="solMotivo" maxlength="500" placeholder="Ex.: compromisso familiar"></label>
        <button type="submit" class="primary-action sol-submit">Enviar solicitação</button>
        <p class="sol-hint">Pedidos com pelo menos 3 dias de antecedência. Na troca, o colega aceita antes da aprovação.</p>
      </form>
      <div class="sol-list">${list.length ? '' : '<p>Nenhuma solicitação ainda.</p>'}</div>`;

    const tipo = root.querySelector('#solTipo');
    const syncTipo = () => {
      const troca = tipo.value === 'troca';
      root.querySelector('#solColegaWrap').hidden = !troca;
      root.querySelector('#solFimWrap').hidden = troca;
      root.querySelector('#solFim').required = !troca;
    };
    tipo.onchange = syncTipo; syncTipo();

    root.querySelector('#solForm').onsubmit = async e => {
      e.preventDefault();
      const inicio = root.querySelector('#solInicio').value;
      const fim = tipo.value === 'troca' ? inicio : root.querySelector('#solFim').value;
      const {error} = await db.rpc('escala_solicitacao_criar', {
        p_tipo: tipo.value, p_inicio: inicio, p_fim: fim,
        p_colega_id: tipo.value === 'troca' ? root.querySelector('#solColega').value : null,
        p_motivo: root.querySelector('#solMotivo').value || null});
      if (error) { await MedwareDialogos.avisar('Solicitação', (error.message || error.details || 'Erro inesperado. Tente novamente.')); return; }
      await MedwareDialogos.avisar('Solicitação enviada',
        tipo.value === 'troca' ? 'O colega foi avisado e precisa aceitar.' : 'Os administradores foram avisados.');
      refresh();
    };

    const coverage = s => {
      const wd = (new Date(s.inicio + 'T12:00').getDay() + 6) % 7;
      if (wd > 4) return '';
      const base = rows.filter(r => r.escala === 1 && String(r.dias?.[wd] || '').endsWith('18:00'));
      const after = s.tipo === 'troca' ? base.length
        : base.filter(r => r.tecnico !== nameOf(s.colaborador_id)).length;
      return `<p class="sol-coverage">Cobertura até 18h nesse dia: ${after} pessoa(s)</p>`;
    };

    const listEl = root.querySelector('.sol-list');
    for (const s of list) {
      const card = document.createElement('article');
      card.className = 'sol-card';
      const mine = s.solicitante_id === uid;
      const actions = [];
      if (s.status === 'pendente_colega' && s.colega_user_id === uid)
        actions.push(['Aceitar troca', 'primary-action', async () => call('escala_solicitacao_responder_colega', {p_id:s.id, p_aceitar:true})],
                     ['Recusar', 'danger-action', async () => call('escala_solicitacao_responder_colega', {p_id:s.id, p_aceitar:false})]);
      if (s.status === 'pendente_admin' && role === 'admin') {
        actions.push(['Aprovar', 'primary-action', async () => {
          const obs = await MedwareDialogos.pedirTexto('Aprovar solicitação', 'Observação (opcional)');
          if (obs !== null) call('escala_solicitacao_decidir', {p_id:s.id, p_aprovar:true, p_resposta:obs || null});
        }], ['Recusar', 'danger-action', async () => {
          const obs = await MedwareDialogos.pedirTexto('Recusar solicitação', 'Motivo da recusa (opcional)');
          if (obs !== null) call('escala_solicitacao_decidir', {p_id:s.id, p_aprovar:false, p_resposta:obs || null});
        }]);
      }
      if (mine && ['pendente_colega','pendente_admin'].includes(s.status))
        actions.push(['Cancelar pedido', '', async () => {
          if (await MedwareDialogos.confirmar('Cancelar solicitação', 'Cancelar este pedido?', 'Cancelar pedido'))
            call('escala_solicitacao_cancelar', {p_id:s.id});
        }]);
      card.innerHTML = `
        <div class="sol-head"><strong>${tipoLabel[s.tipo]}</strong>
          <span class="badge badge-${s.status}">${statusLabel[s.status]}</span></div>
        <p>${esc(nameOf(s.colaborador_id))}${s.colega_id ? ' ↔ ' + esc(nameOf(s.colega_id)) : ''} ·
           ${fmt(s.inicio)}${s.fim !== s.inicio ? ' a ' + fmt(s.fim) : ''}</p>
        ${s.motivo ? `<p class="sol-motivo">“${esc(s.motivo)}”</p>` : ''}
        ${s.resposta ? `<p class="sol-motivo">Resposta: ${esc(s.resposta)}</p>` : ''}
        ${role === 'admin' && s.status === 'pendente_admin' ? coverage(s) : ''}
        <div class="sol-actions"></div>`;
      const box = card.querySelector('.sol-actions');
      for (const [label, cls, fn] of actions) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = label; b.className = cls; b.onclick = fn;
        box.append(b);
      }
      listEl.append(card);
    }

    async function call(fn, args) {
      const {error} = await db.rpc(fn, args);
      if (error) { await MedwareDialogos.avisar('Solicitações', (error.message || error.details || 'Erro inesperado. Tente novamente.')); return; }
      refresh();
    }
  }
  return {mount};
})();
