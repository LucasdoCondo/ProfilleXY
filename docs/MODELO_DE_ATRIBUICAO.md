# Modelo de Atribuição de Vendas

## Visão Geral

Cada venda é associada a uma rede social, um post e um clique através de um mecanismo de rastreamento por links próprios. O sistema suporta dois tipos de atribuição: **confirmada** e **estimada**.

## 1. Links de Rastreamento (`/r/:codigo`)

### 1.1 Estrutura do Link
- URL format: `/r/:codigo` onde `:codigo` é um código curto único
- UTM padronizado adicionado automaticamente:
  - `utm_source`: nome da rede social (youtube, instagram, tiktok, pinterest, facebook, x)
  - `utm_medium`: "afiliado" ou "social"
  - `utm_campaign`: identificador da campanha/concatenação rede-post
  - `utm_content`: identificador do post ou tipo de conteúdo

### 1.2 Fluxo de Redirecionamento
1. Usuário clica em link `/r/:codigo`
2. Sistema registra o clique de forma **assíncrona** (não atrasa o redirecionamento)
3. Resposta HTTP 302 para o link de afiliado original
4. Sub-ID aplicada quando o programa de afiliados suportar (atribuição "confirmada")
5. Vendas com sub-ID recebem atribuição "confirmada"

### 1.3 Segurança - Prevenção de Open Redirect
- A URL de destino **sempre vem do banco de dados**, nunca de parâmetros da requisição
- Domínio de destino validado contra lista permitida (apenas domínios oficiais dos programas de afiliados)
- Qualquer domínio não na lista bloqueia o redirecionamento e registra tentativa de violação

## 2. Tipos de Atribuição

### 2.1 Atribuição "Confirmada"
- Condição: Venda com sub-ID fornecida pelo programa de afiliados
- O sub-ID é um identificador único fornecido pelo programa (Shopee, Mercado Livre, etc.)
- O clique registra o sub-ID junto com o código do clique
- Validação: o sistema confere se o sub-ID correspondente a aquele clique resulta na venda
- Nível de confiança: **alta**

### 2.2 Atribuição "Estimada"
- Condição: Venda sem sub-ID disponível
- Associação por **conciliação** através de:
  - Janela de tempo configurável (padrão: 30 dias após o clique)
  - Correspondência de produto (nome, categoria, preço)
  - Possível correspondência de IP/UA hash (melhoria de precisão)
- O sistema marca o nível de confiança explicitamente:
  - **alta**: janela de tempo curto + produto exato correspondente
  - **média**: janela de tempo curto + produto similar
  - **baixa**: janela de tempo estendida ou correspondência parcial
- **Regra crítica**: nunca apresentar atribuição estimada como confirmada na interface
- Relatório deve distinguir claramente: "Confirmadas" vs "Estimadas (nível de confiança: X)"

## 3. Estrutura de Dados - Tabela Clique

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INTEGER (PK) | Identificador único |
| codigo | VARCHAR | Código único do clique (hash curto) |
| rede | ENUM | YouTube, Instagram, TikTok, Pinterest, Facebook, X |
| post_id | VARCHAR | Identificador do post na rede social |
| campanha | VARCHAR | Identificador da campanha |
| utm_params | JSON | Todos os parâmetros UTM adicionados |
| link_destino | VARCHAR | URL de destino salva no banco (validada) |
| ip_hash | VARCHAR | Hash salgado do IP do usuário |
| user_agent_hash | VARCHAR | Hash do user agent |
| referrer | VARCHAR | Referrer quando disponível |
| data_clique | DATETIME | Timestamp do clique (UTC) |
| sub_id | VARCHAR | Sub-ID quando disponível (nulo se não houver) |
| status | ENUM | registado, redirecionado |

## 4. Estrutura de Dados - Tabela Venda

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INTEGER (PK) | Identificador único |
| programa | ENUM | Shopee, Mercado Livre, Amazon, Shein |
| identificador_externo | VARCHAR | ID da venda no programa de afiliados |
| codigo_clique | VARCHAR | FK para tabela clique (opcional) |
| data_venda | DATETIME | Data da venda (UTC) |
| valor_bruto | INTEGER | Valor em centavos inteiros |
| comissao | INTEGER | Comissão em centavos inteiros |
| status | ENUM | previsto, confirmado, pago, cancelado |
| tipo_atribuicao | ENUM | confirmada, estimada |
| nivel_confianca | ENUM | alta, média, baixa (apenas estimada) |
| sub_id | VARCHAR | Sub-ID quando disponível (nulo se estimada) |
| rede_origem | ENUM | rede social de origem |
| publicacao_id | VARCHAR | FK para tabela publicação |
| data_conciliacao | DATETIME | Quando a atribuição foi definida (UTC) |

## 5. Motor de Conciliação

### 5.1 Lógica
1. Para cada venda sem sub_ID, buscar cliques na janela de tempo configurada
2. Filtrar por correspondência de produto (exata ou similar)
3. Classificar por nível de confiança:
   - **Alta**: clique dentro de 24h + produto exato correspondente
   - **Média**: clique dentro de 24h + produto similar ou clique dentro de 7d + produto exato
   - **Baixa**: clique dentro de janela estendida (30d) + produto exato ou correspondência parcial
4. Se houver múltiplos cliques candidatos, priorizar:
   - Primeiro clique (atribuição first-click)
   - Último clique com sub_ID (se algum tiver)
   - Maior nível de confiança
   - Se empatado, primeiro no tempo

### 5.2 Exceções
- Se venda tiver sub_ID correspondente a um clique: atribuição "confirmada" imediatamente, sem conciliação
- Se múltiplos cliques tiverem o mesmo sub_ID: primeiro clique wins
- Venda sem nenhum clique na janela: permanece sem atribuição (registado para relatório, mas sem tipo de atribuição)

## 6. Relatório de Atribuição

O dashboard deve exibir:

1. **Total de cliques**: número único de cliques únicos
2. **Cliques que geraram venda (confirmada)**: número e porcentagem
3. **Cliques que geraram venda (estimada)**: número e porcentagem
4. **Vendas sem atribuição**: vendas que não têm clique associado na janela
5. **Taxa de conversão**: (confirmadas + estimadas) / total de cliques
6. **Breakdown por rede**: cada rede social com seus números separados
7. **Tabela detalhada**: cliques com sua respectiva venda e tipo de atribuição

## 7. Regra de Negócio Crítica
> **Nunca apresentar atribuição estimada como confirmada.** A interface deve visualmente e textualmente distinguir os dois tipos, com cores diferentes (verde para confirmada, amarelo/laranja para estimada com nível de confiança) e legendas explicando a diferença.

## 8. Auditoria
- Cada operação de conciliação deve ser registrada no AuditLog
- Campos registrados: usuário/processo, ação (conciliar venda), entidade (venda ID), antes (tipo_atribuicao nulo), depois (tipo_atribuicao definido + nivel_confianca), IP mascarado, timestamp
- Relatório de auditoria deve estar disponível para revisão manual