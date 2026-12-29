# Modelo de Segurança: STRIDE e Controles

## 1. Modelo de Ameaças STRIDE

### 1.1 Spoofing (Falsificação)
- **Ameaça**: Se passar por outro usuário ou rede social
- **Controle**:
  - Autenticação OAuth 2.0 com PKCE
  - Validação de ID Token (assinatura, emissor, audiência)
  - Sessão em cookie httpOnly com assinatura do servidor
  - Lista de e-mails autorizados com papel atribuído
  - AuditLog para todas as alterações de sessão

### 1.2 Tampering (Manipulação)
- **Ameaça**: Alterar dados de banco, métricas, lançamentos financeiros
- **Controle**:
  - Consultas parametrizadas (nunca concatenação de SQL)
  - Validação Zod em todas as entradas
  - Integridade de dados via constraints do SQLite
  - Auditoria completa de todas as alterações
  - Imutabilidade de lançamentos financeiros (nunca editados diretamente)

### 1.3 Repudiation (Não-Negociação)
- **Ameaça**: Usuário negar ter realizado uma ação
- **Controle**:
  - AuditLog com IP mascarado (hash salgado), não endereço completo
  - Timestamp preciso de todas as ações
  - Request ID em cada operação
  - Assinatura de operações críticas

### 1.4 Information Disclosure (Divulgação de Informações)
- **Ameaça**: Acesso não autorizado a dados sensíveis (tokens, finanças, dados pessoais)
- **Controle**:
  - Criptografia AES-256-GCM para tokens de terceiros
  - Chave de cifragem fora do repositório e do banco de dados
  - Nenhum token em logs
  - Content-Security-Policy restritiva
  - HTML sanitização (nunca innerHTML com dados externos)
  - Dados sensíveis mascarados em tela (apenas últimos 4 dígitos quando necessário)

### 1.5 Denial of Service (Negativa de Serviço)
- **Ameaça**: Sobrecarregar sistema, exaurir recursos
- **Controle**:
  - Rate limiting em rotas críticas (login, importação, redirecionamento)
  - Limites por IP e por usuário configuráveis
  - Queue de jobs com retry e backoff exponencial
  - Limite de tamanho para uploads (10MB máximo)
  - Denegação gracefull quando limites excedidos

### 1.6 Elevation of Privilege (Elevação de Privilégio)
- **Ameaça**: Usuário de papel baixo acessar funcionalidades de administrador
- **Controle**:
  - Autorização por papel (owner/editor/viewer) em TODAS as rotas
  - Declaração de permissão requerida em cada endpoint
  - Middleware de verificação de papel
  - Rotas sensíveis (configurações, gestão de usuários) apenas para owner
  - Testes de acesso entre papéis

## 2. Classificação dos Dados

| Nível | Tipo de Dado | Exemplos | Proteção Necessária |
|-------|-------------|----------|-------------------|
| **Nível 1** | Público | Nome do dashboard, URLs de redes sociais (penas identificadores) | SSL, headers HTTP adequados |
| **Nível 2** | Interno | Métricas de tráfego, nomes de campanhas, dados de afiliados (agregados) | Acesso autenticado, Criptografia em trânsito |
| **Nível 3** | Sensível | Tokens de OAuth de redes sociais, chaves de API, dados financeiros detalhados | AES-256-GCM, fora do banco, acesso restrito |
| **Nível 4** | Confidencial | Dados de compradores (apenas se coletados), e-mails de usuários sensíveis | Mínima coleta, criptografia forte, LGPD compliance |

## 3. Superfícies de Ataque e Controles

### 3.1 API Routes (`src/server/routes/`)
| Superfície | Risco | Controle |
|------------|-------|----------|
| `/auth/google` | CSRF, troca de token | state anti-CSRF, nonce no ID Token, validação completa |
| `/auth/callback` | Code exchange errado, PKCE validation | Validação completa do fluxo OAuth |
| `/r/:codigo` | Open redirect, SSRF | Destino só do banco, validação de domínio, hash IP/UA |
| `/importar` | File upload malicioso, injection | Zod validation, MIME type verification, tamanho limite |
| `/api/*` | Injection, XSS, SQL injection | Zod em todas as entradas, queries parametrizadas, sanitização |

### 3.2 Webhooks (quando existirem)
| Superfície | Risco | Controle |
|------------|-------|----------|
| Endpoint de webhook | Request falsa, replay attack | Assinatura HMAC validation, validação de janela de tempo, idempotência key |
| Parâmetros da payload | Injection, XSS | Validação Zod rigorosa, sanitização antes de qualquer processamento |

### 3.3 Frontend (`src/public/`)
| Superfície | Risco | Controle |
|------------|-------|----------|
| Comunicação API | XSS, CSRF | Cookies httpOnly/secure/sameSite, CSRF token em cabeçalhos para rotas que alteram dados |
| Armazenamento local | Token em localStorage | **PROIBIDO**: usar somente cookies httpOnly para sessão |
| Inputs de formulário | Injection, XSS | Validação Zod, textContent em vez de innerHTML, sanitização |

