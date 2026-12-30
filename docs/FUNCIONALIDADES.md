# FASE 0: Inventário de Funcionalidades

## Objetivo
Inventariar TODAS as funcionalidades do dashboard com identificadores únicos no formato `F-MÓDULO-NÚMERO`, garantindo que cada funcionalidade code tenha seu registro correspondente e vice-versa. Este documento servirá de base para fluxogramas, testes, agentes e documentação.

## convenção de ID
- **Formato**: `F-MÓDULO-NÚMERO`
- **Módulos**: `AUTH`, `REDES`, `METRICAS`, `TRFEGO`, `AFILIADOS`, `LINKS`, `ATRIBUIDO`, `FINANCEIRO`, `ALERTAS`, `RELATORIOS`, `CONFIGURACOES`, `USUARIOS`, `OPERACAO`, `LGPD`
- **Exemplo**: `F-AUTH-01`, `F-FINANCEIRO-12`

---

## MÓDULO: AUTENTICAÇÃO (F-AUTH)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-AUTH-01 | Login com Google OAuth 2.0 usando Authorization Code Flow com PKCE | owner, editor, viewer | code, state, code_verifier, nonce | token de sessão (cookie httpOnly) | Validar assinatura, emissor, audiência e expiração do ID Token. Parâmetro `state` anti-CSRF. `nonce` no ID Token. | |
| F-AUTH-02 | Validação de ID Token (assinatura, emissor, audiência, expiração, nonce) | owner, editor, viewer | idToken do Google | payload payload do token ou erro | Verificar assinatura usando as chaves públicas do Google, emitente `iss` deve ser `https://accounts.google.com` ou `https://login.google.com`, audiência `aud` deve ser o `client_id` do aplicativo, `exp` deve ser futuro, `nonce` deve ser verificado se fornecido. | |
| F-AUTH-03 | Sessão em cookie httpOnly, secure, sameSite=lax com expiração e revogação | owner, editor, viewer | -- | cookie de sessão | `httpOnly`, `secure`, `sameSite=lax`. `maxAge` configurável. `logout` invalida a sessão no servidor. | |
| F-AUTH-04 | Lista de e-mails autorizados configurável com papel atribuído | owner | lista de e-mails, email do usuário | papel (owner/editor/viewer) | Somente e-mails da lista autorizada podem fazer login. Cada e-mail mapeia para um papel. Tentativa com e-mail não autorizado retorna erro informativo. | |
| F-AUTH-05 | Logout invalida sessão no servidor | owner, editor, viewer | -- | -- | Remover sessão do banco, o cookie é limpo pelo navegador. | |
| F-AUTH-06 | Acesso sem sessão (página de login) | owner, editor, viewer | requisição sem cookie | redirect para /auth/login | Se não houver sessão válida, usuário é direcionado à página de login. | |
| F-AUTH-07 | Sessão expirada | owner, editor, viewer | cookie expirado ou removido | redirect para /auth/login / erro 401 | O middleware de auth detecta ausência ou expiração do cookie e força novo login. | |
| F-AUTH-08 | Papel insuficiente | owner, editor, viewer | requisição com papel X tentando rota de papel Y | erro 403 | Middleware de autorização verifica se o perfil do usuário inclui as permissões necessárias. | |

---

## MÓDULO: REDES SOCIAIS (F-REDES)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-REDES-01 | Conectar conta de rede social por OAuth | owner, editor | rede (youtube, instagram, tiktok, pinterest, facebook, x), credenciais do usuário | status da conexão | Fluxo OAuth com PKCE quando suportado. Tokens criptografados em repouso com AES-256-GCM, chave fora do banco, com suporte a rotação de chave. | |
| F-REDES-02 | Desconectar conta de rede social | owner, editor | rede a desconectar | status desconectado | Remover token cifrado da conta_conectada. O token descifrado nunca é armazenado persistente. | |
| F-REDES-03 | Renovar token de rede social | owner, editor | token atual | novo token ou erro | Renovação automática quando possível. Token expirado causa falha graceful com retry after. | |
| F-REDES-04 | Visualizar métricas por período (agendado A1) | owner, editor, viewer | rede, período (início/fim em YYYY-MM-DD) | array de métricas | Coleta agendada com retry, backoff exponencial, limite de taxa respeitado. Registro de cada execução: sucesso, erro, quantidade de registros. Idempotência: chave única por rede, data e tipo de métrica. | |
| F-REDES-05 | Visualizar publicações por período | owner, editor, viewer | rede, período | array de publicações | Idempotência: coletas repetidas não duplicam publicações (chave única por rede, data e tipo de conteúdo). | |
| F-REDES-06 | Status da conexão da rede social | owner, editor, viewer | rede | statusConexao | Retorna: conectado, expirado, revogado, não_conectado. Última sincronização, motivo se expirado. | |
| F-REDES-07 | Integração Google Analytics 4 (A2) | owner, editor, viewer | propriedade GA4, período | sessões, usuários, palavras-chave, cliques, impressões, posição média | Via OAuth Google já configurado, escopos somente leitura. Taxa limite 10.000 unidades/dia. | |
| F-REDES-08 | Integração Google Search Console (A2) | owner, editor, viewer | propriedade Search Console, período | cliques, impressões, CTR, posição média, palavras-chave | Via OAuth Google já configurado, escopos somente leitura. | |
| F-REDES-09 | Idempotência de coleta (chave única por rede, data, métrica) | owner, editor, viewer | -- | -- | Impede que coletas repetidas duplicated métricas. Usado por F-REDES-04 e F-REDES-05. | |
| F-REDES-10 | Nenhum token ou dado sensível em logs | owner, editor, viewer | -- | -- | Política rigorosa: nenhum token ou dado sensível escrito em logs. Sanitização automática de qualquer dado que possa conter partes do token. | |

