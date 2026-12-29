// Middleware de tratamento de erros para Fastify
// Formata erros de forma segura (sem expor detalhes internos)
// Registra erros estruturados com requestId

import { ApiResponseSchema } from '../shared/schemas.js'

// Mapeamento de códigos de erro para mensagens amigáveis
const ErrorCodes = {
  VALIDATION: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  CONFLICT: 'CONFLICT',
  RATE_LIMIT: 'RATE_LIMIT'
}

export function setupErrorHandlers(app) {
  app.setErrorHandler(async (error, request, reply) => {
    const requestId = request.id || 'unknown'

    // Log do erro com contexto (sem segredos)
    request.log.error({
      error,
      requestId,
      url: request.url,
      method: request.method,
      path: request.path
    }, 'Erro não tratado')

    // Determinar status code
    let statusCode = 500
    let mensagem = 'Erro interno do servidor'

    // Tratamento de erros known
    if (error.validation) {
      statusCode = 400
      mensagem = 'Dados de entrada inválidos'
      // Não expor detalhes da validação em produção
      if (process.env.NODE_ENV === 'development') {
        return reply.code(statusCode).send({
          success: false,
          error: error.message,
          validation: error.validation,
          requestId
        })
      }
    } else if (error.code === 'LIMIT_EXCEEDED') {
      statusCode = 429
      mensagem = 'Muitas requisições. Tente novamente mais tarde.'
    } else if (error.message && error.message.includes('Duplicate entry')) {
      statusCode = 409
      mensagem = 'Registro duplicado. Verifique os dados informados.'
    } else if (error.message && error.message.includes('authentication')) {
      statusCode = 401
      mensagem = 'Não autorizado. Faça login novamente.'
    } else if (error.message && error.message.includes('authorization')) {
      statusCode = 403
      mensagem = 'Acesso negado. Permissão insuficiente.'
    } else if (error.message && error.message.includes('not found')) {
      statusCode = 404
      mensagem = 'Recurso não encontrado.'
    }

    // Resposta padronizada
    const response = {
      success: false,
      error: mensagem,
      requestId
    }

    // Em desenvolvimento, incluir mais detalhes (já definidos acima)
    if (process.env.NODE_ENV === 'development' && error.details) {
      response.details = error.details
    }

    reply.code(statusCode).send(response)
  })
}