## 4. Controles de Segurança Implementados

### 4.1 Cabeçalhos HTTP
- **Helmet**: HSTS, CSP, X-Content-Type-Options, Referrer-Policy, frame-ancestors
- **CORS**: lista explícita de origens (nunca "wildcard" * em produção)
- **Rate Limiting**: 
  - Login: 5 tentativas/15min por IP/usuário
  - Importação: 3 uploads/hora por usuário
  - Redirecionamento: 100 req/min por IP
- **Validação Zod**: todas as entradas de ambiente, query, corpo de requisição, respostas de API externa

### 4.2 Criptografia
- **Tokens de terceiros**: AES-256-GCM, chave fora do repositório e do banco
- **Rotação de chave**: procedimento documentado, novo criptografa velho descriptografa
- **Dados financeiros**: nunca em texto plano desnecessário, sempre em centavos inteiros
- **IPs**: hash salgado (bcrypt ou argon2 with work factor configurável)

### 4.3 Segredos e Dependências
- **Nenhum segredo no repositório**: .env.example sem valores reais
- **Gitleaks**: no CI e pre-commit hooks
- **Dependabot**: monitoramento de vulnerabilidades
- **npm audit**: zero vulnerabilities altas ou críticas aceitas
- **Lockfile**: package-lock.json versionado e checksumado

### 4.4 Backup e Recuperação
- **Backup diário**: SQLite com VACUUM INTO ou dump criptografado
- **Teste de restauração**: documentado e testado mensalmente
- **Retention**: 30 dias de backups automáticos, 90 dias under request
- **Cópia de segurança fora do servidor**: recomendado (S3 ou similar criptografado)

### 4.5 LGPD (Lei Geral de Proteção de Dados)
- **Minimização de dados**: coleção apenas do necessário
- **Finalidade declarada**: cada dado tem finalidade documentada
- **Direitos do titular**:
  - Endpoint de exportação de dados do usuário
  - Endpoint de exclusão de dados do titular
  - Registro de consentimento para dados de visitantes
- **Dados sensíveis**: nunca armazenados por mais tempo do que o necessário

### 4.6 Auditoria (AuditLog)
Todas as ações críticas são registradas:

| Ação | Campos Obrigatórios |
|------|---------------------|
| Login bem-sucedido | userId, action='login', ip_hash, timestamp |
| Login falho | ip_hash, action='login_failed', reason, timestamp |
| Falha de autorização | userId, action='auth_failed', required_permission, timestamp |
| Alteração de token | userId, action='token_changed', token_tipo, timestamp |
| Importação de arquivo | userId, action='import', arquivo_nome, linhas_processadas, erros |
| Importação manual de venda | userId, action='venda_manual', programa, valor, timestamp |
| Exportação de dados | userId, action='export', tipo_dados, timestamp |
| Alteração financeira manual | userId, action='lancamento_manual', tipo, valor, antes/depois |

- **IP mascarado**: hash salgado (não endereço completo)
- **requestId**: incluído em todos os logs estruturados
- **Retenção**: 24 meses, conforme política de LGPD

## 5. Testes de Segurança (Automatizados)

### 5.1 Suite de Testes Obrigatória
- Acesso sem autorização (routes sem sessão válida)
- Acesso entre papéis (editor tentando acessar rotas de owner)
- Open redirect (/r/:codigo com domínio não permitido)
- SSRF (tentar fazer adapter acessar URL maliciosa)
- Injeção em consultas (tentar injetar em parâmetros de API)
- Injeção em importação (CSV/XLSX com fórmulas maliciosas)
- Upload malicioso (arquivos com extensões duplas ou conteúdo executável)
- Excesso de requisições (rate limit bypass attempt)
- XSS em campos exibidos (inputs com scripts HTML)
- Bypass de rate limit (requisitos rápidas consecutivas)

### 5.2 Critério de Aceite
> Suite de segurança passando em CI para cada commit/checkpoint. Checklist em `docs/SEGURANCA.md` com cada item apontando para o teste correspondente.

## 6. Docker Security
- **Usuário não root** na imagem final
- **Imagem mínima**: apenas dependências de produção, nenhum devDependency
- **Healthcheck**: endpoint /healthz com resposta adequada
- **Volumes restritos**: apenas necessários para banco e backups
- **Não há segredos na imagem**: todos via variáveis de ambiente no runtime

## 7. Pre-commit Hooks
- **Gitleaks**: detectar segredos em commit
- **ESLint**: lintar arquivos alterados
- **Prettier**: formatar código
- **Type check**: `tsc --noEmit --checkJs` (apenas checkJs, não TS)