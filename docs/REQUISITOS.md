# Requisitos do Sistema: Dashboard de Monitoramento de Redes Sociais e Monetização por Afiliados

## 1. Módulos Funcionais

### 1.1 Autenticação
- Login via Google OAuth 2.0 com Authorization Code Flow e PKCE
- Validação de ID Token (assinatura, emissor, audiência, expiração, nonce)
- Lista de e-mails autorizados configurável com papel atribuído
- Sessão em cookie httpOnly, secure, sameSite=lax com expiração e revogação
- logout invalida sessão no servidor

### 1.2 Redes Sociais
- Dashboard com métricas gerais por rede (YouTube, Instagram, TikTok, Pinterest, Facebook, X)
- Coleta agendada de métricas (alcance, impressões, visualizações, engajamento, cliques, seguidores)
- Status da conta conectada (token, escopos, expiração, última sincronização)
- Adapter pattern para cada plataforma com interface unificada:
  - conectar, renovarToken, coletarMetricas(periodo), coletarPublicacoes(periodo), status()
- Integração Google Analytics 4 e Google Search Console (somente leitura)
- Idempotência: coletas repetidas não duplicam métricas (chave única por rede, data e métrica)

### 1.3 Afiliados (Shopee, Mercado Livre, Amazon, Shein)
- Módulo de importação de relatórios (CSV/XLSX) com validação Zod
- Múltiplos modos por programa: API oficial → importação → cadastro manual
- Sub-ID para atribuição confirmada quando disponível
- Sincronização de status: previsto → confirmado → pago → cancelado
- Vendas canceladas/devolvidas geram estorno automático
- Webhooks com validação de assinatura e idempotência

### 1.4 Rastreamento de Links
- Gerador de links `/r/:codigo` com UTM padronizado (utm_source, utm_medium, utm_campaign, utm_content)
- Redirecionamento 302 assíncrono (não atrasa o usuário)
- Validação de domínio de destino contra lista permitida (prevenção open redirect)
- IP armazenado como hash salgado (sem dados pessoais brutos)
- Motor de conciliação: associa vendas a cliques por janela configurada e produto
- Relatório de atribuição: cliques que geraram venda e vendas sem atribuição

### 1.5 Financeiro
- Ledger completo: todos os valores como lançamentos (tipo, data competência, data caixa, origem)
- Receita de comissões por programa, por período, por status e por tipo de atribuição
- Lucro por rede social: comissões confirmadas e pagas - custos alocados
- Lucro por tipo de afiliado com participação percentual e comparação entre períodos
- Fluxo de caixa: entradas/saídas realizadas, previstas e pendentes; projeção 30/60/90 dias
- Indicadores: EPC, taxa de conversão, ticket médio, ROI por rede/programa, custo por venda
- Conciliação mensal: compara total importado vs total recebido dos programas
- Exportação CSV e relatório mensal
- Todos os valores em centavos inteiros com arredondamento explícito

### 1.6 Alertas e Automações
- Alertas in-app e opcionais por e-mail:
  - Queda de tráfego acima de limite configurável
  - Link quebrado
  - Token de rede próximo da expiração
  - Falha de coleta
  - Venda cancelada
  - Meta mensal atingida ou não atingida
- Regras configuráveis com histórico de disparos
- Evitar disparos duplicados

### 1.7 Configurações e Usuários
- Perfis: owner (tudo), editor (tudo exceto configurações sensíveis e gestão de usuários), viewer (apenas leitura)
- Configurações de fuso horário (America/Sao_Paulo), moeda, período de conciliação
- Importação/exportação de configurações
- Histórico de alterações

## 2. Requisitos Não Funcionais

### 2.1 Desempenho
- Tempo de resposta da API < 200ms para operações comuns
- Renderização de página < 2s
- Gráficos atualizáveis a cada 60 segundos
- Processamento de importação CSV de até 10.000 linhas em < 30 segundos

### 2.2 Disponibilidade
- Uptime objetivo: 99.5%
- Healthcheck endpoint /healthz a cada 30 segundos
- Recuperação automática de falhas
- Backup automático diário com teste de restauração

### 2.3 Privacidade e Segurança
- Nenhum token ou dado sensível em logs
- Criptografia AES-256-GCM para tokens de terceiros
- Chave de cifragem fora do repositório e do banco de dados
- Modelo de ameaças STRIDE documentado
- LGPD: minimização de dados, direitos do titular (exportação/exclusão)
- Rate limiting em rotas críticas (login, importação, redirecionamento)
- CORS com lista explícita de origens
- Content-Security-Policy restritiva

### 2.4 Acessibilidade (WCAG AA)
- HTML semântico com rótulos adequados
- Contraste de cor mínimo 4.5:1
- Navegação por teclado completa
- Foco visível em todos os elementos interativos
- Textos alternativos em imagens
- Landmarks ARIA apropriados

### 2.5 Responsividade
- Funcionamento em mobile (320px-480px), tablet (481px-768px), desktop (769px+)
- Layouts fluidos com CSS variables para temas claro/escuro
- Gráficos Chart.js responsivos
- Tabelas com quebra de colunas em telas menores

### 2.6 Acessibilidade de Dados
- Exportação em CSV/JSON de todos os relatórios
- Dados disponíveis em formato estruturado
- Histórico de alterações acessível

### 2.7 Escalabilidade
- Arquitetura modular com adapters separados
- Banco SQLite com modo WAL para concorrência
- Plano de migração documentado para PostgreSQL
- Fila de jobs com retry e backoff exponencial

### 2.8 Operabilidade
- Docker multi-stage com `docker compose up --build`
- Scripts npm: dev, start, lint, typecheck, test, test:coverage, db:migrate, db:backup, jobs:run
- Logs estruturados com requestId
- Dashboard de métricas operacionais
- Scripts de manutenção e backup