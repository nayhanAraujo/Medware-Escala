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