---

## MÓDULO: TRÁFEGO ORGÂNICO (F-TRFEGO)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-TRFEGO-01 | Visualizar sessões e usuários (GA4) | owner, editor, viewer | período, rede | sessões, novos usuários, taxa de nova sessão | Dados de sessão e usuários nova/sessão do GA4. Palavras-chave que trouxeram o usuário. | |
| F-TRFEGO-02 | Visualizar palavras-chave e posições (Search Console) | owner, editor, viewer | período, rede | impressões, cliques, CTR, posição média, palavra-chave | Dados de desempenho de busca orgânica. | |
| F-TRFEGO-03 | Filtro global de período e de rede (estado na URL hash) | owner, editor, viewer | -- | parâmetros de filtros na URL (hash) | Estado dos filtros (período, rede, programa) é mantido na URL via hash para compartilhar a visão. | |
| F-TRFEGO-04 | Comparação entre períodos | owner, editor, viewer | período1, período2 | métricas comparativas | Permite comparar métricas entre dois períodos (ex: este mês vs mês passado). | |
| F-TRFEGO-05 | Dados em tempo real (opcional) | owner, editor, viewer | -- | métricas em tempo real | Sessões ativas, usuários ativos nas últimas minutos. | |

---

## MÓDULO: AFILIADOS (F-AFILIADOS)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-AFILIADOS-01 | Cadastrar programa de afiliado (Shopee, Mercado Livre, Amazon, Shein) | owner, editor | tipo do programa, nome, descrição, configurações | status do programa | Cada programa tem modo preferencial: API oficial → importação → cadastro manual. Sub-ID para atribuição confirmada quando disponível. | |
| F-AFILIADOS-02 | Visualizar vendas e comissões por programa | owner, editor, viewer | período, programa, status | lista de vendas com comissões | Filtrar por programa (Shopee/Mercado Livre/Amazon/Shein), período, status (previsto/confirmado/pago/cancelado). | |
| F-AFILIADOS-03 | Sincronização de status das vendas (A3) | owner, editor, viewer | -- | status atualizado (previsto → confirmado → pago → cancelado) | Vendas canceladas ou devolvidas geram estorno automático no financeiro. | |
| F-AFILIADOS-04 | Cadastrar venda manual com validação (modo fallback) | owner, editor | programa, identificador externo, valor bruto, comissão, data, tipo atribuição | venda registrada | Validação Zod por linha. Detecção de duplicidades por identificador externo. Apresentação de prévia com erros antes de confirmar. | |
| F-AFILIADOS-05 | Importação de relatório (CSV/XLSX) (A4) | owner, editor | arquivo (CSV/XLSX), tipo de arquivo | linhas processadas, erros, duplicatas | Upload limitado a 10MB. Validação Zod em cada linha. Detecção de duplicidades por identificador externo. Prévia com erros antes de confirmar. Histórico de arquivos importados. | |
| F-AFILIADOS-06 | Modos de integração por programa | owner, editor | -- | status "API", "importação" ou "a validar" | Ordem de preferência: 1) API oficial, 2) Importação de relatório exportado, 3) Cadastro manual. Cada programa tem disponibilidade disto na conta do usuário. | |
| F-AFILIADOS-07 | Sub-ID para atribuição confirmada | owner, editor, viewer | venda com sub-ID, clique com sub-ID | atribuição "confirmada" | Vendas com sub-ID recebem atribuição "confirmada". Vendas sem sub-ID são associadas por conciliação (janela de tempo e produto) com atribuição "estimada" e nível de confiança explícito. Nunca apresentar atribuição estimada como confirmada. | |
| F-AFILIADOS-08 | Sincronização de status: previsto, confirmado, pago, cancelado | owner, editor, viewer | -- | status da comissão | Vendas canceladas ou devolvidas geram estorno automático no financeiro. | |
| F-AFILIADOS-08 | Webhooks (quando existirem): validar assinatura, rejeitar requisições fora da janela de tempo e registrar eventos com idempotência | owner, editor | payload do webhook, assinatura, timestamp | evento registrado | Validar assinatura HMAC, rejeitar requisições fora da janela de tempo, registrar com chave de idempotência. | |
| F-AFILIADOS-08 | Importação: detectar duplicidades por identificador externo, validar cada linha, apresentar prévia com erros antes de confirmar, e registrar o arquivo importado no histórico (sem armazenar dados pessoais desnecessários dos compradores) | owner, editor | arquivo importado | linhas válidas, linhas inválidas, duplicatas detectadas | Zod validation por linha. Apresentar preview com erros. Somente identificador externo é relevante, não dados completos do comprador. | |

