-- Resumo semanal para o bot (Teams via Grokbot): mesma chave do resumo do dia.
-- Devolve texto com cada dia útil de p_inicio até a sexta da mesma semana.
begin;
create or replace function public.escala_resumo_semana(p_chave text, p_inicio date default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_ini date := coalesce(p_inicio, (now() at time zone 'America/Sao_Paulo')::date);
  v_dia date; v_dow int; v_linhas text[] := '{}';
  v_dias text[] := array['segunda','terça','quarta','quinta','sexta','sábado','domingo'];
  v_grupos text; v_folgas text; v_feriado text;
begin
  if encode(sha256(coalesce(p_chave,'')::bytea), 'hex') <> 'fc05cadfb701364c96c24a45f7b4148dd6d25517b64e818cbcea5bff457dd4ff' then
    raise exception 'chave inválida';
  end if;
  v_dia := v_ini;
  while extract(isodow from v_dia) <= 5 loop
    v_dow := extract(isodow from v_dia);
    select coalesce(titulo,'Feriado') into v_feriado from public.escala_calendario
     where tipo='feriado' and colaborador_id is null and inicio <= v_dia and fim >= v_dia limit 1;
    if v_feriado is not null then
      v_linhas := v_linhas || (initcap(v_dias[v_dow]) || ' ' || to_char(v_dia,'DD/MM') || ': feriado (' || v_feriado || '), sem expediente.');
    else
      select string_agg('saem às ' || saida || ': ' || nomes, '; ' order by saida) into v_grupos
      from (select r.dias->>(v_dow-1) as saida, string_agg(r.tecnico, ', ' order by r.tecnico) as nomes
            from public.escala_rows r where r.escala = 1
              and not exists (select 1 from public.escala_calendario e
                              join public.escala_colaboradores c on c.id = e.colaborador_id
                              where c.nome = r.tecnico and e.tipo in ('folga','ferias','ausencia','feriado')
                                and e.inicio <= v_dia and e.fim >= v_dia)
            group by 1) g;
      select string_agg(coalesce(c.nome,'Equipe') || ' (' || e.tipo || ')', ', ') into v_folgas
      from public.escala_calendario e left join public.escala_colaboradores c on c.id = e.colaborador_id
      where e.inicio <= v_dia and e.fim >= v_dia and e.tipo <> 'troca';
      v_linhas := v_linhas || (initcap(v_dias[v_dow]) || ' ' || to_char(v_dia,'DD/MM') || ': ' || coalesce(v_grupos,'ninguém em expediente') || '.'
        || case when v_folgas is not null then ' Folga/ausência: ' || v_folgas || '.' else '' end);
    end if;
    v_dia := v_dia + 1;
  end loop;
  if array_length(v_linhas,1) is null then
    return 'Medware Escala: sem dias úteis restantes nesta semana.';
  end if;
  return 'Escala da semana:' || chr(10) || array_to_string(v_linhas, chr(10));
end $$;
revoke execute on function public.escala_resumo_semana(text, date) from public;
grant execute on function public.escala_resumo_semana(text, date) to anon, authenticated;
commit;
