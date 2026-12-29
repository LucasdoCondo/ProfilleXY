// Calculadora Financeira - Fórmulas e indicadores do dashboard Profillexy
// Todas as funções trabalham com valores em centavos inteiros
// Nenhum uso de ponto flutuante para valores monetários

import { CalculadoraEpcSchema, CalculadoraConversaoSchema, CalculadoraTicketMedioSchema, CalculadoraRoiSchema } from './financial-schemas.js'

/**
 * Calcula EPC (Earnings Per Click - Ganho por Clique)
 * @param {number} totalCliques - Número total de cliques
 * @param {number} totalGanho - Total em centavos (comissões)
 * @returns {number} - EPC em centavos (0 se cliques for 0)
 */
export function calcularEpc(totalCliques, totalGanho) {
  // Validation using Zod schema (runtime)
  const result = CalculadoraEpcSchema.safeParse({ totalCliques, totalGanho })
  
  if (!result.success) {
    console.error('Erro na validação de EPC:', result.error.errors)
    return 0
  }
  
  // Fórmula: totalGanho / totalCliques
  // Retorna em centavos, arredondado para 2 casas decimais em real na apresentação
  if (totalCliques === 0) return 0
  
  const epc = Math.floor(totalGanho / totalCliques)
  return epc
}

/**
 * Calcula Taxa de Conversão (%)
 * @param {number} totalVendas - Número de vendas
 * @param {number} totalCliques - Número total de cliques
 * @returns {number} - Percentual (0-100), 0 se cliques for 0
 */
export function calcularTaxaConversao(totalVendas, totalCliques) {
  const result = CalculadoraConversaoSchema.safeParse({ totalVendas, totalCliques })
  
  if (!result.success) {
    console.error('Erro na validação de taxa de conversão:', result.error.errors)
    return 0
  }
  
  if (totalCliques === 0) return 0
  
  const taxa = Math.floor((totalVendas / totalCliques) * 10000) / 100 // em porcentagem com 2 casas
  return taxa
}

/**
 * Calcula Ticket Médio
 * @param {number} totalValorBruto - Valor total em centavos
 * @param {number} totalVendas - Número de vendas
 * @returns {number} - Ticket médio em centavos (0 if vendas for 0)
 */
export function calcularTicketMedio(totalValorBruto, totalVendas) {
  const result = CalculadoraTicketMedioSchema.safeParse({ totalValorBruto, totalVendas })
  
  if (!result.success) {
    console.error('Erro na validação de ticket médio:', result.error.errors)
    return 0
  }
  
  if (totalVendas === 0) return 0
  
  const ticket = Math.floor(totalValorBruto / totalVendas)
  return ticket
}

/**
 * Calcula ROI (Return on Investment)
 * @param {number} lucroLiquido - Lucro líquido em centavos (pode ser negativo)
 * @param {number} custoTotal - Custo total em centavos (deve ser > 0)
 * @returns {number} - Percentual ROI (pode ser negativo)
 */
export function calcularRoi(lucroLiquido, custoTotal) {
  const result = CalculadoraRoiSchema.safeParse({ lucroLiquido, custoTotal })
  
  if (!result.success) {
    console.error('Erro na validação de ROI:', result.error.errors)
    return 0
  }
  
  // Fórmula: (lucroLiquido / custoTotal) * 100
  const roi = Math.floor((lucroLiquido / custoTotal) * 10000) / 100 // em porcentagem com 2 casas
  return roi
}

/**
 * Calcula Lucro Realizado por Rede Social
 * @param {Object} params - Parâmetros de cálculo
 * @param {number} params.comissoesConfirmadasEPagas - Somatório de comissões confirmadas e pagas
 * @param {number} params.custosAlocados - Custos alocados a essa rede (rateio proporcional)
 * @returns {number} - Lucro líquido em centavos
 */
export function calcularLucroPorRede({ comissoesConfirmadasEPagas, custosAlocados }) {
  // Lucro = Comissões confirmadas e pagas - Custos alocados
  const lucro = comissoesConfirmadasEPagas - custosAlocados
  return lucro
}

/**
 * Calcula Receita de Comissões por Programa e Período
 * @param {Array} vendas - Array de objetos de venda
 * @param {string} [programa] - Filtrar por programa ('shopee', 'mercado-livre', 'amazon', 'shein')
 * @param {string} [status] - Filtrar por status ('previsto', 'confirmado', 'pago', 'cancelado')
 * @param {string} [tipoAtribuicao] - Filtrar por tipo ('confirmada', 'estimada')
 * @returns {number} - Receita total em centavos
 */
export function calcularReceitaPorPrograma(vendas, programa, status, tipoAtribuicao) {
  let total = 0
  
  const vendasFiltradas = vendas.filter(venda => {
    const matchesPrograma = !programa || venda.programa === programa
    const matchesStatus = !status || venda.status === status
    const matchesTipo = !tipoAtribuicao || venda.tipo_atribuicao === tipoAtribuicao
    
    return matchesPrograma && matchesStatus && matchesTipo
  })
  
  for (const venda of vendasFiltradas) {
    total += venda.comissao
  }
  
  return total
}

