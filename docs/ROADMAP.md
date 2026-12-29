# Roadmap - Profillexy Dashboard

Milestones do projeto de dashboard de monitoramento de redes sociais e monetização por afiliados.

## 🎯 Visão Geral

O projeto está organizado em marcos que vão do MVP (Produto Mínimo Viável) para funcionalidades avançadas.

## 📈 Milestones

### Fase 1: MVP (Minimum Viable Product)
**Status**: Concluído

- ✅ Login Google OAuth com Authorization Code Flow + PKCE
- ✅ Validação de ID Token (assinatura, emissor, audiência, nonce)
- ✅ Redes sociais básicas (YouTube, Instagram, TikTok, Pinterest, Facebook, X)
- ✅ Links rastreadados (`/r/:codigo`) com UTM padronizado
- ✅ Importação Shopee e Amazon (relatórios CSV/XLSX)
- ✅ Financeiro básico (ledger em centavos, lançamentos, indicadores)
- ✅ Dashboard de visão geral (KPIs, gráficos)
- ✅ Documentação completa (REQUISITOS, MODELO_ATRIBUICAO, INTEGRACOES, MODELO_FINANCEIRO, SEGURANCA, ADRs)

### Fase 2: Integrações Completas
**Status**: Planejado

- ⏳ Mercado Livre Afiliados - API e importação de relatórios
- ⏳ Shein Afiliados - API e importação de relatórios
- ⏳ Google Analytics 4 - integração profunda de tráfego orgânico
- ⏳ Google Search Console - palavras-chave e posições

### Fase 3: Conciliação Avançada
**Status**: Planejado

- ⏳ Comparação total importado vs recebido dos programas
- ⏳ Detalhes de diferenças e causas
- ⏳ Estornos automáticos para vendas canceladas/devolvidas
- ⏳ Conciliação mensal automatizada

### Fase 4: Alertas e Notificações
**Status**: Planejado

- ⏳ Alertas in-app e por e-mail configuráveis
- ⏳ Queda de tráfego acima de limite configurável
- ⏳ Token de rede próximo da expiração
- ⏳ Venda cancelada ou devolida
- ⏳ Meta mensal atingida ou não atingida
- ⏳ Histórico de disparos de alertas
- ⏳ Prevenção de disparos duplicados

### Fase 5: Previsões e Análises
**Status**: Planejado

- ⏳ Projeção de fluxo de caixa 30/60/90 dias
- ⏳ Previsão de receita baseada em histórico
- ⏳ EPC e ROI por período
- ⏳ Análise de atribuição confirmada vs estimada

### Fase 6: Multi-utilizador e Papéis
**Status**: Planejado

- ⏳ Papel owner (tudo), editor (exceto sensíveis), viewer (leitura)
- ⏳ Gestão de usuários (adicionar/remover)
- ⏳ Configurações por empresa/escritório

### Fase 7: Aplicação Móvel e PWA
**Status**: Planejado

- ⏳ Progressive Web App (PWA)
- ⏪ Aplicação mobile responsiva aprimorada
- ⏳ Offline mode básico

### Fase 8: Internacionalização
**Status**: Planejado

- ⏳ Suporte a múltiplos idiomas
- ⏳ Formatação de moeda regional
- ⏳ Fuso horário configurável por usuário

## 📅 Cronograma Estimado

| Marco | Estimativa | Foco Principal |
|-------|-----------|----------------|
| MVP | Concluído | Funcionalidades básicas operacionais |
| Fase 2 | 4-6 semanas | Mercado Livre + Shein + GA4/Search Console |
| Fase 3 | 3-4 semanas | Conciliação avançada |
| Fase 4 | 4-5 semanas | Alertas por e-mail e in-app |
| Fase 5 | 4 semanas | Previsões e análises |
| Fase 6 | 3-4 semanas | Multi-usuario e papéis |
| Fase 7 | 4-5 semanas | PWA e mobile |
| Fase 8 | 2-3 semanas | Internacionalização |

## 🚀 Próximos Passos Imediatos

1. **Concluir integrações Mercado Livre e Shein** (API ou importação)
2. **Implementar conciliação mensal** automática
3. **Configurar alertas** por e-mail para eventos críticos
4. **Desenvolver testes end-to-end** com Playwright
5. **Preparar deployment** em VPS com Docker

## 📦 Checklist de Release

- [ ] Todas as integrações (API ou importação) funcionando
- [ ] Cobertura de testes >= 80%
- [ ] Lint e typecheck passando
- [ ] Docker build e compose up --build funcionando
- [ ] Documentação atualizada (README, ROADMAP, ISSUES)
- [ ] Gitleaks e npm audit passando
- [ ] Backup e restauração testado
- [ ] LGPD: endpoints de exportação e exclusão de dados