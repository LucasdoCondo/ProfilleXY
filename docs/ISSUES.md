# Issues Prontas para GitHub

Lista de issues ready para o repositório Profillexy Dashboard.

## 📋 Issues Gerais

| ID | Título | Descrição | Label | Prioridade |
|----|--------|-----------|-------|------------|
| #1 | Configurar Google OAuth 2.0 com PKCE | Implementar Authorization Code Flow com PKCE, parâmetro state anti-CSRF e nonce no ID Token. Validar assinatura, emissor, audiência e expiração. | auth, security | P0 (Crítico) |
| #2 | Criar estrutura de migrações SQLite | Implementar migrações versionadas em `db/migrations/` com suporte a modo WAL. Documentar caminho para PostgreSQL. | banco-de-dados, migrates | P0 (Crítico) |
| #3 | Implementar adapters de redes sociais | Criar adapters para YouTube, Instagram, TikTok, Pinterest, Facebook, X seguindo interface unificada (conectar, renovarToken, coletarMetricas, coletarPublicacoes, status). | redes-sociais, adapters | P1 (Alta) |
| #4 | Implementar adapters de afiliados | Criar adapters para Shopee, Mercado Livre, Amazon, Shein nos três modos: API oficial, importação, cadastro manual. | afiliados, integracao | P1 (Alta) |
| #5 | Implementar motor de atribuição | Associar vendas a cliques por janela de tempo e produto. Distinguir atribuição confirmada (com sub-ID) de estimada (conciliação). Nunca apresentar estimada como confirmada. | atribuicao, negocio | P1 (Alta) |
| #6 | Implementar módulo financeiro | Ledger em centavos inteiros, indicadores (EPC, ROI, taxa de conversão, ticket médio), fluxo de caixa, conciliação mensal. | financeiro, indicadores | P1 (Alta) |
| #7 | Implementar dashboard frontend | Tela inicial, filtros por período, KPIs, gráficos Chart.js, tabelas responsivas, estados de loading/vazio/erro. | frontend, dashboard | P1 (Alta) |
| #8 | Implementar autenticação e autorização | Login Google, roles (owner/editor/viewer), proteção de rotas, middleware de autorização por papel. | auth, autorizacao | P1 (Alta) |
| #9 | Implementar rastreamento de links | Gerador de links `/r/:codigo`, redirecionamento 302 assíncrono, validação de domínio (prevenção open redirect), hash salgado do IP. | rastreamento, seguranca | P1 (Alta) |
| #10 | Segurança completa | Modelagem STRIDE, criptografia AES-256-GCM, rate limiting, CSP, headers HTTP, validação Zod, LGPD, backup criptografado. | security, lgpd | P0 (Crítico) |

## 🐛 Bugs e Melhorias

| ID | Título | Descrição | Label | Status |
|----|--------|-----------|-------|--------|
| #11 | Corrigir validação de estado OAuth | O middleware de OAuth precisa validar o parâmetro state contra o armazenado na sessão para prevenir CSRF. | bug, auth | Em andamento |
| #12 | Adicionar testes unitários para calculadoras financeiras | Criar testes Vitest para todas as funções de cálculo (EPC, ROI, conversão, ticket médio). | testes, quality | Pendente |
| #13 | Implementar backup e restauração automatizada | Script diário de backup do SQLite com VACUUM INTO e teste de restauração. | backup, operacao | Pendente |
| #14 | Adicionar suporte a modo caixa/competência | Permitir alternância entre regime de competência e caixa para lançamentos financeiros. | financeiro, configuravel | Pendente |
| #15 | Implementar rotação de chave AES | Procedimento para rotacionar a chave de cifragem AES-256-GCM sem perda de dados. | security, criptografia | Pendente |

## 📦 Tasks Pendentes

| ID | Título | Descrição | Owner | Write Scope |
|----|--------|-----------|---------|-------------|
| #16 | Criar script de seed definitivo | Popular banco com dados fictícios realistas para testes. | -- | scripts/db/ |
| #17 | Implementar Playwright E2E tests | Fluxos críticos: login, importação, link creation, financial metrics. | -- | tests/e2e/ |
| #18 | Docker multi-stage otimizado | Reduzir tamanho da imagem removendo devDependencies. | -- | Dockerfile |
| #19 | Gitleaks e npm audit no CI | Garantir zero segredos e zero vulnerabilities críticas. | -- | ci/ |
| #20 | Documentação de deploy VPS | Guia passo-a-passo para VPS Oracle Cloud. | -- | docs/ |

## 🏷️ labels do GitHub

- `auth` - Problemas de autenticação OAuth
- `security` - Vulnerabilidades de segurança
- `frontend` - Interface do usuário
- `backend` - Lógica do servidor
- `banco-de-dados` - Migrações e queries SQL
- `afiliados` - Integrações Shopee/Mercado Livre/Amazon/Shein
- `financeiro` - Cálculos e ledger financeiro
- `testes` - Unitários, integração, E2E
- `documentacao` - Docs e roadmap
- `operacao` - Deploy, Docker, infraestrutura
- `lgpd` - Proteção de dados e privacidade