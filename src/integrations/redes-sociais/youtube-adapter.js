// YouTube API Adapter
// Conecta ao YouTube via Google API e coleta métricas
// @ts-check

import { BaseRedeSocialAdapter } from './base-adapter.js'

export class YoutubeAdapter extends BaseRedeSocialAdapter {
  constructor(db, crypto, config) {
    super(db, crypto, config)
    this.name = 'YouTube'
  }

  async conectar() {
    // YouTube usa o mesmo OAuth do Google já configurado no sistema
    // O fluxo já foi implementado no middleware auth.js
    // Apenas verificar se a conta está conectada
    
    const db = this.db
    const conta = db.prepare('SELECT * FROM conta_conectada WHERE rede=?').get('youtube')
    
    if (conta) {
      return {
        url: null, // Já conectado
        rede: 'youtube',
        conectado: true,
        mensagem: 'Conta YouTube já conectada via Google OAuth'
      }
    }
    
    // Gerar URL para conexão via Google OAuth
    const redirectUri = `${this.config.baseUrl}/auth/youtube/callback`
    const state = require('crypto').randomBytes(32).toString('hex')
    
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
    authUrl.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID)
    authUrl.searchParams.set('redirect_uri', redirectUri)
    authUrl.searchParams.set('response_type', 'code')
    authUrl.searchParams.set('scope', 'https://www.googleapis.com/auth/yt-analytics.readonly')
    authUrl.searchParams.set('state', state)
    authUrl.searchParams.set('prompt', 'consent')
    
