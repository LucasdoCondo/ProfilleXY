# Dockerfile multi-stage para o Profillexy Dashboard

# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Instalar dependências
COPY package.json package-lock.json* ./
RUN npm ci --production=false

# Copy source code
COPY . .

# Build TypeScript (se usado) ou apenas validar JS
RUN npm run typecheck 2>/dev/null || true

# Stage 2: Production
FROM node:20-alpine AS production

WORKDIR /app

# Instalar apenas dependências de produção
COPY package.json ./
RUN npm ci --production

# Copy compiled source from builder
COPY --from=builder /app/src ./src
COPY --from=builder /app/package.json ./
COPY --from=builder /app/.env.example .env.example
COPY --from=builder /app/db ./db
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/nginx ./nginx

# Criar usuário não root
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Definir permissões
RUN chown -R appuser:appgroup /app
USER appuser

# Expor porta
EXPOSE 3000

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/healthz || exit 1

# Comando de inicialização
CMD ["node", "src/server.js"]

# Etichetas de metadados
LABEL org.opencontainers.image.title="Profillexy Dashboard" \
  org.opencontainers.image.description="Dashboard de monitoramento de redes sociais e monetização por afiliados" \
  org.opencontainers.image.version="1.0.0" \
  org.opencontainers.image.authorship="ProfilleXY" \
  org.opencontainers.image.license="MIT"