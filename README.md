# Medware Escala 2.4

Sistema de gestão de escalas. Este README é o ponto de partida para continuar o projeto com outro agente ou conta. Fonte oficial: branch `main` do GitHub. Não confundir com o projeto Meu Controle Financeiro.

## 1. Identificação do ambiente (verificada em 11/12/2026)

| Item | Valor |
|---|---|
| Repositório | https://github.com/nayhanAraujo/Medware-Escala |
| Branch | main |
| Código de referência da versão 2.4 | `38dbda299f8ebf01a6d3ba9d12c649226c62a6b2` |
| Site de produção | https://escalamedware.tiiny.site |
| Hospedagem | Tiiny Host (frontend estático) |
| Projeto Supabase | Escala 40 horas semanais |
| Project ref / project ID | `usrjlubysexpdguopwon` |
| Organização Supabase (ID) | `rfazhljuxhqkfozppxyn` |
| Região | us-west-2 |
| URL da API | https://usrjlubysexpdguopwon.supabase.co |
| Dashboard | https://supabase.com/dashboard/project/usrjlubysexpdguopwon |
| Banco | PostgreSQL 17; ACTIVE_HEALTHY na verificação |

O identificador acima é público, não é senha nem chave administrativa. Não criar outro projeto Supabase, não transferir a propriedade, não reiniciar o banco e não alterar o ambiente financeiro (`tzoiugpghuwhydgkyuab`).

## 2. Conectar outra conta ou agente

1. Na nova conta do ChatGPT, conectar os plugins/apps GitHub e Supabase. Autorizar no navegador com a conta GitHub que tenha acesso ao repositório e a conta Supabase que tenha acesso à organização e ao projeto acima. A conta ChatGPT pode ser diferente; a autorização do serviço externo precisa ser feita novamente.
2. Se também trocar de conta GitHub/Supabase, o titular deve convidar a nova identidade pelas configurações de acesso da organização/repositório, usando a menor permissão necessária. Não compartilhar senha pessoal, tokens ou sessão. Convites, funções administrativas e custos dependem de autorização do titular.
3. No conector Supabase, usar `get_project` com `id: "usrjlubysexpdguopwon"`, `get_project_url`, `list_tables`, `list_migrations` e `list_edge_functions` com `project_id: "usrjlubysexpdguopwon"`. Confirmar nome, organização e URL antes de toda operação. Os nomes completos das ferramentas variam por agente: descobrir as ferramentas conectadas, não presumir que um conector esteja autorizado.
4. No GitHub, consultar HEAD de `main`, ler README, CHANGELOG, HOMOLOGACAO e código existente. Não depender de memória de outro chat. Verificar SHA do commit antes de editar.
5. Se o conector não estiver disponível, instalar/conectar o MCP oficial do Supabase ou usar CLI autenticada, conforme abaixo. Não simular acesso nem afirmar que uma ação foi realizada sem confirmação da ferramenta.

### MCP oficial (Cursor, Claude Code e outros clientes compatíveis)

Iniciar com escopo restrito a este projeto e somente leitura:

```json
{
  "mcpServers": {
    "supabase": {
      "type": "http",
      "url": "https://mcp.supabase.com/mcp?project_ref=usrjlubysexpdguopwon&read_only=true"
    }
  }
}
```

Usar o formato aceito pelo cliente (por exemplo, `.mcp.json` no Claude Code ou configuração MCP do Cursor). Autenticar via OAuth no navegador e selecionar a organização correta. No Cursor, conferir Settings > Cursor Settings > Tools & MCP. Consultar https://supabase.com/docs/guides/ai-tools/mcp para instruções atualizadas. Remover `read_only=true` apenas quando houver necessidade de escrita autorizada; manter `project_ref`. Não usar MCP sem escopo para todos os projetos. Preferir ambiente de teste e aprovação humana para operações de produção. Nunca colar um PAT, senha do banco ou chave secreta em arquivos ou conversas. Se a conexão falhar, verificar autorização, papel na organização, escopo, configuração e status do projeto.

### CLI (alternativa para desenvolvimento autorizado)

```bash
git clone https://github.com/nayhanAraujo/Medware-Escala.git
cd Medware-Escala
supabase --version
supabase --help
supabase login
supabase link --help
supabase link --project-ref usrjlubysexpdguopwon
supabase migration list --linked
```

Instalar a CLI por meio das instruções oficiais: https://supabase.com/docs/guides/local-development/cli/getting-started. Se a estrutura local ainda não existir, consultar `supabase init --help` e inicializar apenas no clone de desenvolvimento. O login/link pode exigir autenticação e acesso ao projeto. Não executar `db reset`, `db push`, restauração ou migrações remotas automaticamente. Consultar o help da versão instalada antes de executar comandos. Senhas e tokens devem ser fornecidos pelo titular em canal seguro ou gerenciador de segredos, nunca pelo README.

