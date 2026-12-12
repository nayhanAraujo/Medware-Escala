# Medware Escala — histórico e continuidade

Atualizado em 08/12/2026.

## Objetivo
Sistema interno de gestão de escalas com consulta por técnicos e edição por administradores.

## Arquitetura
- Frontend HTML/CSS/JavaScript hospedado no Tiiny Host.
- Supabase Auth, PostgreSQL, RLS e Edge Functions.
- GitHub para versionamento. Repositório público: não incluir imagens da equipe, dados pessoais, credenciais ou configuração de produção.

## Histórico
- 1.0: três modelos de escala, autenticação, impressão e histórico.
- 2.0: painel, tema claro/escuro, interface responsiva, área individual, calendário, notificações e versões. Banco ampliado com tabelas de colaboradores, calendário, versões, notificações e leituras. RPC escala_publicar_v2 para gravação transacional e validação.
- 2.1: atualização confirmada pelo Tiiny Host em 08/12/2026, fora de modo de prévia. Central de usuários em modal, com criação, pesquisa, edição de e-mail, redefinição de senha, perfil, ativação/desativação, último acesso e auditoria. Edge Function escala-admin implantada com verificação de JWT e autorização administrativa.

## Segurança
Chaves privilegiadas exclusivamente no servidor. A função administrativa verifica identidade e papel no banco. Senhas novas de no mínimo 12 caracteres. Não registrar senhas em auditoria. Não alterar o próprio perfil ou desativar a própria conta. RLS nas tabelas novas.

## Validação
O salvamento transacional foi testado com rollback; registros originais permaneceram preservados na verificação anterior. A publicação 2.1 foi confirmada pela API de hospedagem; ainda não houve teste autenticado de ponta a ponta da interface. Não confundir implantação com homologação.

## Pendências
- Testar login, permissões, criação de conta de teste, redefinição, alteração de perfil, auditoria e negativa de acesso a técnicos.
- Implementar alteração de nome e encerramento forçado de sessões; revisar proteção contra perda de administradores e consistência da auditoria.
- Revisar cadastro de novos colaboradores versus inclusão efetiva nas escalas.
- Separar frontend em arquivos e testar publicação ZIP, se desejado.
- Manter cópia integral privada de cada versão publicada; este repositório público deve conter somente código sanitizado.
- Revisar segurança e recuperação antes de novas publicações.

## Rotina de manutenção
Registrar versão, alterações, testes e pendências neste arquivo a cada atualização. Preservar backup e dados existentes; validar antes de publicar.

## 2.1.1
Estrutura modular preparada e versionada. Página administrativa independente. Configuração pública genérica; implantação deve injetar configuração de produção. Homologação autenticada pendente.

## 2.1.2
Correção de tela administrativa em branco: isolamento de escopo, mensagens de carregamento/erro, invalidação de cache. Causa exata não confirmada no navegador.

## 2.2 — Mobile First
Regra permanente solicitada pelo responsável: toda alteração deve priorizar celulares. Navegação, cartões, calendário, notificações e administração adaptados. Testes de sintaxe e referências locais previstos; homologação visual/autenticada deve ocorrer antes de considerar a versão validada. Nenhuma alteração de dados ou permissões nesta atualização de interface.

## Política de liberação — 08/12/2026
Responsável aprovou três homologações obrigatórias (visual, funcional e segurança) antes de toda nova publicação. Mobile First, GitHub como fonte principal e registro de evidências por commit. Ver HOMOLOGACAO.md. A versão 2.2 permanece com homologação pendente; não houve nova publicação nesta alteração documental.

## 2.3 RC — notificações
Desenvolvimento isolado em feature/notificacoes-2.3; sem alteração em produção. WhatsApp não incluído. Push exige configuração segura, testes e agendamento. Ver docs/NOTIFICACOES.md.

## Aprovação de escopo 2.3 — 08/12/2026
Nayhan aprovou a versão 2.3 e suas melhorias de notificações. Aprovação de escopo registrada; não equivale a homologação visual, funcional ou de segurança. Migração e serviço push ainda não ativados. Publicação em produção condicionada à evidência das três homologações conforme HOMOLOGACAO.md.

## 2.3 RC — central de avisos e navegação mobile
Escopo ampliado por solicitação do responsável: ícones SVG locais, sino no cabeçalho, prioridades, janela de aviso, ciência explícita, leitura em lote (exceto ciência), histórico e relatório nominal da equipe atual, agendamento e expiração. Migração candidata e worker ajustados. Não houve implantação em produção; homologações permanecem pendentes.

## Autorização de produção 2.3 — 08/12/2026
Responsável Nayhan aprovou explicitamente a homologação e solicitou publicação da 2.3 após receber relatório parcial. Liberação excepcional autorizada; não equivale à execução dos testes pendentes nem altera a política geral. Push e WhatsApp adiados. Reversão: artefato web 2.2 do commit cba5cd535871aa0bcaf86c9b582a74455321023f, mantendo banco aditivo. Publicação a confirmar pelo host.

## 2.3.1 RC — cards recolhidos
Solicitação de 10/12/2026: recolher horários por técnico e expandir sob demanda. Mantida expansão independente, preservada durante renderização e edição. Sem mudança no banco. Candidato em feature/cards-recolhidos-2.3.1; publicação condicionada à homologação.

## Liberação 2.3.1 — 10/12/2026
Responsável solicitou expressamente publicação após divulgação das limitações dos testes. Escopo restrito a cards de escala. Testes isolados em Chromium e dados fictícios: cinco larguras, dois temas, expansão, edição, teclado e impressão; integração integral e segurança não homologadas. Sem alteração no Supabase. Reversão: ZIP 2.3 do commit 368950efc6446d3d5d67369882c817f78a91651a. Publicação sujeita à confirmação do host.

