-- Resumo do dia para bot externo (Teams via Grokbot): RPC protegida por chave
-- (somente o hash fica no banco/repositório). Retorna texto pronto para envio.
begin;
create or replace function public.escala_resumo_dia(p_chave text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_dow int := extract(isodow from v_hoje);
  v_dias text[] := array['segunda','terça','quarta','quinta','sexta','sábado','domingo'];
  v_grupos text; v_folgas text; v_pend int;
begin
  if encode(sha256(coalesce(p_chave,'')::bytea), 'hex') <> 'fc05cadfb701364c96c24a45f7b4148dd6d25517b64e818cbcea5bff457dd4ff' then
    raise exception 'chave inválida';
  end if;
  if v_dow > 5 then
    return 'Medware Escala: hoje é ' || v_dias[v_dow] || ' (' || to_char(v_hoje,'DD/MM') || '), sem expediente.';
  end if;
  select string_agg('saem às ' || saida || ': ' || nomes, '; ' order by saida) into v_grupos
  from (select dias->>(v_dow-1) as saida, string_agg(tecnico, ', ' order by tecnico) as nomes
        from public.escala_rows where escala = 1 group by 1) g;
  select string_agg(coalesce(c.nome,'Equipe') || ' (' || e.tipo || ')', ', ') into v_folgas
  from public.escala_calendario e left join public.escala_colaboradores c on c.id = e.colaborador_id
  where e.inicio <= v_hoje and e.fim >= v_hoje;
  select count(*) into v_pend from public.escala_solicitacoes where status like 'pendente%';
  return 'Escala de hoje (' || v_dias[v_dow] || ' ' || to_char(v_hoje,'DD/MM') || '): ' || v_grupos || '.'
    || case when v_folgas is not null then ' Folga/ausência: ' || v_folgas || '.' else ' Sem folgas hoje.' end
    || case when v_pend > 0 then ' Solicitações pendentes: ' || v_pend || '.' else '' end;
end $$;
revoke execute on function public.escala_resumo_dia(text) from public;
grant execute on function public.escala_resumo_dia(text) to anon, authenticated;
commit;
