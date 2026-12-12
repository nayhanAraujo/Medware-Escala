-- 2.6.1: calendário aceita eventos de troca de horário aprovados.
-- Causa do erro na homologação da 2.6.0: check de tipo não incluía 'troca'.
begin;
alter table public.escala_calendario drop constraint escala_calendario_tipo_check;
alter table public.escala_calendario add constraint escala_calendario_tipo_check
  check(tipo in ('ferias','folga','ausencia','feriado','troca'));
commit;
