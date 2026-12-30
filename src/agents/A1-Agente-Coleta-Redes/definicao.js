// A1 Agente de Coleta de Redes Sociais
// Executar: a cada 6 horas
// Gatilho: scheduler interno com jitter
// Descrição: Executa os adapters de cada rede social conectada, grava métricas e publicações
// com chave única por rede, data e métrica para garantir idempotência.

export const definicao = {
  nome: 'A1 - Agente de Coleta de Redes Sociais',
  gatilho: 'scheduler interno a cada 6 horas com jitter de +/- 30 minutos',
  agenda: 'recorrente a cada 6h',
  entradas: {
    // Nenhuma entrada direta - lê do banco de dados as contas conectadas
  },
  saidas: {
    // Grava métricas no banco de dados
    // Atualiza último sync das contas conectadas
    // Registra execução em agent_runs
  },
  limites: {
    maxTentativas: 3,
    backoffExponencial: [1000, 2000, 4000], // 1s, 2s, 4s
    jitterMs: 1800000 // 30 minutos em milissegundos
  }
}

// Executar lógica idempotente
export async function executar(agentId) {
  // Lógica: para cada conta conectada, verificar se já foi coletado as métricas
  // para o período atual com a mesma chave única
  // Se não, chamar o adapter correspondente e gravar no banco
  // Registrar sempre em agent_runs, mesmo que não tenha novas métricas
  
  // Esta é a estrutura - a implementação completa dependerá do adapter
  return {
    status: 'executado',
    mensagem: 'Coleta de redes sociais processada',
    registrations: 0, // número de novas gravações
    errors: [] // erros ocorridos
  }
}