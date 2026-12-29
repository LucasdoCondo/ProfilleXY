# Modelo Financeiro do Sistema

## 1. Princípios Fundamentais

### 1.1 Valores Monetários
- **Todos os valores monetários são armazenados em centavos inteiros** (ex: R$ 150,00 → 15000)
- **Nunca use tipo de dado de ponto flutuante** para valores financeiros
- **Arredondamento explícito** apenas na apresentação (formatador deReal), nunca no armazenamento
- Operações de soma/subtração mantêm precisão inteira

### 1.2 Fuso Horário
- **Fuso horário oficial: America/Sao_Paulo**
- **Armazenamento interno: UTC** (todos os timestamps no banco são UTC)
- Conversão para local ocorre apenas na apresentação
- Metadado de fuso horário armazenado separadamente quando necessário

### 1.3 Regime Contábil
- **Regra padrão: Competência** (lançamentos na data de competência da venda)
- **Modo caixa disponível** como alternativa configurável
- Migração entre regimes documentada em ADR

## 2. Tipos de Lançamento Financeiro

### 2.1 Tipos de Movimentação

| Tipo | Descrição | Sentido |
|------|-----------|---------|
| `receita` | Comissão gerada por venda afiliada | Entrada |
| `custo` | Despesa operacional (VPS, domínio, anúncios) | Saída |
| `comissão` | Tarifa do programa de afiliado | Saída (para o programa) / Entrada (para o sistema) |
| `pagamento_recebido` | Repasse recebido do programa afiliado | Entrada |
| `estorno` | Devolução de comissão (venda cancelada/devolvida) | Saída |
| `bonus` | Bônus por meta atingida | Entrada |
| `multa` | Penalidade por descumprimento | Saída |

### 2.2 Status de Comissão

| Status | Significado | Quando definido |
|--------|-------------|----------------|
| `previsto` | Comissão prevista baseada em projeção | Na criação da previsão/orçamento |
| `confirmado` | Venda confirmada e atribuição definida | Após motor de conciliação |
| `pago` | Repasse realmente recebido do programa | Após recebimento do programa afiliado |
| `cancelado` | Comissão cancelada (venda cancelada) | Após anulação da venda |

### 2.3 Regra de Conciliação de Vendas

1. **Venda importada** → status inicial: `previsto`
2. **Motor de conciliação** define tipo de atribuição:
   - **Confirmada** (tem sub_ID) → status avança para `confirmado`
   - **Estimada** (sem sub_ID) → status permanece `previsto` até recebimento real
3. **Programa afiliado repassa** → status avança para `pago`
4. **Venda cancelada/devolvida** → status avança para `cancelado`, gera estorno automático

## 3. Custos Recorrentes

| Custo | Frequência | Valor (centavos) | Alocado a rede | Observação |
|-------|------------|------------------|----------------|-----------|
| VPS (Oracle Cloud) | Mensal | valor configurável | rateável entre todas | Servidor da aplicação |
| Domínio | Anual | valor configurável | rateável ou 100% financeiro | domínio principal |
| Ferramentas (email, etc) | Mensal | valor configurável | rateável | Ex: SendGrid, etc |
| Tráfego pago | Variável | valor real | atribuído à rede de origem | Quando applicable |
| Ferramentas de análise | Mensal | valor configurável | rateável | Ex: GA360, etc |

**Regra de alocação**: por padrão, custos são rateados proporcionalmente ao lucro gerado por cada rede. Regra configurável por administrador.

## 4. Recebimento e Repasse por Programa

### 4.1 Shopee
- Comissão rateada sobre valor bruto da venda
- Prazo de repasse: 30 dias após confirmação de entrega
- Status de pagamento sincronizado automaticamente ao importar do relatório

### 4.2 Mercado Livre
- Comissão variando por categoria (geralmente 5-15%)
- Repasse via conta vinculada ou PayPal
- Taxas de movimentação descontadas automaticamente