/**
 * Calcula Fluxo de Caixa (entradas e saídas)
 * @param {Array} lancamentos - Array de lançamentos financeiros
 * @param {string} [inicio] - Data inicial YYYY-MM-DD (opcional)
 * @param {string} [fim] - Data final YYYY-MM-DD (opcional)
 * @returns {Object} - Estrutura com entradas, saídas e saldo
 */
export function calcularFluxoCaixa(lancamentos, inicio, fim) {
  // Filtrar lançamentos pelo período se especificado
  const lancamentosFiltrados = lancamentos.filter(lancamento => {
    const data = new Date(lancamento.data_competencia)
    const dataInicio = inicio ? new Date(inicio) : new Date(0)
    const dataFim = fim ? new Date(fim) : new Date(Date.now())
    
    return data >= dataInicio && data <= dataFim
  })
  
  let entradas = 0
  let saidas = 0
  
  for (const lanc of lancamentosFiltrados) {
    if ([ 'receita', 'pagamento_recebido', 'bonus' ].includes(lanc.tipo)) {
      entradas += lanc.valor
    } else if ([ 'custo', 'comissao', 'estorno', 'multa' ].includes(lanc.tipo)) {
      saidas += lanc.valor
    }
  }
  
  const saldo = entradas - saidas
  
  return {
    entradas,
    saidas,
    saldo,
    totalLancamentos: lancamentosFiltrados.length
  }
}

/**
 * Calcula Margem de Lucro (%)
 * @param {number} receitaTotal - Receita total em centavos
 * @param {number} custoTotal - Custo total em centavos
 * @returns {number} - Margem em porcentagem (0-100)
 */
export function calcularMargemLucro(receitaTotal, custoTotal) {
  if (receitaTotal === 0) return 0
  
  const margem = Math.floor((receitaTotal - custoTotal) / receitaTotal * 10000) / 100
  return Math.max(0, Math.min(100, margem)) // Garantir que fique entre 0 e 100
}

/**
 * Calcula Projeção de Fluxo de Caça para próximos meses
 * @param {number} saldoAtual - Saldo atual em centavos
 * @param {number} taxaCrescimentoMensal - Taxa de crescimento em porcentagem (ex: 5 para 5%)
 * @param {number} meses - Número de meses para projetar
 * @returns {Array} - Array de projeções por mês
 */
export function projetarFluxoCaixa(saldoAtual, taxaCrescimentoMensal, meses = 3) {
  const projecoes = []
  let saldo = saldoAtual
  const taxaDecimal = taxaCrescimentoMensal / 100
  
  for (let m = 1; m <= meses; m++) {
    // Simular crescimento da receita e aumento de custos
    const entradaMese = Math.floor(saldoAtual * (1 + taxaDecimal)) // receita crescendo
    const saidaMese = Math.floor(saldoAtual * 0.8 * (1 + taxaDecimal * 0.5)) // custos aumentam menos
    saldo = saldo + entradaMese - saidaMese
    
    projecoes.push({
      mes: m,
      saldoInicial: m === 1 ? saldoAtual : projecoes[m - 2].saldoFinal,
      entradaPrevista: entradaMese,
      saidaPrevista: saidaMese,
      saldoFinal: saldo
    })
  }
  
  return projecoes
}

/**
 * Gera relatório de conciliação mensal
 * @param {Object} params - Dados de conciliação
 * @param {number} params.receitaImportada - Total importado dos programas
 * @param {number} params.receitaLedger - Total no ledger interno
 * @param {number} params.custoImportado - Custos importados
 * @param {number} params.custoLedger - Custos no ledger
 * @returns {Object} - Relatório de conciliação
 */
export function gerarRelatorioConciliação({ receitaImportada, receitaLedger, custoImportado, custoLedger }) {
  const diferencaReceita = receitaImportada - receitaLedger
  const diferencaCusto = custoImportado - custoLedger
  const diferencaTotal = diferencaReceita - diferencaCusto
  
  const itensDiferenca = []
  if (diferencaReceita !== 0) itensDiferenca.push(`Receita: R$ ${(diferencaReceita / 100).toFixed(2)} (importado vs ledger)`)
  if (diferencaCusto !== 0) itensDiferenca.push(`Custo: R$ ${(diferencaCusto / 100).toFixed(2)} (importado vs ledger)`)
  
  return {
    mesAno: new Date().toISOString().slice(0, 7), // YYYY-MM
    receitaImportada: receitaImportada / 100,
    receitaLedger: receitaLedger / 100,
    custoImportado: custoImportado / 100,
    custoLedger: custoLedger / 100,
    diferencaReceita: diferencaReceita / 100,
    diferencaCusto: diferencaCusto / 100,
    diferencaTotal: diferencaTotal / 100,
    itensDiferenca,
    conciliada: diferencaTotal === 0
  }
}

export { calcularEpc, calcularTaxaConversao, calcularTicketMedio, calcularRoi, calcularLucroPorRede, calcularReceitaPorPrograma, calcularFluxoCaixa, calcularMargemLucro, projetarFluxoCaixa, gerarRelatorioConciliação }