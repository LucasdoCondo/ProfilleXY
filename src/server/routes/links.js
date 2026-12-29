// Rotas de Rastreamento de Links e Atribuição
// Implementa geração de links /r/:codigo e redirecionamento com registro de clique

import { Router } from 'fastify'
import { authenticate } from '../middleware/auth.js'
import { LinkRastreamentoSchema, PeriodoFiltroSchema, ApiResponseSchema } from '../../shared/schemas.js'
import { Erros } from '../../shared/types.js'

const routes = Router()

/**
 * POST /links/gerar
 * Gerar link de rastreamento para um produto e publicação
 * 
 * Body: {
 *   rede: 'youtube|instagram|tiktok|pinterest|facebook|x|outra',
 *   postId: string,
 *   campanha: string,
 *   subId?: string
 * }
 * 
 * Respostas:
 *   200 - Link gerado com código curto
 *   400 - Dados inválidos
 *   401 - Não autenticado
 */
routes.post('/links/gerar', authenticate, authorize(['importar']), async (request, reply) => {
  try {
    const validacao = LinkRastreamentoSchema.safeParse(request.body)
    
    if (!validacao.success) {
      return reply.code(400).send({
        success: false,
        error: 'Dados de link inválidos',
        details: validacao.error.errors,
        requestId: request.id
      })
    }
    
    const { rede, postId, campanha, subId } = validacao.data
    
    // Buscar produto correspondente
    const db = request.server.db // Assumindo que o servidor tem acesso ao db
    // Em implementação real, usar repository
    
    // Gerar código curto único (8 caracteres alfanuméricos)
    const codigoCurto = require('crypto')
      .randomBytes(4)
      .toString('hex')
      .substr(0, 8)
      .toUpperCase()
    
    // Construir URL com UTM padronizado
    const utmParams = `utm_source=${rede}&utm_medium=afiliado&utm_campaign=${campanha}&utm_content=${postId}`
    const urlDestino = `/r/${codigoCurto}?${utmParams}`
    
    // Inserir link no banco
    // Buscar produto (simplificado - em produção, validar que o post pertence ao usuário)
    const produtoId = 1 // TODO: buscar produto real
    
    const stmtLink = db.prepare(
      `INSERT INTO link_afiliado (produto_id, codigo_curto, url_utm_prefix, utm_source, utm_medium, utm_campaign, utm_content, sub_id, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    
    const result = stmtLink.run(produtoId, codigoCurto, urlDestino, rede, 'afiliado', campanha, postId, subId, 'ativo')
    
    // Registrar no audit log
    // await auditLog(request.user.id, 'link_gerado', 'link_afiliado', result.lastInsertRowId, ...)
    
    return reply.send({
      success: true,
      data: {
        codigo: codigoCurto,
        url_curta: urlDestino,
        url_completa: `https://seu-dominio${urlDestino}`,
        utm_params: {
          utm_source: rede,
          utm_medium: 'afiliado',
          utm_campaign: campanha,
          utm_content: postId
        }
      },
      message: 'Link de rastreamento gerado com sucesso',
      requestId: request.id
    })
  } catch (error) {
    console.error('Erro ao gerar link:', error)
    return reply.code(500).send({
      success: false,
      error: 'Erro interno ao gerar link',
      requestId: request.id
    })
  }
})

/**
 * GET /r/:codigo
 * Redirecionamento para link de afiliado, registrando clique assimetricamente
 * 
 * Parâmetros de route: codigo (código único do link)
 * 
 * Respostas:
 *   302 - Redirecionamento para o link de afiliado (assíncrono)
 *   404 - Código de link não encontrado
 *   403 - Domínio de destino não permitido (open redirect prevention)
 */
