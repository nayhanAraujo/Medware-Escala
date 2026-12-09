# Notificações 2.3 — candidato
- Destinatário null = equipe; UUID = pessoa. Administrador consulta todos os comunicados para gestão, mas contador e leitura individual abrangem somente os destinados a ele ou à equipe.
- Realtime em INSERT, com atualização a cada 30 segundos quando visível e ao voltar à página. Não é garantia de entrega instantânea.
- Web Push: consentimento explícito do navegador, inscrição individual por dispositivo, desativação e tentativa de remoção no logout. Mensagem genérica, sem nomes, horários ou conteúdo interno na tela bloqueada.
- Não enviar WhatsApp, e-mail ou qualquer mensagem externa automática.
## Pré-requisitos de implantação (somente após homologação)
1. Aplicar migration em projeto de teste com dados fictícios; verificar RLS de destinatário e leitura.
2. Gerar par VAPID único em ambiente seguro. Configurar VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY e PUSH_WORKER_SECRET apenas como segredos do servidor. No frontend inserir somente a chave VAPID pública.
3. Implantar escala-push com verify_jwt=false APENAS porque valida segredo exclusivo no corpo; configurar cron com segredo em Vault, nunca no código público. O worker só aceita POST com segredo. Testar tentativa sem segredo e com segredo inválido.
4. Testar navegador Android, desktop, iOS instalado na tela inicial; validar ícones e manifest, permissão negada, inscrição, logout, troca de usuário, revogação e endpoint expirado. Não usar contas reais para testes.
5. Testar volume, tempo limite e falhas: worker inicial tem limites de 100 avisos/500 inscrições, janela 24h, claim único; sem retentativa automática após falha. Revisar paginação, retenção, corrida de logout/envio e lista de hosts antes de produção.
6. Aprovar visual, funcional e segurança e gerar ZIP do commit incluindo sw.js, manifest, ícone e js/notificacoes.js. Não publicar enquanto qualquer aprovação estiver pendente.
## Estado
Código candidato e validações estáticas; não há migração aplicada, worker implantado, chaves ou cron configurados. Sem homologação em navegador ou entrega real. A versão 2.2 permanece em produção.

## Ampliação da central
Prioridades informativa, importante e urgente; janela de prioridade por montagem da caixa, com opção de consultar depois. Ciência explícita registrada separadamente no campo ciencia; leitura em lote não confirma ciência. Histórico administrativo inclui avisos futuros e expirados; técnicos só consultam avisos vigentes destinados a eles. Agendamento em horário local convertido para UTC, disponibilização na consulta periódica; worker respeita publicação e validade. Relatório usa equipe atualmente vinculada, não snapshot histórico. Testar fronteiras de horário, RLS, expiração, múltiplos avisos, ciência e cache; nenhuma migração executada.
