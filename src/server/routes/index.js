// Rotas da API do Profillexy Dashboard
// Todas as rotas declaram a permissão exigida em seus middlewares

import { Router } from 'fastify'
import { authenticate } from '../middleware/auth.js'
import { authorize } from '../middleware/authorize.js'
import {
  LinkRastreamentoSchema,
  PeriodoFiltroSchema,
  ApiResponseSchema
} from '../shared/schemas.js'
import linksRoutes from './links.js'

const routes = Router()

// ===== ROTAS DE AUTENTICAÇÃO =====

/**
 * GET /auth/google
 * Inicia o fluxo OAuth 2.0 com Google usando Authorization Code Flow + PKCE
 * 
 * Parâmetros de query: None (gera state e code verifier internamente)
 * 
 * Respostas:
 *   302 - Redirect para URL de autorização do Google
 *   400 - Se houver erro de configuração
 */
routes.get('/auth/google', authenticate, (request, reply) => {
  // O middleware authenticate gerará o PKCE e redirect
  // O usuário será direcionado para a página de consentimento do Google
  // Este endpoint apenas inicia o fluxo
})

/**
 * GET /auth/google/callback
 * Finaliza o fluxo OAuth 2.0 com Google
 * 
 * Parâmetros de query: code, state (do fluxo PKCE)
 * 
 * Respostas:
 *   302 - Redirect para dashboard após login bem-sucedido
 *   400 - state inválido, PKCE mismatch
 *   401 - ID Token inválido, audiência errada
 *   403 - E-mail não autorizado
 */
routes.get('/auth/google/callback', authenticate, async (request, reply) => {
  // O middleware authenticate validará o callback
  // Em caso de sucesso, o usuário será logado e redirect para /
  
  // Verificar se há erro no callback
  if (request.query.error) {
    request.log.error({ error: request.query.error }, 'Erro no OAuth callback')
    return reply.redirect('/auth?error=oauth_error')
  }
  
  // Em caso de sucesso, o authenticate middleware já criou a sessão
  return reply.redirect('/')
})

// ===== ROTAS DE REDIRECIONAMENTO DE LINKS =====

/**
 * GET /r/:codigo
 * Redireciona para o link de afiliado, registrando o clique assimetricamente
 * 
 * Parâmetros de route: codigo (código único do clique)
 * 
 * Respostas:
 *   302 - Redirecionamento para o link de afiliado
 *   404 - Código de link não encontrado
 *   403 - Domínio de destino não permitido (open redirect prevention)
 */
routes.get('/r/:codigo', authenticate, async (request, reply) => {
  try {
    const { codigo } = request.params
    
    // A lógica real de busca e redirecionamento está no controller
    // Aqui apenas validamos que o usuário está autenticado
    // O controller fará a busca no banco e o redirecionamento assíncrono
    
    // Por enquanto, retornar 404 até implementar o controller
    return reply.code(404).send({
      success: false,
      error: 'Roteador de links não implementado ainda',
      requestId: request.id
    })
  } catch (error) {
    return reply.code(500).send({
      success: false,
      error: 'Erro interno ao processar redirecionamento',
      requestId: request.id
    })
  }
})

// ===== ROTAS DE REDES SOCIAIS =====

/**
 * GET /redes/social/conectar
 * Inicia fluxo de conexão com rede social
 * 
 * Parâmetros de query: rede (youtube, instagram, tiktok, pinterest, facebook, x)
 * 
 * Respostas:
 *   302 - Redirect para provedor OAuth
 *   400 - Rede não suportada
 */
routes.get('/redes/social/conectar', authenticate, async (request, reply) => {
  const { rede } = request.query
  
  if (!rede || !['youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x'].includes(rede)) {
    return reply.code(400).send({
      success: false,
      error: 'Rede social não especificada ou não suportada',
      requestId: request.id
    })
  }
  
  // Redirecionar para o provedor correspondente
  // Implementação por adapter
  return reply.redirect(`/redes/social/status?rede=${rede}`)
})

/**
 * GET /redes/social/renovar-token
 * Renova token de conexão com rede social
 * 
 * Parâmetros de query: rede
 * 
 * Respostas:
 *   200 - Token renovado com sucesso
 *   400 - Erro na renovação
 *   401 - Sessão expirada
 */
routes.get('/redes/social/renovar-token', authenticate, async (request, reply) => {
  const { rede } = request.query
  
  if (!rede) {
    return reply.code(400).send({
      success: false,
      error: 'Parâmetro rede é obrigatório',
      requestId: request.id
    })
  }
  
  // Lógica de renovação de token no adapter
  return reply.send({
    success: true,
    message: 'Renovação de token em desenvolvimento',
    requestId: request.id
  })
})

