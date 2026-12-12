-- Medware Escala 2.6: solicitações de folga/férias e troca de horário.
-- Aplicada em produção em 2026-12-12 com autorização do responsável.
-- Decisões somente por RPC (SECURITY DEFINER) com validação de papel e
-- transições; efeitos (calendário + comunicados) na mesma transação.
begin;

create table public.escala_solicitacoes(
  id uuid primary key default gen_random_uuid(),
  solicitante_id uuid not null references auth.users(id) on delete cascade,
  colaborador_id uuid not null references public.escala_colaboradores(id),
  tipo text not null check(tipo in ('folga','ferias','troca')),
  inicio date not null,
  fim date not null check(fim >= inicio),
  colega_id uuid references public.escala_colaboradores(id),
  colega_user_id uuid references auth.users(id) on delete set null,
  motivo text check(motivo is null or length(motivo) <= 500),
  status text not null default 'pendente_admin'
    check(status in ('pendente_colega','pendente_admin','aprovada','recusada','cancelada')),
  resposta text check(resposta is null or length(resposta) <= 500),
  decidido_por uuid references auth.users(id) on delete set null,
  decidido_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check((tipo = 'troca') = (colega_id is not null)),
  check(tipo <> 'troca' or inicio = fim)
);
create index escala_solicitacoes_status_idx on public.escala_solicitacoes(status, inicio);
create index escala_solicitacoes_solicitante_idx on public.escala_solicitacoes(solicitante_id);

alter table public.escala_solicitacoes enable row level security;
revoke all on public.escala_solicitacoes from anon, authenticated;
grant select on public.escala_solicitacoes to authenticated;
create policy solicitacoes_leitura on public.escala_solicitacoes for select to authenticated
  using(public.escala_role() = 'admin' or solicitante_id = auth.uid() or colega_user_id = auth.uid());

create or replace function public.escala_notificar(p_destinatario uuid, p_titulo text, p_mensagem text)
returns void language sql security definer set search_path = public as $$
  insert into public.escala_notificacoes(titulo, mensagem, destinatario_id, prioridade)
  values(p_titulo, p_mensagem, p_destinatario, 'importante');
$$;

create or replace function public.escala_notificar_admins(p_titulo text, p_mensagem text)
returns void language sql security definer set search_path = public as $$
  insert into public.escala_notificacoes(titulo, mensagem, destinatario_id, prioridade)
  select p_titulo, p_mensagem, user_id, 'importante'
  from public.escala_members where role = 'admin';
$$;

