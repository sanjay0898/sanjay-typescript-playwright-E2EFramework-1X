# Playwright Practice

This project is a Playwright automation setup with TypeScript, linting, formatting, and validation rules for newly added TypeScript files.

## Project structure

- src/ - main source and test files
- playwright.config.ts - Playwright configuration
- .github/instructions.md - GitHub-level TypeScript validation instructions
- .commandcode/commandcode.instructions.md - CommandCode-specific validation rule
- rule/README.md - project validation policy

## Install

```bash
npm install
```

## Run tests

```bash
npm test
```

## Run headed tests

```bash
npm run test:headed
```

## Type check

```bash
npm run typecheck
```

## Lint check

```bash
npm run lint
```

## Format check

```bash
npm run formatcheck
```

## Combined validation

```bash
npm run validate
```

## Mandatory rule for new TypeScript files

Any newly created or updated .ts file must pass the following checks before it is accepted:

1. Type check
2. Lint check
3. Format check

Use:

```bash
npm run validate
```

This must be completed before committing, merging, or finalizing a TypeScript change.

## Notes

- The project uses Playwright + TypeScript.
- The validation rule is enforced through the project scripts and instruction files.
- TypeScript path aliases are configured for src subfolders and can be used for cleaner imports.
