# my_world

Gaspar's personal portfolio is presented as an explorable 3D island rendered
in pixel art. The portfolio will also be available as a static website.

## Requirements

- Node.js 20.9 or newer. If you use nvm, run `nvm install` and `nvm use` to
  use the project's Node 22 version.
- npm and an internet connection to install dependencies and fetch the fonts
  during builds.

## Local development

```sh
npm ci
npm run dev
```

Open [localhost:3010](http://localhost:3010). Copy `.env.example` to
`.env.local` if you need to change the site URL.

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server on port 3010. |
| `npm run lint` | Run ESLint. |
| `npm run typecheck` | Generate Next.js types and check TypeScript. |
| `npm test` | Run Vitest. |
| `npm run palette` | Generate the palette atlas and cell index in `public/assets/gen/`. |
| `npm run assets -- <name>` | Refresh the atlas and build and validate one model, for example `bench`. |
| `npm run gen` | Refresh the atlas and build and validate every model before development and builds. |
| `npm run build` | Build and export the static site to `out/`. |
| `npm run check` | Run lint, type checking, tests, and the static build. |

See [AGENTS.md](AGENTS.md) for repository rules and [the roadmap](docs/ROADMAP.md)
for the build order.
