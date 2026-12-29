// Schemas de validação Zod para bordas do aplicativo
// Validação em tempo de execução de variáveis de ambiente, requisições, respostas de APIs externas

import { z } from 'zod'

/**
 * Schema para variáveis de ambiente críticas
 * Validado na inicialização do servidor
 */
export const EnvSchema = z.object({
  PORT: z.string().default('3000'),
  HOST: z.string().default('0.0.0.0'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  
  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().min(1, 'GOOGLE_CLIENT_ID é obrigatório'),
  GOOGLE_CLIENT_SECRET: z.string().min(1, 'GOOGLE_CLIENT_SECRET é obrigatório'),
  GOOGLE_AUTHORIZED_EMAILS: z.string().optional(),
  
  // Segredos
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET deve ter no mínimo 32 caracteres'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET deve ter no mínimo 32 caracteres'),
  
  // Banco de dados
  DB_PATH: z.string().min(1, 'DB_PATH é obrigatório'),
  
  // Criptografia
  AES_KEY: z.string().length(32, 'AES_KEY deve ter exatamente 32 caracteres (256 bits)'),
  AES_IV: z.string().length(16, 'AES_IV deve ter exatamente 16 caracteres'),
  
  // Rate Limiting
  RATE_LIMIT_GLOBAL_MAX: z.string().default('100'),
  RATE_LIMIT_GLOBAL_WINDOW_MS: z.string().default('60000'),
  RATE_LIMIT_LOGIN_MAX: z.string().default('5'),
  RATE_LIMIT_LOGIN_WINDOW_MS: z.string().default('900000'),
  RATE_LIMIT_IMPORT_MAX: z.string().default('3'),
  RATE_LIMIT_IMPORT_WINDOW_MS: z.string().default('3600000'),
  
  // Admin inicial
  ADMIN_EMAIL: z.string().email('ADMIN_EMAIL deve ser um e-mail válido')
})

/**
 * Schema para parâmetros de login OAuth
 */
export const OAuthLoginSchema = z.object({
  code: z.string().min(1, 'Código de autorização necessário'),
  state: z.string().min(1, 'Parâmetro state necessário'),
  code_verifier: z.string().min(1, 'Code verifier necessário para PKCE')
}).refine(data => data.state.length >= 32, {
  message: 'State deve ter pelo menos 32 caracteres para segurança anti-CSRF',
  path: ['state']
})

/**
 * Schema para parâmetros de callback OAuth
 */
export const OAuthCallbackSchema = z.object({
  code: z.string().min(1),
  state: z.string().min(1),
  error: z.string().optional()
})

/**
 * Schema para criação de link de rastreamento
 */
export const LinkRastreamentoSchema = z.object({
  rede: z.enum([
    'youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'outra'
  ]),
  postId: z.string().min(1, 'ID do post é obrigatório'),
  campanha: z.string().min(1, 'Nome da campanha é obrigatório'),
  subId: z.string().optional()
})

/**
 * Schema para importação de relatório de afiliados (CSV/XLSX)
 */
export const ImportacaoLinhaSchema = z.object({
  identificador_externo: z.string().min(1, 'Identificador externo é obrigatório'),
  programa: z.enum(['shopee', 'mercado-livre', 'amazon', 'shein']),
  data_venda: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD'),
  valor_bruto: z.coerce.number().int().positive('Valor bruto deve ser positivo'),
  comissao: z.coerce.number().int().positive('Comissão deve ser positiva'),
  status: z.enum(['previsto', 'confirmado', 'pago', 'cancelado']),
  tipo_atribuicao: z.enum(['confirmada', 'estimada']),
  nivel_confianca: z.enum(['alta', 'média', 'baixa']).optional(),
  rede_origem: z.enum(['youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x']),
  sub_id: z.string().optional()
})

/**
 * Schema para validação de arquivo de importação
 */
