// Simple database creation script
import betterSqlite3 from 'better-sqlite3'

const DB_PATH = 'C:\\Users\\Administrador\\Documents\\LDC\\PROJETOS\\ProfilleXY\\db\\profillexy.sqlite'

const db = new betterSqlite3(DB_PATH)

try {
  // Habilitar chaves estrangeiras e WAL
  db.pragma('foreign_keys = ON')
  db.pragma('journal_mode = WAL')
  
  // Executar o schema inicial (primeiras tabelas essenciais)
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA synchronous=NORMAL;
    PRAGMA foreign_keys=ON;
    
    -- Tabela usuario (mínima)
    CREATE TABLE IF NOT EXISTS usuario (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email VARCHAR(255) NOT NULL UNIQUE,
      nome VARCHAR(255),
      perfil VARCHAR(20) NOT NULL DEFAULT 'viewer',
      email_autorizado BOOLEAN NOT NULL DEFAULT FALSE,
      criado_em DATETIME NOT NULL,
      atualizado_em DATETIME NOT NULL,
      CHECK (perfil IN ('owner', 'editor', 'viewer'))
    );
    
    CREATE INDEX IF NOT EXISTS idx_usuario_email ON usuario(email);
    CREATE INDEX IF NOT EXISTS idx_usuario_perfil ON usuario(perfil);
    
    -- Tabela papel
    CREATE TABLE IF NOT EXISTS papel (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome VARCHAR(50) NOT NULL UNIQUE,
      descricao TEXT,
      permissoes_json TEXT NOT NULL,
      criado_em DATETIME NOT NULL
    );
    
    INSERT OR IGNORE INTO papel (nome, descricao, permissoes_json) VALUES ('owner', 'Proprietário', '["*]');
    INSERT OR IGNORE INTO papel (nome, descricao, permissoes_json) VALUES ('editor', 'Editor', '["redes_sociais","afiliados"]');
    INSERT OR IGNORE INTO papel (nome, descricao, permissoes_json) VALUES ('viewer', 'Visualizador', '["redes_sociais_metricas"]');
    
    -- Tabela sessao
    CREATE TABLE IF NOT EXISTS sessao (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      token_hash VARCHAR(255) NOT NULL UNIQUE,
      ip_hash VARCHAR(16) NOT NULL,
      user_agent_hash VARCHAR(64) NOT NULL,
      expiry DATETIME NOT NULL,
      criado_em DATETIME NOT NULL,
      revogado_em DATETIME
    );
    
    CREATE INDEX IF NOT EXISTS idx_sessao_token_hash ON sessao(token_hash);
    
    -- Tabela conta_conectada
    CREATE TABLE IF NOT EXISTS conta_conectada (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      rede VARCHAR(50) NOT NULL,
      identificador_conta VARCHAR(255) NOT NULL,
      token_criptografado TEXT NOT NULL,
      iv_criptografado TEXT NOT NULL,
      escopos JSON NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'conectada',
      criado_em DATETIME NOT NULL,
      CHECK (rede IN ('youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'outra')),
      CHECK (status IN ('conectada', 'expirada', 'revogada'))
    );
    
    CREATE INDEX IF NOT EXISTS idx_conta_conectada_usuario_id ON conta_conectada(usuario_id);
    
    -- Tabela programa_afiliado
    CREATE TABLE IF NOT EXISTS programa_afiliado (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo VARCHAR(20) NOT NULL,
      nome VARCHAR(255) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'ativo',
      sub_id_suportado INTEGER NOT NULL DEFAULT 0,
      criado_em DATETIME NOT NULL,
      CHECK (tipo IN ('shopee', 'mercado-livre', 'amazon', 'shein'))
    );
    
    INSERT OR IGNORE INTO programa_afiliado (tipo, nome, status, sub_id_suportado) VALUES ('shopee', 'Shopee Affiliate', 'ativo', 1);
    INSERT OR IGNORE INTO programa_afiliado (tipo, nome, status, sub_id_suportado) VALUES ('mercado-livre', 'Mercado Livre', 'ativo', 0);
    INSERT OR IGNORE INTO programa_afiliado (tipo, nome, status, sub_id_suportado) VALUES ('amazon', 'Amazon Associates', 'ativo', 1);
    INSERT OR IGNORE INTO programa_afiliado (tipo, nome, status, sub_id_suportado) VALUES ('shein', 'Shein Afiliados', 'ativo', 0);
    
    -- Tabela link_afiliado (mínima)
    CREATE TABLE IF NOT EXISTS link_afiliado (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      produto_id INTEGER NOT NULL,
      codigo_curto VARCHAR(32) NOT NULL UNIQUE,
      url_utm_prefix VARCHAR(500),
      utm_source VARCHAR(100) DEFAULT 'social',
      utm_medium VARCHAR(50) DEFAULT 'afiliado',
      utm_campaign VARCHAR(255),
      utm_content VARCHAR(255),
      sub_id VARCHAR(100),
      status VARCHAR(20) NOT NULL DEFAULT 'ativo'
    );
    
    CREATE INDEX IF NOT EXISTS idx_link_afiliado_codigo ON link_afiliado(codigo_curto);
    
    -- Tabela venda (mínima)
    CREATE TABLE IF NOT EXISTS venda (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      programa_afiliado_id INTEGER NOT NULL,
      identificador_externo VARCHAR(255) NOT NULL,
      data_venda DATETIME NOT NULL,
      valor_bruto INTEGER UNSIGNED NOT NULL,
      comissao INTEGER UNSIGNED NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'previsto',
      tipo_atribuicao VARCHAR(20) NOT NULL DEFAULT 'estimada',
      rede_origem VARCHAR(50) NOT NULL,
      CHECK (status IN ('previsto', 'confirmado', 'pago', 'cancelado')),
      CHECK (tipo_atribuicao IN ('confirmada', 'estimada')),
      CHECK (rede_origem IN ('youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'outra'))
    );
    
    CREATE INDEX IF NOT EXISTS idx_venda_status ON venda(status);
    CREATE INDEX IF NOT EXISTS idx_venda_tipo_atribuicao ON venda(tipo_atribuicao);
    CREATE INDEX IF NOT EXISTS idx_venda_rede_origem ON venda(rede_origem);
    
    -- Tabela lancamento_financeiro (mínima)
    CREATE TABLE IF NOT EXISTS lancamento_financeiro (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo VARCHAR(20) NOT NULL,
      valor INTEGER UNSIGNED NOT NULL,
      data_competencia DATE NOT NULL,
      data_caixa DATE,
      origem VARCHAR(255) NOT NULL,
      criado_em DATETIME NOT NULL,
      CHECK (tipo IN ('receita', 'custo', 'comissao', 'pagamento_recebido', 'estorno', 'bonus', 'multa'))
    );
    
    CREATE INDEX IF NOT EXISTS idx_lancamento_tipo ON lancamento_financeiro(tipo);
    CREATE INDEX IF NOT EXISTS idx_lancamento_data_competencia ON lancamento_financeiro(data_competencia);
    
    -- Tabela audit_log (mínima)
    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER,
      acao VARCHAR(100) NOT NULL,
      entidade VARCHAR(100),
      registro_id INTEGER,
      ip_hash VARCHAR(16) NOT NULL,
      criado_em DATETIME NOT NULL
    );
    
    CREATE INDEX IF NOT EXISTS idx_audit_log_acao ON audit_log(acao);
    CREATE INDEX IF NOT EXISTS idx_audit_log_usuario_id ON audit_log(usuario_id);
  `)
  
  console.log('✅ Banco de dados criado com sucesso!')
  console.log('📊 Tabelas essenciais criadas')
  
  // Listar tabelas criadas
  const tables = db.query("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").rows
  console.log('Tabelas:', tables.map(t => t.name).join(', '))
  
} catch (error) {
  console.error('❌ Erro ao criar banco:', error.message)
  process.exit(1)
} finally {
  db.close()
}