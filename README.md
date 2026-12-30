# Profillexy Dashboard

Monitoramento de redes sociais e monetização por afiliados (Shopee, Mercado Livre, Amazon, Shein).

## 📊 Visão Geral

Dashboard web completo para monitorar redes sociais, rastrear links afiliados, gerenciar finanças e controlar lucros gerados por cada rede social.

## 🚀 Funcionalidades

- **Autenticação**: Login com Google OAuth 2.0 + PKCE
- **Redes Sociais**: YouTube, Instagram, TikTok, Pinterest, Facebook, X
- **Afiliados**: Shopee, Mercado Livre, Amazon, Shein
- **Rastreamento**: Links `/r/:codigo` com UTM padronizado
- **Financeiro**: Ledger em centavos, indicadores (EPC, ROI, taxa de conversão)
- **Dashboard**: KPIs, gráficos Chart.js, tabelas responsivas
- **Alertas**: Configuráveis para quedas de tráfego, tokens expirados, vendas canceladas
- **Segurança**: Criptografia AES-256-GCM, rate limiting, CSP, headers HTTP

## 📦 Stack Tecnológica

- **Backend**: Node.js + Fastify
- **Banco de Dados**: SQLite (modo WAL) com migração para PostgreSQL
- **Frontend**: HTML5, CSS3, JavaScript Vanilla (ES modules)
- **Gráficos**: Chart.js (servido localmente)
- **Testes**: Vitest, Supertest, Playwright
- **Container**: Docker multi-stage
- **Deploy**: VPS (Oracle Cloud) + Nginx + Let's Encrypt

## 📁 Estrutura do Projeto

```
profillexy-dashboard/
├── src/
│   ├── server/         # Backend Fastify
│   │   ├── routes/     # Rotas API
│   │   ├── controllers/# Controladores
│   │   ├── services/   # Services
│   │   └── middleware/ # Middleware (auth, error)
│   ├── integrations/   # Adapters (redes sociais + afiliados)
│   ├── shared/         # Tipos, schemas Zod, utilitários
│   └── public/         # Frontend (HTML/CSS/JS)
├── docs/               # Documentação completa
│   ├── REQUISITOS.md
│   ├── MODELO_DE_ATRIBUICAO.md
│   ├── INTEGRACOES.md
│   ├── MODELO_FINANCEIRO.md
│   ├── SEGURANCA.md
│   └── adr/            # Architecture Decision Records
├── db/                 # Migrações SQLite
├── scripts/            # Scripts de banco e deployment
├── tests/              # Testes (Vitest, Supertest, Playwright)
├── Dockerfile          # Multi-stage build
├── docker-compose.yaml # Orchestration
└── README.md           # Esta página
```

## 🏃‍♂️ Como Rodar

### Pré-requisitos

- Node.js LTS (v20+)
- Docker (opcional)
- Google Cloud Console: Cliente OAuth configurado

### Rodando Localmente (sem Docker)

1. **Clonar o repositório**
   ```bash
   git clone https://github.com/seu-usuario/profillexy-dashboard.git
   cd profillexy-dashboard
   ```

2. **Instalar dependências**
   ```bash
   npm install
   ```

3. **Configurar variáveis de ambiente**
   ```bash
   cp .env.example .env
   # Preencher com seus valores:
   # - GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET do Google Cloud Console
   # - SESSION_SECRET e JWT_SECRET (strings aleatórias de 32+ caracteres)
   # - AES_KEY (32 bytes em hex) e AES_IV (16 bytes em hex)
   # - ADMIN_EMAIL (e-mail autorizado)
   ```

4. **Inicializar banco de dados**
   ```bash
   node scripts/db/migrate.js
   node scripts/db/seed.js
   ```

5. **Iniciar o servidor**
   ```bash
   npm run dev
   # ou
   npm start
   ```

6. **Acessar o dashboard**
   ```
   http://localhost:3000
   ```

### Com Docker

```bash
docker compose up --build
```

Acesse em http://localhost:3000 (ou através do Nginx em https://seu-dominio)

## 🔧 Scripts Disponíveis

| Script | Descrição |
|--------|-----------|
| `dev` | Iniciar em modo desenvolvimento com hot-reload |
| `start` | Iniciar em produção |
| `lint` | Executar ESLint |
| `typecheck` | Verificar tipos com `checkJs` |
| `test` | Rodar testes Vitest |
| `test:coverage` | Rodar testes com cobertura |
| `db:migrate` | Aplicar migrações do banco |
| `db:backup` | Fazer backup do banco de dados |
| `jobs:run` | Rodar jobs agendados |

## 📊 Rotas da API Principais

- `GET /auth/google` - Iniciar login OAuth
- `GET /auth/google/callback` - Callback OAuth
- `GET /r/:codigo` - Redirecionamento de link
- `POST /links/gerar` - Gerar link de rastreamento
- `GET /redes/social/metricas` - Coletar métricas
- `GET /afiliados/status` - Status das integrações
- `GET /financeiro/resumo` - Resumo financeiro
- `GET /financeiro/indicadores` - Indicadores (EPC, ROI, etc.)
- `GET /audit/log` - Log de auditoria

## 🔒 Segurança

- OAuth 2.0 com PKCE proteção contra code interception
- Validação rigorosa de ID Token (assinatura, emissor, audiência)
- Sessão em cookie httpOnly, secure, sameSite=lax
- Rate limiting em login (5 tentativas/15min) e importação (3/hora)
- Criptografia AES-256-GCM para tokens de terceiros (fora do banco)
- Content-Security-Policy restritiva
- Validação Zod em todas as entradas
- Nenhum segredo no repositório (.env.example sem valores reais)
- Gitleaks no CI

## 📦 Deploy em VPS (Oracle Cloud)

1. **Preparar o servidor**
   ```bash
   # Instalar Docker e Docker Compose
   sudo apt-get update
   sudo apt-get install -y docker.io docker-compose
   ```

2. **Clonar e configurar**
   ```bash
   git clone https://github.com/seu-usuario/profillexy-dashboard.git
   cd profillexy-dashboard
   cp .env.example .env
   # Preencher .env com segredos da sua VPS
   ```

3. **Subir o sistema**
   ```bash
   docker compose up --build
   ```

4. **Configurar Nginx e TLS**
   ```bash
   # Instalar Certbot
   sudo apt-get install certbot
   
   # Obter certificado Let's Encrypt
   sudo certbot --nginx -d seu-dominio.com
   
   # Configurar renovação automática
   # (já configurado no cron do sistema)
   ```

5. **Testar**
   ```bash
   # Verificar se está rodando
   docker compose ps
   
   # Testar login
   # Acessar https://seu-dominio
   ```

## 📋 Roadmap

### MVP (Concluído)
- ✅ Login Google OAuth com PKCE
- ✅ Redes sociais com métricas básicas
- ✅ Links rastreadados (`/r/:codigo`)
- ✅ Importação Shopee e Amazon
- ✅ Financeiro básico (ledger, comissões)
- ✅ Dashboard de visão geral

### Próximos Passos
- ⏳ Mercado Livre e Shein integrações completas
- ⏳ Conciliação avançada de vendas
- ⏳ Alertas por e-mail
- ⏳ Previsões de fluxo de caixa
- ⏳ Multi-utilizador com papéis (owner/editor/viewer)

## 📄 Licença

MIT

## 👥 Contribuidores

- ProfilleXY

## 📧 Contato

- GitHub: [@Lucas do Condo](https://github.com/LucasdoCondo)