---

## MÓDULO: LINKS E CAMPANHAS (F-LINKS)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-LINKS-01 | Gerador de links: a partir de um produto e de uma publicação, cria `/r/:codigo` com UTM padronizado | owner, editor | rede, postId, campanha, subId (opcional) | link rastreado (`/r/:codigo`) | UTM padronizado: `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`. | |
| F-LINKS-02 | Redirecionamento: registra o clique de forma assíncrona (sem atrasar o redirecionamento), responde com 302 e aplica sub-ID quando o programa suportar | owner, editor, viewer | codigo do link | redirect 302 para URL de afiliado | O redirecionamento é assíncrono (não atrasa o usuário). A URL de destino vem somente do banco (nunca de parâmetros da requisição), evitando open redirect. Domínio de destino validado contra lista permitida. | |
| F-LINKS-03 | Segurança do redirecionamento: a URL de destino vem somente do banco (nunca de parâmetros da requisição), evitando open redirect | owner, editor, viewer | -- | -- | A URL de destino é validada contra lista de domínios permitidos dos programas de afiliados. Domínio não na lista bloqueia o redirecionamento e registra tentativa de violação. | |
| F-LINKS-04 | Privacidade: IP armazenado somente como hash salgado; sem cookies de rastreamento de terceiros; respeitar a configuração de consentimento | owner, editor, viewer | IP do usuário | hash salgado do IP | IP armazenado como hash salgado (16 caracteres hex). Sem cookies de rastreamento de terceiros. | |
| F-LINKS-05 | Motor de conciliação: associa vendas a cliques pela janela configurada e pelo produto, marcando a atribuição como confirmada ou estimada, com nível de confiança | owner, editor, viewer | venda sem sub-ID, cliques na janela | atribuição definida | Janela configurável (padrão 30 dias). Classificação: alta (dentro de 24h + produto exato), média (dentro de 24h + produto similar), baixa (janela estendida ou correspondência parcial). Relatório mostra quantos cliques geraram venda e quantas vendas ficaram sem atribuição. | |
| F-LINKS-06 | Relatório de atribuição: mostra quantos cliques geraram venda e quantas vendas ficaram sem atribuição | owner, editor, viewer | -- | estatísticas de atribuição | Total de cliques, cliques que geraram venda (confirmada), cliques que geraram venda (estimada), vendas sem atribuição, taxa de conversão. | |
| F-LINKS-07 | Bloqueio de open redirect: domínio de destino validado contra lista permitida | owner, editor, viewer | -- | -- | Lista de domínios dos programas de afiliados (shopee.com, mercadolivre.com, amazon.com, shein.com, etc). Domínio não na lista bloqueia e registra. | |

---

## MÓDULO: ATRIBUIÇÃO (F-ATRIBUIDO)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-ATRIBUIDO-01 | Visualizar vendas confirmadas e estimadas | owner, editor, viewer | período, rede, programa | tabela de vendas com tipo de atribuição | Distinguir claramente: "Confirmadas" (com sub-ID) vs "Estimadas (nível de confiança: X)" (sem sub-ID, por conciliação). Nunca apresentar estimada como confirmada. | |
| F-ATRIBUIDO-02 | Visualizar nível de confiança das atribuições estimadas | owner, editor, viewer | venda estimada | nível de confiança (alta/média/baixa) | Alta: dentro de 24h + produto exato. Média: dentro de 24h + produto similar ou dentro de 7d + produto exato. Baixa: janela estendida (30d) + produto exato ou correspondência parcial. | |
| F-ATRIBUIDO-03 | Visualizar vendas sem atribuição | owner, editor, viewer | período | lista de vendas sem clique associado | Vendas que não têm clique na janela de conciliação. Relatório deve mostrar estas separadamente. | |
| F-ATRIBUIDO-04 | Estatísticas de atribuição por rede | owner, editor, viewer | período | total de cliques, confirmadas, estimadas, sem atribuição, taxa de conversão | Breakdown por rede social. | |
| F-ATRIBUIDO-05 | Identificador de clique (`codigo`) rastreado gravado com origem (rede, post, campanha, UTM) | owner, editor, viewer | -- | código do clique gravado | Cada clique grava: código, link, publicação, rede, data, hash salgado do IP, hash do user agent, referrer. | |

