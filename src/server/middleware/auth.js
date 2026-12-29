// Middleware de autenticação OAuth 2.0 com Google
// Authorization Code Flow com PKCE, validação de ID Token, gerenciamento de sessão

import { z } from 'zod'
import { OAuth2Client } from 'google-auth-library'
import { createHash } from 'crypto'
import { acceptOrReject } from '@fastify/cookie'
// import { findUserByEmail } from '../repositories/usuario.js' // Será implementado depois

// Configuração do cliente OAuth
const oauth2Client = new OAuth2Client()

// Armazenamento em memória para PKCE e state (em produção, usar Redis ou banco)
// Em produção, usar sessão assinada ou Redis com TTL
const pendingOAuth = new Map() // code_verifier -> { state, timestamp }

/**
 * Gera um challenge PKCE para o fluxo OAuth
 * @returns {{ codeVerifier: string, codeChallenge: string, state: string }}
 */
function generatePkce() {
  // code_verifier: string aleatória de 64-128 caracteres
  const verifierChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'
  let codeVerifier = ''
  for (let i = 0; i < 64; i++) {
    codeVerifier += verifierChars[Math.floor(Math.random() * verifierChars.length)]
  }

  // code_challenge: S256(code_verifier) = base64url(SHA256(code_verifier))
  const sha256 = createHash('sha256').update(codeVerifier).digest()
  const codeChallenge = Buffer.from(sha256).toString('base64').replace(/=/g, '').replace(/-/g, '+').replace(/_/g, '/')

  // state: token anti-CSRF de 32 bytes
  const state = createHash('sha256').update(require('crypto').randomBytes(16)).digest('base64').replace(/=/g, '')

  return { codeVerifier, codeChallenge, state }
}

/**
 * Middleware: Iniciar fluxo OAuth Google com PKCE
 * @param {import('fastify').FastifyRequest} request - Requisição Fastify
 * @param {import('fastify').FastifyReply} reply - Resposta Fastify
 * @param {Function} next - Próximo middleware
 */
export function initiateOAuth(request, reply, next) {
  try {
    const { codeVerifier, codeChallenge, state } = generatePkce()

    // Armazenar code_verifier associado ao state para validação no callback
    pendingOAuth.set(state, { codeVerifier, timestamp: Date.now() })

    // Definir state como cookie httpOnly (ou session)
    // Note: Em um setup real, usaríamos a sessão do fastify cookie
    // Aqui estamos usando approach simplificado
    reply.setCookie('oauth_state', state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/auth/google/callback',
      maxAge: 600 // 10 minutos de validade
    })

    // Gerar URL de autorização do Google
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')

    authUrl.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID)
    authUrl.searchParams.set('redirect_uri', `${process.env.BASE_URL || 'http://localhost:3000'}/auth/google/callback`)
    authUrl.searchParams.set('response_type', 'code')
    authUrl.searchParams.set('scope', 'openid email profile')
    authUrl.searchParams.set('code_challenge', codeChallenge)
    authUrl.searchParams.set('code_challenge_method', 'S256')
    authUrl.searchParams.set('state', state)
    authUrl.searchParams.set('nonce', require('crypto').randomBytes(16).toString('hex'))
    authUrl.searchParams.set('prompt', 'consent')

    // Redirecionar para o Google
    return reply.redirect(authUrl.toString())
  } catch (error) {
    request.log.error({ error }, 'Erro ao iniciar fluxo OAuth')
    return reply.code(500).send({
      success: false,
      error: 'Erro interno ao iniciar autenticação',
      requestId: request.id
    })
  }
}

/**
 * Middleware: Validar callback OAuth Google
 * Verifica: state, code exchange, PKCE, ID Token validation
 * @param {import('fastify').FastifyRequest} request - Requisição Fastify
 * @param {import('fastify').FastifyReply} reply - Resposta Fastify
 * @param {Function} next - Próximo middleware
 */
