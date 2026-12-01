# TypeScript Validation Rule

This repository follows the rule documented in ../rule/RuleEngine.md.

Apply these rules to all TypeScript files in this repository, especially files under src and Playwright test files.

## Required checks

Any newly added .ts file is mandatory to pass validation before it can be accepted.

Before a new or updated TypeScript file is considered complete, run:

1. Type check
   - npm run typecheck

2. Lint check
   - npm run lint

3. Formatting check
   - npm run formatcheck

## Required workflow

- Every time a new .ts file is created or modified, run the validation checks.
- For the combined project rule, use:
  - npm run validate
- Do not commit or merge any new .ts file that fails type-checking or lint.

## Standard for TS files

- New .ts files must be validated immediately after creation.
- Do not leave the project in a lint- or type-check-failing state.
- If warnings appear, fix them before finalizing the change.
- Maintain the project folder structure under src and ensure import paths remain valid.

## Scope

This instruction applies to all .ts files, including:
- src/**/*.ts
- playwright.config.ts
- any Playwright page, fixture, or test files