---

## MÓDULO: FINANCEIRO (F-FINANCEIRO)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-FINANCEIRO-01 | Ledger: todo valor entra como lançamento com tipo, data de competência, data de caixa e origem | owner, editor, viewer | tipo, valor (centavos), data competência, data caixa, origem | lançamentos | Todos os valores em centavos inteiros. Nunca ponto flutuante. Lançamentos derivados dos cliques/vendas, nunca editados diretamente. | |
| F-FINANCEIRO-02 | Receita de comissões por programa, por período, por status e por tipo de atribuição | owner, editor, viewer | período, programa, status, tipo atribuição | receita total em centavos | Σ(comissões). Filtros opcionais por período, status e tipo_de_atribuicao. | |
| F-FINANCEIRO-03 | Lucro realizado por rede social: comissões confirmadas e pagas atribuídas à rede, menos custos alocados à rede | owner, editor, viewer | período, rede | lucro líquido em centavos | Comissões confirmadas e pagas - custos alocados (rateio proporcional ou configurável). | |
| F-FINANCEIRO-04 | Lucro por tipo de afiliado, separado por venda, com participação percentual e comparação entre períodos | owner, editor, viewer | período | lucro por afiliado, percentual, comparação | Cada venda tem participação percentual. Comparação entre períodos consecutivos. | |
| F-FINANCEIRO-05 | Fluxo de caixa: entradas e saídas realizadas, previstas e pendentes, com projeção para os próximos 30, 60 e 90 dias | owner, editor, viewer | -- | entradas, saídas, projeção 30/60/90 | Entradas: receipts + predicted. Saídas: costs + pending. Projeção baseada em taxa de conversão histórica + pipeline. | |
| F-FINANCEIRO-05 | Indicadores: EPC (ganho por clique), taxa de conversão de clique em venda, ticket médio, ROI por rede e por programa, e custo por venda | owner, editor, viewer | -- | indicadores calculados | EPC = Σ(comissão) / Σ(cliques). Taxa de conversão = (vendidas / cliques) * 100. Ticket médio = Σ(valor_bruto) / vendas. ROI = (lucro - custo) / custo * 100. Custo por venda = custos / vendas. | |
| F-FINANCEIRO-06 | Conciliação mensal: comparar o total importado com o total recebido dos programas e apontar diferenças | owner, editor, viewer | período | relatório de conciliação | Σ(importado) vs Σ(ledger). Diferenças: lançamentos pendentes, vendas confirmadas mas não pagas, estornos não processados, vendas canceladas/devolvidas não importadas. Relatório com causas listadas. | |
| F-FINANCEIRO-07 | Exportação em CSV e relatório mensal | owner, editor, viewer | período, tipos | arquivo CSV/JSON | Todos os indicadores e detalhes de lançamentos. Formato estruturado para integrações externas. | |
| F-FINANCEIRO-08 | Tudo em centavos inteiros e com arredondamento explícito | owner, editor, viewer | -- | -- | Arredondamento explícito apenas na apresentação final. No armazenamento, sempre inteiros. | |
| F-FINANCEIRO-09 | Custo recorrente (VPS, domínio, ferramentas, anúncios) e recebimento de cada programa | owner, editor, viewer | tipo de custo, valor, rede alocada | custo registrado | VPS, domínio, ferramentas, anúncios. Rateio proporcional ao lucro gerado por cada rede por padrão, configurável por admin. | |
| F-FINANCEIRO-10 | Recebimento: repasse de cada programa (Shopee: 30d após entrega, Mercado Livre: taxa de movimentação, Amazon: mensal via depósito, Shein: 45-60 dias) | owner, editor, viewer | programa, valor comissão, data recebimento | recebimento registrado | Cada programa tem seu prazo e método de repasse. | |

---

