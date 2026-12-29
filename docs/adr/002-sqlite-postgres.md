# ADR 002: SQLite vs PostgreSQL

## Status: Aceito (para MVP)

## Contexto
Precisamos escolher o banco de dados inicial para o sistema. O requisito estabelece SQLite via `better-sqlite3` com documentação de migração para PostgreSQL.

## Decisão

### SQLite para MVP, PostgreSQL para produção escalada

**Motivações para SQLite (fase inicial):**
1. **Zero-configuração**: Um único arquivo de banco, nenhum servidor separado necessário. Facilita o `docker compose up --build` e o desenvolvimento local.
2. **Performance adequada**: Para o caso de uso (dashboard de monitoramento com volume moderado de dados), SQLite em modo WAL fornece performance suficiente.
3. **Facilidade de deploy**: `docker compose up --build` sobe tudo em segundos. Sem necessidade de configurar PostgreSQL, volumes, backups complexos na fase inicial.
4. **Testes mais rápidos**: Banco em memória ou arquivo único acelera testes unitários e de integração.
5. **Custo zero**: Nenhum custo com serviço de banco na fase inicial.

**Documentação de migração para PostgreSQL (obrigatória):**
1. Script de exportação do schema SQLite para PostgreSQL
2. Considerações de diferenças de tipos de dados
3. Migração de dados (dump and restore)
4. Ajustes de query para compatibilidade (funções, tipos, etc.)
5. Testes de compatibilidade após migração

**Plano de migração:**
- Fase 1 (MVP): SQLite funcionando perfeitamente
- Fase 2 (quando necessitar de escalabilidade): Documentar o caminho de migração em ADR
- Execução da migração quando:
  - Volume de dados justificar PostgreSQL
  - Necessidade de concorrência múltipla escrita
  - Recursos avançados do PostgreSQL necessários (JSONB, advanced indexing, etc.)
  - Multi-instância necessário

## Consequências

### Positivas
- **Setup rápido**: Desenvolvedores conseguem rodar o sistema em minutos
- **Deploy simplificado**: Docker compose com um único arquivo de banco
- **Testes ágeis**: Facilita testes de regressão rápidos
- **Custo zero inicial**: Sem necessidade de plano de banco na fase inicial

### Negativas (mitigadas)
- **Limites de concorrência**: Mitigado com modo WAL e conexões limitadas
- **Recursos avançados**: Mitigado com documentação de migração
- **Escalabilidade horizontal**: Aceite-se que MVP usa vertical scaling; migração para PostgreSQL quando necessário

## Alternativas Consideradas

| Opção | Rationale | Resultado |
|-------|-----------|-----------|
| PostgreSQL desde o início | Mais robusto, escalável | Descartado: sobrecarga desnecessária para MVP, contradiz requisito de Docker simples |
| MongoDB | Document-flexible, escala horizontal | Descartado: viola requisito de SQL estruturado e migrations versionadas |
| MySQL | Conhecido, amplamente usado | Descartado: SQLite atende melhor o requisito de zero-config e Docker simplificado |

## Status de Transição

| Quando | Ação |
|--------|------|
| `docker compose up --build` funciona | Manter SQLite |
| Volume de dados > 1GB ou concorrência múltipla escrita | Iniciar processo de migração para PostgreSQL |
| Time solicitar recursos avançados (JSONB, full-text search) | Avaliar migração para PostgreSQL |
| A cada 6 meses | Reavaliar se a migração ainda é necessária |

## Referências
- SQLite WAL mode: https://www.sqlite.org/wal.html
- better-sqlite3 API: https://github.com/WiseLibs/better-sqlite3
- PostgreSQL migration considerations: https://www.postgresql.org/docs/