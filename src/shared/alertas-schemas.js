// Schemas de Alertas - Zod para validação de regras e configurações
// @ts-check

import { z } from 'zod'

/**
 * Schema para regra de alerta
 * Define o tipo, condição e ação do alerta
 */
export const RegraAlertaSchema = z.object({
  id: z.string().uuid(),
  nome: z.string().min(3, 'Nome da regra deve ter no mínimo 3 caracteres'),
  tipo: z.enum([
    'queda_tráfego',
    'link_quebrado',
    'token_proximidade_expiracao',
    'falha_coletica',
    'venda_cancelada',
    'meta_mensal_atingida',
    'meta_mensal_nao_atingida'
  ]),
  condicao: z.object({
    metricas: z.array(z.string()).default([]),
    operador: z.enum(['acima', 'abaixo', 'igual', 'diferente']).default('acima'),
    valor: z.coerce.number().int().positive(),
    periodo: z.string().default('30d')
  }),
  acao: z.object({
    tipo: z.enum(['notificacao_inapp', 'email', 'ambos']),
    destinatarios: z.array(z.string().email()).default([]),
    mensagem_padrao: z.string().min(10)
  }),
  ativo: z.boolean().default(true),
  criado_em: z.string().datetime(),
  ultimo_disparo: z.string().datetime().optional()
})

/**
 * Schema para configuração de alerta
 */
export const ConfiguracaoAlertaSchema = z.object({
  usuarioId: z.string().uuid(),
  regras: z.array(RegraAlertaSchema).default([]),
  horario_envio: z.object({
    hora_inicio: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Formato HH:MM'),
    hora_fim: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Formato HH:MM')
  }),
  email_ativas: z.boolean().default(true),
  notificacao_inapp: z.boolean().default(true)
})

/**
 * Schema para disparo de alerta
 */
export const DisparoAlertaSchema = z.object({
  alertaId: z.string().uuid(),
  usuarioId: z.string().uuid(),
  acao: z.enum(['acionada', 'descartada']),
  motivo: z.string().optional(),
  dados_trigger: z.object({
    metricas: z.record(z.any()),
    valor_atual: z.coerce.number(),
    valor_limite: z.coerce.number()
  })
})

/**
 * Schema para validação de não disparo duplicado
 */
export const ValidacaoDuplicidadeSchema = z.object({
  alertaId: z.string().uuid(),
  ultimoDisparoAnterior: z.string().datetime(),
  novoDisparo: z.string().datetime(),
  mesmaCondicao: z.boolean().default(false)
})