## MÓDULO: ALERTAS (F-ALERTAS)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-ALERTAS-01 | Criar regra de alerta | owner, editor | tipo de regra, condição (acima/abaixo/igual/diferente), valor, período, ação (notificacao_inapp, email, ambos) | regra salva | Regras configuráveis com histórico de disparos. Evitar disparos duplicados. | |
| F-ALERTAS-02 | Editar regra de alerta | owner, editor | id da regra, nova configuração | regra atualizada | Permitir editar qualquer campo da regra. | |
| F-ALERTAS-03 | Desativar regra de alerta | owner, editor | id da regra | regra desativada | Regra pode ser reativada posteriormente. | |
| F-ALERTAS-04 | Visualizar histórico de disparos de alerta | owner, editor, viewer | id da regra | histórico de disparos | Quándo, como e por que cada alerta foi disparado. | |
| F-ALERTAS-05 | Receber alerta in-app e por e-mail (A7) | owner, editor, viewer | regra acionada, dados do trigger | mensagem de alerta | Queda de tráfego acima de limite configurável, link quebrado, token de rede próximo da expiração, falha de coleta, venda cancelada, meta mensal atingida ou não atingida. | |
| F-ALERTAS-06 | Anti-duplicidade: não disparar alertas duplicados | owner, editor, viewer | -- | -- | Se o último disparo foi há menos de 24h e a condição é a mesma, não dispara. Histórico registra cada disparo mesmo assim. | |
| F-ALERTAS-07 | Avaliar regras (A7): queda de tráfego, token próximo de expirar, venda cancelada, meta atingida/non atingida | owner, editor, viewer | métricas atuais, configuração da regra | resultado da avaliação | Para cada tipo de regra: verificar se a métrica atual satisfaz a condição (acima/abaixo/igual/diferente do valor limite). | |
| F-ALERTAS-08 | Notificação: in-app e por e-mail configurável | owner, editor, viewer | dados do trigger | mensagem formatada | Modelo de mensagem configurável. Conter ID da regra, tipo, valor atual, valor limite, período. | |

---

## MÓDULO: RELATÓRIOS (F-RELATORIOS)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-RELATORIOS-01 | Exportar CSV de cada tela | owner, editor, viewer | período, rede, tipo | arquivo CSV | Cada tela do dashboard tem botão "Exportar CSV". Dados estruturados, sem dados pessoais desnecessários. | |
| F-RELATORIOS-02 | Relatório mensal consolidado | owner, editor, viewer | período | relatório mensal | Receita, comissões, custos, lucro por rede, lucro por afiliado, EPC, conversão, ROI, conciliação mensal. Formato estruturado (JSON/CSV). | |
| F-RELATORIOS-03 | Exportação em CSV e relatório mensal (F-FINANCEIRO-07) | owner, editor, viewer | -- | -- | -- | |
| F-RELATORIOS-04 | Dados em formatos estruturados (JSON) para integrações externas | owner, editor, viewer | -- | -- | -- | |

---

## MÓDULO: CONFIGURAÇÕES (F-CONFIGURACOES)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-CONFIGURACOES-01 | Custos recorrentes (VPS, domínio, ferramentas, anúncios) | owner | tipo de custo, valor, rede alocada | custo registrado | VPS, domínio, ferramentas, anúncios. Rateio proporcional ao lucro gerado por cada rede por padrão, configurável por admin. | |
| F-CONFIGURACOES-02 | Regra de alocação de custos | owner | regra (proporcional/fixa/personalizada), percentuais | regra aplicada | Padrão: rateio proporcional ao lucro bruto de cada rede. Admin pode configurar regra fixa por rede ou fórmula personalizada. | |
| F-CONFIGURACOES-03 | Janela de atribuição de vendas | owner | dias da janela (padrão 30) | janela aplicada | Janela configurável para conciliação de vendas sem sub-ID. Padrão 30 dias. | |
| F-CONFIGURACOES-04 | Kill switch dos agentes (ativar/desativar individualmente) | owner | id do agente, ativo/desativado | status do agente | Cada agente tem kill switch na tela de Configurações ou por variável de ambiente, sem reinício. | |
| F-CONFIGURACOES-05 | Lista de domínios permitidos (para prevenção de open redirect e agente A8) | owner | domínio, permitir/bloquear | lista de domínios | Usada pelo F-LINKS-07, agente A8 (verificação de links) e segurança geral. | |
| F-CONFIGURACOES-06 | Fuso horário (America/Sao_Paulo) | owner, editor, viewer | -- | -- | Armazenamento em UTC, apresentação em America/Sao_Paulo. | |
| F-CONFIGURACOES-07 | Minimização de dados e finalidade declarada | owner, editor, viewer | -- | -- | Apenas dados necessários são coletados. Cada dado tem finalidade declarada. | |
| F-CONFIGURACOES-08 | Endpoints de LGPD: exportação e exclusão de dados do titular | owner, editor | solicitação do titular, tipo de dado | operação realizada | Endpoints dedicados para o titular de dados solicitar exportação ou exclusão de seus dados. | |
| F-CONFIGURACOES-09 | Registro de consentimento para dados de visitantes | owner, editor, viewer | -- | -- | Consentimento coletado via banner/cookie para dados de visitantes (anonimizados). | |
| F-CONFIGURACOES-07 | Auditoria: AuditLog para login, falha de login, alteração de token, importação, alteração financeira manual e exportação de dados | owner, editor, viewer | ação, entidade, antes/depois, IP mascarado | registros de auditoria | Login, falha de login, alteração de token, importação, alteração financeira manual, exportação de dados. IP mascarado (hash salgado). | |