export const ImportacaoArquivoSchema = z.object({
  tipo_arquivo: z.enum(['csv', 'xlsx']),
  total_linhas: z.coerce.number().int().positive(),
  linhas_validas: z.coerce.number().int().nonnegative(),
  linhas_invalidas: z.coerce.number().int().nonnegative(),
  duplicatas_detectadas: z.coerce.number().int().nonnegative()
})

/**
 * Schema para parâmetros de redirecionamento /r/:codigo
 */
export const RedirecionamentoSchema = z.object({
  codigo: z.string().min(1, 'Código do link necessário')
}).refine(
  // A validação real do domínio de destino ocorre no controller,
  // aqui apenas verificamos que o código existe
  { message: 'Código de link inválido' }
)

/**
 * Schema para filtros de período
 */
export const PeriodoFiltroSchema = z.object({
  inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Início deve estar no formato YYYY-MM-DD').optional(),
  fim: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fim deve estar no formato YYYY-MM-DD').optional(),
  rede: z.enum(['youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'outra']).optional(),
  programa: z.enum(['shopee', 'mercado-livre', 'amazon', 'shein']).optional()
})

/**
 * Schema para lançamentos financeiros
 */
export const LancamentoFinanceiroSchema = z.object({
  tipo: z.enum(['receita', 'custo', 'comissao', 'pagamento_recebido', 'estorno', 'bonus', 'multa']),
  valor: z.coerce.number().int().positive('Valor deve ser positivo em centavos'),
  data_competencia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data de competência no formato YYYY-MM-DD'),
  data_caixa: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data de caixa no formato YYYY-MM-DD').optional(),
  origem: z.string().min(1, 'Origem é obrigatória').default('sistema'),
  referencia_id: z.string().uuid().optional(),
  descricao: z.string().optional()
})

/**
 * Schema para filtros de consulta financeira
 */
export const FiltroFinanceiroSchema = z.object({
  tipo: z.enum(['receita', 'custo', 'comissao', 'pagamento_recebido', 'estorno', 'bonus', 'multa']).optional(),
  status: z.enum(['previsto', 'confirmado', 'pago', 'cancelado']).optional(),
  programa: z.enum(['shopee', 'mercado-livre', 'amazon', 'shein']).optional(),
  rede: z.enum(['youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'outra']).optional(),
  inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  fim: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()
})

/**
 * Schema para métricas de rede social
 */
export const MetricaRedeSchema = z.object({
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data no formato YYYY-MM-DD'),
  alcance: z.coerce.number().int().nonnegative().default(0),
  impressoes: z.coerce.number().int().nonnegative().default(0),
  visualizacoes: z.coerce.number().int().nonnegative().default(0),
  engajamento: z.coerce.number().int().nonnegative().default(0),
  cliques: z.coerce.number().int().nonnegative().default(0),
  seguidores: z.coerce.number().int().nonnegative().default(0),
  origem: z.enum(['api', 'importacao']).default('api')
})

/**
 * Schema para resposta de API (padrão)
 */
export const ApiResponseSchema = z.object({
  success: z.boolean(),
  data: z.unknown().optional(),
  error: z.string().optional(),
  requestId: z.string().uuid()
})

/**
 * Schema para parâmetros de usuário
 */
export const UsuarioSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  nome: z.string().optional(),
  perfil: z.enum(['owner', 'editor', 'viewer']),
  email_autorizado: z.boolean()
})

/**
 * Schema para configurações de alerta
 */
export const AlertaSchema = z.object({
  id: z.string().uuid(),
  usuarioId: z.string().uuid(),
  tipo: z.enum([
    'queda_tráfego',
    'link_quebrado',
    'token_proximidade_expiracao',
    'falha_coletica',
    'venda_cancelada',
    'meta_mensal_atingida',
    'meta_mensal_nao_atingida'
  ]),
  configuracao: z.object({
    limite: z.coerce.number().positive(),
    periodo: z.string().default('30d')
  }).optional(),
  ativo: z.boolean().default(true),
  criado_em: z.string().datetime(),
  ultimo_disparo: z.string().datetime().optional()
})