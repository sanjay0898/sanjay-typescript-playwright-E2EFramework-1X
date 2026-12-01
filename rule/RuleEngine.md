# Project Validation Rule

Any newly added .ts file is mandatory to pass validation before it can be accepted.

Every time a new TypeScript file is added or modified, the following checks must run before the change is considered complete:

1. Type check
   - Command: npm run typecheck

2. Lint check
   - Command: npm run lint

3. Formatting verification
   - Command: npm run formatcheck

## Required workflow

- Whenever a new .ts file is created, run the required checks immediately.
- Before committing or merging, use:
  - npm run validate
- Do not accept a new .ts file that fails either type-checking or lint.

## Why this rule exists

This ensures every newly added TypeScript file is compatible with the project setup and passes the required quality checks before being merged or committed.
