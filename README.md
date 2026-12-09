# Medware Escala 2.1.1

Fonte do frontend em arquivos separados. Configure js/config.js com URL e chave publicável do seu projeto. Nunca use service_role no frontend. O banco existente deve conter as tabelas escala_* e RPCs escala_role e escala_publicar_v2. A função administrativa exige JWT e papel admin. A foto e regras nominativas ficam fora deste repositório público. Regras específicas continuam no servidor de produção. Validação autenticada ainda pendente.

## Regra permanente de desenvolvimento: Mobile First
Toda alteração começa em tela de 320–430 px, sem rolagem horizontal da página (exceto tabelas), com controles de toque de pelo menos 44 px, formulários acessíveis, mensagens de erro e tema claro/escuro. Expandir por min-width para tablet/desktop. Testar 320, 390, 768 e 1280 px antes de publicar. GitHub é a fonte principal; gerar ZIP a partir do commit.

## Homologações obrigatórias
Antes de publicar qualquer versão, aprovar homologação visual, funcional e de segurança para o mesmo commit, conforme [HOMOLOGACAO.md](HOMOLOGACAO.md). Pendência ou reprovação bloqueia a publicação. A versão 2.2 existente ainda exige homologação completa.

## Versão 2.3
Liberação autorizada pelo responsável; homologações técnicas parcialmente executadas, conforme relatório. Push e WhatsApp fora do escopo de produção.
