# Política obrigatória de homologação e publicação

Aprovada em 08/12/2026. Aplica-se a toda alteração da Medware Escala, inclusive correções emergenciais. Mobile First e GitHub como fonte principal são requisitos permanentes.

## Regra de liberação
Nenhuma nova versão pode ser publicada em produção no Tiiny Host enquanto as três homologações abaixo não estiverem aprovadas para o mesmo commit candidato. Resultado pendente, não executado ou reprovado bloqueia a publicação. Corrigir, repetir os testes afetados e registrar a evidência. Não confundir validação de sintaxe, envio de ZIP ou sucesso da API de hospedagem com homologação.

## 1. Visual
- [ ] Testar 320, 390, 430, 768 e 1280 px, em temas claro e escuro.
- [ ] Verificar login, escalas (cards e tabela), calendário, notificações e administração.
- [ ] Conferir textos, contraste, foco, modais, teclado móvel, menu fixo e alvos de toque de pelo menos 44 px.
- [ ] Sem cortes, sobreposição, tela em branco ou rolagem horizontal da página; tabela pode rolar dentro do próprio contêiner.
- [ ] Registrar capturas ou resultados observados, sem expor dados pessoais.

## 2. Funcional
- [ ] Testar login, logout, sessão, recuperação de erro e navegação entre páginas.
- [ ] Testar perfis administrador e técnico com contas de teste autorizadas.
- [ ] Testar leitura, edição, validação e gravação atômica de escalas; histórico e restauração.
- [ ] Testar calendário, notificações, contador, leitura e rascunhos.
- [ ] Testar gestão de usuários, criação, alteração de e-mail, senha, perfil, ativação/desativação e auditoria.
- [ ] Confirmar persistência após recarregar, tratamento de falhas e ausência de regressões.
- [ ] Usar ambiente de teste e dados fictícios para operações que alterem estado; não modificar contas reais ou horários de produção para testar.

## 3. Segurança
- [ ] Testar acesso anônimo e técnico a operações administrativas; negar acesso no servidor, não apenas ocultar controles.
- [ ] Verificar RLS, permissões, funções privilegiadas, validação de sessão e proteção contra perda de acesso administrativo.
- [ ] Verificar isolamento de dados, ausência de segredos no frontend/GitHub, sanitização e dependências.
- [ ] Verificar logs/auditoria sem senhas ou tokens, tratamento seguro de erros e ausência de regressões de autorização.
- [ ] Não realizar testes invasivos em produção. Usar ambiente e contas de teste autorizados.

## Registro obrigatório por versão
Criar relatório em docs/homologacoes/ com versão, SHA do commit candidato, ambiente, data, responsável, casos executados, resultados (aprovado/reprovado/pendente), evidências e pendências. Aprovação exige evidência das três categorias e ausência de falhas bloqueantes. Dados pessoais, segredos e capturas internas não devem ser enviados ao repositório público.

## Fluxo de publicação
1. Implementar Mobile First e versionar no GitHub.
2. Validar sintaxe e referências; gerar ZIP candidato do commit.
3. Homologar visual, funcional e segurança em ambiente de teste.
4. Registrar aprovação das três categorias e plano de reversão.
5. Publicar o mesmo artefato homologado no Tiiny Host, verificar páginas, arquivos e versão.
6. Registrar publicação e resultado pós-publicação no histórico. Reverter se houver regressão crítica.

## Versão 2.2 existente
Publicada antes da aprovação desta política. Validação de sintaxe e referências registrada; homologações completas ainda pendentes. Não considerar aprovada retroativamente. Próxima publicação depende das três aprovações.

## Aplicação
Este documento estabelece a regra operacional. Ainda não existe bloqueio automatizado de deploy nem integração CI/CD que impeça publicação manual; não declarar esse controle técnico como implantado.
