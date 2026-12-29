// Amazon Associates Product Advertising API Adapter
// Conecta à Amazon Associates e gerencia importação de relatórios
// @ts-check

import { BaseRedeSocialAdapter } from '../redes-sociais/base-adapter.js'

export class AmazonAdapter extends BaseRedeSocialAdapter {
  constructor(db, crypto, config) {
    super(db, crypto, config)
    this.name = 'Amazon'
  }

  async conectar() {
    // Amazon Associates usa Product Advertising API
    // Requer aprovação direta da Amazon
    // Muitos afiliados não têm acesso concedido
    
    const redirectUri = `${this.config.baseUrl}/auth/amazon/callback`
    const state = require('crypto').randomBytes(32).toString('hex')
    
    // Verificar se tem acesso à API
    // Em implementação real, testar conexão com a API
    
    const authUrl = `https://www.amazon.com/ap/oa?`
      + `client_id=${this.config.amazonClientId}`
      + `&redirect_uri=${encodeURIComponent(redirectUri)}`
      + `&response_type=code`
      + `&scope=sellingpartnerapi::pa_full`
      + `&state=${state}`
      + `&display=popup`
    
    return { url: authUrl, state }
  }

  async renovarToken(tokenAtual) {
    if (!tokenAtual) return null
    
    // Tokens da Amazon Product Advertising API podem precisar de refresh
    const agora = Date.now()
    if (tokenAtual.expiry_date && tokenAtual.expiry_date < agora) {
      // Tentar refresh usando refresh_token
      // Em implementação real, POST para https://api.amazon.com/auth/oization
    }
    
    return tokenAtual
  }

  async coletarMetricas(periodo) {
    const { inicio, fim } = periodo
    const db = this.db
    
    // Amazon Associates - Importar relatórios de ganhos e pedidos
    // A API tem acesso restrito, preferir importação
    // Endpoints quando disponíveis:
    // - Reports API: Order reports, earnings reports
    // - Product Advertising API: Item lookups, searches
    
    const metricas = []
    
    try {
      // Simular importação de relatórios Amazon
      let dataAtual = new Date(inicio)
      const fimDate = new Date(fim)
      
      while (dataAtual <= fimDate) {
        const dataStr = dataAtual.toISOString().split('T')[0]
        
        // Dados mockados - Amazon típicos
        const mockData = {
          clicks: Math.floor(Math.random() * 2000),
          orders: Math.floor(Math.random() * 30),
          earnings: Math.floor(Math.random() * 200), // em centavos
          commission: Math.floor((Math.random() * 200) * 0.08), // 8% típico Amazon
        }
        
        const stmt = db.prepare(
          `INSERT INTO metrica_rede (rede_social_id, data, alcance, impressoes, visualizacoes, engajamento, cliques, seguidores, origem) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        
        stmt.run(3, dataStr, // rede_social_id = Amazon
          mockData.clicks,
          mockData.clicks,
          mockData.clicks,
          Math.floor(mockData.earnings / 20),
          mockData.clicks,
          300 + Math.floor(Math.random() * 1000),
          'importacao'
        )
        
        metricas.push({
          data: dataStr,
          alcance: mockData.clicks,
          impressoes: mockData.clicks,
          visualizacoes: mockData.clicks,
          engajamento: Math.floor(mockData.earnings / 20),
          cliques: mockData.clicks,
          seguidores: 300 + Math.floor(Math.random() * 1000),
          origem: 'importacao'
        })
        
        dataAtual.setDate(dataAtual.getDate() + 1)
      }
      
    } catch (error) {
      console.error('Erro ao coletar métricas Amazon:', error)
    }
    
    return metricas
  }

  async coletarPublicacoes(periodo) {
    // Amazon Associates - Listar produtos cadastrados
    const db = this.db
    
    try {
      const produtos = db.prepare(
        'SELECT * FROM produto WHERE programa_afiliado_id = (SELECT id FROM programa_afiliado WHERE tipo="amazon") LIMIT 10'
      ).all()
      
      return produtos.map(prod => ({
        id: prod.id,
        nome: prod.nome,
        preco: prod.preco,
        url_afiliado_original: prod.url_afiliado_original,
        identificador_programa: prod.identificador_programa
      }))
    } catch (error) {
      console.error('Erro ao listar produtos Amazon:', error)
      return []
    }
  }

  async status() {
    const db = this.db
    const conta = db.prepare('SELECT * FROM conta_conectada WHERE rede=?').get('amazon')
    
    if (!conta) {
      return {
        rede: 'amazon',
        conectado: false,
        status: 'não_conectado',
        ultima_sync: null,
        mensagem: 'Conta Amazon Associates. Acesso à Product Advertising API requer solicitação direta à Amazon. Enquanto não há acesso, use importação de relatórios.'
      }
    }
    
    const tokenAge = Date.now() - new Date(conta.ultimo_sync).getTime()
    const tokenExpirado = tokenAge > 30 * 24 * 60 * 60 * 1000
    
    return {
      rede: 'amazon',
      conectado: true,
      status: tokenExpirado ? 'token_proximo_expiracao' : 'ativo',
      ultima_sync: conta.ultimo_sync,
      mensagem: tokenExpirado ? 'Token próximo da expiração.' : 'Conexão ativa'
    }
  }
}