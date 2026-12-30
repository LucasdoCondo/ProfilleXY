// Testes unitários para a Calculadora Financeira
// @ts-check

import { describe, it, expect, beforeEach } from 'vitest'
import { 
  calcularEpc, 
  calcularTaxaConversao, 
  calcularTicketMedio, 
  calcularRoi, 
  calcularLucroPorRede, 
  calcularReceitaPorPrograma, 
  calcularFluxoCaixa, 
  calcularMargemLucro, 
  projetarFluxoCaixa, 
  gerarRelatorioConciliação 
} from '../src/shared/financial-calculators'

describe('Calculadora Financeira', () => {
  describe('calcularEpc', () => {
    test('deve calcular EPC corretamente', () => {
      const epc = calcularEpc(100, 5000) // 5000 centavos / 100 cliques = 50 centavos
      expect(epc).toBe(50)
    })

    test('deve retornar 0 se cliques for 0', () => {
      const epc = calcularEpc(0, 5000)
      expect(epc).toBe(0)
    })

    test('deve retornar 0 se ganho for 0', () => {
      const epc = calcularEpc(100, 0)
      expect(epc).toBe(0)
    })
  })

  describe('calcularTaxaConversao', () => {
    test('deve calcular taxa de conversão', () => {
      const taxa = calcularTaxaConversao(10, 100) // 10 vendas de 100 cliques = 10%
      expect(taxa).toBe(10)
    })

    test('deve retornar 0 se cliques for 0', () => {
      const taxa = calcularTaxaConversao(0, 100)
      expect(taxa).toBe(0)
    })
  })

  describe('calcularTicketMedio', () => {
    test('deve calcular ticket médio', () => {
      const ticket = calcularTicketMedio(50000, 10) // 50000 centavos / 10 vendas = 5000 centavos
      expect(ticket).toBe(5000)
    })

    test('deve retornar 0 se vendas for 0', () => {
      const ticket = calcularTicketMedio(50000, 0)
      expect(ticket).toBe(0)
    })
  })

  describe('calcularRoi', () => {
    test('deve calcular ROI positivo', () => {
      const roi = calcularRoi(2000, 1000) // Lucro de 2000, custo de 1000 = 200%
      expect(roi).toBe(200)
    })

    test('deve calcular ROI negativo', () => {
      const roi = calcularRoi(-500, 1000) // Prejuízo de 500, custo de 1000 = -50%
      expect(roi).toBe(-50)
    })
  })

  describe('calcularLucroPorRede', () => {
    test('deve calcular lucro por rede', () => {
      const lucro = calcularLucroPorRede({ comissoesConfirmadasEPagas: 5000, custosAlocados: 2000 })
      expect(lucro).toBe(3000)
    })

    test('deve retornar negativo se custos > comissões', () => {
      const lucro = calcularLucroPorRede({ comissoesConfirmadasEPagas: 1000, custosAlocados: 5000 })
      expect(lucro).toBe(-4000)
    })
  })

  describe('calcularReceitaPorPrograma', () => {
    const vendasExemplo = [
      { programa: 'shopee', comissao: 1000 },
      { programa: 'mercado-livre', comissao: 2000 },
      { programa: 'shopee', comissao: 1500 }
    ]

    test('deve calcular receita do Shopee', () => {
      const receita = calcularReceitaPorPrograma(vendasExemplo, 'shopee', undefined, undefined)
      expect(receita).toBe(2500)
    })

    test('deve calcular receita total', () => {
      const receita = calcularReceitaPorPrograma(vendasExemplo)
      expect(receita).toBe(4500)
    })
  })

  describe('calcularFluxoCaixa', () => {
    const lancamentos = [
      { tipo: 'receita', valor: 5000 },
      { tipo: 'custo', valor: 2000 },
      { tipo: 'receita', valor: 3000 }
    ]

    test('deve calcular fluxo de caixa', () => {
      const fluxo = calcularFluxoCaixa(lancamentos)
      expect(fluxo.entradas).toBe(8000)
      expect(fluxo.saidas).toBe(2000)
      expect(fluxo.saldo).toBe(6000)
    })
  })

  describe('calcularMargemLucro', () => {
    test('deve calcular margem de lucro', () => {
      const margem = calcularMargemLucro(10000, 7000) // Receita 10000, custo 7000 = 30%
      expect(margem).toBe(30)
    })

    test('deve retornar 0 se receita for 0', () => {
      const margem = calcularMargemLucro(0, 0)
      expect(margem).toBe(0)
    })
  })

  describe('projetarFluxoCaixa', () => {
    test('deve projetar fluxo de caixa', () => {
      const projecoes = projetarFluxoCaixa(10000, 5, 3) // Saldo 10000, crescimento 5%, 3 meses
      expect(projecoes).toHaveLength(3)
      expect(projecoes[0].saldoFinal).toBeDefined()
    })
  })

  describe('gerarRelatorioConciliação', () => {
    test('deve gerar relatório de conciliação', () => {
      const relatorio = gerarRelatorioConciliação({
        receitaImportada: 10000,
        receitaLedger: 9500,
        custoImportado: 4000,
        custoLedger: 4500
      })
      
      expect(relatorio.diferencaReceita).toBe(500)
      expect(relatorio.diferencaCusto).toBe(-500)
      expect(relatorio.diferencaTotal).toBe(1000)
      expect(relatorio.conciliada).toBe(false)
    })

    test('deve indicar conciliação quando iguais', () => {
      const relatorio = gerarRelatorioConciliação({
        receitaImportada: 10000,
        receitaLedger: 10000,
        custoImportado: 5000,
        custoLedger: 5000
      })
      
      expect(relatorio.conciliada).toBe(true)
      expect(relatorio.diferencaTotal).toBe(0)
    })
  })
})