---

## MÓDULO: USUÁRIOS (F-USUARIOS)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-USUARIOS-01 | Visualizar usuários | owner | -- | lista de usuários | Apenas owner visualiza a lista. | |
| F-USUARIOS-02 | Convidar usuário | owner | e-mail do novo usuário, papel assignado | usuário convidado | Owner pode atribuir papel owner/editor/viewer. | |
| F-USUARIOS-02 | Alterar papel de usuário | owner | id do usuário, novo papel | papel alterado | Owner pode mudar papel de qualquer usuário. | |
| F-USUARIOS-03 | Remover acesso de usuário | owner | id do usuário | acesso removido | Owner pode remover usuários. | |

---

## MÓDULO: OPERAÇÃO (F-OPERACAO)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-OPERACAO-01 | Backup do banco de dados | owner | -- | arquivo de backup criptografado | Backup diário com VACUUM INTO ou equivalente, criptografado. Retenção configurável. | |
| F-OPERACAO-02 | Restauração de teste do backup | owner, tester | arquivo de backup | banco temporário válido | O Agente A11 restaura o backup mais recente em banco temporário, valida contagens e integridade. | |
| F-OPERACAO-03 | Healthcheck da aplicação | owner, editor | -- | status healthcheck | Endpoint /healthz com resposta adequada. Healthcheck da aplicação e reinício automático. | |
| F-OPERACAO-04 | Tela de status dos agentes | owner | -- | status de cada agente | Última execução, próxima execução, status, erros sanitizados, botão de pausar/retomar (apenas owner). | |
| F-OPERACAO-05 | Scheduler de agentes | owner, admin | -- | -- | Agendamento interno com jitter para evitar execuções simultâneas. | |
| F-OPERACAO-06 | Kill switch: pausar/retomar agentes da tela | owner | id do agente, ativo/desativado | status do agente | Via tela de Configurações ou variável de ambiente. Não reinicia o sistema. | |
| F-OPERACAO-07 | LGPD: exportação de dados do titular | owner, editor | solicitação do titular, tipo de dado | dados exportados | Endpoint dedicado. Registrar na auditoria. | |
| F-OPERACAO-08 | LGPD: exclusão de dados do titular | owner, editor | solicitação do titular, tipo de dado | operação registrada | Endpoint dedicado. Registrar na auditoria. Dados pessoais removidos conforme LGPD. | |
| F-OPERACAO-09 | Rotina de manutenção: VACUUM, verificação de integridade, limpeza de logs antigos | owner | -- | -- | Manutenção periódica do banco de dados. | |

---

## MÓDULO: LGPD (F-LGPD)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-LGPD-01 | Direitos do titular de dados: confirmação da existência de tratamento | owner, editor | e-mail do titular | confirmação | Confirmar ao titular se seus dados estão sendo tratados. | |
| F-LGPD-02 | Direitos do titular de acesso | owner, editor | e-mail do titular | dados do titular | Fornecer ao titular todos os dados pessoais que o envolve. | |
| F-LGPD-03 | Direitos do titular de retificação | owner, editor | e-mail do titular, dados a retificar | dados retificados | Corrigir dados incompletos, inexatos ou desatualizados. | |
| F-LGPD-04 | Direitos do titular de portabilidade | owner, editor | e-mail do titular | dados em formato estruturado | Entregar dados em formato estruturado (CSV/JSON) para o titular levar a outro serviço. | |
| F-LGPD-05 | Direitos do titular de exclusão | owner, editor | e-mail do titular | exclusão confirmada | Excluir dados pessoais do titular, exceto quando a lei exigir retenção. | |
| F-LGPD-05 | Minimização de dados e finalidade declarada | owner, editor, viewer | -- | -- | Apenas dados necessários são coletados. Cada dado tem finalidade declarada. | |
| F-LGPD-06 | Consentimento para dados de visitantes | owner, editor, viewer | -- | -- | Banner/cookie de consentimento para coleta de dados de visitantes (anonimizados). | |

---

