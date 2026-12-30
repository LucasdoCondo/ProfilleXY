# FASE 2: Estratégia de Testes

## Objetivo
Definir a estratégia completa de testes do dashboard Profillexy, com rastreabilidade total entre funcionalidades, diagramas e testes automatizados.

---

## 1. Pirâmide de Testes

### 1.1 Unitários
- **Ferramenta**: Vitest
- **Alvo**: services, formulas financeiras, validadores Zod, utilitários de atribuição, agents individualmente com mocks
- **Características**:
  - Execução rápida (< 10ms por teste)
  - Isolamento total de dependências externas
  - Use `vi.mock` para módulos externos
  - Teste de propriedades com `fast-check`
  - Cobertura de branches exigida (80% mínima)

### 1.2 Integração
- **Ferramenta**: Vitest + Supertest
- **Alvo**: API Fastify com banco SQLite temporário (`:memory:`), workers e agents com dependências reais, mas integrações externas simuladas (MSW)
- **Características**:
  - Banco de dados efêmero criado a cada suíte
  - Migrações automáticas schema
  - Injeção de dependência para facilitar substituição
  - Testes de transação e idempotência

### 1.3 Contrato (Adapters)
- **Ferramenta**: MSW (Mock Service Worker) + fixtures versionadas
- **Alto**: Adapters de redes sociais e afiliados contra fixtures das APIs externas
- **Características**:
  - Fixtures armazenadas em `tests/fixtures/` com controle de versão
  - Mock de respostas bem-sucedidas e de erro (429, timeout, payload inválido)
  - Testes de contrato: a estrutura da resposta deve corresponder ao Zod schema de validação

### 1.4 Contrato (Componentes)
- **Ferramenta**: Vitest + Testing Library (jsdom)
- **Alvo**: Módulos do frontend em isolamento
- **Características**:
  - Renderização de componentes com diferentes estados (loading, vazio, erro, sucesso)
  - Interação do usuário (BTNs, inputs, formulários)
  - Acessibilidade axe-core checks

### 1.5 End-to-End
- **Ferramenta**: Playwright
- **Alto**: Fluxos reais completos
- **Características**:
  - Projetos por navegador (Chromium, Firefox, WebKit)
  - Headless e headed modes
  - Testes de acessibilidade com axe-core
  - Gravação de tela para falhas
  - Waiting strategies inteligentes

### 1.6 Carga e Segurança
- **Ferramenta**: autocannon ou k6 para carga; Stryker para mutation testing; Gitleaks para segredos
- **Carga**: rota de redirecionamento de link com meta de latência e erro abaixo de limites documentados; listagem de vendas com paginação em volume de 100 mil registros fictícios
- **Mutation**: mutation score mínimo de 70% nos módulos financeiros e de atribuição
- **Segurança**: zero segredos no código; `npm audit` zero vulnerabilities altas ou críticas

---

## 2. Matriz de Rastreabilidade

### 2.1 Cada ID de funcionalidade deve ter:
- Pelo menos **um teste automatizado** (unitário, integração ou E2E)
- Pelo menos **um diagrama** associado (Fase 1)
- Agente associado (se houver, da Fase 4)

### 2.2 Exemplo de rastreabilidade

| ID Funcionalidade | Descrição | Diagrama | Testes | Agente |
|-------------------|-----------|----------|--------|--------|
| F-AUTH-01 | Login Google OAuth | D-02 | ✅ Vitest + Supertest | A14 |
| F-FINANCEIRO-03 | Lucro por rede social | D-11 | ✅ Vitest + Mutation testing | A6 |
| F-ALERTAS-01 | Criar regra de alerta | D-13 | ✅ Vitest + Playwright | A7 |
| F-LINKS-02 | Redirecionamento /r/:codigo | D-09 | ✅ Supertest + Playwright | - |

### 2.2 Requisitos de Qualidade

#### 4.1 Cobertura de Código
- **80% mínimo de linhas e branches** em:
  - `src/server/`
  - `src/integrations/`
  - `src/agents/`
  - Módulo financeiro (`src/shared/financial-calculators.js`)
