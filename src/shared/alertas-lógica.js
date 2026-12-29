// Lógica de Alertas e Automações do Dashboard Profillexy
// Gerencia regras, validações e disparos de alertas
// @ts-check

import { RegraAlertaSchema, ConfiguracaoAlertaSchema, DisparoAlertaSchema, ValidacaoDuplicidadeSchema } from './alertas-schemas.js'

/**
 * Verifica se uma regra de alerta deve ser acionada
 * @param {Object} params - Parâmetros de verificação
 * @param {Array} params.metricasAtuais - Métricas atuais do sistema
 * @param {Object} params.configuracao - Configuração da regra
 * @returns {boolean} - Se a regra deve ser acionada
 */
function verificarCondicaoAlerta({ metricasAtuais, configuracao }) {
  const regra = RegraAlertaSchema.parse(configuracao)
  const { condicao } = regra
  
  // Extrair valor da métrica relevante
  const valorAtual = metricasAtuais.reduce((acc, meta) => {
    // Lógica simplificada - pegar primeira métrica relevante
    if (condicao.metricas.includes(meta.tipo)) {
      acc += meta.valor || 0
    }
    return acc
  }, 0)
  
  // Aplicar operador
  const { operador, valor: limite } = condicao
  let acionada = false
  
  switch (operador) {
    case 'acima':
      acionada = valorAtual > limite
      break
    case 'abaixo':
      acionada = valorAtual < limite
      break
    case 'igual':
      acionada = valorAtual === limite
      break
    case 'diferente':
      acionada = valorAtual !== limite
      break
  }
  
  return {
    acionada,
    valorAtual,
    limite,
    tipo: regra.tipo,
    mensagem: gerarMensagemAlerta(regra, valorAtual, limite)
  }
}

/**
 * Gera mensagem de alerta baseada na regra
 * @param {Object} regra - Regra validada
 * @param {number} valorAtual - Valor atual da métrica
 * @param {number} limite - Limite da condição
 * @returns {string} - Mensagem formatada
 */
function gerarMensagemAlerta(regra, valorAtual, limite) {
  const operadorMap = {
    acima: 'acima de',
    abaixo: 'abaixo de',
    igual: 'igual a',
    diferente: 'diferente de'
  }
  
  const operador = operadorMap[regra.condicao.operador] || 'condição'
  
  return `${regra.nome}: ${operador} R$ ${(limite / 100).toFixed(2)} (valor atual: R$ ${(valorAtual / 100).toFixed(2)})`
}

/**
 * Verifica se não deve disparar alerta duplicado
 * @param {Object} params - Parâmetros de verificação
 * @param {string} params.alertaId - ID da regra de alerta
 * @param {Date} params.ultimoDisparoAnterior - Último disparo da regra
 * @param {Date} params.novoDisparo - Novo horário de disparo potencial
 * @returns {boolean} - Se pode disparar (true) ou deve descartar (false)
 */
function podeDispararAlerta({ alertaId, ultimoDisparoAnterior, novoDisparo }) {
  const result = ValidacaoDuplicidadeSchema.safeParse({
    alertaId,
    ultimoDisparoAnterior,
    novoDisparo
  })
  
  if (!result.success) {
    console.error('Erro na validação de duplicidade:', result.error.errors)
    return true // Em caso de erro, permite o disparo
  }
  
  const { mesmaCondicao } = result.data
  
  // Se o último disparo foi há menos de 24 horas e a condição é a mesma, não dispara
  const diffHoras = (novoDisparo - ultimoDisparoAnterior) / (1000 * 60 * 60)
  
  if (mesmaCondicao && diffHoras < 24) {
    return false // Não disparar - seria duplicado
  }
  
  return true // Pode disparar
}

/**
 * Processa disparo de alerta
 * @param {Object} params - Parâmetros do disparo
 * @param {string} params.alertaId - ID da regra
 * @param {string} params.usuarioId - ID do usuário
 * @param {Object} params.dadosTrigger - Dados que dispararam o alerta
 * @returns {Object} - Resultado do disparo
 */