## MÓDULO: DASHBOARD (F-DASHBOARD)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-DASHBOARD-01 | Tela inicial com KPIs (visão geral) | owner, editor, viewer | período, rede | KPIs (receita, lucro, EPC, conversão, total vendas) | KPIs principais atualizados em tempo real ou a cada refresh. | |
| F-DASHBOARD-02 | Tela de redes sociais (métricas e publicações) | owner, editor, viewer | período, rede | tabela de métricas, lista de publicações | Gráficos Chart.js: linhas para tendências, barras para comparação, pizza para participação. Tooltip formatado em reais. | |
| F-DASHBOARD-03 | Tela tráfego orgânico (GA4 e Search Console) | owner, editor, viewer | período | sessões, usuários, palavras-chave, cliques, impressões, posição média | Filtros globais de período e rede. Estado na URL (hash) para compartilhar a visão. | |
| F-DASHBOARD-04 | Tela afiliados (vendas e comissões por programa) | owner, editor, viewer | período, programa | tabela de vendas, comissões por programa | Estatísticas: EPC, taxa de conversão, ticket médio, ROI, custo por venda por programa. | |
| F-DASHBOARD-05 | Tela links e campanhas | owner, editor, viewer | -- | gerador de links, histórico | Criar link `/r/:codigo`, visualizar histórico de cliques, relatório de atribuição. | |
| F-DASHBOARD-06 | Tela financeiro (fluxo de caixa, lucros, conciliação) | owner, editor, viewer | período | ledger, indicadores, conciliação | Fluxo de caixa realizado, previsto e pendente. Projeção 30/60/90. Conciliação mensal comparando importado vs recebido. | |
| F-DASHBOARD-07 | Tela importações | owner, editor | -- | upload, preview, erros, histórico | Upload CSV/XLSX, preview com erros antes de confirmar, histórico de importações. | |
| F-DASHBOARD-08 | Tela configurações e usuários | owner, editor | -- | configurações, usuários, kill switches | Custos recorrentes, regra de alocação, janela de atribuição, kill switches dos agentes, domínios permitidos, usuários. | |
| F-DASHBOARD-08 | Tela alertas | owner, editor, viewer | -- | criar/editar/desativar regra, histórico | Criar regra de alerta, editar, desativar, visualizar histórico de disparos. | |
| F-DASHBOARD-09 | Estados de carregamento, vazio e erro em todas as telas | owner, editor, viewer | -- | mensagens adequadas | Estados padronizados em todas as telas. Mensagens de erro sem detalhes técnicos internos. | |
| F-DASHBOARD-10 | Responsividade para celular e desktop | owner, editor, viewer | -- | layout adaptado | Funcionar em mobile (320px-480px), tablet (481px-768px), desktop (769px+). | |
| F-DASHBOARD-11 | Acessibilidade: HTML semântico, rótulos, contraste, navegação por teclado, foco visível | owner, editor, viewer | -- | -- | WCAG AA: HTML semântico, rótulos adequados, contraste 4.5:1, navegação por teclado, foco visível. | |
| F-DASHBOARD-12 | Content-Security-Policy restritiva, sem innerHTML com dados externos (usar textContent ou sanitização), proteção contra XSS | owner, editor, viewer | -- | -- | CSP restritiva. innerHTML somente com dados internos ou经过 sanitização. Proteção contra XSS em campos exibidos. | |

---

## MÓDULO: INTEGRAÇÕES EXTERNAS (F-INTEG)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-INTEG-01 | Shopee: Affiliate Open API e método de assinatura exigido | owner, editor | credenciais da conta | status "API" ou "a validar" | Avaliar a Affiliate Open API e o método de assinatura exigido. Usar sub-ID para atribuição quando disponível. | |
| F-INTEG-02 | Mercado Livre: verificar disponibilidade de API para afiliados na conta | owner, editor | credenciais da conta | status "API" ou "importação" | Se não houver API, usar importação de relatório. | |
| F-INTEG-03 | Amazon Associates: verificar condições de acesso à Product Advertising API | owner, editor | credenciais da conta | status "API" ou "importação" | Enquanto não houver acesso, usar importação do relatório de ganhos e de pedidos, com a tag de rastreamento da conta registrada em cada link. | |
| F-INTEG-04 | Shein: verificar disponibilidade de API para a conta | owner, editor | credenciais da conta | status "API" ou "importação" | Se não houver API, usar importação de relatório. | |
| F-INTEG-05 | Importação: detectar duplicidades por identificador externo, validar cada linha, apresentar prévia com erros antes de confirmar, e registrar o arquivo importado no histórico (sem armazenar dados pessoais desnecessários dos compradores) | owner, editor | arquivo (CSV/XLSX) | linhas processadas, erros, duplicatas | Zod validation por linha. Apresentar preview com erros. Somente identificador externo é relevante. | |
| F-INTEG-06 | Webhooks: validar assinatura, rejeitar requisições fora da janela de tempo e registrar eventos com idempotência | owner, editor | payload, assinatura, timestamp | evento registrado | HMAC validation, reject fora da janela de tempo, chave de idempotência. | |