- **Falha de CI** se cobertura abaixo do threshold
- Relatório de cobertura gerado no CI e resumido no README

#### 4.2 Mutation Testing
- **Score mínimo de 70%** nos módulos financeiros e de atribuição
- Ferramenta: Stryker
- Falha de CI se score abaixo do threshold

#### 4.3 Testes Instáveis (Flaky)
- **Zero testes instáveis aceitos**
- O Agente A17 detecta reincidências e bloqueia
- Testes que falham em 3 tentativas consecutivas são marcados como suspeitos e exigem correção
- Uso de `fake timers` para controle de tempo em testes de janela de atribuição, projeção de caixa e regras de alerta

#### 4.4 Dados de Teste
- **Factories** para cada entidade (usuario, venda, clique, campanha, etc.)
- **Fixtures versionadas** das APIs externas (armazenadas em `tests/fixtures/`)
- **Seeds fictícios** (nunca dados reais)
- Banco de teste recriado a cada suíte de testes
- Datas controladas com `fake timers` (jest-fake-timers ou vitest fake timer)

#### 4.5 Determinismo
- Relógio controlado para janelas de atribuição (30d padrão, configurável)
- Relógio controlado para projeção de fluxo de caixa (30, 60, 90 dias)
- Relógio controlado para regras de alerta (períodos de disparo anti-duplicidade)
- Nenhuma dependência de rede real nos testes (todos mockados via MSW)

#### 4.5 Testes de Acessibilidade
- **axe-core** em todas as telas do frontend
- **Zero violações de severidade crítica ou grave**
- Violações de severity `minor` devem ser documentadas com justificativa
- Testes em múltiplos navegadores via Playwright

#### 4.6 Testes de Segurança Obrigatórios
Todo teste da suíte deve cobrir:

1. **Acesso sem autorização**: rotas acessíveis sem sessão válida ou com sessão expirada
2. **Acesso entre papéis**: editor tentando acessar rotas de owner, viewer tentando editar
3. **Open redirect**: tentativa de redirecionamento para domínio não permitido em `/r/:codigo`
4. **SSRF**: adapters tentando acessar URLs maliciosas passadas pelo usuário
5. **Injeção em consultas**: tentativa de injeção SQL/NoSQL através de parâmetros de requisição
6. **Injeção em importação**: CSV/XLSX com fórmulas maliciosas ou código injected
7. **Upload malicioso**: upload de arquivo com extensão duplo ou conteúdo executável
8. **Excesso de requisições**: envio de requisições rápidas consecutivas para testar rate limit
9. **XSS em campos exibidos**: inputs com scripts HTML sendo exibidos na tela sem sanitização

#### 4.7 Testes de Carga
- **Rota de redirecionamento de link**: meta de latência e erro abaixo de limites documentados
- **Listagem de vendas**: paginação em volume de 100 mil registros fictícios, verificação de performance

#### 4.8 Critério de Aceite da Estratégia
- `docs/TESTES.md` completo e alinhado com o inventário (Fase 0)
- Cada ID de funcionalidade tem pelo menos um teste automatizado e um diagrama associado
- Cobertura >= 80% em linhas/branches nos módulos especificados
- Score de mutação >= 70% nos módulos financeiros e de atribuição
- Zero testes instáveis aceitos
- Suite de segurança passando com todos os 9 cenários obrigatórios
- Acessibilidade: zero violações de severidade crítica ou grave

---

## 3. Configuração da Suíte de Testes

### 3.1 Vitest (Unitários + Integração)

```js
// vitest.config.mts
import { defineConfig } from 'vitest/config'
import js from '@eslint/js'
import Vue from '@vitejs/plugin-vue'
import viteTsConfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  test: {
    name: 'dashboard-unit',
    environment: 'node',
    fakeTimers: true, // controle de tempo para janelas de atribuição
    coverage: {
      threshold: {
        global: 80,
        branches: 80,
        functions: 80,
        lines: 80
      }
    }
  },
  resolver: {
    alias: {
      '@/*': ['src/*']
    }
  }
})
```

