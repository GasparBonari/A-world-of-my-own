# A World of My Own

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
| `npm run shot -- <path> [out.png] [--size 1280x720]` | Capture a PNG from the running development server. |
| `npm run build` | Build and export the static site to `out/`, then check the byte budgets. |
| `npm run budgets` | Check the world scripts, content page JS and asset sizes in `out/` against the budgets. |
| `npm run preview` | Serve `out/` on your network, for testing the production build on a phone (`/?stats` shows frame stats). |
| `npm run check` | Run lint, type checking, tests, and the static build. |

### Screenshots

Install Chromium with `npx playwright install chromium` after `npm ci`. With
`npm run dev` running, run `npm run shot -- /` in a second terminal. The tool
captures a 1280×720 viewport by default and saves `/` to
`art/build/shots/index.png`. Use `--size WIDTHxHEIGHT` to change the viewport.
Other routes use their path for the filename in `art/build/shots/`. Pass an
explicit output path to keep separate captures of the same route.

After the page loads, the tool waits up to 15 seconds for
`window.__mwReady === true`, then captures the current view if the flag did
not appear. Quote paths that include query parameters with shell characters.

See [AGENTS.md](AGENTS.md) for repository rules and [the roadmap](docs/ROADMAP.md)
for the build order.
