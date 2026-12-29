// Script de migração do banco de dados Profillexy Dashboard
// Executa migrações SQL na ordem cronológica

import betterSqlite3 from 'better-sqlite3'
import fs from 'fs'
import path from 'path'

const WORKSPACE = process.cwd()
const DB_PATH = process.env.DB_PATH || './db/profillexy.sqlite'

// Pasta de migrações
const MIGRATIONS_FOLDER = path.join(WORKSPACE, 'db', 'migrations')

// Ordenar arquivos de migração por nome (já vem em ordem alfabética)
function getMigrations() {
  const files = fs.readdirSync(MIGRATIONS_FOLDER)
    .filter(f => f.endsWith('.sql'))
    .sort()
  return files.map(f => path.join(MIGRATIONS_FOLDER, f))
}

// Verificar qual a última migração já aplicada
function getAppliedMigrations(db) {
  const row = db.get('SELECT COUNT(*) as count FROM sqlite_master WHERE type=\"table\" AND name=\"_migration_log\"')
  if (row.count === 0) {
    return new Set()
  }
  const rows = db.query('SELECT migration_name FROM _migration_log')
  return new Set(rows.map(r => r.migration_name))
}

// Aplicar uma migração
function applyMigration(db, migrationFile) {
  const content = fs.readFileSync(migrationFile, 'utf-8')
  const migrationName = path.basename(migrationFile, '.sql')

  // Verificar se já foi aplicada
  const alreadyApplied = getAppliedMigrations(db).has(migrationName)
  if (alreadyApplied) {
    console.log(`⚠️  Migração ${migrationName} já foi aplicada. Pulando...`)
    return false
  }

  console.log(`📦 Aplicando migração: ${migrationName}`)

  // Executar o SQL da migração
  try {
    db.exec(content)

    // Registrar na tabela de log
    db.exec('INSERT INTO _migration_log (migration_name) VALUES (?)', [migrationName])

    console.log(`✅ Migração ${migrationName} aplicada com sucesso`)
    return true
  } catch (error) {
    console.error(`❌ Erro ao aplicar migração ${migrationName}:`, error.message)
    throw error
  }
}

// Inicializar o banco (criar tabela de log se não existir)
function init(db) {
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS _migration_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        migration_name VARCHAR(255) NOT NULL UNIQUE,
        applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `)
    console.log('✅ Tabela de log de migrações inicializada')
  } catch (error) {
    console.error('❌ Erro ao inicializar tabela de log:', error.message)
    throw error
  }
}

// Executar todas as migrações pendentes
export function runMigrations() {
  const db = new betterSqlite3(DB_PATH, {
    verbose: console.log
  })

  try {
    // Habilitar chaves estrangeiras
    db.pragma('foreign_keys = ON')

    // Modo WAL
    db.pragma('journal_mode = WAL')

    // Inicializar tabela de log
    init(db)

    // Obter migrações
    const migrations = getMigrations()
    console.log(`📋 Encontradas ${migrations.length} migrações`)

    // Verificar já aplicadas
    const applied = getAppliedMigrations(db)
    const pending = migrations.filter(f => !applied.has(path.basename(f, '.sql')))

    console.log(`📦 ${applied.size} já aplicadas, ${pending.length} pendentes`)

    if (pending.length === 0) {
      console.log('✅ Nenhuma migração pendente. Banco de dados está atualizado.')
      return true
    }

    // Aplicar migrações pendentes
    for (const migration of pending) {
      applyMigration(db, migration)
    }

    console.log('✅ Todas as migrações foram aplicadas com sucesso!')
    return true

  } catch (error) {
    console.error('❌ Erro crítico durante migração:', error)
    return false
  } finally {
    db.close()
  }
}

// Se executado diretamente, rodar migrações
if import.meta.url === `file://${process.argv[1]}`) {
  const success = runMigrations()
  process.exit(success ? 0 : 1)
}

export { runMigrations, init, applyMigration, getMigrations }