### 3.2 Playwright (E2E)

```js
// playwright.config.ts
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  retries: 0,
  grep: /regressao|critico|smoke/,
  use: {
    baseURL: 'http://localhost:3000',
    headless: true,
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
    // Axe-core accessibility checks
    testIdAttribute: 'data-testid'
  },
  projects: [
    {
      name: 'Chromium',
      use: { browser: 'chromium' }
    },
    {
      name: 'Firefox',
      use: { browser: 'firefox' }
    },
    {
      name: 'WebKit',
      use: { browser: 'webkit' }
    }
  ]
}
)
```

### 3.3 MSW (Mock Service Worker)

```js
// msw/src handlers.js
import { setupServer } from 'msw/node'
import { loginSuccess, apiError } from './fixtures'

export const handlers = setupServer(
  loginSuccess(),
  apiError('429', 'Rate limit exceeded'),
  // ... mais handlers para cada integração
}

export const server = setupServer(...handlers)
server.start() // antes dos testes
```

### 3.4 fast-check (Testes de Propriedade)

```js
// tests/property/financial-formulas.test.mts
import { check } from 'fast-check'
import { calcularEpc, calcularTaxaConversao, calcularTicketMedio, calcularRoi } from '../src/shared/financial-calculators'

check(
  'calcularEpc deve ser determinístico',
  (totalCliques, totalGanho) => {
    const epc1 = calcularEpc(totalCliques, totalGanho)
    const epc2 = calcularEpc(totalCliques, totalGanho)
    return epc1 === epc2 // deve ser sempre o mesmo resultado
  },
  {
    // Domínios de entrada
    totalCliques: ['natural'](0, 10000),
    totalGanho: ['natural'](0, 100000)
  }
)
```

### 3.5 Stryker (Mutation Testing)

```json
// package.json scripts
"mutate": "stryker",
"test": "vitest run"
```

---

## 4. Implementação Prática

### 4.1 Configuração Inicial

```bash
# Instalar dependências de teste
npm install -D vitest @vitest/coverage-v8 supertest msw @playwright/test fast-check @stryker-mutator/core @stryker-mutator/vitest-runner gitleaks

# adicionar scripts ao package.json
npm pkg set test="vitest run"
npm pkg set "test:coverage"="vitest run --coverage"
npm pkg set "test:e2e"="playwright test"
npm pkg set "test:mutate"="stryker run"
npm pkg set "test:accessibility"="playwright test --debug"
```

### 4.2 Factories e Fixtures

```js
// tests/factories/user.factory.ts
import { faker } from '@faker-js/faker'

export function makeUser(overrides = {}) {
  return {
    id: faker.string.uuid(),
    email: faker.internet.email(),
    name: faker.person.fullName(),
    overrides
  }
}

// tests/fixtures/google-oauth.json
{
  "id_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expires_in": 3600,
  "user_id": "google_user_123"
}
```

### 4.3 Helper de Autenticação de Teste

```js
// tests/helpers/auth.helper.ts
import { execa } from 'execa'

export async function loginAs(role = 'owner', overrides = {}) {
  // Implementa login via API ou simulação de cookie
  const baseOverrides = {
    role, // owner, editor, viewer
    ...overrides
  }
  
  // Lógica de login...
}
```

### 4.4 Banco Temporário

```js
// tests/setup/database.setup.ts
import { migrate } from 'better-sqlite3'

export async function setupTestDatabase() {
  const db = new (require('better-sqlite3'))(':memory:')
  // Aplicar migrações
  const schema = require('../db/migrations/20240101000001_initial_schema.sql')
  db.exec(schema)
  
  // Inserir dados de teste básicos
  // ...
  
  return db
}
```

---

## 5. Critério de Aceite da Fase 2

- `docs/TESTES.md` completo e alinhado com o inventário (Fase 0)
- Cada ID de funcionalidade tem pelo menos um teste automatizado e um diagrama associado (validado por script de comparação)
- A estratégia define coberturas, ferramentas e dados de teste claros
- Os testes de segurança obrigatórios são definidos e rastreáveis

---