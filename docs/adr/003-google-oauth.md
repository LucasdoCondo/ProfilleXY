# ADR 003: Login com Google OAuth e PKCE

## Status: Aceito

## Contexto
Sistema requer autenticação via provedor externo (Google). Necessário implementar Authorization Code Flow com PKCE e validação de ID Token.

## Decisão

### Fluxo de Autenticação: Google OAuth 2.0 com PKCE

**1. Registro da Aplicação no Google Cloud Console:**
- Criar projeto no Google Cloud Console
- Configurar tela de consentimento OAuth
- Criar credenciais (client ID e client secret)
- Anotar os e-mails autorizados (lista configurável no sistema)

**2. Flow Implementation (Authorization Code Flow with PKCE):**

**Etapa A - Geração de PKCE:**
```
1. Gerar code_verifier: string aleatório de alta entropia (64-128 caracteres)
2. Gerar code_challenge: S256(code_verifier) ou base64url(SHA256(code_verifier))
3. Armazenar code_verifier na sessão do usuário (ou binding code verifier)
```

**Etapa B - Direção ao Google:**
```
4. Redirect URI: http://localhost:3000/auth/google/callback (ou domínio de produção)
5. URL de autorização com parâmetros:
   - response_type=code
   - client_id: do aplicativo no Cloud Console
   - redirect_uri: registrado acima
   - scope=openid email profile (mínimos)
   - state: token anti-CSRF gerado pelo servidor (random base64 32 bytes)
   - code_challenge: da Etapa A
   - code_challenge_method=S256
   - prompt=consent (forçar tela de consentimento na primeira vez)
   - nonce: aleatório gerado pelo servidor (para validação do ID Token)
```

**Etapa C - Callback e Troca de Código:**
```
6. Receber callback no /auth/google/callback
7. Validar parâmetro `state` contra o valor armazenado na sessão (se não bater → erro 400)
8. Trocar o authorization code por tokens:
   - POST para https://oauth2.googleapis.com/token
   - Parâmetros: code, client_id, client_secret, redirect_uri, code_verifier (da Etapa A)
9. Receber tokens:
   - access_token
   - refresh_token (opcional)
   - id_token (JWT assinado pelo Google)
```

**Etapa D - Validação do ID Token:**
```
10. Validar o id_token recebido:
    - Verificar assinatura (usando as chaves públicas do Google ou bibliotecas jwt)
    - Verificar emissor (iss must be https://accounts.google.com ou https://login.google.com)
    - Verificar audiência (aud must be o client_id do nosso aplicativo)
    - Verificar expiração (exp must be no futuro, iat must ser razoável)
    - Verificar nonce (opcional mas recomendado: compare with o nonce gerado na Etapa B)
11. Se alguma validação falhar → destruir tentativa de login, limpar sessão, erro 401
12. Se todas passarem → criar/atualizar usuário no banco, criar sessão de cookie
```

**3. Configuração de Escopos Mínimos:**
- `openid`: identidade básica
- `email`: endereço de e-mail verificado
- `profile`: nome, foto, etc.

**4. Lista de E-mails Autorizados:**
- Configurável no painel de administração
- Só usuários com e-mail nessa lista podem fazer login
- Cada usuário recebendo papel atribuído (owner, editor, viewer) baseado no e-mail
- Tentativa de login com e-mail não autorizado → erro informativo (não revelar se e-mail existe ou não)

**5. Sessão em Cookie:**
- Nome: `session` (ou configurável)
- `httpOnly`: verdadeiro (não acessível via JS)
- `secure`: verdadeiro (apenas HTTPS)
- `sameSite`: `lax` (proteção CSRF básica, aceita navegação normal)
- `maxAge`: tempo de expiração configurável (padrão: 15 dias em milissegundos)
- `signed`: usando segredo do servidor (express `session.secret`)

**6. Logout:**
- Invalida a sessão no servidor (remover do banco ou marcar como expirada)
- Redirect para endpoint de logout do Google (se necessário)
- Limpar cookies do lado do cliente

## Consequências

### Positivas
- **Segurança**: PKCE protege contra interception de código de autorização
- **Privacidade**: Validação rigorosa do ID Token impede tokens falsos
- **Controle**: Lista de e-mails autorizados impede uso indevido
- **Padrão da indústria**: Flow OAuth 2.0 com PKCE é o padrão recomendado

### Negativas
- **Complexidade**: Mais etapas do que login direto email/senha
- **Dependência externa**: Falha se Google API estiver indisponível
- **Manutenção**: Quando Google mudar seus fluxos, atualizar implementação

## Tratamento de Erros Específicos

| Erro | Causa | Tratamento |
|------|-------|-----------|
| `state` inválido | CSRF attempt | Logar erro (sem detalhes sensíveis), invalidar sessão, redirect para login |
| ID Token com audiência errada | Tentativa de reutilização de token de outro aplicativo | Error 401, limpar tentativa de autenticação |
| ID Token expirado | Token muito antigo | Error 401, redirect para login fresh |
| Nonce mismatch | Tentativa de replay attack | Error 400, limpar sessão tentativa |
| E-mail não autorizado | Usuário não tem permissão | Mensagem: "Seu e-mail não está na lista de autorizados. Entre em contato com o administrador." |

## Testes Obrigatórios (Fase 3)
- Acesso sem sessão (página de login)
- Sessão expirada (forçar novo login)
- Papel insuficiente (logado como viewer tentando acessar rotas de owner)
- `state` inválido (teste com state inválido no callback)
- ID Token com audiência errada (mockar token com aud errado)

## Referências
- Google OAuth 2.0 with PKCE: https://developers.google.com/identity/protocols/oauth2/pkce
- JWT Validation: https://jwt.io/
- OWASP Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html