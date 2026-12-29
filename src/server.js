import fastify from 'fastify'({ logger: true })
import '@fastify/cookie'
import '@fastify/helmet'
import '@fastify/rate-limit'

import { setupRoutes } from './routes/index.js'
import { setupErrorHandlers } from './middleware/error.js'

// Validar variáveis de ambiente críticas antes de iniciar
const requiredEnv = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'SESSION_SECRET', 'DB_PATH']
const missingEnv = requiredEnv.filter(key => !process.env[key])

if (missingEnv.length > 0) {
  console.error(`❌ Variáveis de ambiente obrigatórias ausentes: ${missingEnv.join(', ')}`)
  console.error('O sistema não pode subir. Configure o arquivo .env com os valores necessários.')
  process.exit(1)
}

// Inicializar Fastify
const app = fastify({
  logger: {
    level: process.env.NODE_ENV === 'development' ? 'info' : 'warn'
  }
})

// Register plugins
app.register import('@fastify/cookie')
app.register import('@fastify/helmet')
app.register import('@fastify/rate-limit', {
  max: Number(process.env.RATE_LIMIT_GLOBAL_MAX) || 100,
  timeWindow: '1 minute'
})

// Helmet já é registrado acima, configurações adicionais podem ser adicionadas aqui

// Definir headers de segurança via helmet
app.use(async (request, reply) => {
  // Headers de segurança já são definidos pelos plugins
})

// Configurar rotas
setupRoutes(app)

// Setup error handlers (deve ser o último middleware)
setupErrorHandlers(app)

// Iniciar servidor
const start = async () => {
  try {
    const port = process.env.PORT || 3000
    const host = process.env.HOST || '0.0.0.0'

    await app.listen({ port, host })

    const baseUrl = process.env.NODE_ENV === 'development'
      ? `http://localhost:${port}`
      : `https://${process.env.HOST || 'seu-dominio'}:${port}`

    console.log(`✅ Profillexy Dashboard rodando em ${baseUrl}`)
    console.log(`📊 Ambiente: ${process.env.NODE_ENV}`)
    console.log(`🗄️  Banco de dados: ${process.env.DB_PATH}`)

    // Log de saúde
    app.log.info(`Servidor ouvindo em ${port}`)
  } catch (err) {
    app.log.error(err)
    process.exit(1)
  }
}

await start()

export { app }