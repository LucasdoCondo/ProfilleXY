// Schemas Financeiros - Zod para validação de lancamentos e indicadores
// Todos os valores monetários em centavos inteiros

import { z } from 'zod'

/**
 * Schema para lançamento financeiro individual
 * Validação completa de tipo, valor e datas
 */
export const LancamentoSchema = z.object({
  tipo: z.enum([
    'receita',
    'custo', 
    'comissao',
    'pagamento_recebido',
    'estorno',
    'bonus',
    'multa'
  ]),
  valor: z.coerce.number().int().positive('Valor deve ser positivo em centavos'),
  data_competencia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data no formato YYYY-MM-DD'),
  data_caixa: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  origem: z.string().min(1, 'Origem é obrigatória').default('sistema'),
  referencia_id: z.string().uuid().optional(),
  referencia_tipo: z.string().optional().default('sistema'),
  descricao: z.string().optional()
})

/**
 * Schema para filtros financeiros (consultas)
 * Permite filtrar por tipo, status, período, programa, rede
 */
export const FiltroFinanceiroSchema = z.object({
  tipo: z.enum(['receita', 'custo', 'comissao', 'pagamento_recebido', 'estorno', 'bonus', 'multa']).optional(),
  status: z.enum(['previsto', 'confirmado', 'pago', 'cancelado']).optional(),
  programa: z.enum(['shopee', 'mercado-livre', 'amazon', 'shein']).optional(),
  rede: z.enum(['youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'outra']).optional(),
  inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Início no formato YYYY-MM-DD').optional(),
  fim: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fim no formato YYYY-MM-DD').optional()
})

/**
 * Schema para cálculo de EPC (Earnings Per Click)
 */
export const CalculadoraEpcSchema = z.object({
  totalCliques: z.coerce.number().int().nonnegative().default(0),
  totalGanho: z.coerce.number().int().nonnegative().default(0)
}).refine(data => data.totalCliques > 0 || data.totalGanho === 0, {
  message: 'Não é possível calcular EPC com cliques zero (retornará 0)',
  path: ['totalCliques']
})

/**
 * Schema para cálculo de taxa de conversão
 */
export const CalculadoraConversaoSchema = z.object({
  totalVendas: z.coerce.number().int().nonnegative().default(0),
  totalCliques: z.coerce.number().int().nonnegative().default(0)
}).refine(data => data.totalCliques > 0 || data.totalVendas === 0, {
  message: 'Não é possível calcular taxa de conversão com cliques zero',
  path: ['totalCliques']
})

/**
 * Schema para cálculo de ticket médio
 */
export const CalculadoraTicketMedioSchema = z.object({
  totalValorBruto: z.coerce.number().int().nonnegative().default(0),
  totalVendas: z.coerce.number().int().nonnegative().default(0)
}).refine(data => data.totalVendas > 0 || data.totalValorBruto === 0, {
  message: 'Não é possível calcular ticket médio com vendas zero',
  path: ['totalVendas']
})

/**
 * Schema para cálculo de ROI (Return on Investment)
 */
export const CalculadoraRoiSchema = z.object({
  lucroLiquido: z.coerce.number().int(), // pode ser negativo
  custoTotal: z.coerce.number().int().positive('Custo total deve ser positivo')
}).refine(data => data.custoTotal > 0, {
  message: 'Custo total deve ser maior que zero para calcular ROI',
  path: ['custoTotal']
})

/**
 * Schema para relatório mensal de conciliação
 */
export const RelatorioConcilSchema = z.object({
  mesAno: z.string().regex(/^\d{4}-\d{2}$/, 'Formato YYYY-MM'),
  receitaImportada: z.coerce.number().int().nonnegative().default(0),
  receitaLedger: z.coerce.number().int().nonnegative().default(0),
  custoImportado: z.coerce.number().int().nonnegative().default(0),
  custoLedger: z.coerce.number().int().nonnegative().default(0),
  diferenca: z.coerce.number().int(),
  itensDiferenca: z.array(z.string()).default([])
})

/**
 * Schema para indicadores financeiros resumo
 */
export const IndicadoresFinanceirosSchema = z.object({
  receitaTotal: z.coerce.number().int().nonnegative(),
  custoTotal: z.coerce.number().int().nonnegative(),
  comissaoPaga: z.coerce.number().int().nonnegative(),
  lucroLiquido: z.coerce.number().int(),
  
  // Taxas e ratios
  epc: z.coerce.number().nonnegative().default(0),
  taxaConversao: z.coerce.number().nonnegative().default(0).optional(),
  ticketMedio: z.coerce.number().nonnegative().optional(),
  roi: z.coerce.number().nonnegative().optional(),
  
  // Contagem
  totalVendas: z.coerce.number().int().nonnegative().default(0),
  totalVendasPagas: z.coerce.number().int().nonnegative().default(0),
  totalVendasConfirmadas: z.coerce.number().int().nonnegative().default(0)
})

/**
 * Schema para alocação de custos por rede
 */
export const AlocacaoCustosSchema = z.object({
  rede: z.enum(['youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'outra']),
  lucroBrutoRede: z.coerce.number().int().nonnegative(),
  custoTotalSistema: z.coerce.number().int().positive(),
  custoAlocadoRede: z.coerce.number().int().nonnegative(),
  percentualAlocacao: z.coerce.number().nonnegative().max(100),
  lucroLiquidoRede: z.coerce.number().int()
})

/**
 * Schema para projeção de fluxo de caixa
 */
export const ProjecaoFluxoCaixaSchema = z.object({
  mesBase: z.string().regex(/^\d{4}-\d{2}$/, 'Formato YYYY-MM'),
  entradaPrevista: z.coerce.number().int().nonnegative(),
  saidaPrevista: z.coerce.number().int().nonnegative(),
  saldoInicial: z.coerce.number().int().nonnegative(),
  saldoFinal: z.coerce.number().int().nonnegative(),
  projecao30: z.coerce.number().int().nonnegative().optional(),
  projecao60: z.coerce.number().int().nonnegative().optional(),
  projecao90: z.coerce.number().int().nonnegative().optional()
})

/**
 * Schema para validação de upload de relatório de afiliados
 */
export const UploadRelatorioSchema = z.object({
  arquivo: z.instanceof(File).refine(file => 
    ['.csv', '.xlsx'].includes(file.name.split('.').pop().toLowerCase()), 
    'Apenas arquivos CSV e XLSX são permitidos'
  ),
  tipo: z.enum(['csv', 'xlsx']),
  maxLinhas: z.coerce.number().int().positive().default(10000)
})

/**
 * Schema para validação de dados de venda importada
 */
export const VendaImportadaSchema = z.object({
  identificador_externo: z.string().min(1, 'Identificador externo é obrigatório'),
  programa: z.enum(['shopee', 'mercado-livre', 'amazon', 'shein']),
  data_venda: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data no formato YYYY-MM-DD'),
  valor_bruto: z.coerce.number().int().positive('Valor bruto deve ser positivo'),
  comissao: z.coerce.number().int().positive('Comissão deve ser positiva'),
  status: z.enum(['previsto', 'confirmado', 'pago', 'cancelado']),
  tipo_atribuicao: z.enum(['confirmada', 'estimada']),
  nivel_confianca: z.enum(['alta', 'média', 'baixa']).optional(),
  rede_origem: z.enum(['youtube', 'instagram', 'tiktok', 'pinterest', 'facebook', 'x', 'outra']),
  sub_id: z.string().optional()
}).refine(data => {
  // Regra: venda confirmada deve ter sub_ID
  if (data.tipo_atribuicao === 'confirmada' && !data.sub_id) {
    return false
  }
  return true
}, {
  message: 'Venda confirmada deve possuir sub_ID',
  path: ['sub_id']
})

/**
 * Schema para conciliação de venda (confirmada vs estimada)
 */
export const ConciliacaoVendaSchema = z.object({
  vendaId: z.string().uuid(),
  tipoAtribuicao: z.enum(['confirmada', 'estimada']),
  nivelConfianca: z.enum(['alta', 'média', 'baixa']).optional(),
  dataConciliacao: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data no formato YYYY-MM-DD')
})