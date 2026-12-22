-- Resumos do bot: horário 09:00-18:00 agrupado como 'horário 09:00–18:00'.
begin;
CREATE OR REPLACE FUNCTION public.escala_resumo_dia(p_chave text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_dow int := extract(isodow from v_hoje);
  v_dias text[] := array['segunda','terça','quarta','quinta','sexta','sábado','domingo'];
  v_grupos text; v_folgas text; v_pend int; v_feriado text;
begin
  if encode(sha256(coalesce(p_chave,'')::bytea), 'hex') <> 'cca0bc1b67c7cd8cd5759c10bea3d8c876226e58ee986b0273978b6c74d41df2' then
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
  select string_agg(case when saida like '%-%' then 'horário ' || replace(saida,'-','–') else 'saem às ' || saida end || ': ' || nomes, '; ' order by saida) into v_grupos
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
end $function$
;
CREATE OR REPLACE FUNCTION public.escala_resumo_semana(p_chave text, p_inicio date DEFAULT NULL::date)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_ini date := coalesce(p_inicio, (now() at time zone 'America/Sao_Paulo')::date);
  v_dia date; v_dow int; v_linhas text[] := '{}';
  v_dias text[] := array['segunda','terça','quarta','quinta','sexta','sábado','domingo'];
  v_grupos text; v_folgas text; v_feriado text;
begin
  if encode(sha256(coalesce(p_chave,'')::bytea), 'hex') <> 'cca0bc1b67c7cd8cd5759c10bea3d8c876226e58ee986b0273978b6c74d41df2' then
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
      select string_agg(case when saida like '%-%' then 'horário ' || replace(saida,'-','–') else 'saem às ' || saida end || ': ' || nomes, '; ' order by saida) into v_grupos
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
end $function$
;
commit;
