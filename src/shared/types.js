// Tipos centralizados do sistema Profillexy Dashboard
// @ts-check

/**
 * Tipos de rede social
 * @enum {string}
 */
export const RedeSocialTipo = {
  YOUTUBE: 'youtube',
  INSTAGRAM: 'instagram',
  TIKTOK: 'tiktok',
  PINTEREST: 'pinterest',
  FACEBOOK: 'facebook',
  X: 'x',
  OUTRA: 'outra'
}

/**
 * Tipos de programa de afiliado
 * @enum {string}
 */
export const ProgramaAfiliadoTipo = {
  SHOPEE: 'shopee',
  MERCADO_LIVRE: 'mercado-livre',
  AMAZON: 'amazon',
  SHEIN: 'shein'
}

/**
 * Tipos de atribuição de venda
 * @enum {string}
 */
export const TipoAtribuicao = {
  CONFIRMADA: 'confirmada',
  ESTIMADA: 'estimada'
}

/**
 * Níveis de confiança para atribuição estimada
 * @enum {string}
 */
export const NivelConfianca = {
  ALTA: 'alta',
  MÉDIA: 'média',
  BAIXA: 'baixa'
}

/**
 * Status de comissão
 * @enum {string}
 */
export const ComissaoStatus = {
  PREVISTO: 'previsto',
  CONFIRMADO: 'confirmado',
  PAGO: 'pago',
  CANCELADO: 'cancelado'
}

/**
 * Tipos de lançamento financeiro
 * @enum {string}
 */
export const LancamentoTipo = {
  RECEITA: 'receita',
  CUSTO: 'custo',
  COMISSAO: 'comissao',
  PAGAMENTO_RECEBIDO: 'pagamento_recebido',
  ESTORNO: 'estorno',
  BONUS: 'bonus',
  MULTA: 'multa'
}

/**
 * Status de lançamento financeiro
 * @enum {string}
 */
export const LancamentoStatus = {
  REALIZADO: 'realizado',
  PREVISTO: 'previsto',
  PENDENTE: 'pendente'
}

/**
 * Tipos de custo recorrente
 * @enum {string}
 */
export const CustoTipo = {
  VPS: 'vps',
  DOMINIO: 'dominio',
  FERRAMENTA: 'ferramenta',
  TRAFEGO_POVO: 'tráfego_pago',
  ANALISE: 'análise'
}

/**
 * Direções de rota de API
 * @type {Object}
 */
export const Rotas = {
  AUTH: '/auth',
  GOOGLE: '/auth/google',
  GOOGLE_CALLBACK: '/auth/google/callback',
  SOCIAL: '/social',
  REDES: '/redes',
  AFILIADOS: '/afiliados',
  LINKS: '/links',
  R_REDIRECT: '/r',
  FINANCEIRO: '/financeiro',
  CONFIG: '/config',
  USUARIOS: '/usuarios',
  AUDIT: '/audit',
  HEALTH: '/healthz'
}

/**
 * Mensagens de erro padronizadas
 * @type {Object}
 */
export const Erros = {
  AUTORIZACAO_INSUFICIENTE: 'Acesso não autorizado. Permissão insuficiente.',
  SESSAO_EXPIRADA: 'Sessão expirada. Faça login novamente.',
  INTEGRACAO_NAO_DISPONIVEL: 'Integração não disponível para esta conta. Verifique as configurações.',
  TOKEN_EXPIRADO: 'Token expirado. Renovando...',
  VALIDACAO_FALHOU: 'Dados de entrada inválidos.',
  OPEN_REDIRECT_BLOQUEADO: 'Redirecionamento bloqueado: domínio não permitido.',
  IMPORTACAO_DUPLICIDADE: 'Venda duplicada detectada. Identificador externo já existe.',
  CAMPO_OBRIGATORIO: 'Campo obrigatório não informado.'
}

/**
 * Perfis de usuário com permissões associadas
 * @type {Object}
 */
export const Perfis = {
  OWNER: {
    nome: 'Proprietário',
    descricao: 'Acesso total ao sistema',
    permissoes: ['*'] // Todas as permissões
  },
  EDITOR: {
    nome: 'Editor',
    descricao: 'Acesso a todas as funcionalidades exceto configurações sensíveis e gestão de usuários',
    permissoes: ['redes_sociais', 'afiliados', 'financeiro', 'usuarios_visualizar', 'importar', 'exportar', 'alertas']
  },
  VIEWER: {
    nome: 'Visualizador',
    descricao: 'Acesso somente leitura',
    permissoes: ['redes_sociais_metricas', 'afiliados_resumo', 'financeiro_resumo', 'links_visualizar', 'relatorios']
  }
}