## 3. Configuração do frontend

O repositório possui `js/config.js` com placeholders de propósito. Obter a chave **publicável** do projeto na área Connect/API Keys do Dashboard. Configurar uma cópia local ou o artefato de publicação (não gravar segredos no GitHub):

```js
window.MEDWARE_CONFIG = {
  url: 'https://usrjlubysexpdguopwon.supabase.co',
  key: 'SUBSTITUA_PELA_CHAVE_PUBLICAVEL_DO_PROJETO',
  vapidPublicKey: ''
};
```

- `js/supabase.js` cria o cliente com `supabase.createClient(window.MEDWARE_CONFIG.url, window.MEDWARE_CONFIG.key)`.
- `index.html` carrega supabase-js 2.49.4, configuração, cliente, notificações e aplicação. Manter a ordem; validar dependências antes de atualizar.
- O frontend usa a chave publicável (ou anon legada compatível) e a sessão do usuário. Ela não concede autoridade administrativa por si só. Nunca usar `service_role`, `sb_secret_...`, JWT secret, senha do banco, credenciais SMTP ou PAT no frontend, ZIP, logs ou GitHub.
- Para testar a interface localmente, servir o diretório por HTTP (por exemplo `python -m http.server 8000`) e abrir http://localhost:8000/. Login deve usar uma conta de teste autorizada. Recuperação por e-mail e funções com CORS exigem URLs permitidas; não ampliar a lista de produção indiscriminadamente. Não testar operações de escrita em dados reais.
- O ZIP público deve ser gerado do commit homologado, com a configuração publicável correta e sem dados privados, fotos, regras nominativas ou credenciais secretas.

## 4. Banco existente e contrato do aplicativo

Inventário confirmado pelo conector, sem ler registros pessoais: as 12 tabelas abaixo têm RLS habilitado. O agente deve consultar colunas, constraints, policies, grants e funções reais antes de alterar o contrato.

| Tabela pública | Finalidade |
|---|---|
| escala_members | Associação e autorização de usuários |
| escala_rows | Dados das escalas |
| escala_assets | Referências de ativos |
| escala_history | Histórico |
| escala_colaboradores | Cadastro de colaboradores |
| escala_calendario | Eventos do calendário |
| escala_versoes | Versões e rascunhos |
| escala_notificacoes | Comunicados internos |
| escala_notificacoes_leituras | Registro de leitura e ciência |
| escala_admin_auditoria | Auditoria administrativa |
| escala_push_subscriptions | Inscrições push |
| escala_push_deliveries | Controle de entrega push |

RPCs públicas confirmadas:
- `escala_role()`: identifica autorização, usada pelo frontend para aceitar apenas admin ou tecnico; SECURITY DEFINER existente.
- `escala_publicar_v2(p_escala integer, p_dados jsonb, p_titulo text)`: publicação da escala por RPC, SECURITY INVOKER; preservar validação e atomicidade, não substituir por escrita direta.
- `escala_log()`: função existente de log, SECURITY DEFINER; inspecionar definição, permissões e gatilhos antes de modificar.

Migrações registradas no servidor: `20261209004504_notificacoes_23` e `20261210034940_allow_multiple_admins_protect_last`. Este inventário não é um backup completo do schema nem prova que todas as migrações iniciais estejam versionadas. Antes de novas mudanças, comparar schema e histórico remoto com os arquivos versionados e criar baseline revisada, sem aplicar SQL antigo em produção. Regras específicas de colaboradores permanecem no servidor; não divulgar nem sobrescrever.

### Consulta de diagnóstico somente leitura

Com `execute_sql` no projeto correto (ou SQL Editor autorizado), executar primeiro consultas de metadados, sem acessar dados pessoais:

```sql
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public' and tablename like 'escala_%'
order by tablename;

select tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public' and tablename like 'escala_%'
order by tablename, policyname;

select p.proname, pg_get_function_identity_arguments(p.oid) as args,
       p.prosecdef as security_definer
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname like 'escala_%'
order by p.proname;
```

Executar verificações de RLS e privilégios, consultar advisors, logs e documentação vigente. Não desabilitar RLS para corrigir erro. Não conceder acesso amplo a anon ou authenticated sem políticas adequadas. Não confiar em user_metadata, em controles ocultos no navegador ou no papel informado pelo cliente. Preservar proteção do último administrador e as regras de autorização no servidor. Testes de escrita apenas em ambiente de teste autorizado, com dados fictícios; registrar resultados e migrar de modo reversível. Para mudanças de schema, usar migrações SQL revisadas e versionadas; nunca alterar silenciosamente produção.

## 5. Autenticação, administração e Edge Functions

