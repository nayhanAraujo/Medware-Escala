-- Correção do resumo do dia: quem está de folga/férias/ausência sai da lista
-- de horários; feriado de equipe vira "sem expediente". Mesma chave/URL.
begin;
create or replace function public.escala_resumo_dia(p_chave text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_dow int := extract(isodow from v_hoje);
  v_dias text[] := array['segunda','terça','quarta','quinta','sexta','sábado','domingo'];
  v_grupos text; v_folgas text; v_pend int; v_feriado text;
begin
  if encode(sha256(coalesce(p_chave,'')::bytea), 'hex') <> 'fc05cadfb701364c96c24a45f7b4148dd6d25517b64e818cbcea5bff457dd4ff' then
    raise exception 'chave inválida';
  end if;
  if v_dow > 5 then
    return 'Medware Escala: hoje é ' || v_dias[v_dow] || ' (' || to_char(v_hoje,'DD/MM') || '), sem expediente.';
  end if;
  select coalesce(titulo,'Feriado') into v_feriado from public.escala_calendario
   where tipo='feriado' and colaborador_id is null and inicio <= v_hoje and fim >= v_hoje limit 1;
  if v_feriado is not null then
    return 'Medware Escala: hoje (' || v_dias[v_dow] || ' ' || to_char(v_hoje,'DD/MM') || ') é feriado (' || v_feriado || '), sem expediente.';
  end if;
  select string_agg('saem às ' || saida || ': ' || nomes, '; ' order by saida) into v_grupos
  from (select r.dias->>(v_dow-1) as saida, string_agg(r.tecnico, ', ' order by r.tecnico) as nomes
        from public.escala_rows r where r.escala = 1
          and not exists (select 1 from public.escala_calendario e
                          join public.escala_colaboradores c on c.id = e.colaborador_id
                          where c.nome = r.tecnico and e.tipo in ('folga','ferias','ausencia','feriado')
                            and e.inicio <= v_hoje and e.fim >= v_hoje)
        group by 1) g;
  select string_agg(coalesce(c.nome,'Equipe') || ' (' || e.tipo || ')', ', ') into v_folgas
  from public.escala_calendario e left join public.escala_colaboradores c on c.id = e.colaborador_id
  where e.inicio <= v_hoje and e.fim >= v_hoje and e.tipo <> 'troca';
  select count(*) into v_pend from public.escala_solicitacoes where status like 'pendente%';
  return 'Escala de hoje (' || v_dias[v_dow] || ' ' || to_char(v_hoje,'DD/MM') || '): ' || coalesce(v_grupos,'ninguém em expediente') || '.'
    || case when v_folgas is not null then ' Folga/ausência: ' || v_folgas || '.' else ' Sem folgas hoje.' end
    || case when v_pend > 0 then ' Solicitações pendentes: ' || v_pend || '.' else '' end;
end $$;
commit;
