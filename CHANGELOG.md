# Histórico de versões

## 2.1.1 — 08/12/2026
- Páginas de escala e administração separadas.
- CSS, configuração e JavaScript independentes.
- Central administrativa utiliza Edge Function existente.
- Validações específicas de pessoas permanecem no banco; frontend público não contém nomes ou foto.
- Testes de ponta a ponta e publicação ZIP a confirmar.

## 2.1.2
- Isola o JavaScript administrativo e exibe etapas de carregamento e erros, inclusive falhas de arquivos e respostas da função.
- Homologação autenticada pendente.

## 2.2
- Navegação móvel, cards de escala e opção de tabela, calendário mensal interativo, indicador de avisos não lidos, cards de usuários com ações recolhíveis, formulários administrativos em modais e alvos de toque maiores.
- Mobile First como regra permanente.
- Homologação visual e autenticada pendente.

## Política de qualidade — 08/12/2026
- Homologação visual, funcional e de segurança obrigatórias antes de cada publicação.
- Critérios, evidências e bloqueio operacional documentados em HOMOLOGACAO.md.

## 2.3 RC — notificações
- Caixa de entrada com destinatário individual ou equipe, filtro de não lidos e atualização Realtime com fallback periódico.
- Service worker, manifest, consentimento de push e worker de entrega genérica preparados.
- Candidato não publicado: migração, VAPID, agendamento e homologações pendentes.

### 2.3 RC — refinamento visual e gestão de avisos
Ícones de navegação, sino com contador, cards por prioridade, modal de ciência, leitura em lote de avisos comuns, histórico e relatório, agendamento e validade. Sem publicação.

## 2.3 — liberação autorizada
Central de notificações internas e navegação com ícones. Push e WhatsApp adiados. Autorização do responsável com pendências técnicas registradas em docs/homologacoes/2.3-2026-12-08.md.

## 2.3.1
Cards dos técnicos recolhidos por padrão, expansão individual ao toque, estado preservado durante edição, acessibilidade por teclado. Tabela e impressão mantidas. Testes isolados aprovados; liberação solicitada pelo responsável com pendências de integração e segurança registradas.

## 2.3.2
Cadastro administrativo com envio explícito por formulário, validação por campo, feedback visível, bloqueio de duplo envio e distinção entre falha de cadastro e falha de atualização da lista.

## 2.4
Recuperação de senha por e-mail, alteração autenticada com confirmação da senha atual, telas Mobile First e template de e-mail. SMTP e URL configurados pelo responsável, entrega real ainda não verificada.

## 2.4.1 RC — Escala de fim de ano e calendário (11/12/2026)
- Candidato baseado no commit `9b60512abd6abe433226120a7e9888938b72ce4e`.
- Quarta aba de escala, destinada às folgas de Natal e Ano-Novo; visualizações em tabela e cartões.
- Calendário de dias úteis, consulta da equipe e horários do dia selecionado, destaque do período de fim de ano.
- Seções recolhíveis, melhorias de contraste em tema escuro e ajustes responsivos.
- Configuração do frontend com chave publicável do projeto existente. Regra de fluxo Git do Cursor adicionada.
- Revisão inicial: sintaxe de `js/app.js` aprovada. Identificado bloqueio de segurança/privacidade: dados nominativos e justificativas individuais estão incorporados ao JavaScript público. Devem ser mantidos no servidor, conforme README e HOMOLOGACAO.md. Revisar também a seção Versões/rascunhos, ausente no novo fluxo, e a sobreposição de eventos do calendário no período de fim de ano.
- Publicação bloqueada até correção e aprovação das homologações visual, funcional e de segurança. A identificação exibida no frontend ainda é 2.4; 2.4.1 RC é a classificação deste candidato no histórico, não uma versão publicada.

### Correções do candidato 2.4.1 RC
- Dados nominativos e justificativas retirados do JavaScript atual; folgas de fim de ano consultadas em `escala_calendario`, com RLS existente e título genérico. Nenhuma justificativa individual foi transferida. O histórico Git anterior ainda contém as informações e requer avaliação de privacidade/remediação.
- Restauradas versões e rascunhos com RPC de publicação existente, restrita às escalas semanais e aos administradores.
- Calendário prioriza eventos de ausência e feriados; identificação 2.4.1 RC na página principal.
- Banco ainda não contém folgas para o período: cadastro autorizado e conferência de identidades são necessários antes de considerar a escala completa. Sintaxe do JavaScript verificada; homologações visual, funcional e de segurança completas pendentes. Sem deploy.

### Publicação 2.4.1 RC — 11/12/2026
- Deploy excepcional autorizado pelo responsável, com pendências de homologação integral expressamente registradas. Tiiny Host confirmou atualização de `escalamedware.tiiny.site` em produção, sem modo prévia.
- Artefato: 15 arquivos do commit `3950ad19847c1bc06c3115b84daa032dc5bd93dc`, ZIP de 71.443 bytes, CRCs conferidos, sintaxe JavaScript e referências locais verificadas.
- Evidências anteriores: 10/10 cenários visuais de componentes, 12/12 testes isolados de calendário, RLS ativo nas 12 tabelas e acesso anônimo direto bloqueado. Homologação integral, navegação autenticada pós-deploy, revisão de funções privilegiadas, proteção de senhas e tratamento do histórico Git permanecem pendentes. Não declarar aprovação integral.

