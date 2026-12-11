# Conexão pública do Medware Escala

Projeto: `usrjlubysexpdguopwon`.

URL: `https://usrjlubysexpdguopwon.supabase.co`

Chave publicável ativa (frontend):

```text
sb_publishable_5sBEEL1J8rbPZbKj6q3tkw_w7bfymFw
```

Configuração de `js/config.js` para execução local ou publicação autorizada:

```js
window.MEDWARE_CONFIG = {
  url: 'https://usrjlubysexpdguopwon.supabase.co',
  key: 'sb_publishable_5sBEEL1J8rbPZbKj6q3tkw_w7bfymFw',
  vapidPublicKey: ''
};
```

Esta chave é pública por design. Não concede acesso administrativo; exige autenticação do usuário e respeito às políticas RLS. Para administrar o projeto, conectar o MCP oficial por OAuth conforme o README. Não armazenar service_role, chaves secretas, senhas, PATs, tokens de sessão ou credenciais SMTP neste arquivo ou no GitHub. A chave anon legada também existe, mas não é necessária para a configuração recomendada. Em caso de rotação, obter a chave publicável atual no Dashboard e atualizar este arquivo.