    return { url: authUrl.toString(), state }
  }

  async renovarToken(tokenAtual) {
    // Tokens do Google Analytics/YouTube podem ser renovados
    // usando o refresh_token
    if (!tokenAtual) return null
    
    try {
      // Em implementação real, fazer refresh token request
      // const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      //   method: 'POST',
      //   body: new URLSearchParams({
      //     client_id: process.env.GOOGLE_CLIENT_ID,
      //     client_secret: process.env.GOOGLE_CLIENT_SECRET,
      //     grant_type: 'refresh_token',
      //     refresh_token: tokenAtual.refresh_token
      //   })
      // })
      // const newTokens = await tokenResponse.json()
      
      // Por enquanto, validar se token ainda é válido
      const agora = Math.floor(Date.now() / 1000)
      if (tokenAtual.expiry_date && tokenAtual.expiry_date < agora) {
        // Token expirado, tentar renovar
        // return await this._refreshToken(tokenAtual)
      }
      
      return tokenAtual
    } catch (error) {
      console.error('Erro ao renovar token YouTube:', error)
      return tokenAtual // Retornar original mesmo com erro
    }
  }

  async coletarMetricas(periodo) {
    const { inicio, fim } = periodo
    const db = this.db
    
    // Coletar métricas do YouTube Analytics API
    // Endpoint: https://youtubeanalytics.googleapis.com/v2/reports
    // Parâmetros: ids=channel==MINE, metrics=views,estimatedMinutesWatched,likes,dislikes,
    //             comments,shares,averageViewDuration,averageViewPercentage,subscriberGain,
    //             sourceCountry,playerOrigin,annotationType,deviceType,subtitle,license
    // &startDate={inicio}&endDate={fim}
    
    const metricas = []
    
    try {
      // Simular coleta de métricas por dia
      let dataAtual = new Date(inicio)
      const fimDate = new Date(fim)
      
      while (dataAtual <= fimDate) {
        const dataStr = dataAtual.toISOString().split('T')[0]
        
        try {
          // Dados mockados para demonstração
          const mockData = {
            views: Math.floor(Math.random() * 10000),
            estimatedMinutesWatched: Math.floor(Math.random() * 50000),
            likes: Math.floor(Math.random() * 500),
            comments: Math.floor(Math.random() * 100),
            shares: Math.floor(Math.random() * 50),
            averageViewDuration: Math.floor(Math.random() * 600), // em segundos
            averageViewPercentage: Math.floor(Math.random() * 100),
            subscriberGain: Math.floor(Math.random() * 50) - 20 // pode ser negativo
          }
          
          // Inserir no banco
          const stmt = db.prepare(
            `INSERT INTO metrica_rede (rede_social_id, data, alcance, impressoes, visualizacoes, engajamento, cliques, seguidores, origem) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          
          // Buscar ID da conta YouTube
          const conta = db.prepare('SELECT id FROM conta_conectada WHERE rede=?').get('youtube')
          const redeId = conta ? conta.id : 1
          
          // Alcance = views, impressões = views, visualizações = views
          // engajamento = likes + comments + shares
          const engajamento = (mockData.likes + mockData.comments + mockData.shares)
          
          stmt.run(redeId, dataStr,
            mockData.views, // alcance
            mockData.views, // impressões
            mockData.views, // visualizações
            engajamento, // engajamento
            mockData.views, // cliques (assumindo que todos os views têm clique)
            mockData.subscriberGain + 1000, // seguidores (base + ganho)
            'api'
          )
          
          metricas.push({
            data: dataStr,
            alcance: mockData.views,
            impressoes: mockData.views,
            visualizacoes: mockData.views,
            engajamento,
            cliques: mockData.views,
            seguidores: mockData.subscriberGain + 1000,
            origem: 'api'
          })
          
        } catch (innerError) {
          console.error(`Erro métrica dia ${dataStr}:`, innerError.message)
        }
        
        dataAtual.setDate(dataAtual.getDate() + 1)
      }
      
    } catch (error) {
      console.error('Erro ao coletar métricas YouTube:', error)
    }
    
    return metricas
  }

  async coletarPublicacoes(periodo) {
    const { inicio, fim } = periodo
    const db = this.db
    
    // Coletar publicações do YouTube
    const publicacoes = []
    
    try {
      // Em implementação real, chamar a YouTube Data API:
      // GET https://www.googleapis.com/youtube/v3/videos
      // ?part=snippet,statistics,contentDetails
      // &chart=mostPopular&regionCode=BR&maxResults=20
      // &dateRange={inicio}&{fim}
      // &myRating=none&key={apiKey}
      
      const mockPublicacoes = [
        {
          id: 'youtube_channel_123456',
          title: 'Video de lançamento do dashboard',
          description: 'Apresentando o novo dashboard de monitoramento',
          thumbnails: {
            default: { url: 'https://i.ytimg.com/vi/test1/default.jpg' },
            medium: { url: 'https://i.ytimg.com/vi/test1/mqdefault.jpg' },
            high: { url: 'https://i.ytimg.com/vi/test1/hqdefault.jpg' }
          },
          tags: ['dashboard', 'monitoramento', 'redes'],
          statistics: {
            viewCount: Math.floor(Math.random() * 10000),
            likeCount: Math.floor(Math.random() * 500),
            commentCount: Math.floor(Math.random() * 100)
          },
          publishedAt: new Date(Date.now() - 86400000).toISOString(),
          categoryId: '27' // People & Blogs
        },
        {
          id: 'youtube_channel_123457',
          title: 'Atualização de métricas semanais',
          description: 'Como ler os gráficos do dashboard',
          thumbnails: {
            default: { url: 'https://i.ytimg.com/vi/test2/default.jpg' }
          },
          tags: ['tutorial', 'analytics'],
          statistics: {
            viewCount: Math.floor(Math.random() * 5000),
            likeCount: Math.floor(Math.random() * 300),
            commentCount: Math.floor(Math.random() * 50)
          },
          publishedAt: new Date(Date.now() - 172800000).toISOString(),
          categoryId: '27'
        }
      ]
      
      for (const pub of mockPublicacoes) {
        const stmt = db.prepare(
          `INSERT INTO publicacao (conta_conectada_id, rede, url_original, titulo, tipo_conteudo, data_publicacao, data_coletada, metrics_json, status) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        
        const conta = db.prepare('SELECT id FROM conta_conectada WHERE rede=?').get('youtube')
        const redeId = conta ? conta.id : 1
        
        stmt.run(redeId, 'youtube', pub.id, pub.title, pub.description || '', 
          new Date(pub.publishedAt).toISOString(), new Date().toISOString(),
          JSON.stringify({
            views: pub.statistics.viewCount,
            likes: pub.statistics.likeCount,
            comments: pub.statistics.commentCount,
            categoryId: pub.categoryId
          }), 'ativo')
        
        publicacoes.push({
          id: pub.id,
          titulo: pub.title,
          tipo: 'video',
          data: new Date(pub.publishedAt)
        })
      }
      
    } catch (error) {
      console.error('Erro ao coletar publicações YouTube:', error)
    }
    
    return publicacoes
  }

  async status() {
    const db = this.db
    const conta = db.prepare('SELECT * FROM conta_conectada WHERE rede=?').get('youtube')
    
    if (!conta) {
      return {
        rede: 'youtube',
        conectado: false,
        status: 'não_conectado',
        ultima_sync: null,
        mensagem: 'Conta YouTube não conectada. Use o login Google para conectar.'
      }
    }
    
    const tokenAge = Date.now() - new Date(conta.ultimo_sync).getTime()
    const tokenExpirado = tokenAge > 30 * 24 * 60 * 60 * 1000
    
    return {
      rede: 'youtube',
      conectado: true,
      status: tokenExpirado ? 'token_proximo_expiracao' : 'ativo',
      ultima_sync: conta.ultimo_sync,
      mensagem: tokenExpirado ? 'Token próximo da expiração. Renove a conexão.' : 'Conexão ativa'
    }
  }
}