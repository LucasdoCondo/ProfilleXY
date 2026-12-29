# ADR 001: Stack Tecnológica

## Status: Aceito

## Contexto
Precisamos escolher a stack tecnológica para o dashboard de monitoramento de redes sociais e monetização por afiliados. Os requisitos incluem JavaScript puro, segurança, facilidade de deployment e escalabilidade.

## Decisões

### 1. Linguagem: JavaScript Puro (ES2022+)
- **Decisão**: Usar JavaScript vanilla, sem TypeScript no frontend, mas com JSDoc e `// @ts-check` em todos os arquivos.
- **Rationale**: Atende ao requisito explícito do usuário de "JavaScript puro". A checagem de tipos será feita via `tsc --noEmit --checkJs`, que funciona em arquivos JS com as flags certas. Isso evita a sobrecarga de aprendizado do TypeScript enquanto mantém a verificação de tipos em runtime e JSDoc.
- **Consequência**: Os desenvolvedores precisam estar confortáveis com JSDoc para documentação de tipos. Nenhum uso de `any` implícito; parâmetros e retornos sempre documentados via JSDoc.

### 2. Backend: Fastify (Node.js LTS)
- **Decisão**: Usar Fastify como framework principal, com `@fastify/cookie`, `@fastify/helmet`, `@fastify/rate-limit`.
- **Rationale**: Fastify tem melhor performance que Express em muitos benchmarks, tem segurança embutida (helmet), suporte nativo a cookie e rate limiting fácil. O plugin system é mais modular.
- **Consequência**: As rotas serão declarativas e o framework impõe boas práticas por default.

### 3. Banco de Dados: SQLite (melhor-sqlite3) com migração para PostgreSQL
- **Decisão**: SQLite via `better-sqlite3` em modo WAL, com migrações versionadas. Documentar em ADR o caminho de migração para PostgreSQL.
- **Rationale**: SQLite é zero-config, rápido para o caso de uso, funciona ótimo em modo WAL para concorrência moderada. Facilita o deploy inicial (um único arquivo). O caminho para PostgreSQL está documentado para quando a escala exigir.
- **Consequência**: Migrações versionadas com arquivos em `db/migrations/`. Documentar o script de exportação/importação para PostgreSQL.

### 4. Autenticação: Google OAuth com PKCE
- **Decisão**: Login com Google usando Authorization Code Flow com PKCE, parâmetro `state` anti-CSRF e `nonce` no ID Token. Validar assinatura, emissor, audiência e expiração.
- **Rationale**: Mais seguro que o fluxo padrão (PKCE protege contra code interception). O `state` previne CSRF. A validação do ID Token garante a autenticidade do token.
- **Consequência**: Implementação do fluxo OAuth do zero com criptografia PKCE. Validação rigorosa do token no servidor.

### 5. Criptografia de Tokens: AES-256-GCM, chave externa
- **Decisão**: Tokens de terceiros criptografados em repouso com AES-256-GCM. Chave de cifragem fora do banco de dados e do repositório. Suporte a rotação de chave.
- **Rationale**: Mesmo se o banco for comprometido, os tokens permanecem seguros. A chave externa permite rotação sem alterar todo o banco. AES-256-GCM fornece confidencialidade + integridade.
- **Consequência**: Implementação de camada de criptografia/descriptografia. Procedimento documentado de rotação de chave.

### 6. Frontend: HTML5 + CSS Variables + Vanilla JS + Chart.js
- **Decisão**: HTML semântico, CSS com variáveis para tema claro/escuro, módulos ES nativos, roteamento por hash implementado manualmente, gráficos com Chart.js servido localmente.
- **Rationale**: Atende ao requisito de "JavaScript puro, sem frameworks de frontend". Chart.js local evita dependência de CDN. Variáveis CSS tornam o tema claro/escuro fácil. Roteamento por hash é leve e não depende de history API.
- **Consequência**: Componentes vanilla JS por todo o frontend. Nenhum React/Vue/Angular. Chart.js importado e configurado localmente.

### 7. Qualidade: ESLint Flat, Prettier, Husky, Commitlint
- **Decisão**: ESLint com configuração flat, plugins de segurança e de Promises, Prettier, Husky + lint-staged, Commitlint.
- **Rationale**: Configuração flat é o futuro do ESLint, mais performática e modular. Plugins de segurança encontram vulnerabilidades comuns. Prettier padroniza o código. Husky/lint-staged garante commits formatados. Commitlint padroniza mensagens de commit.
- **Consequência**: `npm run lint` detecta problemas. `npm run commit` valida mensagens. Husky roda lint em arquivos modificados antes do commit.

### 8. Testes: Vitest + Supertest + Playwright
- **Decisão**: Vitest para unitários e integração, Supertest para testes de API, Playwright para E2E.
- **Rationale**: Vitest é rápido, nativo ESM, bom para Jest users. Supertest testa o Fastify de forma integrada. Playwright tem melhor suporte a mobilidade e horizontes modernos de E2E.
- **Consequente**: `npm test` roda Vitest. `npm run test:api` roda Supertest. `npm run test:e2e` roda Playwright.

## Alternativas Consideradas e Descartadas

| Tecnologia | Por que foi considerada | Por que foi descartada |
|------------|------------------------|------------------------|
| Express | Mais conhecido, mais tutoriais | Menos recursos embutidos, mais configuração manual para segurança |
| React + Vite | Ecossistema rico, reativo | Viola o requisito de "sem frameworks frontend" |
| TypeScript | Melhor escalabilidade em projetos grandes | Viola o requisito explícito de "JavaScript puro" |
| PostgreSQL desde o início | Mais escalável, recursos avançados | Sobrecarga inicial desnecessária, SQLite atende MVP e migração está documentada |
| Passport.js | Framework OAuth tradicional | Não suporta PKCE nativamente no fluxo padrão; implementação própria mais controlada |

## Referências
- Fastify documentation: https://fastify.dev/
- better-sqlite3 documentation: https://github.com/WiseLibs/better-sqlite3
- Google OAuth 2.0 with PKCE: https://developers.google.com/identity/protocols/oauth2/pkce