## Correções de segurança — 12/12/2026
- Verificação somente leitura da produção 2.4.1 RC e do banco: navegação autenticada de administrador aprovada, RLS ativo nas 12 tabelas, sem grants para `anon` e folgas de fim de ano conferidas na tela e no banco.
- Auth: cadastro público fechado (`disable_signup=true`) e senha mínima elevada para 12 caracteres, confirmados por releitura da configuração. Proteção contra senhas vazadas não pôde ser ativada: o recurso exige plano Pro ou superior.
- Banco: revogado `EXECUTE` de `anon` em `public.escala_role()` (mantido para `authenticated`, uso normal do app) e de `public`, `anon` e `authenticated` em `public.escala_log()` (função de gatilho do histórico). Advisors de segurança não apontam mais funções executáveis sem login; login de administrador testado em produção depois da revogação.
- Migração registrada em `supabase/migrations/20261212141000_revoke_anon_function_execute.sql`, já aplicada em produção nesta data. Sem alteração de frontend, dados ou versão exibida; homologação integral continua pendente.

## Exclusão da Edge Function escala-push — 12/12/2026
- Inspeção da `escala-push` (publicada com `verify_jwt=false`): o código exige `Authorization: Bearer` igual ao segredo `PUSH_WORKER_SECRET`, que não estava configurado no projeto (nem as chaves VAPID), de modo que toda chamada recebia 401. Sem agendador no banco, sem inscrições push e sem entregas registradas: função inerte, fora do escopo de produção.
- Por decisão do responsável, a função foi excluída do projeto Supabase nesta data e conferido que restou apenas a `escala-admin` (ativa, com verificação de JWT). O código permanece versionado em `supabase/functions/escala-push/`; eventual ativação do push exige republicação com segredos fortes, agendamento e revisão de segurança e homologação.
- Sem alteração de frontend, dados ou versão exibida.

## 2.4.2 RC — diálogos do app (não publicada)
- Substituídos os diálogos nativos do navegador (`prompt`, `confirm` e `alert`) por modais do próprio app (`js/dialogos.js`, elemento `dialog` no padrão visual existente, botões uniformes e alvos de toque de 48px): título do rascunho, confirmação de publicação de versão, exclusão de evento do calendário, confirmação de envio de comunicado e avisos de erro.
- Motivação: os diálogos nativos não são acessíveis à automação de homologação e fogem do padrão visual Mobile First.
- Sintaxe JavaScript verificada e comportamento dos diálogos testado isoladamente (confirmar, cancelar, digitar título, fechar com Esc e aviso). Homologação visual, funcional e de segurança pendente antes de publicar; sem alteração de banco ou dados.

## 2.4.3 RC
- Instalação como app (PWA): ícones PNG 192/512 e maskable, apple-touch-icon, metadados iOS, service worker registrado sempre e botão "Instalar app" no menu (prompt nativo no Android/Chrome; orientação de "Adicionar à Tela de Início" no iPhone).
- Rótulo de versão da administração atualizado para 2.4.3 RC.

## 2.4.4 RC
- Pacote de ajustes visuais: login centralizado com botão de largura total; tela de login não pisca mais ao restaurar a sessão (estado "Carregando…" até confirmar); botões de Versões e rascunhos em linha própria com espaçamento; histórico de comunicados sem sobreposição do botão "Quem leu / pendentes"; pesquisa de usuários preservada ao atualizar a lista após criar/desativar.
- Seção "Versões e rascunhos" passa a ser exibida apenas para administradores.

## 2.5.0 RC
- "Minha semana" no Resumo: dias da semana atual com datas, destaque para hoje, folgas/feriados do calendário e total de horas previsto.
- Botão "Adicionar ao meu calendário": gera arquivo .ics com os próximos 8 semanas de expediente (seg–sex), pulando feriados, folgas, férias e ausências cadastrados.
- Exportação em PDF sem biblioteca externa: "Exportar PDF" da escala ativa (inclui fim de ano) e "Exportar minha semana em PDF".

## 2.5.1 RC
- Administração refatorada: cabeçalho com ações, indicadores (total, ativos, administradores, inativos), busca com filtros rápidos (todos/ativos/inativos/administradores/técnicos), cartões de usuário com iniciais, selos de perfil/status, e-mail e último acesso, ações agrupadas em grade uniforme e auditoria em lista legível.
- CSS da página de administração atualizado (estava com cache antigo).
- Menu da navegação móvel vira folha inferior (bottom sheet) com conta, instalar app, tema, gerenciar usuários, alterar senha e sair; a barra de ações do topo fica só no desktop.

## 2.6.0 RC
- Solicitações de folga/férias e troca de horário com aceite do colega e aprovação do administrador, com alerta de cobertura, comunicados automáticos e lançamento aprovado no calendário (migração `20261212162000_solicitacoes_26.sql`).

## 2.6.1 RC
- Correções da homologação: calendário aceita tipo `troca` (aprovação da troca falhava) e campo Fim oculto deixa de ser obrigatório no envio da troca; mensagens de erro com texto de reserva.
- Resumo do dia para bot externo (Teams via Grokbot): RPC `escala_resumo_dia` protegida por chave (hash no banco), retorna texto pronto com saídas, folgas e solicitações pendentes.
- 2.6.2 RC: horário 09:00–18:00 na Escala 1 (entrada às 09:00, 8h líquidas), exibido em tabela, cards, Minha semana, PDF e calendário (.ics); resumos do bot agrupam esse horário separadamente.
