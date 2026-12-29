// Test script to verify the project setup
import { check } from 'checkjs'

// Just verify the files exist and can be read
import fs from 'fs'
import path from 'path'

const workspace = process.cwd()

console.log('=== Verificando estrutura do projeto Profillexy Dashboard ===\n')

// Verificar arquivos críticos
const criticos = [
  'package.json',
  'jsconfig.json',
  '.env.example',
  '.gitignore',
  '.dockerignore',
  '.editorconfig',
  'src/server.js',
  'src/shared/types.js',
  'src/shared/schemas.js',
  'src/server/middleware/error.js',
  'src/server/middleware/auth.js',
  'src/server/routes/index.js'
]

let todosOk = true

for (const file of criticos) {
  const filePath = path.join(workspace, file)
  try {
    const content = fs.readFileSync(filePath, 'utf-8')
    console.log(`✅ ${file} - ${content.length} bytes`)
  } catch (e) {
    console.log(`❌ ${file} - ERRO: ${e.message}`)
    todosOk = false
  }
}

// Verificar tipo check config
try {
  const jsconfig = JSON.parse(fs.readFileSync(path.join(workspace, 'jsconfig.json'), 'utf-8'))
  console.log(`✅ jsconfig.json - checkJs: ${jsconfig.compilerOptions.checkJs}, allowJs: ${jsconfig.compilerOptions.allowJs}`)
  if (!jsconfig.compilerOptions.checkJs) {
    console.log('⚠️  Aviso: checkJs está desativado em jsconfig.json')
    todosOk = false
  }
} catch (e) {
  console.log(`❌ jsconfig.json - ERRO: ${e.message}`)
  todosOk = false
}

// Verificar package.json scripts
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(workspace, 'package.json'), 'utf-8'))
  const scripts = pkg.scripts || {}
  const requiredScripts = ['dev', 'start', 'lint', 'typecheck', 'test', 'test:coverage', 'db:migrate', 'db:backup', 'jobs:run']
  console.log('\n=== Scripts npm ===')
  requiredScripts.forEach(s => {
    const has = !!scripts[s]
    console.log(`${has ? '✅' : '❌'} ${s}: ${has ? 'definido' : 'ausente'}`)
    if (!has) todosOk = false
  })
} catch (e) {
  console.log(`❌ package.json - ERRO: ${e.message}`)
  todosOk = false
}

console.log('\n' + '='.repeat(50))
if (todosOk) {
  console.log('✅ Todos os verificações passaram!')
  process.exit(0)
} else {
  console.log('❌ Algumas verificações falharam. Revise acima.')
  process.exit(1)
}