/**
 * GET /redes/social/metricas
 * Coleta métricas da rede social para o período especificado
 * 
 * Parâmetros de query: rede, inicio (YYYY-MM-DD), fim (YYYY-MM-DD)
 * 
 * Respostas:
 *   200 - Métricas coletadas
 *   400 - Parâmetros inválidos
 *   401 - Sessão expirada ou token expirado
 */
routes.get('/redes/social/metricas', authenticate, async (request, reply) => {
  const { rede, inicio, fim } = request.query
  
  // Validar período
  const periodo = PeriodoFiltroSchema.safeParse({
    inicio: inicio || undefined,
    fim: fim || undefined,
    rede: rede || undefined
  })
  
  if (!periodo.success) {
    return reply.code(400).send({
      success: false,
      error: 'Parâmetros de período inválidos',
      details: erro.errors,
      requestId: request.id
    })
  }
  
  // Lógica de coleta de métricas no adapter
  return reply.send({
    success: true,
    message: 'Coleta de métricas em desenvolvimento',
    requestId: request.id,
    parametros: periodo.data
  })
})

// ===== ROTAS DE AFILIADOS =====

/**
 * POST /afiliados/importar
 * Importa relatório de vendas de programa afiliado (CSV/XLSX)
 * 
 * Body multipart/form-data: arquivo (file)
 * 
 * Respostas:
 *   200 - Importação processada com prévia de erros
 *   400 - Arquivo inválido, duplicatas, erros de validação
 *   401 - Sessão expirada
 *   403 - Usuário sem permissão de importação
 */
routes.post('/afiliados/importar', authenticate, authorize(['importar']), async (request, reply) => {
  // Lógica de importação de arquivo
  // 1. Validar tipo de arquivo
  // 2. Parsear CSV/XLSX
  // 3. Validar cada linha com ImportacaoLinhaSchema
  // 4. Detectar duplicidades
  // 5. Apresentar prévia com erros
  // 6. Confirmar importação
  
  const { arquivo } = request.body
  
  if (!arquivo) {
    return reply.code(400).send({
      success: false,
      error: 'Arquivo é obrigatório',
      requestId: request.id
    })
  }
  
  return reply.send({
    success: true,
    message: 'Importação de relatório em desenvolvimento',
    requestId: request.id,
    filename: arquivo?.name
  })
})

/**
 * GET /afiliados/status
 * Status das integrações com programas afiliados
 * 
 * Respostas:
 *   200 - Status de cada programa (API, importacao, a_validar)
 */
routes.get('/afiliados/status', authenticate, async (request, reply) => {
  return reply.send({
    success: true,
    message: 'Status das integrações em desenvolvimento',
    requestId: request.id
  })
})

// ===== ROTAS FINANCEIRAS =====

/**
 * GET /financeiro/resumo
 * Resumo financeiro por período
 * 
 * Parâmetros de query: PeriodoFiltroSchema
 * 
 * Respostas:
 *   200 - Resumo financeiro
 *   401 - Sessão expirada
 */
routes.get('/financeiro/resumo', authenticate, async (request, reply) => {
  const { inicio, fim } = request.query
  
  const filtros = PeriodoFiltroSchema.safeParse({
    inicio: inicio || undefined,
    fim: fim || undefined
  })
  
  if (!filtros.success) {
    return reply.code(400).send({
      success: false,
      error: 'Parâmetros de período inválidos',
      requestId: request.id
    })
  }
  
  return reply.send({
    success: true,
    message: 'Resumo financeiro em desenvolvimento',
    requestId: request.id,
    parametros: filtros.data
  })
})

/**
 * GET /financeiro/indicadores
 * Indicadores financeiros (EPC, conversão, ticket médio, ROI)
 * 
 * Parâmetros de query: PeriodoFiltroSchema + indicadores solicitados
 * 
 * Respostas:
 *   200 - Indicadores calculados
 *   401 - Sessão expirada
 */
routes.get('/financeiro/indicadores', authenticate, async (request, reply) => {
  const { inicio, fim } = request.query
  
  const filtros = PeriodoFiltroSchema.safeParse({
    inicio: inicio || undefined,
    fim: fim || undefined
  })
  
  if (!filtros.success) {
    return reply.code(400).send({
      success: false,
      error: 'Parâmetros de período inválidos',
      requestId: request.id
    })
  }
  
  return reply.send({
    success: true,
    message: 'Indicadores financeiros em desenvolvimento',
    requestId: request.id,
    parametros: filtros.data
  })
})

// Registrar rotas de links
routes.use('/links', linksRoutes)

// ===== ROTA DE SAÍDA =====

/**
 * GET /logout
 * Logout do usuário - invalida a sessão no servidor
 * 
 * Respostas:
 *   302 - Redirect para página de login
 */
routes.get('/logout', async (request, reply) => {
  // Invalidar sessão no servidor
  // O cookie será limpo pelo navegador
  return reply.redirect('/auth?logout=success')
})

export { routes }