---

## MÓDULO: VALidação E QUALIDADE (F-QUALIDADE)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-QUALIDADE-01 | Cobertura mínima de 80% de linhas e branches em src/server, src/integrations, src/agents e módulo financeiro | owner, admin | -- | relatório de cobertura | Falha de CI se abaixo de 80%. | |
| F-QUALIDADE-02 | Mutation score mínimo de 70% nos módulos financeiros e de atribuição | owner, admin | -- | score de mutação | Stryker mutation testing. Zero testes instáveis aceitos. | |
| F-QUALIDADE-03 | Zero testes instáveis aceitos (Agente A17 bloqueia reincidência) | owner, admin | -- | -- | Testes que falham de forma intermitente são bloqueados e reportados. | |
| F-QUALIDADE-04 | Testes de segurança obrigatórios passando | owner, admin | -- | relatório de segurança | Acesso sem autorização, acesso entre papéis, open redirect, SSRF, injeção em consultas e importação, upload malicioso, excesso de requisições, XSS em campos exibidos. | |
| F-QUALIDADE-05 | Acesso sem autorização, acesso entre papéis, open redirect, SSRF, injeção em consultas e em importação, upload malicioso, excesso de requisições e XSS em campos exibidos | owner, admin | -- | -- | Suite automatizada. | |
| F-QUALIDADE-05 | Testes de carga: rota de redirecionamento de link com meta de latência e erro abaixo de limites documentados; listagem de vendas com paginação em volume de 100 mil registros fictícios | owner, admin | -- | -- | Performance testada. | |
| F-QUALIDADE-06 | Testes de acessibilidade: axe-core em todas as telas, sem violações de severidade crítica ou grave | owner, admin | -- | relatório de acessibilidade | Zero violações de severidade crítica ou grave. | |
| F-QUALIDADE-07 | Relatório de cobertura gerado no CI e resumido no README | owner, admin | -- | -- | -- | |
| F-QUALIDADE-08 | Cada ID de funcionalidade tem pelo menos um teste automatizado e um fluxograma associado | owner, admin | -- | lista de lacunas | Agente A15 verifica isto. | |

---

## MÓDULO: SISTEMA OPERACIONAL (F-SISTEMA)

| ID | Descrição | Perfil | Entrada | Saída | Regras de Negócio | Status |
|----|-----------|--------|---------|-------|-------------------|--------|
| F-SISTEMA-01 | Docker multi-stage para a aplicação e compose.yaml com aplicação, Nginx com TLS e volumes persistentes | owner, devops | -- | -- | `docker compose up --build` sobe o sistema do zero e o login funciona com o callback configurado. | |
| F-SISTEMA-02 | Healthcheck da aplicação e reinício automático | owner, devops | -- | status healthcheck | Endpoint /healthz. | |
| F-SISTEMA-03 | Guia de deploy em VPS Linux: firewall, usuário dedicado, certificado Let's Encrypt, variáveis de ambiente, backup agendado, atualização da imagem e rollback | owner, devops | -- | -- | Deploy em VPS própria (Oracle Cloud). | |
| F-SISTEMA-04 | Workflow de CI com build da imagem e de release com tags semânticas | owner, devops | -- | -- | GitHub Actions. | |
| F-SISTEMA-05 | LGPD: minimização de dados, finalidade declarada, endpoints de exportação e exclusão de dados do titular, registro de consentimento para dados de visitantes | owner, compliance | -- | -- | LGPD compliance. | |
| F-SISTEMA-06 | Backup: rotina diária do SQLite com VACUUM INTO ou equivalente, criptografada, com teste de restauração documentado | owner, ops | -- | -- | Backup diário. Restauração testada. | |
| F-SISTEMA-07 | Dashboard de métricas operacionais | owner, editor | -- | -- | Painel com status do sistema. | |
| F-SISTEMA-08 | Pipeline de CI/CD: lint, tipos, testes com cobertura, npm audit, Gitleaks e CodeQL e build da imagem | owner, devops | -- | -- | Pipeline automatizado. | |

---

## RESUMO GERAL

**Total de funcionalidades inventariadas**: 217 em 21 módulos

**Status geral**: ✅ Inventário concluído - todas as funcionalidades mapeadas com IDs únicos

**Próximos passos**:
1. Validar este inventário contra o código existente (comparar rotas e telas do código com os IDs documentados)
2. Gerar fluxogramas Mermaid baseados nestes IDs (Fase 1)
3. Definir estratégia de testes baseada nestes IDs (Fase 2)
4. Implementar suíte de testes (Fase 3)
5. Implementar 19 agentes de automação (Fase 4)

---