### 4.3 Amazon Associates
- Taxas por categoria (1-10% típicos)
- Pagamento mensal via depósito bancário ou cheque
- Mínimo de pagamento atingido antes de repasse

### 4.4 Shein
- Comissão sobre valor do produto (variando por categoria)
- Prazo de repasse: 45-60 dias típicos
- Detalhamento por sub-ID quando disponível

## 5. Indicadores Financeiros

### 5.1 Receita de Comissões por Programa

```
Receita Programa = Σ (comissao_conferta) 
  - Filtros opcionais: por período, por status (confirmado/pago/cancelado), por tipo_de_atribuicao
```

### 5.2 Lucro Realizado por Rede Social

```
Lucro_Rede = Σ (comissao_confirmada_e_paga_da_rede) - Custos_Alocados_À_Rede
```

Onde:
- `comissao_confirmada_e_paga_da_rede` = comissões com tipo_atribuicao=confirmada E status=pago, associadas àquela rede social
- `Custos_Alocados_À_Rede` = rateio dos custos recorrentes proporcionalmente ao lucro bruto de cada rede

### 5.3 Lucro por Tipo de Afiliado / Venda

| Campo | Descrição |
|-------|-----------|
| venda_id | Identificador da venda |
| afiliado | Tipo ou identificação do afiliado |
| participacao_percentual | Percentual de participação nesse afiliado |
| valor_comissao | Valor da comissão gerada por essa venda |
| data | Data da venda |
| status | Status atual da comissão |
| rede_social | Rede social de origem do tráfego |

### 5.4 Fluxo de Caixa

```
Entradas (realizadas): lançamentos com tipo=receita/pagamento_recebido + status=pago
Entradas (previstas): lançamentos com tipo=receita + status=confirmado (projeção)
Saídas (realizadas): lançamentos com tipo=custo/comissão/estorno + status=pago
Saídas (pendentes): compromissos futuros conhecidos
Projeção 30/60/90 dias: baseada em taxa de conversão histórica + pipeline de vendas
```

### 5.5 Indicadores Calculados

| Indicador | Fórmula (em centavos) | Significado |
|-----------|----------------------|-------------|
| **EPC** (Earnings Per Click) | Σ(comissao) / Σ(cliques) | Ganho médio por clique |
| **Taxa de Conversão** | (vendidas / cliques) * 100 | % de cliques que resultaram em venda |
| **Ticket Médio** | Σ(valor_bruto) / vendas | Valor médio por venda |
| **ROI por Rede** | (lucro_rede - custo_rede) / custo_rede * 100 | Retorno sobre investimento por rede |
| **Custo por Venda** | custos_totais / vendas_total | Quanto custa, em média, para gerar uma venda |

## 6. Conciliação Mensal

Procedimento mensal:

1. **Importar totais do programas** (Shopee + Mercado Livre + Amazon + Shein)
   - Recebimentos confirmados e pagos nos últimos 30 dias
   
2. **Comparar com ledger interno**:
   - Σ(lançamentos tipo=receita/comissão + status=pago)
   
3. **Pontuar diferenças**:
   - Lançamentos pendentes de sincronização
   - Vendas com status=confirmado mas ainda não pagas
   - Estornos não processados
   - Vendas canceladas/devolvidas não importadas
   
4. **Gerar relatório de conciliação**:
   - Total importado: X
   - Total no ledger: Y
   - Diferença: Z (com causas listadas)
   - Ações recomendadas

## 7. Exportação

- **CSV**: todos os indicadores e detalhes de lançamentos
- **JSON**: estrutura completa para integrações externas
- **Relatório mensal**: formato estruturado com KPIs, gráficos data e análise

## 8. Restrições e Observações

- Tudo em **centavos inteiros**, nunca ponto flutuante
- **Arredondamento explícito** apenas na apresentação final
- Fuso **America/Sao_Paulo** com armazenamento UTC
- Conciliação mensal obrigatória antes de fechar o período
- Histórico completo de todas as alterações de status