## 2.3.2 RC
Relato de cadastro sem resposta. Banco com sete usuários e zero criações auditadas; chamadas administrativas recentes HTTP 200, sem confirmação de tentativa de criação. Ajuste defensivo do formulário; causa exata ainda não reproduzida. Sem mudanças de backend ou banco. Homologação e publicação pendentes.

## Liberação 2.3.2
Responsável solicitou publicação após ciência das pendências. Cinco testes simulados de formulário aprovados: validação, falha de servidor, duplo envio, sucesso e falha de atualização da lista. Causa original não reproduzida; cadastro real, visual em dispositivo e homologação integral pendentes. Sem mudanças no banco ou Edge Function. Reversão pelo ZIP 2.3.1 do commit 036d60998d7ce3d8fd6d1abc473f22e2367b7dbd. Liberação excepcional solicitada; não altera política geral.

## 2.4 RC
Recuperação e alteração de senha implementadas em branch isolada. Sem envio real, configuração de Auth ou publicação. Homologação obrigatória pendente. Ver docs/RECUPERACAO.md.

## Liberação 2.4
Responsável solicitou publicação após ciência da homologação parcial. SMTP Gmail e URL de retorno configurados por ele. Onze testes funcionais simulados aprovados, sintaxe e referências de 15 arquivos validadas. Entrega real, integração Auth, expiração, reutilização, revisão visual e segurança integral pendentes. Alertas preexistentes do Supabase permanecem. Liberação excepcional não altera política geral. Reversão pelo ZIP 2.3.2 do commit 6d735c44050ed7b0caa95649e7af5571f04eb7f0, preservando banco e Auth. Não houve alteração de dados, configuração ou credenciais nesta publicação.

## Correções de segurança — 12/12/2026
Verificação da produção 2.4.1 RC e do projeto Supabase com autorização do responsável. Navegação autenticada somente leitura aprovada como administrador; perfil técnico, celular e fluxos de escrita continuam pendentes da homologação integral. Correções aplicadas direto no Supabase e confirmadas por releitura: cadastro público do Auth fechado, senha mínima de 12 caracteres e revogação do `EXECUTE` anônimo de `escala_role()`/`escala_log()` (migração `20261212141000_revoke_anon_function_execute.sql`). Proteção contra senhas vazadas bloqueada por exigir plano Pro. Pendências restantes: decidir sobre a `escala-push` sem verificação de JWT, tratar o histórico Git antigo com dados nominativos e confirmar as 2 pessoas sem folga de fim de ano.

## Exclusão da escala-push — 12/12/2026
Continuação das correções de segurança desta data. A Edge Function `escala-push`, publicada sem verificação de JWT, foi inspecionada: exigia segredo de worker não configurado e respondia 401 a qualquer chamada, sem agendador, inscrições ou entregas. Por decisão do responsável, foi excluída do Supabase, restando somente a `escala-admin` com verificação de JWT. Código preservado no repositório; push continua fora do escopo de produção e só deve ser ativado com segredos, agendamento, revisão de segurança e homologação. Pendência de decidir sobre a `escala-push` encerrada.

## 2.4.2 RC — diálogos do app (não publicada)
Na homologação de escrita de 12/12/2026, os diálogos nativos `prompt`/`confirm` bloquearam a automação (rascunho, exclusão de evento e envio de comunicado). Por decisão do responsável, foram substituídos por modais do app em `js/dialogos.js`, reutilizando o elemento `dialog` e o CSS existentes, com versão exibida 2.4.2 RC. Candidato aguardando homologação visual, funcional e de segurança; publicação no Tiiny Host somente após aprovação. Com os modais, retestar publicação/restauração de versões e comunicado com ciência.

## 2.4.3 RC — instalação como app
A 2.4.2 RC foi publicada em produção em 12/12/2026 e homologada com dados [TESTE] (rascunho, publicação, calendário, comunicado com ciência; limpeza conferida no banco). Os comentários do Tiiny foram desativados no painel. A 2.4.3 RC completa a instalação como PWA: ícones PNG 192/512 e maskable gerados do ícone atual, apple-touch-icon, metadados iOS, registro permanente do service worker e botão "Instalar app" (`js/instalar.js`). Push continua fora do escopo de produção.

## 2.4.4 RC — ajustes visuais e qualidade
A 2.4.3 RC (instalação como app) foi publicada em produção em 12/12/2026. A 2.4.4 RC, primeira etapa do roadmap registrado na Central, corrige os ajustes visuais observados na homologação: login desktop, flash de login ao restaurar sessão, espaçamento em Versões e rascunhos, sobreposição no histórico de comunicados e preservação da pesquisa na lista de usuários. A seção Versões e rascunhos fica restrita a administradores.

## 2.5.0 RC — minha semana, PDF e calendário
Segunda etapa do roadmap. O Resumo passa a mostrar a semana atual do usuário com datas, hoje destacado, eventos do calendário e total de horas. Novos botões geram .ics das próximas 8 semanas (pulando folgas/feriados cadastrados) e PDF da escala ativa ou da minha semana, gerados no navegador sem biblioteca externa (`js/exportar.js`).

## 2.5.1 RC — layout da Administração
Refatoração visual da Administração pedida pelo responsável, antes da 2.6: indicadores, busca com filtros, cartões com iniciais e selos, ações uniformes e auditoria legível, mantendo os fluxos e a Edge Function existentes.
- 12/12/2026: 2.6.0 RC — solicitações completas (folga/férias/troca com aceite do colega), tabela `escala_solicitacoes` com RLS e decisões por RPC aplicadas em produção.