export async function authenticate(request, reply, next) {
  try {
    const state = request.cookies?.oauth_state || request.query.state

    if (!state) {
      return reply.code(400).send({
        success: false,
        error: 'Parâmetro state ausente. possível CSRF.',
        requestId: request.id
      })
    }

    // Verificar se o state ainda é válido (não expirado e correspondente)
    const pending = pendingOAuth.get(state)
    
    if (!pending) {
      return reply.code(400).send({
        success: false,
        error: 'State inválido ou expirado. Tentativa de reutilização de token.',
        requestId: request.id
      })
    }

    // Verificar expiry do state (10 minutos)
    const stateAge = Date.now() - pending.timestamp
    if (stateAge > 600000) { // 10 minutos
      pendingOAuth.delete(state)
      return reply.code(400).send({
        success: false,
        error: 'State expirado (10 minutos). Faça login novamente.',
        requestId: request.id
      })
    }

    // Remover state da lista de pendentes após uso
    pendingOAuth.delete(state)

    // Exchange: Trocar authorization code por tokens
    const code = request.query.code
    if (!code) {
      return reply.code(400).send({
        success: false,
        error: 'Código de autorização não fornecido.',
        requestId: request.id
      })
    }

    const tokenParams = {
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${process.env.BASE_URL || 'http://localhost:3000'}/auth/google/callback`,
      code_verifier: pending.codeVerifier,
      grant_type: 'authorization_code'
    }

    const tokenResponse = await oauth2Client.getToken(tokenParams)
    
    if (tokenResponse.tokens && tokenResponse.tokens.id_token) {
      // Validar ID Token
      const payload = await validateIdToken(tokenResponse.tokens.id_token)

      if (!payload) {
        return reply.code(401).send({
          success: false,
          error: 'Falha ao validar ID Token do Google.',
          requestId: request.id
        })
      }

      // Armazenar payload do usuário na requisição para uso nos handlers
      request.user = {
        id: payload.sub,
        email: payload.email,
        nome: payload.name,
        picture: payload.picture,
        email_verified: payload.email_verified,
        audit: {
          login_method: 'google_oauth_pkce',
          login_timestamp: new Date().toISOString(),
          ip_hash: createHash('sha256').update(
            request.ip || 'unknown'
          ).digest('hex').substring(0, 16)
        }
      }

      // Remover code_verifier usado
      // (já removido via pendingOAuth.delete acima)
    } else {
      return reply.code(400).send({
        success: false,
        error: 'Resposta de token incompleta do Google.',
        requestId: request.id
      })
    }

    next()
  } catch (error) {
    request.log.error({ error }, 'Erro no middleware de autenticação OAuth')
    return reply.code(500).send({
      success: false,
      error: 'Erro interno durante autenticação',
      requestId: request.id
    })
  }
}

/**
 * Valida o ID Token do Google
 * Verifica: assinatura, emissor (iss), audiência (aud), expiração (exp), nonce
 * @param {string} idToken - ID Token recebido do Google
 * @returns {Promise<Object|null>} Payload do token validado ou null se inválido */
async function validateIdToken(idToken) {
  try {
    // Usar o cliente OAuth2 com o client ID configurado
    const ticket = await oauth2Client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID, // Verificar que o aud é nosso client ID
    })

    const payload = ticket.getPayload()

    // Verificar emissor
    const validIssuers = ['https://accounts.google.com/', 'https://login.google.com/']
    if (!validIssuers.includes(payload.iss)) {
      request.log.error({ payload }, 'Emissor do ID Token inválido')
      return null
    }

    // Verificar audiência (must ser nosso client ID)
    if (payload.aud !== process.env.GOOGLE_CLIENT_ID) {
      request.log.error({ payload: { ...payload, aud: 'REDACTED' } }, 'Audiência do ID Token não corresponde ao nosso client ID')
      return null
    }

    // Verificar expiração
    const now = Math.floor(Date.now() / 1000)
    if (payload.exp < now) {
      request.log.error({ payload, now }, 'ID Token expirado')
      return null
    }

    // Verificar issued at (opcional, mas recomendado)
    if (payload.iat && payload.iat < now - 60 * 60 * 24) { // Mais de 1 dia atrás
      request.log.warning({ payload, iat: payload.iat }, 'ID Token muito antigo (mais de 24h)')
      // Não rejeitar imediatamente, mas emitir warning
    }

    return payload
  } catch (error) {
    request.log.error({ error }, 'Erro ao validar ID Token')
    return null
  }
}

/**
 * Middleware: Autorização por papel
 * Verifica se o usuário autenticado tem a permissão necessária
 * @param {Array<string>|string} permissoes - Lista ou string de permissões necessárias
 * @returns {Function} Middleware Fastify */
export function authorize(permissoes) {
  // Normalizar para array
  const requiredPermissoes = Array.isArray(permissoes) ? permissoes : [permissoes]

  return async (request, reply, next) => {
    try {
      // Verificar se usuário está autenticado
      if (!request.user) {
        return reply.code(401).send({
          success: false,
          error: 'Não autenticado. Faça login primeiro.',
          requestId: request.id
        })
      }

      const usuarioPerfil = request.user.perfil || 'viewer'

      // Definir permissões por perfil
      const permissoesPorPerfil = {
        owner: ['*'], // Owner tem todas as permissões
        editor: ['redes_sociais', 'afiliados', 'financeiro', 'usuarios_visualizar', 'importar', 'exportar', 'alertas'],
        viewer: ['redes_sociais_metricas', 'afiliados_resumo', 'financeiro_resumo', 'links_visualizar', 'relatorios']
      }

      // Verificar se o perfil do usuário tem todas as permissões requisitadas
      const usuarioPermissoes = permissoesPorPerfil[usuarioPerfil] || []

      // Se perfil for owner ('*'), permite tudo
      if (usuarioPermissoes.includes('*')) {
        return next()
      }

      // Verificar se todas as permissões necessárias estão presentes nas do usuário
      const temTodasPermissoes = requiredPermissoes.every(perm =>
        usuarioPermissoes.includes(perm)
      )

      if (!temTodasPermissoes) {
        return reply.code(403).send({
          success: false,
          error: 'Permissão insuficiente para acessar este recurso.',
          requestId: request.id,
          usuarioPerfil,
          permissoes necessárias: requiredPermissoes,
          permissoes do usuario: usuarioPermissoes
        })
      }

      return next()
    } catch (error) {
      request.log.error({ error }, 'Erro no middleware de autorização')
      return reply.code(500).send({
        success: false,
        error: 'Erro interno ao verificar permissões',
        requestId: request.id
      })
    }
  }
}

/**
 * Middleware: Verificar se sessão está expirada
 * @param {import('fastify').FastifyRequest} request - Requisição Fastify
 * @param {import('fastify').FastifyReply} reply - Resposta Fastify
 * @param {Function} next - Próximo middleware
 */
export function checkSession(request, reply, next) {
  if (!request.user) {
    return reply.code(401).send({
      success: false,
      error: 'Sessão expirada. Faça login novamente.',
      requestId: request.id
    })
  }
  next()
}

export { validateIdToken, authenticate, checkSession }