- `js/app.js`: login com `db.auth.signInWithPassword`, validação por `escala_role`, logout, carregamento de escalas/colaboradores e publicação por RPC.
- `js/admin.js`: valida sessão e papel admin; chama `db.functions.invoke('escala-admin', {body})`. O servidor deve revalidar o usuário e a permissão; não basta liberar a tela.
- `escala-admin`: ACTIVE, versão 1, verify_jwt=true no levantamento. Inspecionar código remoto e contratos antes de mudar. Operações administrativas usam segredos no servidor, nunca no browser. Preservar auditoria e proteção do último administrador.
- `escala-push`: ACTIVE, versão 1, verify_jwt=false no levantamento. Essa configuração não comprova autorização do worker. Push e WhatsApp estão fora do escopo de produção; não chamar, agendar ou ativar sem revisão de autenticação, segredos e autorização do titular. Manter `vapidPublicKey` vazio enquanto push estiver desabilitado.
- `js/notificacoes.js`: comunicados e leituras internos, Realtime e atualização periódica. Não confundir notificações internas com push externo.
- Versão 2.4: recuperação por e-mail e alteração autenticada de senha. Conferir Authentication > URL Configuration (Site URL e redirects permitidos do domínio oficial), templates e SMTP no Dashboard. O CHANGELOG registra configuração pelo responsável, mas a entrega real de e-mail ainda não foi verificada. Não copiar credenciais SMTP. Verificar também URLs e arquivos de recuperação no commit atual antes de alterar.
- Para investigar erros: consultar logs de Auth, Database e Edge Functions. 401 pode indicar sessão/JWT inválido; 403 pode indicar papel/RLS; falhas de fetch podem decorrer de CORS ou rede. Não contornar autorização.

## 6. Procedimento de continuidade para o novo agente

1. Ler este README, [CHANGELOG.md](CHANGELOG.md) e [HOMOLOGACAO.md](HOMOLOGACAO.md).
2. Confirmar HEAD do repositório, ambiente e acesso autorizado ao projeto correto, inicialmente somente leitura.
3. Comparar código, schema, RPCs, Edge Functions e configurações atuais; registrar lacunas. Não recriar banco, usuários ou escalas.
4. Implementar em branch/clone de trabalho, Mobile First; manter mudanças pequenas e versionadas. Documentar alterações e sincronizar changelog, versão exibida e notas de versão aplicáveis.
5. Homologar visual, funcional e segurança no mesmo SHA, usando dados de teste. Gerar relatório em `docs/homologacoes/`.
6. Publicar no Tiiny Host somente o ZIP aprovado, com autorização e plano de reversão. Conferir produção após publicação. Não usar o Render do projeto financeiro.
7. Informar ao responsável o que foi efetivamente gravado, testado, publicado e o que permanece pendente. Nenhum serviço pago, alteração de acesso, envio externo ou modificação de outro projeto sem autorização.

### Mensagem inicial sugerida para o novo agente

> Continue o projeto Medware Escala, repositório nayhanAraujo/Medware-Escala, branch main. Leia README.md, CHANGELOG.md e HOMOLOGACAO.md. Conecte-se ao GitHub e ao Supabase autorizado, exclusivamente ao projeto usrjlubysexpdguopwon (Escala 40 horas semanais). Confirme HEAD, inventário do banco e funções usando consultas somente leitura. Preserve regras, dados reais e segurança existentes. Não recrie o banco, não use chaves secretas no frontend e não publique sem homologação. Informe o diagnóstico e pendências antes de iniciar a próxima alteração.

## 7. Referências oficiais

- MCP: https://supabase.com/docs/guides/ai-tools/mcp
- CLI: https://supabase.com/docs/guides/local-development/cli/getting-started
- API keys: https://supabase.com/docs/guides/api/api-keys
- RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Edge Functions: https://supabase.com/docs/guides/functions
- Mudanças da plataforma: https://supabase.com/changelog

## Regras permanentes e histórico de desenvolvimento

## Regra permanente de desenvolvimento: Mobile First
Toda alteração começa em tela de 320–430 px, sem rolagem horizontal da página (exceto tabelas), com controles de toque de pelo menos 44 px, formulários acessíveis, mensagens de erro e tema claro/escuro. Expandir por min-width para tablet/desktop. Testar 320, 390, 768 e 1280 px antes de publicar. GitHub é a fonte principal; gerar ZIP a partir do commit.

## Homologações obrigatórias
Antes de publicar qualquer versão, aprovar homologação visual, funcional e de segurança para o mesmo commit, conforme [HOMOLOGACAO.md](HOMOLOGACAO.md). Pendência ou reprovação bloqueia a publicação. A versão 2.2 existente ainda exige homologação completa.

## Versão 2.3
Liberação autorizada pelo responsável; homologações técnicas parcialmente executadas, conforme relatório. Push e WhatsApp fora do escopo de produção.

## Versão 2.4
Recuperação e alteração de senha conforme CHANGELOG. Não considerar a versão integralmente homologada apenas por existir em produção. A entrega real de e-mails e evidências de homologação devem ser conferidas.
