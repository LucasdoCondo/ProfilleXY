// Shopee Affiliate Open API Adapter
// Conecta à Shopee Affiliate API e gerencia importação de relatórios
// @ts-check

import { BaseRedeSocialAdapter } from '../redes-sociais/base-adapter.js'

export class ShopeeAdapter extends BaseRedeSocialAdapter {
  constructor(db, crypto, config) {
    super(db, crypto, config)
    this.name = 'Shopee'
  }

  async conectar() {
    // Shopee usa seu próprio fluxo OAuth
    // O usuário será direcionado para a página de autorização da Shopee
    const redirectUri = `${this.config.baseUrl}/auth/shopee/callback`
    const state = require('crypto').randomBytes(32).toString('hex')
    
    // Armazenar state para validação
    // Em produção, usar Redis com TTL de 10 minutos
    
    const authUrl = `https://partner.shopee.com/api/v2/oauth/authorize?`
      + `client_key=${this.config.shopeeClientKey}`
      + `&redirect_uri=${encodeURIComponent(redirectUri)}`
      + `&response_type=code`
      + `&state=${state}`
      + `&scope=affiliate.read`
    
    return { url: authUrl, state }
  }

  async renovarToken(tokenAtual) {
    // Shopee tokens podem ter tempo de vida limitado
    if (!tokenAtual) return null
    
    try {
      // Em implementação real, POST para https://partner.shopee.com/api/v2/oauth/token
      // with grant_type=refresh_token e o refresh_token
      
      // Verificar se precisa renovar (validar expiry)
      const agora = Date.now()
      if (tokenAtual.expiry && tokenAtual.expiry < agora) {
        // Token expirado, tentar refresh
        // const response = await fetch('https://partner.shopee.com/api/v2/oauth/token', {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        //   body: new URLSearchParams({
        //     grant_type: 'refresh_token',
        //     refresh_token: tokenAtual.refresh_token,
        //     client_key: this.config.shopeeClientKey
        //   })
        // })
        // const newTokens = await response.json()
        // return { ...tokenAtual, ...newTokens, expiry: new Date(newTokens.expires_in * 1000) }
      }
      
      return tokenAtual
    } catch (error) {
      console.error('Erro ao renovar token Shopee:', error)
      return tokenAtual
    }
  }

  async coletarMetricas(periodo) {
    const { inicio, fim } = periodo
    const db = this.db
    
    // Shopee Affiliate Open API - Métricas de desempenho
    // Endpoints disponíveis:
    // - GET /affiliate/earnings/get - Ganhos por período
    // - GET /affiliate/orders/get - Pedidos por período
    // - GET /affiliate/clicks/get - Cliques por período
    
    const metricas = []
    
    try {
      // Simular coleta de métricas por dia
      let dataAtual = new Date(inicio)
      const fimDate = new Date(fim)
      
      while (dataAtual <= fimDate) {
        const dataStr = dataAtual.toISOString().split('T')[0]
        
        try {
          // Dados mockados para demonstração - Shopee API real retornaria:
          // comissao, clicks, orders, earnings, conversion_rate, etc.
          const mockData = {
            clicks: Math.floor(Math.random() * 5000),
            orders: Math.floor(Math.random() * 100),
            earnings: Math.floor(Math.random() * 500), // em centavos
            commission: Math.floor((Math.random() * 500) * 0.1), // 10% de comissão típica
            conversion_rate: Math.floor(Math.random() * 100) / 1000, // 0-10%
          }
          
          // Inserir métrica (usando tipo 'importacao' pois Shopee usa relatório exportado)
          const stmt = db.prepare(
            `INSERT INTO metrica_rede (rede_social_id, data, alcance, impressoes, visualizacoes, engajamento, cliques, seguidores, origem) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          
          // Para Shopee, não temos "seguidores" no mesmo sentido, usar 0 ou valor base
          const baseSeguidores = 1000 + Math.floor(Math.random() * 5000) // base ficticia
          
          stmt.run(1, dataStr, // rede_social_id
            mockData.clicks, // alcance (cliques)
            mockData.clicks, // impressões
            mockData.clicks, // visualizações
            Math.floor(mockData.conversion_rate * 100), // engajamento simplificado
            mockData.clicks, // cliques
            baseSeguidores, // seguidores (valor base)
            'importacao' // Shopee usa importação de relatório
          )
          
          metricas.push({
            data: dataStr,
            alcance: mockData.clicks,
            impressoes: mockData.clicks,
            visualizacoes: mockData.clicks,
            engajamento: Math.floor(mockData.conversion_rate * 100),
            cliques: mockData.clicks,
            seguidores: baseSeguidores,
            origem: 'importacao'
          })
          
        } catch (innerError) {
          console.error(`Erro métrica Shopee dia ${dataStr}:`, innerError.message)
        }
        
        dataAtual.setDate(dataAtual.getDate() + 1)
      }
      
    } catch (error) {
      console.error('Erro ao coletar métricas Shopee:', error)
    }
    
    return metricas
  }

  async coletarPublicacoes(periodo) {
    // Shopee Affiliate não tem "publicações" no mesmo sentido das redes sociais
    // Retornar lista de produtos vendidos ou campanhas ativas
    const db = this.db
    
    try {
      const produtos = db.prepare(
        'SELECT * FROM produto WHERE programa_afiliado_id = (SELECT id FROM programa_afiliado WHERE tipo="shopee") LIMIT 10'
      ).all()
      
      return produtos.map(prod => ({
        id: prod.id,
        nome: prod.nome,
        preco: prod.preco,
        url_afiliado_original: prod.url_afiliado_original,
        identificador_programa: prod.identificador_programa
      }))
    } catch (error) {
      console.error('Erro ao listar produtos Shopee:', error)
      return []
    }
  }

  async status() {
    const db = this.db
    const conta = db.prepare('SELECT * FROM conta_conectada WHERE rede=?').get('shopee')
    
    if (!conta) {
      return {
        rede: 'shopee',
        conectado: false,
        status: 'não_conectado',
        ultima_sync: null,
        mensagem: 'Conta Shopee não conectada. Use o fluxo OAuth para conectar.'
      }
    }
    
    const tokenAge = Date.now() - new Date(conta.ultimo_sync).getTime()
    const tokenExpirado = tokenAge > 30 * 24 * 60 * 60 * 1000
    
    return {
      rede: 'shopee',
      conectado: true,
      status: tokenExpirado ? 'token_proximo_expiracao' : 'ativo',
      ultima_sync: conta.ultimo_sync,
      mensagem: tokenExpirado ? 'Token próximo da expiração. Renove a conexão.' : 'Conexão ativa'
    }
  }
}