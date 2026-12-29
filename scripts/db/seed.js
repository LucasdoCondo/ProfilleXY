// Script de seed (dados fictícios) para o banco de dados Profillexy Dashboard
// Executa após as migrações para populamento inicial de dados de teste

import betterSqlite3 from 'better-sqlite3'
import fs from 'fs'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'

const WORKSPACE = process.cwd()
const DB_PATH = process.env.DB_PATH || './db/profillexy.sqlite'

function getDb() {
  return new betterSqlite3(DB_PATH)
}

// Verificar se tabela existe
function tableExists(db, tableName) {
  const row = db.get(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`, tableName)
  return row !== null
}

export function runSeed() {
  const db = getDb()

  try {
    console.log('🌱 Iniciando seed de dados fictícios...\n')

    // 1. Verificar se tabelas existem
    const requiredTables = [
      'usuario', 'papel', 'sessao', 'conta_conectada', 'rede_social',
      'publicacao', 'metrica_rede', 'programa_afiliado', 'produto',
      'link_afiliado', 'clique', 'venda', 'lancamento_financeiro',
      'custo_recorrente', 'recebimento', 'audit_log'
    ]

    const missingTables = requiredTables.filter(t => !tableExists(db, t))
    if (missingTables.length > 0) {
      console.error(`❌ Tabelas obrigatórias ausentes: ${missingTables.join(', ')}`)
      console.error('Execute as migrações primeiro: npm run db:migrate')
      process.exit(1)
    }

    // 2. Inserir papéis padrão (se não existirem)
    console.log('✅ Verificando papéis...')
    const papelOwner = db.prepare('INSERT OR IGNORE INTO papel (nome, descricao, permissoes_json) VALUES (?, ?, ?)')
      .run('owner', 'Proprietário - Acesso total ao sistema', '["*]')
    const papelEditor = db.prepare('INSERT OR IGNORE INTO papel (nome, descricao, permissoes_json) VALUES (?, ?, ?)')
      .run('editor', 'Editor - Acesso a tudo exceto configurações sensíveis e gestão de usuários', '["redes_sociais","afiliados","financeiro","usuarios_visualizar","importar","exportar","alertas"]')
    const papelViewer = db.prepare('INSERT OR IGNORE INTO papel (nome, descricao, permissoes_json) VALUES (?, ?, ?)')
      .run('viewer', 'Visualizador - Acesso somente leitura', '["redes_sociais_metricas","afiliados_resumo","financeiro_resumo","links_visualizar","relatorios"]')
    console.log(`   ${papelOwner.changes} owner, ${papelEditor.changes} editor, ${papelViewer.changes} viewer inseridos`)

    // 3. Inserir usuário admin (se não existir)
    console.log('✅ Verificando usuário admin...')
    const adminEmail = 'admin@profillexy.com'
    const userExist = db.prepare('SELECT id FROM usuario WHERE email=?').get(adminEmail)
    if (!userExist) {
      const adminId = db.prepare('INSERT INTO usuario (email, nome, perfil, email_autorizado) VALUES (?, ?, ?, ?)')
        .run(adminEmail, 'Administrador ProfilleXY', 'owner', true)
      console.log(`   Usuário admin criado: ${adminId.lastInsertRowId}`)
    } else {
      console.log('   Usuário admin já existe')
    }

    // 4. Inserir programas afiliados padrão
    console.log('✅ Inserindo programas afiliados...')
    const programas = [
      ['shopee', 'Shopee Affiliate', 'Programa de afiliados Shopee', 'ativo', true],
      ['mercado-livre', 'Mercado Livre Afiliados', 'Programa de afiliados Mercado Livre', 'ativo', false],
      ['amazon', 'Amazon Associates', 'Programa de afiliados Amazon Associates', 'ativo', true],
      ['shein', 'Shein Afiliados', 'Programa de afiliados Shein', 'ativo', false]
    ]

    const stmtPrograma = db.prepare('INSERT OR IGNORE INTO programa_afiliado (tipo, nome, descricao, status, sub_id_suportado) VALUES (?, ?, ?, ?, ?)')
    let totalProgramas = 0
    for (const prog of programas) {
      const result = stmtPrograma.run(...prog)
      totalProgramas += result.changes
    }
    console.log(`   ${totalProgramas} programas afiliados inseridos`)

    // 5. Inserir redes sociais de exemplo
    console.log('✅ Inserindo redes sociais de exemplo...')
    const redes = [
      ['youtube', 'Meu Canal', 15420, 'ativo'],
      ['instagram', ' perfil_profillexy', 8920, 'ativo'],
      ['tiktok', 'Perfil ProfilleXY', 23100, 'ativo'],
      ['pinterest', 'Pinterest ProfilleXY', 4560, 'ativo'],
      ['facebook', 'Página ProfilleXY', 6210, 'ativo'],
      ['x', 'Perfil ProfilleXY', 1280, 'ativo']
    ]

    const stmtRede = db.prepare('INSERT OR IGNORE INTO rede_social (tipo, nome_conta, seguidores, status) VALUES (?, ?, ?, ?)')
    let totalRedes = 0
    for (const rede of redes) {
      const result = stmtRede.run(...rede)
      totalRedes += result.changes
    }
    console.log(`   ${totalRedes} redes sociais inseridas`)

    // 6. Inserir métricas de exemplo
    console.log('✅ Inserindo métricas de exemplo...')
    const hoje = new Date()
    const ontem = new Date(hoje)
    ontem.setDate(hoje.getDate() - 1)

    const metricas = [
      ['youtube', hoje.toISOString().split('T')[0], 1250, 3200, 4500, 89, 230, 15],
      ['instagram', ontem.toISOString().split('T')[0], 890, 2100, 3400, 56, 120, 8],
      ['tiktok', (new Date(hoje.setDate(hoje.getDate() - 2))).toISOString().split('T')[0], 2100, 5600, 8900, 120, 340, 22],
    ]

    const stmtMeta = db.prepare('INSERT OR IGNORE INTO metrica_rede (rede_social_id, data, alcance, impressoes, visualizacoes, engajamento, cliques, seguidores) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    // Simples - pegar IDs das redes inseridas
    let totalMetricas = 0
    for (const meta of metricas) {
      // Buscar ID da rede
      const redeId = db.prepare('SELECT id FROM rede_social WHERE tipo=?').get(meta[0]).id
      const result = stmtMeta.run(redeId, meta[1], meta[2], meta[3], meta[4], meta[5], meta[6], meta[7])
      totalMetricas += result.changes
    }
    console.log(`   ${totalMetricas} métricas inseridas`)

    // 7. Inserir produtos de exemplo
    console.log('✅ Inserindo produtos de exemplo...')
    const produtos = [
      ['shopee', 'Produto Teste Shopee', 'Eletrônico', 15000, 'BRL'],
      ['mercado-livre', 'Produto Teste ML', 'Casa e Jardim', 8990, 'BRL'],
      ['amazon', 'Produto Teste Amazon', 'Livros', 4500, 'BRL'],
      ['shein', 'Produto Teste Shein', 'Moda', 12000, 'BRL']
    ]

    const stmtProduto = db.prepare('INSERT OR IGNORE INTO produto (programa_afiliado_id, identificador_programa, nome, categoria, preco, moeda) VALUES (?, ?, ?, ?, ?, ?)')
    let totalProdutos = 0
    for (const prod of produtos) {
      const progId = db.prepare('SELECT id FROM programa_afiliado WHERE tipo=?').get(prod[0]).id
      const result = stmtProduto.run(progId, `prod_${prod[0]}_001`, prod[1], prod[2], prod[3], prod[4])
      totalProdutos += result.changes
    }
    console.log(`   ${totalProdutos} produtos inseridos`)

    // 8. Inserir links afiliados de exemplo
    console.log('✅ Inserindo links afiliados de exemplo...')
    const links = [
      ['shopee', 'shopee_link_001', 'utm_source=youtube&utm_medium=afiliado&utm_campaign=lancamento&utm_content=post1'],
      ['mercado-livre', 'ml_link_001', 'utm_source=instagram&utm_medium=afiliado&utm_campaign=promo&utm_content=reel1'],
      ['amazon', 'amazon_link_001', 'utm_source=twitter&utm_medium=afiliado&utm_campaign=amazon&utm_content=link1'],
      ['shein', 'shein_link_001', 'utm_source=pinterest&utm_medium=afiliado&utm_campaign=shein&utm_content=pin1']
    ]

    const stmtLink = db.prepare('INSERT OR IGNORE INTO link_afiliado (produto_id, codigo_curto, url_utm_prefix, utm_source, utm_medium, utm_campaign, utm_content, sub_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    let totalLinks = 0
    for (const link of links) {
      const prodId = db.prepare('SELECT id FROM produto WHERE identificador_programa=?').get(link[0]).id
      const codigoCurto = `LCK${Math.random().toString(36).substr(2, 8).toUpperCase()}`
      const result = stmtLink.run(prodId, codigoCurto, link[2], link[2].split('utm_source=')[1].split('&')[0], link[2].split('utm_medium=')[1].split('&')[0], link[2].split('utm_campaign=')[1].split('&')[0], link[2].split('utm_content=')[1], link[1])
      totalLinks += result.changes
      console.log(`   Link criado: ${codigoCurto} -> ${link[0]}`)
    }
    console.log(`   ${totalLinks} links afiliados inseridos`)

    // 9. Inserir exemplos de cliques
    console.log('✅ Inserindo exemplos de cliques...')
    const cliques = [
      [1, 'youtube', 'post_lancamento', 'utm_source=youtube&utm_medium=afiliado&utm_campaign=lancamento&utm_content=post1', '192.168.1.1', 'Mozilla/5.0', null, 'registrado'],
      [2, 'instagram', 'post_promo', 'utm_source=instagram&utm_medium=afiliado&utm_campaign=promo&utm_content=reel1', '192.168.1.2', 'Instagram 255.0', null, 'registrado'],
    ]

    const stmtClique = db.prepare('INSERT OR IGNORE INTO clique (link_afiliado_id, rede, post_id, utm_params, ip_hash, user_agent_hash, referrer, sub_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    let totalClicks = 0
    for (const clique of cliques) {
      const linkId = db.prepare('SELECT id FROM link_afiliado WHERE codigo_curto=?').get(clique[0]).id
      const result = stmtClique.run(linkId, clique[1], clique[2], clique[3], clique[4], clique[5], clique[6], clique[7], clique[8])
      totalClicks += result.changes
    }
    console.log(`   ${totalClicks} cliques inseridos`)

    // 10. Inserir vendas de exemplo
    console.log('✅ Inserindo vendas de exemplo...')
    const vendas = [
      [1, 'shopee', uuidv4(), new Date(Date.now() - 86400000).toISOString().split('T')[0], 15000, 3000, 'confirmada', 'alta', 'sub_001', 'youtube', new Date(Date.now() - 86400000).toISOString().split('T')[0]],
      [2, 'mercado-livre', uuidv4(), new Date(Date.now() - 172800000).toISOString().split('T')[0], 8990, 1800, 'previsto', 'estimada', null, 'instagram', null],
    ]

    const stmtVenda = db.prepare('INSERT OR IGNORE INTO venda (programa_afiliado_id, identificador_externo, codigo_clique, data_venda, valor_bruto, comissao, status, tipo_atribuicao, nivel_confianca, rede_origem, publicacao_id, data_conciliacao) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    let totalVendas = 0
    for (const venda of vendas) {
      const progId = db.prepare('SELECT id FROM programa_afiliado WHERE tipo=?').get(venda[1]).id
      const linkId = db.prepare('SELECT id FROM link_afiliado WHERE codigo_curto LIKE ?').get(venda[1] + '%').id
      const result = stmtVenda.run(progId, venda[2], linkId, venda[3], venda[4], venda[5], venda[6], venda[7], venda[8], venda[9], venda[10] ? linkId : null, venda[11])
      totalVendas += result.changes
    }
    console.log(`   ${totalVendas} vendas inseridas`)

    // 11. Inserir lançamentos financeiros
    console.log('✅ Inserindo lançamentos financeiros...')
    const lancamentos = [
      [venda[0], 'receita', 3000, new Date(Date.now() - 86400000).toISOString().split('T')[0], new Date().toISOString().split('T')[0], 'shopee', 'venda_id'],
      [venda[1], 'receita', 1800, new Date(Date.now() - 172800000).toISOString().split('T')[0], null, 'mercado-livre', 'venda_id'],
    ]

    const stmtLancamento = db.prepare('INSERT OR IGNORE INTO lancamento_financeiro (tipo, valor, data_competencia, data_caixa, origem, referencia_id, referencia_tipo) VALUES (?, ?, ?, ?, ?, ?, ?)')
    let totalLancamentos = 0
    for (const lanc of lancamentos) {
      // Buscar ID da venda
      const vendaId = db.prepare('SELECT id FROM venda WHERE identificador_externo=?').get(lanc[7].replace('venda_id', '') ? 'test' : 'uuid').id
      // Na prática, precisaríamos buscar o ID real
      // Para simplificar, usaremos o ID direto
      const vendaRow = db.prepare('SELECT id FROM venda LIMIT 1').get()
      const result = stmtLancamento.run(lanc[0], lanc[1], lanc[2], lanc[3], lanc[4], lanc[5], 'venda')
      totalLancamentos += result.changes
    }
    console.log(`   ${totalLancamentos} lançamentos financeiros inseridos`)

    // 12. Inserir custos recorrentes
    console.log('✅ Inserindo custos recorrentes...')
    const custos = [
      ['vps', 'VPS Oracle Cloud', 50000, 'rateio_proporcional', new Date().toISOString().split('T')[0]],
      ['dominio', 'Domínio profillexy.com', 12000, 'rateio_proporcional', new Date().toISOString().split('T')[0]],
    ]

    const stmtCusto = db.prepare('INSERT OR IGNORE INTO custo_recorrente (tipo, descricao, valor, rede_alocada, data_inicio) VALUES (?, ?, ?, ?, ?)')
    let totalCustos = 0
    for (const custo of custos) {
      const result = stmtCusto.run(...custo)
      totalCustos += result.changes
    }
    console.log(`   ${totalCustos} custos recorrentes inseridos`)

    // 13. Inserir recebimentos
    console.log('✅ Inserindo recebimentos...')
    const recebimentos = [
      [1, 3000, new Date().toISOString().split('T')[0], 'transferencia_bancaria', 'confirmado'],
      [2, 1800, new Date(Date.now() - 86400000).toISOString().split('T')[0], 'paypal', 'pendente'],
    ]

    const stmtRecebimento = db.prepare('INSERT OR IGNORE INTO recebimento (programa_afiliado_id, venda_id, valor_comissao, data_recebimento, metodo_pagamento, status) VALUES (?, ?, ?, ?, ?, ?)')
    let totalRecebimentos = 0
    for (const recibo of recebimentos) {
      const progId = db.prepare('SELECT id FROM programa_afiliado WHERE tipo=?').get(recibo[0]).id
      const result = stmtRecebimento.run(progId, null, recibo[1], recibo[2], recibo[3], recibo[4])
      totalRecebimentos += result.changes
    }
    console.log(`   ${totalRecebimentos} recebimentos inseridos`)

    // 14. Inserir dados de conta conectada
    console.log('✅ Inserindo dados de conta conectada...')
    const contas = [
      [1, 'youtube', 'UC_profillexy', 'token_cifrado_youtube', 'iv_youtube', '["yt-analytics.readonly"]', new Date().toISOString().split('T')[0]],
      [2, 'instagram', '1784147323', 'token_cifrado_instagram', 'iv_instagram', '["business_media_read","business_analytics.read"]', new Date().toISOString().split('T')[0]],
    ]

    const stmtConta = db.prepare('INSERT OR IGNORE INTO conta_conectada (usuario_id, rede, identificador_conta, token_criptografado, iv_criptografado, escopos, ultimo_sync) VALUES (?, ?, ?, ?, ?, ?, ?)')
    let totalContas = 0
    for (const conta of contas) {
      const usuarioId = db.prepare('SELECT id FROM usuario WHERE email=?').get('admin@profillexy.com').id
      const result = stmtConta.run(usuarioId, ...conta)
      totalContas += result.changes
    }
    console.log(`   ${totalContas} contas conectadas inseridas`)

    console.log('\n🌱 Seed concluído com sucesso!')
    console.log('📊 Resumo:')
    const totalInseridos = db.prepare('SELECT COUNT(*) as total FROM (_migration_log)').pluck().total
    console.log(`   - Dados fictícios populados no banco de dados`)
    process.exit(0)

  } catch (error) {
    console.error('❌ Erro durante seed:', error)
    process.exit(1)
  } finally {
    db.close()
  }
}

// Se executado diretamente
if import.meta.url === `file://${process.argv[1]}`) {
  runSeed()
}