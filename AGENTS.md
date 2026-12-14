# AGENTS.md

IMPORTANT: This project uses GitHub Issues for all issue tracking. Use `gh issue list/view/create/edit` (and PRs via `gh pr ...`) instead of any repo-local issue tracker.

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Common commands

Package manager is pnpm (see `package.json#packageManager`).

### Install

- `pnpm install`

### Run locally

- `pnpm setup:content` (clones `teenylilcontent` repo for local dev; keeps `.git` so you can push changes)
- `pnpm dev` (Vite dev server)
- `pnpm build`
- `pnpm preview` (serves the built site)

To set up content pointing to a specific branch:

```bash
CONTENT_REF=feature/my-branch pnpm setup:content --force
```

### Typecheck

- `pnpm check`
- `pnpm check:watch`

### Lint / format

- `pnpm lint` (Prettier check + ESLint)
- `pnpm format` (Prettier write)

### Tests

- `pnpm test` (Vitest)
- `pnpm test:e2e` (Playwright end-to-end tests)

Run a single unit test:

- `pnpm vitest src/index.test.ts`
- `pnpm vitest -t "<test name substring>"`

### Content fetch (Vercel/build)

- `pnpm vercel-build`
  - Runs `scripts/fetch-content.sh` then `vite build`.

`scripts/fetch-content.sh` behavior:

- If `GITHUB_TOKEN` is set, it clones a private content repo into `content/` and then removes `content/.git`.
- If `GITHUB_TOKEN` is not set, it expects `content/` to already exist (typical local dev).
- `CONTENT_REF` env var controls which branch/tag to fetch (default: `main`).

### Coordinated content + site changes

When making changes that span both `alicealexandra.com` and `teenylilcontent`:

1. Create matching branch names in both repos (e.g., `feature/my-change`)
2. Vercel preview deployments automatically fetch the matching content branch
3. If the content branch doesn't exist, the build falls back to `main` with a warning

## Architecture (big picture)

This is a SvelteKit app (Svelte 5) built with Vite.

### Motion and animation

Start with `src/lib/styles/motion.ts`. Its native animation recipes drive the homepage waves and illustrated social links. Use `element.animate(...illustrationEntrance(index))` for a group of drawings. Use `springLift` for hover and keyboard focus. Reserve the wave recipes for surfaces that expand into a page. The sampled spring lives in `src/lib/styles/spring.ts`. Use `src/lib/styles/tokens/motion.css` for quieter controls and fades.

- Give the action a moment of anticipation. Let neighboring objects stretch and recoil in sequence. A shared easing curve alone won't recreate that rhythm.
- Keep the resting layout visible without scripts. Check `prefersReducedMotion` before starting Web Animations, since CSS duration overrides only affect CSS motion. Keep prose readable throughout.
- For changes to the rhythm, compare rendered frames against the current site at the same viewport. Check the dip, release, successive peaks and settled state in both directions. Run `pnpm exec playwright test tests/e2e/home-layout.spec.ts tests/e2e/about.spec.ts` for the timing and accessibility checks.

### Routing and page composition

- `src/routes/` contains the actual routes.
  - `src/routes/(landing-pages)/` groups the main “site pages” (about, studio, blog, etc.).
  - Many content-heavy pages are **prerendered** at build time via `export const prerender = true` in `+page.server.ts`.
- Page-level layout glue lives in `src/routes/+layout.svelte` and route-group layouts like `src/routes/(landing-pages)/+layout.svelte`.
- Most “page body” components are in `src/lib/subpages/` and then composed by the route components.

### CSS ownership

SvelteKit can load a page's styles before a click and keep them after navigation. A page must look the same on a fresh load and after visiting another section.

- Start in the owning Svelte component's scoped `<style>`. Reuse the shared controls in `src/lib/components/ui/` and the role tokens in `src/lib/styles/tokens/`.
- Put defaults shared by one section in its `+layout.svelte`. Keep a local element in every selector. For example, `main :global(.row)` reaches child routes inside that layout. Use `:where()` for defaults that children should be able to override.
- Use `src/app.css` as the single entry for site-wide CSS. It loads tokens, accessibility, site navigation and rendered prose. The root layout also loads self-hosted fonts. Set route themes and surfaces in `src/lib/theme/route-theme.ts`.
- Add `data-prose` only to a rendered Markdown container that needs article typography. Page copy, captions and cards own their typography locally.
- Run `/opt/homebrew/bin/pnpm lint` for `design/scoped-styles`. For shared changes, check a direct visit, link preload, navigation and Back in the same tab. Compare the source page before and after, including under reduced motion.

### Content sources: local markdown and JSON (build-time)

All content is sourced from the private `teenylilcontent` repo (cloned to `content/` at build time):

- The `content/` directory is expected to exist at build time.
- Loaders live in `src/lib/content/`:
  - `src/lib/content/blog.ts` reads `content/blog/posts.json` and `content/blog/<slug>.md`.
  - `src/lib/content/poems.ts` reads `content/poems/sections.json` and `content/poems/*.md`.
  - `src/lib/content/postcards.ts` reads `content/postcards/metadata.json` and `content/postcards/<slug>.md`.
  - `src/lib/content/studio.ts` reads `content/studio/cards.json` and `content/studio/illustrations.json`.
  - `src/lib/content/career.ts` reads `content/career/publications.json`.
- These loaders parse frontmatter/JSON and return typed objects.
- All content-heavy pages are **prerendered** at build time.

### Notion types (historical)

The `src/lib/notion/` directory contains:

- `types/` - Type definitions like `RichTextItemResponse` still used for rich text rendering
- `components/text-macro.svelte` - Renders Notion-style rich text arrays (used by poems, studio cards, illustrations)
- `utils/blog-helpers.ts` - Helper functions for blog post rendering

The Notion API client and database operations have been removed after migrating all content to local files.

### mdsvex / markdown rendering

- mdsvex is enabled in the `sveltekit()` plugin options in `vite.config.ts` (SvelteKit 3 has no `svelte.config.js`), using `mdsvex.config.js` extensions.
- Content loaders currently parse frontmatter themselves (regex + simple `key: value` parsing) rather than relying on mdsvex frontmatter parsing.

### “Arcade” mini-apps

- Interactive/physics-style pages live under `src/routes/(landing-pages)/studio/arcade/...`.
- Supporting logic (input, shapes, physics params) is under `src/lib/arcade/`.

## Environment variables

See `.env.example` for local setup. Server code reads runtime variables from `$app/env/private`; each one is declared in `src/env.ts`, so add a new one there first.

Commonly referenced variables:

- `GITHUB_TOKEN` (used by `scripts/fetch-content.sh` to clone the private content repo at build time)
- `CONTENT_REF` (branch/tag of `teenylilcontent` to fetch; default: `main`)

If you're working in the `content/` subtree (fetched/embedded content), also see `content/WARP.md` for its domain-specific conventions.
