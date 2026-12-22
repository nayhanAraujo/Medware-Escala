-- Publicação aceita horário 09:00-18:00 na Escala 1 (8h líquidas).
begin;
CREATE OR REPLACE FUNCTION public.escala_publicar_v2(p_escala integer, p_dados jsonb, p_titulo text)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r record; j jsonb; v text; total numeric; i integer; n integer; versao uuid; existentes integer;
begin
 if public.escala_role() is distinct from 'admin' then raise exception 'Acesso negado'; end if;
 if p_escala is null or p_escala not between 1 and 3 or jsonb_typeof(p_dados) is distinct from 'array' or nullif(trim(p_titulo),'') is null then raise exception 'Dados invalidos'; end if;
 perform pg_advisory_xact_lock(88742,p_escala);
 select count(*) into existentes from public.escala_rows where escala=p_escala;
 if existentes=0 or jsonb_array_length(p_dados)<>existentes then raise exception 'Quantidade de registros incorreta'; end if;
 if (select count(distinct x->>'id') from jsonb_array_elements(p_dados) x)<>existentes then raise exception 'IDs duplicados'; end if;
 for j in select value from jsonb_array_elements(p_dados) loop
 select * into r from public.escala_rows where id=(j->>'id')::bigint and escala=p_escala;
 if not found or r.tecnico is distinct from j->>'tecnico' or jsonb_typeof(j->'dias') is distinct from 'array' or jsonb_array_length(j->'dias')<>5 then raise exception 'Registro invalido'; end if;
 total:=0;
 for v in select value from jsonb_array_elements_text(j->'dias') loop
 if v is null or not (v=any(case p_escala when 1 then array['17:00','18:00','09:00-18:00'] when 2 then array['16:30','18:00'] else array['16:00','18:00','18:00*'] end)) then raise exception 'Horario invalido'; end if;
 total:=total+case v when '17:00' then 8 when '16:30' then 7.5 when '16:00' then 7 when '18:00' then 9 else 8 end;
 end loop;
 if total<>(case when p_escala=3 then 40 else 42 end) then raise exception 'Carga horaria incorreta'; end if;
 if p_escala=3 and (select count(*) from jsonb_array_elements_text(j->'dias') x where x='18:00*')<>1 then raise exception 'Almoco incorreto'; end if;
 if p_escala>1 and r.tecnico='Douglas' and (j->'dias'->>1 like '18%' or j->'dias'->>3 like '18%') then raise exception 'Douglas: terca e quinta'; end if;
 end loop;
 if p_escala>1 then
 for i in 0..4 loop
 select count(*) into n from jsonb_array_elements(p_dados) x where x->'dias'->>i not like '18%';
 if n>3 or existentes-n<4 then raise exception 'Cobertura insuficiente'; end if;
 if (select count(*) from jsonb_array_elements(p_dados) x where x->>'tecnico' in ('Adriano','Arão') and x->'dias'->>i not like '18%')>1 then raise exception 'Conflito Adriano e Arao'; end if;
 if p_escala=3 and (select count(*) from jsonb_array_elements(p_dados) x where x->'dias'->>i='18:00*')>2 then raise exception 'Almoco simultaneo'; end if;
 end loop; end if;
 for j in select value from jsonb_array_elements(p_dados) loop
 update public.escala_rows set dias=j->'dias' where id=(j->>'id')::bigint and escala=p_escala and dias is distinct from j->'dias';
 end loop;
 update public.escala_versoes set estado='arquivada' where escala=p_escala and estado='publicada';
 insert into public.escala_versoes(escala,titulo,estado,dados) select p_escala,p_titulo,'publicada',jsonb_agg(to_jsonb(s) order by tecnico) from public.escala_rows s where escala=p_escala returning id into versao;
 insert into public.escala_notificacoes(titulo,mensagem) values('Escala '||p_escala||' atualizada',p_titulo);
 return versao;
end $function$
;
commit;
