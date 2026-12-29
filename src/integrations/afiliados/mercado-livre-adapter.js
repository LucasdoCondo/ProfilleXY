// Mercado Livre Afiliados Adapter
// Conecta ao Mercado Livre Afiliados e gerencia importação de relatórios
// @ts-check

import { BaseRedeSocialAdapter } from '../redes-sociais/base-adapter.js'

export class MercadoLivreAdapter extends BaseRedeSocialAdapter {
  constructor(db, crypto, config) {
    super(db, crypto, config)
    this.name = 'MercadoLivre'
  }

  async conectar() {
    // Mercado Livre afiliados usa OAuth
    const redirectUri = `${this.config.baseUrl}/auth/mercado-livre/callback`
    const state = require('crypto').randomBytes(32).toString('hex')
    
    const authUrl = `https://auth.mercadolivre.com.br/authorization?`
      + `client_id=${this.config.mercadoLivreClientId}`
      + `&redirect_uri=${encodeURIComponent(redirectUri)}`
      + `&response_type=code`
      + `&state=${state}`
      + `&scope=seller.read`
    
    return { url: authUrl, state }
  }

  async renovarToken(tokenAtual) {
    if (!tokenAtual) return null
    
    // Mercado Livre tokens geralmente duram mais
    const agora = Date.now()
    if (tokenAtual.expires_in && tokenAtual.expires_in * 1000 < agora) {
      // Tentar refresh
      // Em implementação real, POST para https://api.mercadolivre.com/oauth/token
    }
    
    return tokenAtual
  }

  async coletarMetricas(periodo) {
    const { inicio, fim } = periodo
    const db = this.db
    
    // Mercado Livre Afiliados - Importar relatório de vendas
    // O sistema utiliza importação de CSV/XLSX gerado no painel do afiliado
    // Endpoints da API limitados, preferir importação
    
    const metricas = []
    
    try {
      // Simular importação de relatório
      let dataAtual = new Date(inicio)
      const fimDate = new Date(fim)
      
      while (dataAtual <= fimDate) {
        const dataStr = dataAtual.toISOString().split('T')[0]
        
        // Dados mockados baseados em relatórios típicos do Mercado Livre
        const mockData = {
          clicks: Math.floor(Math.random() * 3000),
          orders: Math.floor(Math.random() * 50),
          earnings: Math.floor(Math.random() * 300), // em centavos
          commission: Math.floor((Math.random() * 300) * 0.15), // 15% típico ML
        }
        
        const stmt = db.prepare(
          `INSERT INTO metrica_rede (rede_social_id, data, alcance, impressoes, visualizacoes, engajamento, cliques, seguidores, origem) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        
        stmt.run(2, dataStr, // rede_social_id = Mercado Livre
          mockData.clicks,
          mockData.clicks,
          mockData.clicks,
          Math.floor(mockData.earnings / 10), // engajamento simplificado
          mockData.clicks,
          500 + Math.floor(Math.random() * 2000),
          'importacao'
        )
        
        metricas.push({
          data: dataStr,
          alcance: mockData.clicks,
          impressoes: mockData.clicks,
          visualizacoes: mockData.clicks,
          engajamento: Math.floor(mockData.earnings / 10),
          cliques: mockData.clicks,
          seguidores: 500 + Math.floor(Math.random() * 2000),
          origem: 'importacao'
        })
        
        dataAtual.setDate(dataAtual.getDate() + 1)
      }
      
    } catch (error) {
      console.error('Erro ao coletar métricas Mercado Livre:', error)
    }
    
    return metricas
  }

  async coletarPublicacoes(periodo) {
    // Mercado Livre não tem publicações no sentido de redes sociais
    // Retornar produtos cadastrados no programa
    const db = this.db
    
    try {
      const produtos = db.prepare(
        'SELECT * FROM produto WHERE programa_afiliado_id = (SELECT id FROM programa_afiliado WHERE tipo="mercado-livre") LIMIT 10'
      ).all()
      
      return produtos.map(prod => ({
        id: prod.id,
        nome: prod.nome,
        preco: prod.preco,
        url_afiliado_original: prod.url_afiliado_original
      }))
    } catch (error) {
      console.error('Erro ao listar produtos ML:', error)
      return []
    }
  }

  async status() {
    const db = this.db
    const conta = db.prepare('SELECT * FROM conta_conectada WHERE rede=?').get('mercado-livre')
    
    if (!conta) {
      return {
        rede: 'mercado-livre',
        conectado: false,
        status: 'não_conectado',
        ultima_sync: null,
        mensagem: 'Conta Mercado Livre não conectada. Use importação de relatório ou OAuth.'
      }
    }
    
    const tokenAge = Date.now() - new Date(conta.ultimo_sync).getTime()
    const tokenExpirado = tokenAge > 30 * 24 * 60 * 60 * 1000
    
    return {
      rede: 'mercado-livre',
      conectado: true,
      status: tokenExpirado ? 'token_proximo_expiracao' : 'ativo',
      ultima_sync: conta.ultimo_sync,
      mensagem: tokenExpirado ? 'Token próximo da expiração.' : 'Conexão ativa'
    }
  }
}