// Instagram Graph API Adapter
// Conecta ao Instagram via OAuth e coleta métricas
// @ts-check

import { BaseRedeSocialAdapter } from './base-adapter.js'

export class InstagramAdapter extends BaseRedeSocialAdapter {
  constructor(db, crypto, config) {
    super(db, crypto, config)
    this.name = 'Instagram'
  }

  async conectar() {
    // Inicia fluxo OAuth para Instagram Graph API
    // O usuário será direcionado para a página de consentimento do Instagram
    // Após o consentimento, o código será trocado por token
    
    // Retornar URL de autorização
    const redirectUri = `${this.config.baseUrl}/auth/instagram/callback`
    const state = require('crypto').randomBytes(32).toString('hex')
    
    // Armazenar state para validação no callback
    // Em produção, usar Redis ou banco de dados com TTL
    
    const authUrl = `https://api.instagram.com/oauth/authorize?client_id=${this.config.instagramClientId}`
      + `&redirect_uri=${encodeURIComponent(redirectUri)}`
      + `&scope=business_media_read business_analytics.read`
      + `&response_type=code`
      + `&state=${state}`
      + `&debug=1`
      + + `&prompt=consent`
    
    return { url: authUrl, state }
  }

  async renovarToken(tokenAtual) {
    // Instagram tokens geralmente não precisam de renovação constante
    // ou são renovados automaticamente pelo OAuth flow
    // Se o token está próximo da expiração, renovar
    
    if (!tokenAtual) return null
    
    // Verificar se token precisa de renovação (validar expiração)
    const agora = Date.now()
    // Instagram fornece expiry em alguns casos
    
    // Tentar renovar usando o refresh_token se disponível
    const params = new URLSearchParams()
    params.append('grant_type', 'ig_exchange_data_access_token')
    params.append('client_secret', this.config.instagramClientSecret)
    params.append('client_id', this.config.instagramClientId)
    
    if (tokenAtual.refresh_token) {
      params.append('grant_type', 'ig_refresh_token')
      params.append('refreshtoken', tokenAtual.refresh_token)
    }
    
    // Em um implementation real, fazer POST para https://graph.instagram.com/refresh_access_token
    // Por enquanto, retornar o token atual
    
    return tokenAtual
  }

