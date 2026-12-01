# Sanjay TypeScript Playwright E2E Framework

An end-to-end test framework built on **Playwright + TypeScript**, with page objects, custom fixtures,
API helpers, schema validation, AI-assisted test analysis, and enforced quality gates on every commit.

---

## Contents

- [Prerequisites](#prerequisites)
- [Setup](#setup)
- [Configuration](#configuration)
- [Project structure](#project-structure)
- [Running tests](#running-tests)
- [Writing a test](#writing-a-test)
- [Page object pattern](#page-object-pattern)
- [Utilities](#utilities)
- [AI analysis layer](#ai-analysis-layer)
- [Reporting](#reporting)
- [Quality gates](#quality-gates)
- [Continuous integration](#continuous-integration)
- [Important notes and gotchas](#important-notes-and-gotchas)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites

| Requirement | Version | Notes |
|---|---|---|
| Node.js | LTS or newer | CI uses `lts/*` |
| npm | Bundled with Node | Uses `package-lock.json` — use `npm ci` for reproducible installs |
| Google Chrome | Installed locally | `playwright.config.ts` sets `channel: 'chrome'`, so tests drive your **installed Chrome**, not the bundled Chromium |

## Setup

```bash
# 1. Install dependencies
npm install          # or: npm ci  (clean, lockfile-exact)

# 2. Install Playwright browsers
npx playwright install --with-deps

# 3. Create your environment file
cp .env.example .env
# then edit .env and add your API key(s)
```

The `prepare` script runs `husky install` automatically, which wires up the pre-commit hooks.

## Configuration

### Environments

`playwright.config.ts` loads `.env.<ENVIRONMENT>`, defaulting to `staging`:

```bash
ENVIRONMENT=staging npm test     # loads .env.staging
ENVIRONMENT=preprod npm test     # loads .env.preprod
ENVIRONMENT=dev     npm test     # loads .env.dev
```

`BASE_URL` overrides the `baseURL` used by page objects. It defaults to `https://example.com`
when unset.

### Environment variables

`.env.example` documents every supported variable. Never commit a real `.env` — it is gitignored.

**AI layer**

| Variable | Purpose |
|---|---|
| `AI_PROVIDER` | One of `deepseek`, `openai`, `groq`, `openrouter`, `anthropic`. Defaults to `deepseek`. |
| `AI_API_KEY` | Generic key. Takes precedence over the per-provider keys below. |
| `DEEPSEEK_API_KEY` / `OPENAI_API_KEY` / `GROQ_API_KEY` / `OPENROUTER_API_KEY` / `ANTHROPIC_API_KEY` | Per-provider keys. Set the one matching `AI_PROVIDER`. |
| `AI_MODEL` | Overrides the provider's default model. **Required for `openrouter`**, which has no default. |
| `AI_BASE_URL` | Overrides the provider's default endpoint. |
| `AI_TIMEOUT_MS` | Per-request timeout. Default `30000`. |
| `AI_MAX_TOKENS` | Caps output tokens per call. Default `1024`. |

**Provider defaults** (`src/ai/config/providers.ts`)

| Provider | Wire | Default model |
|---|---|---|
| `deepseek` | OpenAI | `deepseek-chat` |
| `openai` | OpenAI | `gpt-4o-mini` |
| `groq` | OpenAI | `llama-3.3-70b-versatile` |
| `openrouter` | OpenAI | *(none — set `AI_MODEL`)* |
| `anthropic` | Anthropic Messages | `claude-3-5-haiku-latest` |

The AI layer is **optional**. Page-object and UI tests run without any key configured; only the
AI agents require one.

### Path aliases

`tsconfig.json` defines aliases so imports stay short:

```ts
import { LoginPage } from '@src/pages/loginPage';
import { ApiHelper } from '@utils/ApiHelper';

// @src/*  @pages/*  @tests/*  @fixtures/*  @utils/*  @api/*  @config/*  @testdata/*
```

## Project structure

```
.
├── playwright.config.ts          Playwright config (testDir, reporters, baseURL)
├── tsconfig.json                 TypeScript + path aliases
├── .env.example                  Template for every supported variable
├── .github/workflows/
│   └── playwright.yml            CI: install → test → upload report
├── .husky/pre-commit             Runs lint-staged, typecheck and lint
├── rule/RuleEngine.md            Project validation policy
├── specs/README.md               Spec conventions
├── docs/ai-factory.prompt.md     AI agent design notes
└── src/
    ├── config/env.ts             requireEnv / envOr / assertEnv helpers
    ├── fixtures/pages.ts         Custom `test` with page-object fixtures
    ├── pages/                    Page objects (BasePage + subclasses)
    ├── tests/                    Spec files
    ├── testdata/                 JSON fixtures + JSON Schemas
    ├── utils/                    Shared helpers (see Utilities)
    └── ai/                       LLM client, providers, agents, schemas
```

## Running tests

| Command | What it does |
|---|---|
| `npm test` | Run tests headless |
| `npm run test:headed` | Run with a visible browser window |
| `npm run test:report` | Open the last HTML report |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint over `src` |
| `npm run formatcheck` | Prettier check |
| `npm run lint:staged` | Lint only staged files |
| `npm run validate` | `typecheck` **then** `lint` |

Pass Playwright's own flags through to narrow a run:

```bash
npx playwright test --grep "login"
npx playwright test src/tests/EndToEnd.spec.ts
npx playwright test --debug
npx playwright test --ui
```

## Writing a test

Import `test` from the **fixtures**, not from `@playwright/test`. Doing so injects ready-built
page objects and keeps setup out of your spec.

```ts
import { test, expect } from '../fixtures/pages';

test.describe('Login', () => {
  test('valid user can log in', async ({ loginPage }) => {
    await loginPage.navigateTo('/login');
    await loginPage.login('user@example.com', 'secret');
    await expect(loginPage.successBanner).toBeVisible();
  });
});
```

**Always `await` async page-object calls.** A method that isn't awaited returns immediately, so
Playwright tears the test down mid-action and you get a confusing
`locator.click: Test ended` — which looks like a timeout but is really a missing `await`.

### Available fixtures

`src/fixtures/pages.ts` provides: `loginPage`, `checkoutPage`, `createOrderPage`,
`registrationPage`, `conformOrderPage`, `successPage`, `ttaCartLoginPage`.

> The fixture is spelled `conformOrderPage` (not `confirmOrderPage`) — use it exactly as written.
> The class itself is `ConfirmOrderPage`. Worth renaming for consistency if you touch it.

## Page object pattern

Every page object extends `BasePage`, which supplies three protected members:

| Member | Purpose |
|---|---|
| `page` | The Playwright `Page` handle |
| `el` | `UtilElementLocator` wrapper for all actions |
| `log` | A Winston logger scoped to the subclass name |

Locators are declared as `private readonly` fields and initialised **in the constructor**, so
construction fails fast if a selector is malformed:

```ts
export class LoginPage extends BasePage {
  private readonly username = this.page.getByPlaceholder('E-Mail');

  constructor(page: Page) {
    super(page, 'LoginPage');
  }

  async login(email: string, password: string): Promise<void> {
    await this.el.fill(this.username, email);
  }
}
```

`BasePage` deliberately pre-builds no locators — each subclass owns its own.

## Utilities

| Utility | Purpose |
|---|---|
| `UtilElementLocator` | Actions and getters accepting either a CSS string or a `Locator` (`Flex` type). Default action timeout `15_000` ms. |
| `ApiHelper` | Typed `GET/POST/PUT/PATCH/DELETE` against a `Page` or `APIRequestContext`, with retry support. |
| `SchemaValidator` | JSON Schema validation via `ajv` + `ajv-formats`. |
| `DataGenerator` | Faker-based user/checkout data generation. |
| `logger` | Winston logger with `createLogger(scope)`. |
| `selfHeal` | Candidate-based locator recovery (`HealRequest` / `HealReport`). |
| `visualStep` | Step-level visual capture. |
| `CustomReporter` | Additional reporter wired into `playwright.config.ts`. |

## AI analysis layer

`src/ai/` wraps an LLM client with a typed agent factory:

| Module | Purpose |
|---|---|
| `client/LLMClient.ts` | Provider-agnostic chat client with typed errors (`config`, `auth`, `rate-limit`, `http`, `timeout`, `network`). |
| `config/providers.ts` | Provider registry, `resolveProvider()`, `resolveLimits()`, `hasApiKey()`. |
| `factory/agentFactory.ts` | `createAgent<TOut, TIn>()` — schema-validated, typed agents. |
| `agents/rcaAgent.ts` | Root-cause analysis of a failure. |
| `agents/flakyAnalyzer.ts` | Flakiness summary across runs. |
| `agents/releaseReadiness.ts` | Release-readiness assessment. |
| `agents/testDataGenerator.ts` | Generates `BookingPayload` objects. |
| `schemas.ts` | JSON Schemas the agents validate against. |

Agents are guarded by `hasApiKey()`; without a configured key they are unavailable, not failing.

## Reporting

Four reporters run together, configured in `playwright.config.ts`:

1. **`list`** — live console output
2. **`html`** — self-contained HTML report (`npm run test:report`)
3. **`allure-playwright`** — Allure results
4. **`CustomReporter`** — project-specific output

Traces, videos and screenshots are captured **on failure only** (`retain-on-failure` /
`only-on-failure`), then written to `test-results/` and `playwright-report/`. Both are gitignored.

## Quality gates

A Husky `pre-commit` hook runs on every commit:

```
lint-staged  →  eslint --max-warnings=0 --fix  +  prettier --write
typecheck    →  tsc --noEmit
lint         →  eslint src --ext .ts
```

`RuleEngine.md` states the policy: a new or modified `.ts` file must pass typecheck, lint and
format checks before it is accepted. The hook enforces it automatically — a failing commit means
the gate caught something, not that the tooling is broken.

```bash
npm run validate     # typecheck + lint, run this before pushing
```

## Continuous integration

`.github/workflows/playwright.yml` runs on every push and pull request to `main` or `master`:

1. `actions/checkout` → `actions/setup-node` (LTS)
2. `npm ci`
3. `npx playwright install --with-deps`
4. `npx playwright test`
5. Uploads `playwright-report/` as an artifact, retained 30 days

Add any AI keys as repository secrets if CI should exercise the AI agents.

## Important notes and gotchas

- **Only `EndToEnd.spec.ts` runs by default.** `playwright.config.ts` sets
  `testMatch: ['**/EndToEnd.spec.ts']`. The other specs — `login`, `logindetails`, `register`,
  `TTALogin`, `seed`, `tt` — exist but are **not executed** unless you point Playwright at them
  explicitly (`npx playwright test src/tests/login.spec.ts`) or widen `testMatch`.
- **`npm run validate` does not include the format check.** It runs `typecheck` and `lint` only,
  even though the rule engine asks for formatting too. Run `npm run formatcheck` separately, or
  extend the script if you want full parity.
- **Tests use installed Chrome**, not Playwright's bundled Chromium (`channel: 'chrome'`). If
  Chrome is missing or outdated, tests fail at launch even when `npx playwright install` succeeded.
- **Environment files are gitignored.** `.env`, `*.env` (except `.env.example`), `*.tmp.ts`,
  `debug-*` and all report/artifact directories are excluded. Never commit a key.
- `rule/README.md` referenced by older docs does not exist; the policy lives in
  `rule/RuleEngine.md`.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `locator.click: Test ended` | A missing `await` on an async page-object call. Not a timeout. |
| `Executable doesn't exist at ...chromium-...` | `channel: 'chrome'` needs system Chrome. Install Chrome, or drop `channel` to use bundled Chromium. |
| `Missing required env var X` | Copy `.env.example` to `.env` and fill it in. |
| AI agent unavailable | No API key for your `AI_PROVIDER`. Check `hasApiKey()` / set the matching key. |
| Commit rejected by pre-commit | Run `npm run validate`, then `npm run formatcheck`; fix what they report. |
| ESLint "not included in tsconfig" | The file is outside `include` in `tsconfig.json`. Move it under `src/` or extend `include`. |
| Tests run 0 specs | `testMatch` only covers `EndToEnd.spec.ts` — see the gotchas above. |

---

## Repository

<https://github.com/sanjay0898/sanjay-typescript-playwright-E2EFramework-1X>

Branches: `master` holds the framework. `main` is the older README-only branch.