create or replace function public.escala_solicitacao_criar(
  p_tipo text, p_inicio date, p_fim date, p_colega_id uuid default null, p_motivo text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_colab public.escala_colaboradores;
  v_colega public.escala_colaboradores;
  v_id uuid;
  v_status text;
begin
  if v_uid is null or public.escala_role() not in ('admin','tecnico') then
    raise exception 'Acesso restrito a membros da equipe.';
  end if;
  select * into v_colab from public.escala_colaboradores where user_id = v_uid and ativo;
  if v_colab.id is null then raise exception 'Colaborador ativo não encontrado para esta conta.'; end if;
  if p_tipo not in ('folga','ferias','troca') then raise exception 'Tipo de solicitação inválido.'; end if;
  if p_fim < p_inicio then raise exception 'Período inválido.'; end if;
  if p_inicio < current_date + 3 then
    raise exception 'Solicite com pelo menos 3 dias de antecedência.';
  end if;
  if p_tipo = 'troca' then
    if p_inicio <> p_fim then raise exception 'A troca é para um único dia.'; end if;
    select * into v_colega from public.escala_colaboradores where id = p_colega_id and ativo;
    if v_colega.id is null or v_colega.id = v_colab.id or v_colega.user_id is null then
      raise exception 'Escolha um colega válido para a troca.';
    end if;
    v_status := 'pendente_colega';
  else
    v_status := 'pendente_admin';
  end if;
  if exists(select 1 from public.escala_solicitacoes s
            where s.colaborador_id = v_colab.id
              and s.status in ('pendente_colega','pendente_admin','aprovada')
              and s.inicio <= p_fim and s.fim >= p_inicio) then
    raise exception 'Você já tem uma solicitação pendente ou aprovada neste período.';
  end if;
  insert into public.escala_solicitacoes(solicitante_id, colaborador_id, tipo, inicio, fim,
      colega_id, colega_user_id, motivo, status)
  values(v_uid, v_colab.id, p_tipo, p_inicio, p_fim,
      v_colega.id, v_colega.user_id, nullif(trim(p_motivo), ''), v_status)
  returning id into v_id;
  if p_tipo = 'troca' then
    perform public.escala_notificar(v_colega.user_id, 'Pedido de troca de horário',
      v_colab.nome || ' pediu troca de horário em ' || to_char(p_inicio, 'DD/MM/YYYY') ||
      '. Abra Solicitações para aceitar ou recusar.');
  else
    perform public.escala_notificar_admins('Nova solicitação de ' || p_tipo,
      v_colab.nome || ' solicitou ' || p_tipo || ' de ' || to_char(p_inicio, 'DD/MM/YYYY') ||
      ' a ' || to_char(p_fim, 'DD/MM/YYYY') || '.');
  end if;
  return v_id;
end $$;

create or replace function public.escala_solicitacao_responder_colega(p_id uuid, p_aceitar boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_sol public.escala_solicitacoes; v_nome text; v_colega_nome text;
begin
  select * into v_sol from public.escala_solicitacoes where id = p_id for update;
  if v_sol.id is null or v_sol.colega_user_id <> auth.uid() or v_sol.status <> 'pendente_colega' then
    raise exception 'Solicitação não está aguardando sua resposta.';
  end if;
  select nome into v_nome from public.escala_colaboradores where id = v_sol.colaborador_id;
  select nome into v_colega_nome from public.escala_colaboradores where id = v_sol.colega_id;
  update public.escala_solicitacoes
     set status = case when p_aceitar then 'pendente_admin' else 'recusada' end,
         atualizado_em = now()
   where id = p_id;
  if p_aceitar then
    perform public.escala_notificar_admins('Troca aceita pelo colega',
      v_nome || ' e ' || v_colega_nome || ' querem trocar o horário em ' ||
      to_char(v_sol.inicio, 'DD/MM/YYYY') || '. Aguardando aprovação.');
    perform public.escala_notificar(v_sol.solicitante_id, 'Troca aceita pelo colega',
      v_colega_nome || ' aceitou a troca em ' || to_char(v_sol.inicio, 'DD/MM/YYYY') ||
      '. Agora aguarda aprovação do administrador.');
  else
    perform public.escala_notificar(v_sol.solicitante_id, 'Troca recusada pelo colega',
      v_colega_nome || ' recusou a troca em ' || to_char(v_sol.inicio, 'DD/MM/YYYY') || '.');
  end if;
end $$;

create or replace function public.escala_solicitacao_decidir(p_id uuid, p_aprovar boolean, p_resposta text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_sol public.escala_solicitacoes; v_nome text; v_colega_nome text;
begin
  if public.escala_role() <> 'admin' then raise exception 'Apenas administradores decidem solicitações.'; end if;
  select * into v_sol from public.escala_solicitacoes where id = p_id for update;
  if v_sol.id is null or v_sol.status <> 'pendente_admin' then
    raise exception 'Solicitação não está aguardando aprovação.';
  end if;
  select nome into v_nome from public.escala_colaboradores where id = v_sol.colaborador_id;
  select nome into v_colega_nome from public.escala_colaboradores where id = v_sol.colega_id;
  update public.escala_solicitacoes
     set status = case when p_aprovar then 'aprovada' else 'recusada' end,
         resposta = nullif(trim(p_resposta), ''), decidido_por = auth.uid(),
         decidido_em = now(), atualizado_em = now()
   where id = p_id;
  if p_aprovar then
    if v_sol.tipo in ('folga','ferias') then
      insert into public.escala_calendario(colaborador_id, tipo, inicio, fim, titulo)
      values(v_sol.colaborador_id, v_sol.tipo, v_sol.inicio, v_sol.fim,
             case when v_sol.tipo = 'folga' then 'Folga' else 'Férias' end);
    else
      insert into public.escala_calendario(colaborador_id, tipo, inicio, fim, titulo)
      values(v_sol.colaborador_id, 'troca', v_sol.inicio, v_sol.fim,
             'Troca de horário com ' || v_colega_nome),
            (v_sol.colega_id, 'troca', v_sol.inicio, v_sol.fim,
             'Troca de horário com ' || v_nome);
    end if;
  end if;
  perform public.escala_notificar(v_sol.solicitante_id,
    'Solicitação ' || case when p_aprovar then 'aprovada' else 'recusada' end,
    'Sua solicitação de ' || v_sol.tipo || ' (' || to_char(v_sol.inicio, 'DD/MM/YYYY') ||
    ') foi ' || case when p_aprovar then 'aprovada' else 'recusada' end || '.' ||
    coalesce(' Observação: ' || nullif(trim(p_resposta), ''), ''));
  if v_sol.colega_user_id is not null then
    perform public.escala_notificar(v_sol.colega_user_id,
      'Troca ' || case when p_aprovar then 'aprovada' else 'recusada' end,
      'A troca com ' || v_nome || ' em ' || to_char(v_sol.inicio, 'DD/MM/YYYY') ||
      ' foi ' || case when p_aprovar then 'aprovada' else 'recusada' end || '.');
  end if;
end $$;

create or replace function public.escala_solicitacao_cancelar(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.escala_solicitacoes set status = 'cancelada', atualizado_em = now()
   where id = p_id and solicitante_id = auth.uid()
     and status in ('pendente_colega','pendente_admin');
  if not found then raise exception 'Solicitação não pode ser cancelada.'; end if;
end $$;

revoke execute on function public.escala_notificar(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.escala_notificar_admins(text, text) from public, anon, authenticated;
revoke execute on function public.escala_solicitacao_criar(text, date, date, uuid, text) from public, anon;
revoke execute on function public.escala_solicitacao_responder_colega(uuid, boolean) from public, anon;
revoke execute on function public.escala_solicitacao_decidir(uuid, boolean, text) from public, anon;
revoke execute on function public.escala_solicitacao_cancelar(uuid) from public, anon;
grant execute on function public.escala_solicitacao_criar(text, date, date, uuid, text) to authenticated;
grant execute on function public.escala_solicitacao_responder_colega(uuid, boolean) to authenticated;
grant execute on function public.escala_solicitacao_decidir(uuid, boolean, text) to authenticated;
grant execute on function public.escala_solicitacao_cancelar(uuid) to authenticated;

commit;