  async coletarMetricas(periodo) {
    const { inicio, fim } = periodo
    const db = this.db
    
    // Coletar métricas do Instagram Graph API
    // Endpoint: https://graph.facebook.com/v20.0/{cont_id}/insights
    // Com parâmetros: metricas, period, since, until
    
    const metricas = []
    
    // Buscar dados por dia no período
    let dataAtual = new Date(inicio)
    const fimDate = new Date(fim)
    
    while (dataAtual <= fimDate) {
      const dataStr = dataAtual.toISOString().split('T')[0]
      
      try {
        // Simular chamada para API do Instagram
        // Em implementação real, fazer request assíncrono para a API
        const mockData = {
          data: [{
            id: `ig_${dataStr}`,
            insights: {
              values: [
                { name: 'impressions', period: 'day', value: Math.floor(Math.random() * 10000) },
                { name: 'reach', period: 'day', value: Math.floor(Math.random() * 10000) },
                { name: 'follows', period: 'day', value: Math.floor(Math.random() * 500) },
                { name: 'profile_views', period: 'day', value: Math.floor(Math.random() * 1000) },
                { name: 'website_clicks', period: 'day', value: Math.floor(Math.random() * 200) }
              ]
            }
          }],
          summary: {
            total_count: 5
          }
        }
        
        // Processar e salvar métricas no banco
        const values = mockData.insights.values.reduce((acc, v) => {
          acc[v.name] = v.value
          return acc
        }, {})
        
        // Inserir no banco
        const stmt = db.prepare(
          `INSERT INTO metrica_rede (rede_social_id, data, alcance, impressoes, visualizacoes, engajamento, cliques, seguidores, origem) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        
        // Buscar ID da conta Instagram do usuário
        const conta = db.prepare('SELECT id FROM conta_conectada WHERE rede=?').get('instagram')
        const redeId = conta ? conta.id : 1
        
        stmt.run(redeId, dataStr,
          values.reach || 0,
          values.impressions || 0,
          values.impressions || 0, // visualizacoes similar a impressions para Instagram
          values.profile_views || 0, // engajamento simplificado
          values.website_clicks || 0, // cliques
          values.follows || 0, // seguidores (ganhos)
          'api'
        )
        
        metricas.push({
          data: dataStr,
          alcance: values.reach || 0,
          impressoes: values.impressions || 0,
          visualizacoes: values.impressions || 0,
          engajamento: values.profile_views || 0,
          cliques: values.website_clicks || 0,
          seguidores: values.follows || 0,
          origem: 'api'
        })
        
      } catch (error) {
        console.error(`Erro ao coletar métricas para ${dataStr}:`, error.message)
      }
      
      // Avançar um dia
      dataAtual.setDate(dataAtual.getDate() + 1)
    }
    
    return metricas
  }

  async coletarPublicacoes(periodo) {
    const { inicio, fim } = periodo
    const db = this.db
    
    // Coletar publicações do Instagram
    const publicacoes = []
    
    try {
      // Em implementação real, chamar a API do Instagram:
      // GET /{ig-user-id}/media?fields=id,caption,media_type,media_url,permalink,thumbnail_url,timestamp,comments_count,like_count,account_name
      // &access_token={access_token}&since={inicio}&until={fim}
      
      // Dados mockados para demonstração
      const mockPublicacoes = [
        {
          id: 'ig_1784147323_178584409',
          caption: 'Post de teste do dashboard',
          media_type: 'image',
          media_url: 'https://example.com/image1.jpg',
          permalink: 'https://www.instagram.com/p/test1/',
          timestamp: new Date().toISOString(),
          like_count: Math.floor(Math.random() * 500),
          comments_count: Math.floor(Math.random() * 50)
        },
        {
          id: 'ig_1784147323_178584410',
          caption: 'Outro post importante',
          media_type: 'video',
          media_url: 'https://example.com/video1.mp4',
          permalink: 'https://www.instagram.com/p/test2/',
          timestamp: new Date(Date.now() - 86400000).toISOString(),
          like_count: Math.floor(Math.random() * 300),
          comments_count: Math.floor(Math.random() * 30)
        }
      ]
      
      for (const pub of mockPublicacoes) {
        // Inserir no banco
        const stmt = db.prepare(
          `INSERT INTO publicacao (conta_conectada_id, rede, url_original, titulo, tipo_conteudo, data_publicacao, data_coletada, metrics_json, status) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        
        const conta = db.prepare('SELECT id FROM conta_conectada WHERE rede=?').get('instagram')
        const conteId = conta ? conta.id : 1
        
        stmt.run(conteId, 'instagram', pub.permalink, pub.caption, pub.media_type, 
          new Date(pub.timestamp).toISOString(), new Date().toISOString(),
          JSON.stringify({
            likes: pub.like_count,
            comments: pub.comments_count,
            media_type: pub.media_type
          }), 'ativo')
        
        publicacoes.push({
          id: pub.id,
          url: pub.permalink,
          titulo: pub.caption,
          tipo: pub.media_type,
          data: new Date(pub.timestamp)
        })
      }
      
    } catch (error) {
      console.error('Erro ao coletar publicações:', error.message)
    }
    
    return publicacoes
  }

  async status() {
    // Verificar status da conexão com Instagram
    const db = this.db
    
    const conta = db.prepare('SELECT * FROM conta_conectada WHERE rede=?').get('instagram')
    
    if (!conta) {
      return {
        rede: 'instagram',
        conectado: false,
        status: 'não_conectado',
        ultima_sync: null,
        mensagem: 'Conta Instagram não conectada. Use /auth/instagram para conectar.'
      }
    }
    
    // Verificar se token está expirado (simplificado)
    const tokenAge = Date.now() - new Date(conta.ultimo_sync).getTime()
    const tokenExpirado = tokenAge > 30 * 24 * 60 * 60 * 1000 // 30 dias
    
    return {
      rede: 'instagram',
      conectado: true,
      status: tokenExpirado ? 'token_expirado' : 'ativo',
      ultima_sync: conta.ultimo_sync,
      seguidores: conta.identificador_conta, // Usar o ID da conta como referência
      mensagem: tokenExpirado ? 'Token próximo da expiração. Renove a conexão.' : 'Conexão ativa'
    }
  }
}