routes.get('/r/:codigo', authenticate, async (request, reply) => {
  try {
    const { codigo } = request.params
    
    // Buscar link no banco pelo código curto
    const link = db.prepare('SELECT * FROM link_afiliado WHERE codigo_curto=? AND status=?').get(codigo, 'ativo')
    
    if (!link) {
      return reply.code(404).send({
        success: false,
        error: 'Link de rastreamento não encontrado',
        requestId: request.id
      })
    }
    
    // Validar domínio de destino (prevenção open redirect)
    try {
      const urlDestino = new URL(link.url_utm_prefix)
      const hostname = urlDestino.hostname
      
      // Lista de domínios permitidos dos programas de afiliados
      const dominiosPermitidos = [
        'shopee.com', 'mercadolivre.com', 'amazon.com', 'amazon.com.br',
        'shein.com', 'extra.com', 'americanas.com'
      ]
      
      if (!dominiosPermitidos.includes(hostname)) {
        // Log tentativa de open redirect
        // await auditLog(request.user.id, 'open_redirect_tentativa', 'link_afiliado', link.id, ...)
        
        return reply.code(403).send({
          success: false,
          error: Erros.OPEN_REDIRECT_BLOQUEADO,
          requestId: request.id
        })
      }
    } catch (e) {
      return reply.code(400).send({
        success: false,
        error: 'URL de destino inválida',
        requestId: request.id
      })
    }
    
    // Registrar clique de forma assíncrona (não atrasar o redirecionamento)
    // Em produção, usar fila (bull, fila do banco, etc.)
    try {
      const ipHash = request.ip ? require('crypto').createHash('sha256').update(request.ip).digest('hex').substring(0, 16) : 'unknown'
      const uaHash = request.headers['user-agent'] 
        ? require('crypto').createHash('sha256').update(request.headers['user-agent'].toString()).digest('hex')
        : 'unknown'
      
      const stmtClique = db.prepare(
        `INSERT INTO clique (link_afiliado_id, rede, post_id, utm_params, ip_hash, user_agent_hash, referrer, sub_id, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      
      // Determinar rede e post do clique (a partir do utm_params ou do link)
      const utmParams = link.utm_params || ''
      const redeClickeada = utmParams.includes('utm_source') 
        ? utmParams.split('utm_source=')[1].split('&')[0] 
        : 'desconhecido'
      
      let postId = null
      let subId = link.sub_id
      
      // Extrair post_id do utm_content se possível
      if (link.utm_content) {
        postId = link.utm_content
      }
      
      stmtClique.run(
        link.id,
        redeClickeada,
        postId,
        utmParams,
        ipHash,
        uaHash,
        request.headers.referrer || null,
        subId,
        'registrado'
      )
      
      // Em produção, disparar para fila assíncrona:
      // await queue.add('registrar-clique', { clickId: result.lastInsertRowId })
      
    } catch (clickError) {
      console.error('Erro ao registrar clique:', clickError)
      // Não bloquear o redirecionamento se falhar o registro
    }
    
    // Redirecionar 302 para o link de afiliado original
    // O redirecionamento é assíncrono - o usuário não deve esperar
    return reply.redirect(302, link.url_utm_prefix)
    
  } catch (error) {
    console.error('Erro no redirecionamento /r/:codigo:', error)
    return reply.code(500).send({
      success: false,
      error: 'Erro interno ao processar redirecionamento',
      requestId: request.id
    })
  }
})

/**
 * GET /links/:rede/:postId
 * Buscar link existente para uma rede e post
 * 
 * Parâmetros de route: rede, postId
 * 
 * Respostas:
 *   200 - Link encontrado
 *   404 - Link não encontrado
 */
routes.get('/links/:rede/:postId', authenticate, async (request, reply) => {
  try {
    const { rede, postId } = request.params
    
    const link = db.prepare(
      'SELECT * FROM link_afiliado WHERE utm_content=? AND utm_medium=? AND status=?',
      postId, 'afiliado', 'ativo'
    ).all()
    
    if (!link.length) {
      return reply.code(404).send({
        success: false,
        error: 'Link não encontrado para esta rede e publicação',
        requestId: request.id
      })
    }
    
    return reply.send({
      success: true,
      data: link[0],
      requestId: request.id
    })
  } catch (error) {
    console.error('Erro ao buscar link:', error)
    return reply.code(500).send({
      success: false,
      error: 'Erro interno',
      requestId: request.id
    })
  }
})

export { routes }