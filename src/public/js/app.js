// Aplicação Frontend do Dashboard Profillexy
// JavaScript vanilla - HTML, CSS e JS puro
// @ts-check

// Configuração global
const CONFIG = {
  apiBase: '/api',
  userRole: null,
  periodoInicial: null,
  periodoFinal: null,
  redeSelecionada: null,
  programaSelecionado: null
}

// Elementos do DOM
const elements = {
  // KPI cards
  kpiReceita: document.getElementById('kpi-receita'),
  kpiLucro: document.getElementById('kpi-lucro'),
  kpiEPC: document.getElementById('kpi-epc'),
  kpiConversao: document.getElementById('kpi-conversao'),
  
  // Filtros
  filtroRede: document.getElementById('filtro-rede'),
  filtroPrograma: document.getElementById('filtro-programa'),
  filtroPeriodoInicio: document.getElementById('filtro-inicio'),
  filtroPeriodoFim: document.getElementById('filtro-fim'),
  btnAplicarFiltro: document.getElementById('btn-aplicar-filtro'),
  
  // Conteúdo principal
  mainContent: document.getElementById('app'),
  
  // Gráficos container
  graficoReceitaPorPrograma: document.getElementById('grafico-receita-programa'),
  graficoLucroPorRede: document.getElementById('grafico-lucro-rede'),
  
  // Tabelas
  tabelaVendas: document.getElementById('tabela-vendas'),
  tabelaMetricas: document.getElementById('tabela-metricas')
}

// Estado da aplicação
let dadosAtuais = {
  receita: 0,
  lucro: 0,
  epc: 0,
  conversao: 0,
  vendasPorPrograma: [],
  metricasPorRede: [],
  carregando: false
}

// Inicialização
document.addEventListener('DOMContentLoaded', async () => {
  try {
    await inicializarAplicacao()
  } catch (error) {
    console.error('Erro ao inicializar aplicação:', error)
    exibirEstado('erro', 'Erro ao carregar aplicativo. Tente recarregar a página.')
  }
})

/**
 * Inicializa a aplicação: verifica autenticação e carrega dados
 */
async function inicializarAplicacao() {
  // Verificar autenticação via API
  const resposta = await fetch('/api/auth/status', {
    credentials: 'include' // Envia cookies de sessão
  })
  
  if (!resposta.ok) {
    // Usuário não autenticado, redirect para login
    window.location.href = '/auth?session=expired'
    return
  }
  
  const userStatus = await resposta.json()
  CONFIG.userRole = userStatus.perfil || 'viewer'
  
  // Carregar KPIs e dados
  await carregarKPIs()
  await carregarDadosVisaoGerais()
  
  // Configurar event listeners
  configurarEventos()
}

/**
 * Carrega os indicadores principais (KPIs)
 */
async function carregarKPIs() {
  try {
    CONFIG.carregando = true
    exibirEstado('vazio', 'Carregando KPIs...')
    
    const resposta = await fetch('/api/financeiro/kpis', {
      credentials: 'include'
    })
    
    if (!resposta.ok) throw new Error('Não foi possível carregar KPIs')
    
    dadosAtuais = await resposta.json()
    atualizarKPIs(dadosAtuais)
    
  } catch (error) {
    console.error('Erro ao carregar KPIs:', error)
    exibirEstado('erro', 'Erro ao carregar indicadores')
  } finally {
    CONFIG.carregando = false
  }
}

/**
 * Atualiza os cards KPI na interface
 * @param {Object} dados - Dados dos KPIs
 */
function atualizarKPIs(dados) {
  if (!dados) return
  
  // Card Receita
  if (elements.kpiReceita) {
    const formatoReal = (dados.receitaTotal / 100).toLocaleFormat('pt-BR', { style: 'currency', currency: 'BRL' })
    elements.kpiReceita.querySelector('.valor').textContent = formatoReal
    elements.kpiReceita.querySelector('.label').textContent = 'Receita Total'
  }
  
  // Card Lucro
  if (elements.kpiLucro) {
    const lucro = dados.lucroLiquido
    const classe = lucro >= 0 ? 'sucesso' : 'erro'
    elements.kpiLucro.querySelector('.valor').textContent = lucro >= 0 
      ? `(R$ ${(lucro / 100).toFixed(2)})` 
      : `(R$ ${(Math.abs(lucro) / 100).toFixed(2)})`
    elements.kpiLucro.querySelector('.label').textContent = 'Lucro Líquido'
  }
  
  // Card EPC
  if (elements.kpiEPC) {
    const epcFormatado = dados.epc > 0 ? `(R$ ${(dados.epc / 100).toFixed(2)} por clique)` : 'R$ 0,00'
    elements.kpiEPC.querySelector('.valor').textContent = epcFormatado
    elements.kpiEPC.querySelector('.label').textContent = 'EPC (por clique)'
  }
  
  // Card Taxa de Conversão
  if (elements.kpiConversao) {
    const taxa = dados.taxaConversao || 0
    elements.kpiConversao.querySelector('.valor').textContent = `${taxa.toFixed(2)}%`
    elements.kpiConversao.querySelector('.label').textContent = 'Taxa de Conversão'
  }
}

