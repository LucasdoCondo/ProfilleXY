# Integrações com Programas de Afiliados e Redes Sociais

## 1. Programas de Afiliados

### 1.1 Shopee Affiliate

| Atributo | Detalhe |
|----------|---------|
| Método de acesso | API oficial (Affiliate Open API) |
| Escopos necessários | `affiliate.read`, `affiliate.write` (quando disponível) |
| Limites de requisição | 100 req/min (verificar na conta) |
| Disponibilidade para conta | a validar (depende da aprovação do programa) |
| Sub-ID support | Sim, disponível para afiliados aprovados |
| Modo preferencial | API oficial → cadastro manual |
| Fallback | Importação de relatório CSV ou cadastro manual |

**Notas**: A Shopee Affiliate Open API requer aprovação específica. O uso de sub-ID permite atribuição "confirmada" direta. Caso a API não esteja disponível para a conta, usar importação de relatório de ganhos (formato CSV/XLSX) com validação Zod.

### 1.2 Mercado Livre Afiliados

| Atributo | Detalhe |
|----------|---------|
| Método de acesso | API oficial ou relatório exportado |
| Escopos necessários | `seller.read` (API), nenhum (importação) |
| Limites de requisição | 60 req/min (API) |
| Disponibilidade para conta | a validar |
| Sub-ID support | Parcial (depende do programa específico) |
| Modo preferencial | API oficial → importação de relatório → cadastro manual |
| Fallback | Importação de relatório de vendas |

**Notas**: Verificar disponibilidade de API para afiliados na conta do Mercado Livre. Se a API não estiver liberada para o vendedor específico, o sistema utilizará importação de relatório gerado no painel do afiliado.

### 1.3 Amazon Associates

| Atributo | Detalhe |
|----------|---------|
| Método de acesso | Product Advertising API |
| Escopos necessários | `pa_api_access` (apenas com aprovação direta da Amazon) |
| Limites de requisição | 1 req/15 segundos (restrito pela Amazon) |
| Disponibilidade para conta | a validar (muitos afiliados não têm acesso) |
| Sub-ID support | Sim, através de `marketplaceId` e `region` |
| Modo preferencial | Product Advertising API → importação de relatórios → cadastro manual |
| Fallback | Importação de relatório de ganhos e de pedidos; tag de rastreamento registrada |

**Notas**: A Amazon Associates Product Advertating API tem acesso restrito e requer solicitação direta à Amazon. Muitos afiliados não têm acesso concedido. Enquanto não houver acesso, o sistema importará:
- Relatório de ganhos (comissões geradas)
- Relatório de pedidos (itens vendidos)
- Tag de rastreamento da conta será registrada e aplicada automaticamente nos links gerados

### 1.4 Shein Afiliados

| Atributo | Detalhe |
|----------|---------|
| Método de acesso | API oficial (quando disponível) ou relatório exportado |
| Escopos necessários | `affiliate.read` |
| Limites de requisição | a validar na conta |
| Disponibilidade para conta | a validar |
| Sub-ID support | a validar |
| Modo preferencial | API oficial → importação de relatório → cadastro manual |
| Fallback | Importação de relatório de afiliado |

**Notas**: Similar ao Mercado Livre, verificar disponibilidade de API para a conta específica. Se não houver API, usar importação do relatório de vendas e comissões.

## 2. Redes Sociais

### 2.1 YouTube

| Atributo | Detalhe |
|----------|---------|
| Método de acesso | Google API via OAuth (já configurado no sistema) |
| Escopos necessários | `yt-analytics.readonly`, `yt-comments.readonly` |
| Limites de requisição | 10.000 unidades/dia (rate limit da Google API) |
| Disponibilidade para conta | depende da conta Google conectada |
| Modo | API nativa (sempre que OAuth estiver configurado) |
| Métricas coletadas | visualizações, alcance, impressões, engajamento, inscritos, fontes de tráfego |

### 2.2 Instagram

| Atributo | Detalhe |
|----------|---------|
| Método de acesso | Instagram Graph API via OAuth |
| Escopos necessários | `business_media_read`, `business_analytics.read` |
| Limites de requisição | 200 req/hora (padrão do Instagram) |
| Disponibilidade para conta | conta empresarial/fatorial conectada |
| Modo | OAuth com fluxo de consentimento |
| Métricas coletadas | impressões, alcance, salvamentos, cliques, engajamento, seguidores |

### 2.3 TikTok

| Atributo | Detalhe |
|----------|---------|
| Método de acesso | TikTok For Business API |
| Escopos necessários | `analyze.basic`, `report.read` |
| Limites de requisição | a validar na conta |
| Disponibilidade para conta | conta TikTok For Business |
| Modo | OAuth 2.0 com PKCE |
| Métricas coletadas | visualizações, alcance, engajamento, seguidores, taxa de cliques |

