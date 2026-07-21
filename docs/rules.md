# Rules

1. Never read the `.env` file. Only the `.env.example` file may be read.
2. Follow the existing structure and do not modify code without explicit instructions.
3. Always prioritize best practices, consistency, readability, security, and maintainability.

## API Architecture and State Management

1. Because the project uses Pinia, place API-related logic and state management in the appropriate Pinia store.
2. All API callers must be placed in the `api` folder. Components, pages, and composables must not call endpoints directly.
3. All base URLs, endpoints, and permitted external URLs must be defined as constants and added to a whitelist. Avoid hardcoded URLs scattered throughout the source code.
4. Separate responsibilities clearly:
   - The `api` folder handles API requests and responses.
   - Pinia handles state, loading, errors, caching, and orchestration logic.
   - Components handle presentation and user interaction only.
5. Use clear data types for requests, responses, state, and errors. Avoid `any` unless it is strictly necessary and accompanied by a justification.
6. Standardize API error handling and display safe, easy-to-understand messages without exposing internal details.

## UI Components and Styling

1. Aim for every component to be reusable, have a single clear responsibility, and avoid unnecessary dependencies on a specific page.
2. Break large or complex components into smaller components based on responsibility, behavior, and reusable UI sections.
3. Do not split components excessively. Keep simple logic and markup in a single component when separating them would not improve readability, testability, or reuse.
4. Use props, events, slots, and composables with clear contracts. Avoid direct coupling between components and excessive prop drilling.
5. Use Tailwind CSS as the primary styling approach. Review and follow the project's configuration, version, design tokens, breakpoints, and utility patterns before creating new styles.
6. Use shadcn-vue components as the UI foundation when the required components are available. Customize them through the provided APIs, variants, and design tokens without arbitrarily duplicating or modifying the source of base components.
7. Avoid arbitrary values, inline styles, duplicate CSS, and repeated classes when they can be replaced with design tokens, standard utilities, variants, or reusable components.
8. Ensure components are responsive, accessible, keyboard-friendly, and have clear visual states for loading, disabled, error, empty, hover, and focus.
9. Maintain consistency in colors, spacing, typography, border radius, icons, and interaction patterns throughout the application.
10. Use Lucide Vue for all UI icons. Choose icons based on the most appropriate meaning, use consistent sizes and stroke widths, and do not mix in other icon libraries without a clear need and explicit instructions.

## Concurrency and Data Consistency

1. Avoid race conditions in every asynchronous process.
2. Cancel or ignore stale requests when a new request supersedes them.
3. Prevent duplicate submissions and requests by using loading guards, request deduplication, debounce, throttle, or idempotency keys as appropriate.
4. Ensure older responses do not overwrite newer state. Use request IDs, timestamps, abort controllers, or another appropriate mechanism.
5. Always clean up loading states and asynchronous resources using `finally` or the appropriate lifecycle cleanup.

## Security

1. Do not store credentials, tokens, API keys, passwords, secrets, or sensitive data in source code, repositories, logs, URLs, or client storage without a clear security risk assessment.
2. Never commit credentials or secrets. Use appropriate environment variables and secret managers; document only the variable names in `.env.example`, without secret values.
3. Do not print tokens, credentials, sensitive payloads, or sensitive responses to the console or logs.
4. Validate and sanitize all user input and external data before use.
5. Apply the principle of least privilege and send only the data that is strictly required.
6. Do not expose internal error messages, stack traces, configuration, or infrastructure details to users.

## Change Quality

1. Do not change existing public APIs, data structures, dependencies, or behavior without explicit instructions or a clear need.
2. Keep changes as small and focused as possible. Avoid refactoring that is unrelated to the task.
3. Do not add new dependencies when the requirement can be met with existing utilities or dependencies.
4. Follow the naming patterns, folder structure, formatting, linting, typing, and testing practices already used by the project.
5. Add or update tests for important logic changes, especially those involving APIs, Pinia stores, error handling, and asynchronous processes.
6. Ensure all relevant linting, type checks, and tests pass before declaring a change complete.
7. Maintain backward compatibility unless a breaking change is explicitly requested.
