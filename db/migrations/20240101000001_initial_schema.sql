-- Migração Inicial do Banco de Dados Profillexy Dashboard
-- Modelo de dados completo para: redes sociais, afiliados, financeiro, rastreamento

-- Ativar modo WAL para melhor concorrência
PRAGMA journal_mode=WAL;
PRAGMA synchronous=NORMAL;
PRAGMA foreign_keys=ON;

-- ============================================================
-- TABELA: usuario
-- ============================================================
CREATE TABLE IF NOT EXISTS usuario (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email VARCHAR(255) NOT NULL UNIQUE,
  nome VARCHAR(255),
  perfil ENUM('owner', 'editor', 'viewer') NOT NULL DEFAULT 'viewer',
  email_autorizado BOOLEAN NOT NULL DEFAULT FALSE,
  senha_hash VARCHAR(255), -- Apenas para login tradicional, OAuth usa Google
  ultimo_login DATETIME,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Índices para usuario
CREATE INDEX IF NOT EXISTS idx_usuario_email ON usuario(email);
CREATE INDEX IF NOT EXISTS idx_usuario_perfil ON usuario(perfil);

-- ============================================================
-- TABELA: papel (definicao de permissões)
-- ============================================================
CREATE TABLE IF NOT EXISTS papel (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome VARCHAR(50) NOT NULL UNIQUE,
  descricao TEXT,
  permissoes_json TEXT NOT NULL, -- JSON com lista de permissões
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Inserir papéis padrão
INSERT INTO papel (nome, descricao, permissoes_json) VALUES (
  'owner', 'Proprietário - Acesso total ao sistema',
  '["*"]'
);

INSERT INTO papel (nome, descricao, permissoes_json) VALUES (
  'editor', 'Editor - Acesso a tudo exceto configurações sensíveis e gestão de usuários',
  '["redes_sociais", "afiliados", "financeiro", "usuarios_visualizar", "importar", "exportar", "alertas"]'
);

INSERT INTO papel (nome, descricao, permissoes_json) VALUES (
  'viewer', 'Visualizador - Acesso somente leitura',
  '["redes_sociais_metricas", "afiliados_resumo", "financeiro_resumo", "links_visualizar", "relatorios"]'
);

-- ============================================================
-- TABELA: sessao
-- ============================================================
CREATE TABLE IF NOT EXISTS sessao (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL,
  token_hash VARCHAR(255) NOT NULL UNIQUE, -- Hash do token da sessão
  ip_hash VARCHAR(16) NOT NULL, -- Hash salgado do IP
  user_agent_hash VARCHAR(64) NOT NULL, -- Hash do user agent
  expiry DATETIME NOT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revogado_em DATETIME,

  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
);

-- Índice para sessão
CREATE INDEX IF NOT EXISTS idx_sessao_token_hash ON sessao(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessao_usuario_id ON sessao(usuario_id);

-- ============================================================
-- TABELA: conta_conectada (redes sociais conectadas)
-- ============================================================
CREATE TABLE IF NOT EXISTS conta_conectada (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL,
  rede ENUM('youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'outra') NOT NULL,
  identificador_conta VARCHAR(255) NOT NULL, -- ID da conta na plataforma
  token_criptografado TEXT NOT NULL, -- Token criptografado (AES-256-GCM)
  iv_criptografado TEXT NOT NULL, -- IV para descriptografia
  escopos JSON NOT NULL, -- Escopos OAuth concedidos
  ultimo_sync DATETIME, -- Última sincronização de métricas
  status ENUM('conectada', 'expirada', 'revogada') NOT NULL DEFAULT 'conectada',
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
);

-- Índices para conta_conectada
CREATE INDEX IF NOT EXISTS idx_conta_conectada_usuario_id ON conta_conectada(usuario_id);
CREATE INDEX IF NOT EXISTS idx_conta_conectada_rede ON conta_conectada(rede);

-- ============================================================
-- TABELA: rede_social
-- ============================================================
CREATE TABLE IF NOT EXISTS rede_social (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo ENUM('youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'outra') NOT NULL,
  nome_conta VARCHAR(255), -- Nome da conta/channel
  seguidores INTEGER UNSIGNED DEFAULT 0,
  status ENUM('ativo', 'inativo', 'erro') NOT NULL DEFAULT 'ativo',
  ultima_coleta DATETIME,
  ultima_sync DATETIME,
  modo Coleta ENUM('api', 'importacao') NOT NULL DEFAULT 'api',
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Índices para rede_social
CREATE INDEX IF NOT EXISTS idx_rede_social_tipo ON rede_social(tipo);
CREATE INDEX IF NOT EXISTS idx_rede_social_status ON rede_social(status);

-- ============================================================
-- TABELA: publicacao
-- ============================================================
CREATE TABLE IF NOT EXISTS publicacao (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conta_conectada_id INTEGER NOT NULL,
  rede ENUM('youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'outra') NOT NULL,
  url_original VARCHAR(500) NOT NULL, -- URL original da publicação na rede
  titulo VARCHAR(500),
  tipo_conteudo ENUM('texto', 'imagem', 'video', 'ao_vivo', 'carrossel') NOT NULL,
  data_publicacao DATETIME NOT NULL, -- Data da publicação na rede
  data_coletada DATETIME NOT NULL, -- Data em que foi coletada
  metrics_json JSON NOT NULL, -- Métricas agregadas da publicação
  status ENUM('ativo', 'inativo', 'excluido') NOT NULL DEFAULT 'ativo',
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (conta_conectada_id) REFERENCES conta_conectada(id) ON DELETE CASCADE
);

-- Índices para publicação
CREATE INDEX IF NOT EXISTS idx_publicacao_conta_id ON publicacao(conta_conectada_id);
CREATE INDEX IF NOT EXISTS idx_publicacao_data ON publicacao(data_publicacao);
CREATE INDEX IF NOT EXISTS idx_publicacao_rede ON publicacao(rede);

-- ============================================================
-- TABELA: metrica_rede
-- ============================================================
CREATE TABLE IF NOT EXISTS metrica_rede (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rede_social_id INTEGER NOT NULL,
  data DATE NOT NULL, -- Data da métrica (YYYY-MM-DD)
  alcance INTEGER UNSIGNED DEFAULT 0,
  impressoes INTEGER UNSIGNED DEFAULT 0,
  visualizacoes INTEGER UNSIGNED DEFAULT 0,
  engajamento INTEGER UNSIGNED DEFAULT 0,
  cliques INTEGER UNSIGNED DEFAULT 0,
  seguidores INTEGER UNSIGNED DEFAULT 0,
  origem ENUM('api', 'importacao') NOT NULL DEFAULT 'api',
  UNIQUE(rede_social_id, data), -- Chave única para evitar duplicidades
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (rede_social_id) REFERENCES rede_social(id) ON DELETE CASCADE
);

-- Índices para metrica_rede
CREATE INDEX IF NOT EXISTS idx_metrica_rede_data ON metrica_rede(data);
CREATE INDEX IF NOT EXISTS idx_metrica_rede_rede_data ON metrica_rede(rede_social_id, data);

-- ============================================================
-- TABELA: programa_afiliado
-- ============================================================
CREATE TABLE IF NOT EXISTS programa_afiliado (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo ENUM('shopee', 'mercado-livre', 'amazon', 'shein') NOT NULL,
  nome VARCHAR(255) NOT NULL,
  descricao TEXT,
  status ENUM('ativo', 'inativo', 'suspenso') NOT NULL DEFAULT 'ativo',
  tag_rastreamento VARCHAR(255), -- Tag de rastreamento da conta
  sub_id_suportado BOOLEAN NOT NULL DEFAULT FALSE,
  url_base_assinatura VARCHAR(500), -- URL base para assinatura de links
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Inserir programas afiliados padrão
INSERT INTO programa_afiliado (tipo, nome, descricao, status, sub_id_suportado) VALUES (
  'shopee', 'Shopee Affiliate', 'Programa de afiliados Shopee', 'ativo', TRUE
);

INSERT INTO programa_afiliado (tipo, nome, descricao, status, sub_id_suportado) VALUES (
  'mercado-livre', 'Mercado Livre Afiliados', 'Programa de afiliados Mercado Livre', 'ativo', FALSE
);

INSERT INTO programa_afiliado (tipo, nome, descricao, status, sub_id_suportado) VALUES (
  'amazon', 'Amazon Associates', 'Programa de afiliados Amazon Associates', 'ativo', TRUE
);

INSERT INTO programa_afiliado (tipo, nome, descricao, status, sub_id_suportado) VALUES (
  'shein', 'Shein Afiliados', 'Programa de afiliados Shein', 'ativo', FALSE
);

-- Índice para programa_afiliado
CREATE INDEX IF NOT EXISTS idx_programa_afiliado_tipo ON programa_afiliado(tipo);

-- ============================================================
-- TABELA: produto
-- ============================================================
CREATE TABLE IF NOT EXISTS produto (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  programa_afiliado_id INTEGER NOT NULL,
  identificador_programa VARCHAR(255) NOT NULL, -- ID do produto no programa de afiliados
  nome VARCHAR(500) NOT NULL,
  categoria VARCHAR(255),
  preco INTEGER UNSIGNED NOT NULL, -- Preço em centavos
  moeda VARCHAR(3) NOT NULL DEFAULT 'BRL',
  url_afiliado_original VARCHAR(500), -- URL de afiliado original
  status ENUM('ativo', 'inativo', 'removido') NOT NULL DEFAULT 'ativo',
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (programa_afiliado_id) REFERENCES programa_afiliado(id) ON DELETE CASCADE
);

-- Índices para produto
CREATE INDEX IF NOT EXISTS idx_produto_programa_id ON produto(programa_afiliado_id);
CREATE INDEX IF NOT EXISTS idx_produto_identificador ON produto(identificador_programa);

-- ============================================================
-- TABELA: link_afiliado
-- ============================================================
CREATE TABLE IF NOT EXISTS link_afiliado (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  produto_id INTEGER NOT NULL,
  codigo_curto VARCHAR(32) NOT NULL UNIQUE, -- Código curto para o link /r/:codigo
  url_utm_prefix VARCHAR(500), -- URL base com UTM
  utm_source VARCHAR(100) DEFAULT 'social',
  utm_medium VARCHAR(50) DEFAULT 'afiliado',
  utm_campaign VARCHAR(255),
  utm_content VARCHAR(255), -- ID do post ou tipo de conteúdo
  sub_id VARCHAR(100), -- Sub-ID para atribuição confirmada
  status ENUM('ativo', 'inativo') NOT NULL DEFAULT 'ativo',
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (produto_id) REFERENCES produto(id) ON DELETE CASCADE
);

-- Índices para link_afiliado
CREATE INDEX IF NOT EXISTS idx_link_afiliado_codigo ON link_afiliado(codigo_curto);
CREATE INDEX IF NOT EXISTS idx_link_afiliado_produto ON link_afiliado(produto_id);

-- ============================================================
-- TABELA: clique
-- ============================================================
CREATE TABLE IF NOT EXISTS clique (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  link_afiliado_id INTEGER NOT NULL,
  usuario_id INTEGER, -- Pode ser NULL (clique anônimo)
  rede ENUM('youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'outra') NOT NULL,
  post_id VARCHAR(255), -- ID do post na rede social
  campanha VARCHAR(255), -- Identificador da campanha
  utm_params JSON, -- Todos os parâmetros UTM
  link_destino VARCHAR(500) NOT NULL, -- URL de destino salva no banco (validada)
  ip_hash VARCHAR(16) NOT NULL, -- Hash salgado do IP (sem dados pessoais)
  user_agent_hash VARCHAR(64) NOT NULL, -- Hash do user agent
  referrer VARCHAR(500), -- Referrer quando disponível
  data_clique DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, -- Timestamp UTC
  sub_id VARCHAR(100), -- Sub-ID quando disponível (do programa)
  status ENUM('registado', 'redirecionado') NOT NULL DEFAULT 'registado',

  FOREIGN KEY (link_afiliado_id) REFERENCES link_afiliado(id) ON DELETE CASCADE,
  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE SET NULL
);

-- Índices para clique
CREATE INDEX IF NOT EXISTS idx_clique_data ON clique(data_clique);
CREATE INDEX IF NOT EXISTS idx_clique_link ON clique(link_afiliado_id);
CREATE INDEX IF NOT EXISTS idx_clique_sub_id ON clique(sub_id);
CREATE INDEX IF NOT EXISTS idx_clique_rede_data ON rede, data_clique;

-- ============================================================
-- TABELA: venda
-- ============================================================
CREATE TABLE IF NOT EXISTS venda (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  programa_afiliado_id INTEGER NOT NULL,
  identificador_externo VARCHAR(255) NOT NULL, -- ID da venda no programa de afiliados
  codigo_clique INTEGER, -- FK para tabela clique (opcional, pode ser null)
  data_venda DATETIME NOT NULL, -- Data da venda (UTC)
  valor_bruto INTEGER UNSIGNED NOT NULL, -- Valor em centavos inteiros
  comissao INTEGER UNSIGNED NOT NULL, -- Comissão em centavos inteiros
  status ENUM('previsto', 'confirmado', 'pago', 'cancelado') NOT NULL DEFAULT 'previsto',
  tipo_atribuicao ENUM('confirmada', 'estimada') NOT NULL DEFAULT 'estimada',
  nivel_confianca ENUM('alta', 'média', 'baixa'), -- Apenas para tipo_atribuicao=estimada
  sub_id VARCHAR(100), -- Sub-ID quando disponível
  rede_origem ENUM('youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'outra') NOT NULL,
  publicacao_id INTEGER, -- FK para tabela publicação (opcional)
  data_conciliacao DATETIME, -- Quando a atribuição foi definida (UTC)
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (programa_afiliado_id) REFERENCES programa_afiliado(id) ON DELETE RESTRICT,
  FOREIGN KEY (codigo_clique) REFERENCES clique(id) ON DELETE SET NULL,
  FOREIGN KEY (publicacao_id) REFERENCES publicacao(id) ON DELETE SET NULL,
  -- Constraints de negócio
  CHECK (tipo_atribuicao = 'confirmada' AND sub_id IS NOT NULL OR tipo_atribuicao = 'estimada' AND sub_id IS NULL),
  CHECK (nivel_confianca IS NULL OR nivel_confianca IN ('alta', 'média', 'baixa'))
);

-- Índices para venda
CREATE INDEX IF NOT EXISTS idx_venda_programa ON venda(programa_afiliado_id);
CREATE INDEX IF NOT EXISTS idx_venda_data ON venda(data_venda);
CREATE INDEX IF NOT EXISTS idx_venda_status ON venda(status);
CREATE INDEX IF NOT EXISTS idx_venda_tipo_atribuicao ON venda(tipo_atribuicao);
CREATE INDEX IF NOT EXISTS idx_venda_rede_origem ON venda(rede_origem);
CREATE INDEX IF NOT EXISTS idx_venda_data_conciliacao ON venda(data_conciliacao);

-- ============================================================
-- TABELA: lancamento_financeiro
-- ============================================================
CREATE TABLE IF NOT EXISTS lancamento_financeiro (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo ENUM('receita', 'custo', 'comissao', 'pagamento_recebido', 'estorno', 'bonus', 'multa') NOT NULL,
  valor INTEGER UNSIGNED NOT NULL, -- Valor em centavos inteiros (NUNCA ponto flutuante)
  data_competencia DATE NOT NULL, -- Data de competência (YYYY-MM-DD)
  data_caixa DATE, -- Data do recebimento em caixa (YYYY-MM-DD, pode ser NULL)
  origem VARCHAR(255) NOT NULL, -- Fonte do lançamento
  referencia_id VARCHAR(36), -- UUID da referência (venda_id, conta_conectada_id, etc.)
  referencia_tipo VARCHAR(100), -- Tipo da referência (venda, conta_conectada, etc.)
  descricao TEXT,
  status ENUM('realizado', 'previsto', 'pendente') NOT NULL DEFAULT 'previsto',
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  -- Constraints de negócio
  CHECK (valor > 0),
  CHECK (data_caixa IS NULL OR data_caixa >= data_competencia)
);

-- Índices para lancamento_financeiro
CREATE INDEX IF NOT EXISTS idx_lancamento_tipo ON lancamento_financeiro(tipo);
CREATE INDEX IF NOT EXISTS idx_lancamento_data_competencia ON lancamento_financeiro(data_competencia);
CREATE INDEX IF NOT EXISTS idx_lancamento_data_caixa ON lancamento_financeiro(data_caixa);
CREATE INDEX IF NOT EXISTS idx_lancamento_origem ON lancamento_financeiro(origem);
CREATE INDEX IF NOT EXISTS idx_lancamento_status ON lancamento_financeiro(status);

-- ============================================================
-- TABELA: custo_recorrente
-- ============================================================
CREATE TABLE IF NOT EXISTS custo_recorrente (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo ENUM('vps', 'dominio', 'ferramenta', 'traffego_pago', 'analise') NOT NULL,
  descricao VARCHAR(255) NOT NULL,
  valor INTEGER UNSIGNED NOT NULL, -- Valor em centavos inteiros
  rede_alocada ENUM('youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'rateio_ proporcional') NOT NULL DEFAULT 'rateio_proporcional',
  data_inicio DATE NOT NULL, -- Data de início do custo
  data_fim DATE, -- Data de fim (NULL = indefinido)
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CHECK (valor > 0)
);

-- ============================================================
-- TABELA: recebimento
-- ============================================================
CREATE TABLE IF NOT EXISTS recebimento (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  programa_afiliado_id INTEGER NOT NULL,
  venda_id INTEGER, -- Pode ser NULL se recebimento manual ou estimado
  valor_comissao INTEGER UNSIGNED NOT NULL, -- Comissão recebida em centavos
  data_recebimento DATETIME NOT NULL, -- Data do recebimento
  metodo_pagamento VARCHAR(100), -- PayPal, transferência bancária, etc
  status ENUM('pendente', 'confirmado', 'pago', 'cancelado') NOT NULL DEFAULT 'pendente',
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (programa_afiliado_id) REFERENCES programa_afiliado(id) ON DELETE RESTRICT,
  FOREIGN KEY (venda_id) REFERENCES venda(id) ON DELETE SET NULL
);

-- Índices para recebimento
CREATE INDEX IF NOT EXISTS idx_recebimento_programa ON recebimento(programa_afiliado_id);
CREATE INDEX IF NOT EXISTS idx_recebimento_data ON recebimento(data_recebimento);
CREATE INDEX IF NOT EXISTS idx_recebimento_status ON recebimento(status);

-- ============================================================
-- TABELA: audit_log
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER, -- Pode ser NULL para ações do sistema
  acao VARCHAR(100) NOT NULL, -- Nome da ação realizada
  entidade VARCHAR(100), -- Nome da entidade afetada
  registro_id INTEGER, -- ID do registro afetado
  antes_json TEXT, -- Estado antes da mudança (JSON)
  depois_json TEXT, -- Estado depois da mudança (JSON)
  ip_hash VARCHAR(16) NOT NULL, -- Hash salgado do IP
  user_agent_hash VARCHAR(64), -- Hash do user agent
  request_id VARCHAR(36), -- UUID da requisição
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE SET NULL
);

-- Índices para audit_log
CREATE INDEX IF NOT EXISTS idx_audit_log_acao ON audit_log(acao);
CREATE INDEX IF NOT EXISTS idx_audit_log_entidade ON audit_log(entidade);
CREATE INDEX IF NOT EXISTS idx_audit_log_registro_id ON audit_log(registro_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_criado_em ON audit_log(criado_em);
CREATE INDEX IF NOT EXISTS idx_audit_log_usuario_id ON audit_log(usuario_id);

-- ============================================================
-- VIEW: resumo_financeiro_mensal
-- ============================================================
CREATE VIEW IF NOT EXISTS resumo_financeiro_mensal AS
SELECT
  strftime('%Y-%m', data_competencia) AS mes,
  tipo,
  SUM(valor) AS total_centavos,
  COUNT(*) AS qtd_lancamentos,
  GROUP_CONCAT(origem) AS origens
FROM lancamento_financeiro
GROUP BY mes, tipo
ORDER BY mes DESC, tipo;

-- View: lucro_por_rede
CREATE VIEW IF NOT EXISTS lucro_por_rede AS
SELECT
  v.rede_origem,
  COUNT(v.id) AS total_vendas,
  SUM(v.valor_bruto) AS receita_bruta_centavos,
  SUM(v.comissao) AS comissao_total_centavos,
  SUM(CASE WHEN v.status = 'pago' THEN v.comissao ELSE 0 END) AS comissao_paga_centavos,
  COALESCE(SUM(l.valor), 0) AS custos_alocados_centavos,
  (SUM(CASE WHEN v.status = 'pago' THEN v.comissao ELSE 0 END) - COALESCE(SUM(l.valor), 0)) AS lucro_liquido_centavos
FROM venda v
LEFT JOIN lancamento_financeiro l ON l.tipo = 'custo' AND l.origem LIKE '%rateio%'
GROUP BY v.rede_origem;

-- View:indicadores_resumo
CREATE VIEW IF NOT EXISTS indicadores_resumo AS
SELECT
  (SELECT SUM(valor) FROM lancamento_financeiro WHERE tipo = 'receita' AND status = 'realizado') AS receita_total_centavos,
  (SELECT SUM(valor) FROM lancamento_financeiro WHERE tipo = 'custo' AND status = 'realizado') AS custo_total_centavos,
  (SELECT SUM(valor) FROM lancamento_financeiro WHERE tipo = 'comissao' AND status = 'pago') AS comissao_paga_centavos,
  (SELECT COUNT(*) FROM venda WHERE status = 'pago') AS total_vendas_pagas,
  (SELECT COUNT(*) FROM venda WHERE status = 'confirmado') AS total_vendas_confirmadas;