/**
 * Carrega dados visoriais (gráficos e tabelas)
 */
async function carregarDadosVisaoGerais() {
  try {
    // Carregar vendas por programa
    await carregarVendasPorPrograma()
    
    // Carregar métricas por rede
    await carregarMetricasPorRede()
    
    // Configurar gráficos
    configurarGraficos()
    
  } catch (error) {
    console.error('Erro ao carregar dados visuais:', error)
  }
}

/**
 * Carrega vendas por programa
 */
async function carregarVendasPorPrograma() {
  try {
    const resposta = await fetch('/api/venda/resumo', {
      credentials: 'include',
      headers: {
        'X-Requested-With': 'XMLHttpRequest'
      }
    })
    
    if (!resposta.ok) throw new Error('Erro ao carregar vendas')
    
    const vendas = await resposta.json()
    dadosAtuais.vendasPorPrograma = vendas
    renderizarTabelaVendas(vendas)
    
  } catch (error) {
    console.error('Erro ao carregar vendas:', error)
  }
}

/**
 * Renderiza tabela de vendas
 * @param {Array} vendas - Array de objetos de venda
 */
function renderizarTabelaVendas(vendas) {
  if (!elements.tabelaVendas) return
  
  if (!vendas || vendas.length === 0) {
    elements.tabelaVendas.innerHTML = '<tr><td colspan="7" class="estado-vazio">Nenhuma venda registrada</td></tr>'
    return
  }
  
  let html = ''
  vendas.forEach((venda, index) => {
    const statusClass = getStatusClass(venda.status)
    const tipoClass = getTipoClass(venda.tipo_atribuicao)
    
    html += `
      <tr>
        <td>${index + 1}</td>
        <td>${venda.programa}</td>
        <td>${venda.rede_origem}</td>
        <td>R$ ${(venda.valor_bruto / 100).toFixed(2)}</td>
        <td>R$ ${(venda.comissao / 100).toFixed(2)}</td>
        <td><span class="status-badge ${statusClass}">${venda.status}</span></td>
        <td><span class="tipo-atribuicao ${tipoClass}">${venda.tipo_atribuicao}</span></td>
      </tr>
    `
  })
  
  elements.tabelaVendas.innerHTML = html
}

/**
 * Obtém classe CSS baseado no status da venda
 * @param {string} status - Status da venda
 * @returns {string} - Classe CSS
 */
function getStatusClass(status) {
  const mapa = {
    'confirmado': 'sucesso',
    'pago': 'sucesso',
    'previsto': 'aviso',
    'cancelado': 'erro'
  }
  return mapa[status] || ''
}

/**
 * Obtém classe CSS baseado no tipo de atribuição
 * @param {string} tipo - Tipo de atribuição
 * @returns {string} - Classe CSS
 */
function getTipoClass(tipo) {
  const mapa = {
    'confirmada': 'sucesso',
    'estimada': 'aviso'
  }
  return mapa[tipo] || ''
}

/**
 * Carrega métricas por rede
 */
async function carregarMetricasPorRede() {
  try {
    const resposta = await fetch('/api/rede/metricas-resumo', {
      credentials: 'include'
    })
    
    if (!resposta.ok) throw new Error('Erro ao carregar métricas')
    
    const metricas = await resposta.json()
    dadosAtuais.metricasPorRede = metricas
    renderizarTabelaMetricas(metricas)
    
  } catch (error) {
    console.error('Erro ao carregar métricas:', error)
  }
}

/**
 * Renderiza tabela de métricas por rede
 * @param {Array} metricas - Array de objetos de métricas
 */
function renderizarTabelaMetricas(metricas) {
  if (!elements.tabelaMetricas) return
  
  if (!metricas || metricas.length === 0) {
    elements.tabelaMetricas.innerHTML = '<tr><td colspan="8" class="estado-vazio">Nenhuma métrica registrada</td></tr>'
    return
  }
  
  let html = ''
  metricas.forEach((meta, index) => {
    html += `
      <tr>
        <td>${index + 1}</td>
        <td>${meta.tipo}</td>
        <td>${meta.alcance}</td>
        <td>${meta.impressoes}</td>
        <td>${meta.visualizacoes}</td>
        <td>${meta.engajamento}</td>
        <td>${meta.cliques}</td>
        <td>${meta.seguidores}</td>
      </tr>
    `
  })
  
  elements.tabelaMetricas.innerHTML = html
}