function processarDisparoAlerta({ alertaId, usuarioId, dadosTrigger }) {
  const result = DisparoAlertaSchema.safeParse({
    alertaId,
    usuarioId,
    acao: 'acionada',
    dados_trigger: dadosTrigger
  })
  
  if (!result.success) {
    console.error('Erro ao processar disparo:', result.error.errors)
    return { status: 'erro', mensagem: 'Erro interno no processamento' }
  }
  
  return {
    status: 'sucesso',
    alertaId,
    acao: result.acao,
    timestamp: new Date().toISOString(),
    dadosTrigger: result.dados_trigger
  }
}

/**
 * Verifica alertas de token próximo da expiração
 * @param {Array} contasConectadas - Lista de contas conectadas
 * @param {number} diasLimite - Quantos dias antes da expiração alertar
 * @returns {Array} - Alertas gerados
 */
function verificarTokensProximosExpiracao(contasConectadas, diasLimite = 7) {
  const agora = Date.now()
  const alertas = []
  
  for (const conta of contasConectadas) {
    const dataUltimoSync = new Date(conta.ultimo_sync).getTime()
    const idadeToken = (agora - dataUltimoSync) / (1000 * 60 * 60 * 24) // em dias
    
    if (idadeToken >= diasLimite && idadeToken < diasLimite + 1) {
      // Token próximo da expiração (dentro do limite)
      alertas.push({
        tipo: 'token_proximidade_expiracao',
        titulo: `Token expirando em breve - ${conta.rede}`,
        mensagem: `O token da conta ${conta.rede} está há ${Math.round(idadeToken)} dias sem sincronização. Recomendamos renovar a conexão.`,
        prioridade: 'alta',
       acaoSugerida: 'renovar_conexao'
      })
    }
    
    if (idadeToken >= diasLimite + 30) {
      // Token já expirado ou muito antigo
      alertas.push({
        tipo: 'falha_coletica',
        titulo: `Falha na coleta - ${conta.rede}`,
        mensagem: `Não foi possível coletar métricas da conta ${conta.rede} há mais de ${Math.round(idadeToken)} dias. Verifique a conexão.`,
        prioridade: 'alta',
        acaoSugerida: 'verificar_conexao'
      })
    }
  }
  
  return alertas
}

/**
 * Verifica se alguma meta mensal foi atingida ou não
 * @param {Object} params - Dados financeiros do mês
 * @param {number} params.metaReceita - Meta de receita mensal (em centavos)
 * @param {number} params.receitaReal - Receita real do mês (em centavos)
 * @param {string} params.tipo - 'atingida' ou 'nao_atingida'
 * @returns {Object} - Alerta gerado
 */
function verificarMetaMensal({ metaReceita, receitaReal, tipo }) {
  const diferenca = receitaReal - metaReceita
  const percentual = (receitaReal / metaReceita) * 100
  
  let statusLabel
  let corIcone
  
  if (tipo === 'atingida') {
    statusLabel = 'Meta Atingida ✓'
    corIcone = 'sucesso'
  } else {
    statusLabel = 'Meta Não Atingida ✗'
    corIcone = 'erro'
  }
  
  return {
    tipo: tipo === 'atingida' ? 'meta_mensal_atingida' : 'meta_mensal_nao_atingida',
    titulo: `${statusLabel} - R$ ${(receitaReal / 100).toFixed(2)} de R$ ${(metaReceita / 100).toFixed(2)}`,
    mensagem: `Você ${tipo === 'atingida' ? 'atingiu' : 'não atingiu'} a meta mensal. Diferença: R$ ${(Math.abs(diferenca) / 100).toFixed(2)} (${percentual.toFixed(1)}% do objetivo)`,
    prioridade: 'média',
    metaReceita: metaReceita / 100,
    receitaReal: receitaReal / 100,
    diferenca: diferenca / 100,
    percentual: Math.round(percentual * 10) / 10
  }
}

/**
 * Exporta funções para uso no sistema
 */
export { verificarCondicaoAlerta, gerarMensagemAlerta, podeDispararAlerta, processarDisparoAlerta, verificarTokensProximosExpiracao, verificarMetaMensal }