### 2.4 Pinterest

| Atributo | Detalhe |
|----------|---------|
| Método de acesso | Pinterest API |
| Escopos necessários | `analytics.read`, `pins.read` |
| Limites de requisição | a validar na conta |
| Disponibilidade para conta | conta empresarial Pinterest |
| Modo | OAuth 2.0 |
| Métricas coletadas | impressões, salvamentos, cliques, engajamento, visualizações |

### 2.5 Facebook

| Atributo | Detalhe |
|----------|---------|
| Método de acesso | Facebook Marketing API via OAuth |
| Escopos necessários | `ads_management`, `pages_read_engagement`, `instagram_basic` |
| Limites de requisição | 200 req/hora (padrão), pode ser aumentado |
| Disponibilidade para conta | página Facebook Business conectada |
| Modo | OAuth 2.0 com extensão de token |
| Métricas coletadas | impressões, alcance, engajamento, cliques, visualizações, seguidores |

### 2.6 X (antigo Twitter)

| Atributo | Detalhe |
|----------|---------|
| Método de acesso | Twitter API v2 (elevated access ou básica) |
| Escopos necessários | `tweet.read`, `users.read`, `offline.access` |
| Limites de requisição | 900 req/15min (API básica) |
| Disponibilidade para conta | conta verificada ou aplicativo aprovado |
| Modo | OAuth 2.0 |
| Métricas coletadas | impressões, engajamento, cliques, seguidores, taxa de conversão |

### 2.7 Google Analytics 4

| Atributo | Detalhe |
|----------|---------|
| Método de acesso | Google Analytics Data API via OAuth |
| Escopos necessários | `analytics.readonly` |
| Limites de requisição | 10.000 unidades/dia |
| Disponibilidade para conta | propriedade GA4 configurada |
| Modo | API nativa (reutiliza OAuth Google já configurado) |
| Métricas coletadas | sessões, usuários, novas usuárias, palavras-chave, cliques, impressões, posição média |

### 2.8 Google Search Console

| Atributo | Detalhe |
|----------|---------|
| Método de acesso | Google Search Console API via OAuth |
| Escopos necessários | `siteverification.read` |
| Limites de requisição | 10.000 unidades/dia |
| Disponibilidade para conta | propriedade Search Console configurada |
| Modo | API nativa (reutiliza OAuth Google já configurado) |
| Métricas coletadas | cliques, impressões, CTR, posição média, palavras-chave |

## 3. Status das Integrações

| Status | Significado |
|--------|-------------|
| **API** | Integração via API oficial ativa e funcional para a conta do usuário |
| **importação** | Integração via importação de arquivos (CSV/XLSX) de relatórios exportados |
| **a validar** | Integração ainda não testada/confirmada na conta do usuário; modo fallback será usado |

## 4. Considerações Gerais para Todos os Adapters

### 4.1 Autenticação e Tokens
- Cada plataforma usa seu próprio fluxo OAuth com PKCE quando suportado
- Tokens criptografados em repouso com AES-256-GCM
- Chave de cifragem fora do banco de dados, com suporte a rotação de chave
- Renovação automática de tokens quando possível
- Tokens expirados causam falha graceful com retry after

### 4.2 Interface Unificada
Todos os adapters implementam a mesma interface:
```javascript
interface RedeSocialAdapter {
  conectar(): Promise<void>;
  renovarToken(): Promise<void>;
  coletarMetricas(periodo): Promise<MetricaRede[]>;
  coletarPublicacoes(periodo): Promise<Publicacao[]>;
  status(): Promise<StatusConexao>;
}
```

### 4.3 Coleta Agendada
- Retry automático com backoff exponencial (1s, 2s, 4s, 8s, max 3 tentativas)
- Limite de taxa (rate limit) respeitado por adapter
- Registro de cada execução: sucesso, erro, quantidade de registros coletados
- Idempotência: chave única por rede, data e tipo de métrica

### 4.4 Nenhum Token em Logs
- Política rigorosa: nenhum token ou dado sensível escrito em logs
- Sanitização automática de qualquer dado que possa conter partes do token
- Verificação em nível de antes de logar qualquer dado de conexão

### 4.5 Importação de Arquivos
- Formatos suportados: CSV, XLSX
- Validação Zod em cada linha importada
- Detecção de duplicidades por identificador externo
- Apresentação de prévia com erros antes de confirmar
- Histórico de arquivos importados (metadados apenas, sem dados pessoais desnecessários)
- Upload limitado a 10MB por arquivo
- Tipos de arquivo verificados MIME-type, não apenas extensão