/**
 * Configura os gráficos Chart.js
 */
function configurarGraficos() {
  // Gráfico de receita por programa
  if (elements.graficoReceitaPorPrograma && dadosAtuais.vendasPorPrograma.length > 0) {
    const ctx = elements.graficoReceitaPorPrograma.getContext('2d')
    
    // Extrair dados das vendas
    const labels = dadosAtuais.vendasPorPrograma.map(v => v.programa)
    const valores = dadosAtuais.vendasPorPrograma.map(v => v.comissao)
    
    // Destroy gráfico existente se houver
    if (window.graficoReceitaPorPrograma) {
      window.graficoReceitaPorPrograma.destroy()
    }
    
    window.graficoReceitaPorPrograma = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Comissão (centavos)',
          data: valores,
          backgroundColor: 'rgba(99, 102, 241, 0.5)',
          borderColor: 'rgba(99, 102, 241, 1)',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: function(value) {
                return 'R$ ' + (value / 100).toFixed(2)
              }
            }
          }
        },
        plugins: {
          legend: {
            display: false
          }
        }
      }
    })
  }
  
  // Gráfico de lucro por rede (se houver dados)
  if (elements.graficoLucroPorRede && dadosAtuais.metricasPorRede.length > 0) {
    // Implementação simplificada - seria necessário mais dados
    elements.graficoLucroPorRede.parentElement.innerHTML = '<p class="estado-vazio">Dados insuficientes para gráfico</p>'
  }
}

/**
 * Configura event listeners
 */
function configurarEventos() {
  // Aplicar filtros
  if (elements.btnAplicarFiltro) {
    elements.btnAplicarFiltro.addEventListener('click', aplicarFiltros)
  }
  
  // Filtro de período - permitir entrada via teclado
  if (elements.filtroPeriodoInicio) {
    elements.filtroPeriodoInicio.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') aplicarFiltros()
    })
  }
  
  if (elements.filtroPeriodoFim) {
    elements.filtroPeriodoFim.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') aplicarFiltros()
    })
  }
}

/**
 * Aplica filtros selecionados e recarrega dados
 */
async function aplicarFiltros() {
  const inicio = elements.filtroPeriodoInicio?.value
  const fim = elements.filtroPeriodoFim?.value
  const rede = elements.filtroRede?.value
  const programa = elements.filtroPrograma?.value
  
  // Validar período
  if (inicio && fim && new Date(inicio) > new Date(fim)) {
    alert('Data inicial deve ser menor que a data final')
    return
  }
  
  CONFIG.periodoInicial = inicio
  CONFIG.periodoFinal = fim
  CONFIG.redeSelecionada = rede
  CONFIG.programaSelecionado = programa
  
  // Carregar dados filtrados
  await carregarDadosFiltrados()
}

/**
 * Carrega dados filtrados
 */
async function carregarDadosFiltrados() {
  // Mostrar estado de carregamento
  if (elements.mainContent) {
    elements.mainContent.innerHTML = '<div class="estado-vazio">Carregando dados filtrados...</div>'
  }
  
  try {
    const resposta = await fetch(`/api/financeiro/indicadores?inicio=${CONFIG.periodoInicial || ''}&fim=${CONFIG.periodoFinal || ''}&rede=${CONFIG.redeSelecionada || ''}&programa=${CONFIG.programaSelecionado || ''}`, {
      credentials: 'include'
    })
    
    if (!resposta.ok) throw new Error('Erro ao carregar dados filtrados')
    
    const dados = await resposta.json()
    dadosAtuais = { ...dadosAtuais, ...dados }
    atualizarKPIs(dadosAtuais)
    configurarGraficos()
    
  } catch (error) {
    console.error('Erro ao carregar dados filtrados:', error)
    if (elements.mainContent) {
      elements.mainContent.innerHTML = '<div class="estado-erro">Erro ao carregar dados. Tente novamente.</div>'
    }
  }
}

/**
 * Exibe estado de loading, vazio ou erro
 * @param {string} tipo - 'loading', 'vazio', 'erro'
 * @param {string} mensagem - Mensagem para exibir
 */
function exibirEstado(tipo, mensagem) {
  const container = elements.mainContent || document.getElementById('app')
  if (!container) return
  
  container.innerHTML = ''
  
  const div = document.createElement('div')
  div.className = `estado-${tipo}`
  div.textContent = mensagem
  container.appendChild(div)
}

// Exportar funções para teste global (apenas em desenvolvimento)
if (process.env.NODE_ENV === 'development') {
  window.calcularEpc = calcularEpc
  window.calcularTaxaConversao = calcularTaxaConversao
  window.calcularTicketMedio = calcularTicketMedio
  window.calcularRoi = calcularRoi
}