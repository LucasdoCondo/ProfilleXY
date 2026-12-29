// Base Adapter para Redes Sociais
// Define a interface padrão que todos os adapters devem implementar
// @ts-check

export class BaseRedeSocialAdapter {
  constructor(db, crypto, config) {
    this.db = db
    this.crypto = crypto
    this.config = config
    this.name = 'BaseAdapter'
  }

  /**
   * Conectar à rede social
   * Inicia o fluxo OAuth se necessário
   * @returns {Promise<void>}
   */
  async conectar() {
    throw new Error(`Método abstrato: ${this.name}.conectar()`)
  }

  /**
   * Renovar token de acesso
   * @param {Object} tokenAtual - Token atual para renovação
   * @returns {Promise<Object>} - Novo token
   */
  async renovarToken(tokenAtual) {
    throw new Error(`Método abstrato: ${this.name}.renovarToken()`)
  }

  /**
   * Coletar métricas para o período especificado
   * @param {Object} periodo - { inicio: string (YYYY-MM-DD), fim: string (YYYY-MM-DD) }
   * @returns {Promise<Array>} - Array de métricas
   */
  async coletarMetricas(periodo) {
    throw new Error(`Método abstrato: ${this.name}.coletarMetricas()`)
  }

  /**
   * Coletar publicações para o período especificado
   * @param {Object} periodo - { inicio: string (YYYY-MM-DD), fim: string (YYYY-DD) }
   * @returns {Promise<Array>} - Array de publicações
   */
  async coletarPublicacoes(periodo) {
    throw new Error(`Método abstrato: ${this.name}.coletarPublicacoes()`)
  }

  /**
   * Verificar status da conexão
   * @returns {Promise<Object>} - Status da conexão
   */
  async status() {
    throw new Error(`Método abstrato: ${this.name}.status()`)
  }

  /**
   * Hash salgado do IP (privacidade)
   * @param {string} ip - Endereço IP
   * @returns {string} - Hash salgado
   */
  hashIp(ip) {
    if (!ip) return null
    return require('crypto')
      .createHash('sha256')
      .update(ip)
      .digest('hex')
      .substring(0, 16)
  }

  /**
   * Hash do user agent (privacidade)
   * @param {string} ua - User agent string
   * @returns {string} - Hash
   */
  hashUserAgent(ua) {
    if (!ua) return null
    return require('crypto')
      .createHash('sha256')
      .update(ua)
      .digest('hex')
  }

  /**
   * Validar se domínio está na lista permitida (prevenção SSRF/Open Redirect)
   * @param {string} domain - Domínio a ser validado
   * @returns {boolean} - Se o domínio é permitido
   */
  validarDominio(domain) {
    if (!domain) return false
    // Lista de domínios permitidos - configurável
    const dominiosPermitidos = this.config.dominiosPermitidos || []
    return dominiosPermitidos.includes(domain)
  }

  /**
   * Criptografar token em repouso (AES-256-GCM)
   * @param {string} token - Token claro
   * @returns {Object} - { encryptedData, iv, tag }
   */
  cifrarToken(token) {
    const key = Buffer.from(this.config.aesKey, 'hex')
    const iv = require('crypto').randomBytes(12) // 96 bits para GCM
    const cipher = require('crypto').createCipheriv('aes-256-gcm', key, iv)
    
    let encrypted = cipher.update(token, 'utf8', 'utf8')
    encrypted += cipher.final('utf8')
    
    const tag = cipher.getAuthTag()
    
    return {
      encryptedData: encrypted,
      iv: iv.toString('hex'),
      tag: tag.toString('hex')
    }
  }

  /**
   * Descriptografar token em repouso (AES-256-GCM)
   * @param {Object} dados - { encryptedData, iv, tag }
   * @returns {string} - Token descriptografado
   */
  decifrarToken({ encryptedData, iv, tag }) {
    const key = Buffer.from(this.config.aesKey, 'hex')
    const decipher = require('crypto').createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'hex'))
    
    let decrypted = decipher.update(encryptedData, 'utf8', 'utf8')
    decrypted += decipher.final('utf8')
    
    return decrypted
  }
}