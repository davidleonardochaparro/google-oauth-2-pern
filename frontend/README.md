# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Shared UI components

The authenticated profile page uses the canvas scene in `src/components/ui/firework-burst.tsx`. Import shared UI components through `@/components/ui`. The `@` alias points to `src`, and the `ui` folder gives shadcn and application code a consistent home for reusable components. Route components live in `src/components/Auth` and `src/components/Home`.

Global styles start in `src/index.css`, which loads Tailwind CSS through the Vite plugin. TypeScript, Tailwind, and Motion are installed by running `npm ci` in `frontend`.

To initialize the shadcn registry CLI for additional components, run `npx shadcn@latest init` in `frontend`. Use `src/index.css` for the stylesheet and `@/components/ui` for the UI alias. [shadcn's Vite setup guide](https://ui.shadcn.com/docs/installation/vite#existing-project)
