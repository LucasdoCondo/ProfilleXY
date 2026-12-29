// Simple database migration script for Profillexy Dashboard
// Uses ESM syntax with "type": "module" in package.json

import betterSqlite3 from 'better-sqlite3'
import fs from 'fs'
import path from 'path'

const WORKSPACE = process.cwd()
const DB_PATH = new URL('./db/profillexy.sqlite', import.meta.url).pathname
const MIGRATIONS_FOLDER = path.join(WORKSPACE, 'db', 'migrations')

function getMigrations() {
  const files = fs.readdirSync(MIGRATIONS_FOLDER)
    .filter(f => f.endsWith('.sql'))
    .sort()
  return files.map(f => path.join(MIGRATIONS_FOLDER, f))
}

function getAppliedMigrations(db) {
  const table = db.query('SELECT name FROM sqlite_master WHERE type="table" AND name="_migration_log"')
  if (!table) return new Set()
  const rows = db.query('SELECT migration_name FROM _migration_log')
  return new Set(rows.map(r => r.migration_name))
}

function init(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS _migration_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      migration_name VARCHAR(255) NOT NULL UNIQUE,
      applied_at DATETIME NOT NULL DEFAULT (datetime('now'))
    )
  `)
}

function applyMigration(db, migrationFile) {
  const content = fs.readFileSync(migrationFile, 'utf-8')
  const migrationName = path.basename(migrationFile, '.sql')

  const alreadyApplied = getAppliedMigrations(db).has(migrationName)
  if (alreadyApplied) {
    console.log(`⚠️  Migração ${migrationName} já foi aplicada. Pulando...`)
    return false
  }

  console.log(`📦 Aplicando migração: ${migrationName}`)

  try {
    db.exec(content)
    db.exec('INSERT INTO _migration_log (migration_name) VALUES (?)', [migrationName])
    console.log(`✅ Migração ${migrationName} aplicada com sucesso`)
    return true
  } catch (error) {
    console.error(`❌ Erro ao aplicar migração ${migrationName}:`, error.message)
    throw error
  }
}

export function runMigrations() {
  const db = new betterSqlite3(DB_PATH, { verbose: console.log })
  
  try {
    db.pragma('foreign_keys = ON')
    db.pragma('journal_mode = WAL')
    init(db)

    const migrations = getMigrations()
    console.log(`📋 Encontradas ${migrations.length} migrações`)

    const applied = getAppliedMigrations(db)
    const pending = migrations.filter(f => !applied.has(path.basename(f, '.sql')))

    console.log(`📦 ${applied.size} já aplicadas, ${pending.length} pendentes`)

    if (pending.length === 0) {
      console.log('✅ Nenhuma migração pendente. Banco de dados está atualizado.')
      return true
    }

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

// Se executado diretamente
if (import.meta.url === `file://${process.argv[1]}`) {
  const success = runMigrations()
  process.exit(success ? 0 : 1)
}