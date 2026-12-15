## 14 Dec 2026

### A letter from every corner

News now opens with the newest stories, poems and work from around the site in one list. Choose Studio to follow a single collection.

[Read the latest](/news)

**Features**

- Open News on a chronological feed and keep the section filters in the address bar. (#184)

## 11 Dec 2026

### A kingfisher, a rabbit and a handful of flowers

A kingfisher flies across the blog. A rabbit peeks out of the Career page. About opens with a hand offering flowers.

[Meet the cast](/)

**Enhancements**

- Reworked the homepage waves and illustrated the openings of About, Blog and Career. (#178, #179, #181, #182)

## 10 Mar 2026

### Following the current

The fifth Arcade experiment sends particles through a flow field. Give it a few seconds to draw.

[Watch the trails](/studio/arcade/flow)

**Features**

- Added the flow field experiment to the Arcade. (#142)

## 28 Feb 2026

### A lighter load for the pictures

The pictures on the Studio cards now come in several sizes. A phone can download a smaller copy.

[Browse the cards](/studio)

**Enhancements**

- Migrated site images to Cloudflare R2 and integrated Vercel Image Optimization with R2 fallback. (#131)

## 25 Feb 2026

### Turn the page sideways

Tall Tales has a room of its own. Move sideways through a story and watch the scenery change with each section.

[Read a tall tale](/studio/tall-tales)

**Features**

- Implemented Tall Tales landing page and horizontal scrolling reader, with customizable themes and hero headers per section. (#126, #127, #129, #130)
- Added general subagent and `code-task-orchestrator` skill for multi-step tasks. (#127)
- Added Exa MCP server configuration for web search capabilities. (#128)

**Enhancements**

- Added frontmatter, sections, and alignment fixes to Goat Hunters and Factory stories. (#126)

## 23 Feb 2026

### After dark

The colors on the homepage deepen at night. Each section takes a little of its own color into the menu.

**Enhancements**

- Refined dark mode theme colors for better visual cohesion and increased separation across sections. (#120)
- Synced homepage dark mode palette and derived dark chrome colors from theme background. (#121)

**Patches**

- Restored landing page chrome intro spin animation on arrival. (#124)

## 19 Feb 2026

### How long have you got?

The reading time at the top of each post now comes from the number of words in it.

[Find a short read](/blog)

**Enhancements**

- Blog post read time is now automatically computed from word count at build time instead of hardcoded. (#119)

## 18 Feb 2026

### A steadier menu

Moving the pointer between the home button and the menu used to make the whole thing flicker. It stays put now.

**Patches**

- Fixed site chrome hover flicker, refined translucent hover area, and improved button layout alignment. (#116)
- Updated blog subtitle margins to align with design tokens. (#117)

## 13 Feb 2026

### The bird is back in proportion

The bird on the blog had a habit of stretching to fill the screen. It gets to keep its shape now.

**Patches**

- Fixed blog bird background image stretching and distortion. (#115)

## 08 Feb 2026

### A menu for small screens

Tap the home button on a phone to see all five sections. Keyboard users get a clearer view of which link has focus.

**Enhancements**

- Applied design tokens to shared layout chrome and added a mobile full-screen menu flyout from the home button. (#111)
- Implemented accessibility foundations for focus states and reduced motion preferences. (#113)

## 05 Feb 2026

### Family resemblance

The buttons on Career, Studio and News now share a shape, even when they wear different colors.

**Enhancements**

- Added reusable UI primitives for button/link, surface/card, and pill components, and centralized their token-driven defaults in `src/lib/styles/components.css`. (#80)
- Adopted the new primitives on Career hero CTA, Studio card actions, and News entries/pills to improve cross-page consistency while preserving existing page personality. (#80)

## 04 Feb 2026

### Packing up the pictures

Before moving the site’s images, I made a tool to match each old address to its new one.

**Enhancements**

- Added ImageKit → R2 migration tooling with mapping + manual rewrite script. (#70)

## 03 Feb 2026

### A palette for each room

About, Studio, Career, Blog and News each have their own set of colors. The homepage brings them together.

[See the colors together](/)

**Enhancements**

- Added a site-wide design token system with theme mappings for home/about/studio/career/blog/news pages. (#76)

## 31 Jan 2026

### A map of the files

The guide to the site’s code now explains where the writing lives and how it becomes a set of pages.

**Docs**

- Updated `README.md` to reflect the current static content architecture and repo philosophy. (#71)

## 28 Jan 2026

### Room to read

On very wide monitors, the margins were squeezing the words right off the blog. The text has its space back.

**Patches**

- Fixed blog post layout collapsing at ultrawide breakpoints by removing large `vw`-based horizontal padding. (#87)

## 27 Jan 2026

### Writing for Builder

The Career archive now collects my posts for Builder.io.

[Browse the writing archive](/career/writing)

**Features**

- Added `/career/builder` page with Builder.io blog post snapshots and freshness disclosure. (#65)
- Added Builder.io scraper tool to generate `content/career/builder.json` snapshots. (#65)

## 28 Dec 2025

### Titles on the postcards

Each story opens with its title right on the picture. A little glow keeps the letters legible.

[Pick a postcard](/studio/postcards)

**Enhancements**

- Postcard titles now overlay the hero image with a gradient background and text glow effect. (#58)

**Refactors**

- Simplified Studio cards/illustrations text fields from Notion-style `rich_text` wrappers to plain strings. (#60)
- Removed ~2,600 lines of dead code: archived migration scripts, old commissions page backup, stale backup file. (#61)
- Deleted orphaned studio routes (`/studio/betson`, `/studio/tmi`, `/studio/jukebox`) - these now link externally.
- Removed unused carousel components (`coming-soon.svelte`, `studio.svelte`, `carousel-li.svelte`).
- Moved page-specific components to their route folders (`about.svelte`, `blog.svelte`, `career.svelte`).
- Moved shared `landing-page.svelte` to `src/lib/components/`.

**Patches**

- Fixed postcards H2 font inheritance in prose content. (#59)

## 27 Dec 2025

### From a file to a page

The project guide now follows a piece of writing from its source file all the way to the live site.

**Docs**

- Updated `README.md` to reflect current architecture, content sources, and build/deploy workflow. (alicealexandra.com-1h0)

## 26 Dec 2025 (3)

### Another excuse for a drop cap

The first paragraph after a section break gets a big opening letter of its own. The blog also has a dark mode.

**Enhancements**

- Extended drop-cap effect to paragraphs following `<hr>` elements in prose content. (#55)

**Refactors**

- Removed unused Playwright integration testing infrastructure. (#56)

## 26 Dec 2025 (2)

**Features**

- Migrated Studio Cards, Illustrations, and Publications from Notion to local JSON content. (#54)

**Refactors**

- Created content loaders (`src/lib/content/studio.ts`, `src/lib/content/career.ts`) for build-time static content.
- Removed Notion API modules: `client.ts`, `database.ts`, `blocks.ts`, `pages.ts`, `NotionPageParser.svelte`, `NotionImage.svelte`.
- Studio and Career routes now use prerendering instead of ISR.

**Patches**

- Fixed `.gitignore` pattern `content/` → `/content/` to allow `src/lib/content/` files to be tracked.

## 26 Dec 2025

**Refactors**

- Created shared prose styling system (`prose-variables.css`, `prose.css`) consolidating duplicate blog/postcard styles. (#53)
- Blog posts now support dark mode through shared prose variables.
- Postcards temporarily override dark mode colors (awaiting future dark mode design).
- Removed unused Notion transformation functions from blog loader.

## 24 Dec 2025

### A little color in the code

Code samples on the blog now use different colors for different parts of a program, in light and dark mode.

**Features**

- Added `pnpm setup:content` script for local development content management. (#49)

**Enhancements**

- Implemented highlight.js with GitHub light/dark themes for TypeScript syntax highlighting in blog posts. (#51)
- Enabled strict TypeScript configuration with proper type narrowing and Svelte 5 runes. (#50)
- Added blog slug redirect: `/blog/thinking-in-quantum` → `/blog/the-shady-side-of-the-hill`. (#52)

**Refactors**

- Upgraded vitest from v3.2.4 to v4.0.16. (#48)
- Removed unused files: orphaned builder-test page, unused CMS content, notion-list-items component, and 3800+ lines of unused Notion API functions. (#45)
- Resolved Svelte 5 CSS deprecation warnings (line-clamp) and event handler warnings. (#46)

**Patches**

- Fixed Vercel build warnings for tsconfig and Node version (added `svelte-kit sync`, `.nvmrc`). (#52)
- Removed content submodule in favor of gitignored content directory with setup script.

## 23 Dec 2025 (3)

### Send someone a poem

Every poem in Hymns for Calliope has its own address. On a phone, you can scroll across a long line and keep the line break where I put it.

[Find a poem](/studio/hfc)

**Enhancements**

- Improved poem centering on HFC pages using `width: fit-content` with flexbox layout.
- Added horizontal scrolling for lineated poems on mobile to preserve intentional line breaks.
- Prose poems (not lineated) now have `max-width: 60ch` for comfortable reading width.
- Individual poem pages (`/studio/hfc/[slug]`) now display with section background images and darkening overlay, matching the main HFC page aesthetic.

## 23 Dec 2025 (2)

**Features**

- Added linkable individual poem routes to HFC (`/studio/hfc/[slug]`). (#44)
- Poems now have shareable URLs that can be directly linked to.
- Shallow routing on the main HFC page updates the URL when poems are expanded.

## 23 Dec 2025

**Refactors**

- Simplified studio news schema: replaced `segments` array with direct `title`/`href` fields. (#43)
- Added `README.md` documenting changelog entry process for AI agents.

## 16 Dec 2025

### Repairs behind the scenes

A batch of fixes got the site building again.

**Patches**

- Fixed a bunch of TypeScript and build errors across pages, server routes, and shared utils.

## 14 Dec 2025

### A separate home for the writing

The files for the poems and posts now have their own revision history, separate from the code that displays them.

**Enhancements**

- Converted `content/` into a git submodule.
- Improved Notion-related type safety (types/guards) and hardened rich-text parsing in the HFC API.

**Patches**

- Fixed a batch of TypeScript errors across pages, server routes, and shared utilities.
- Updated repo agent/project docs (`Warp.md`).

**Breaking changes**

- `content/` is now a submodule; new checkouts need to initialize/update submodules.

## 12 Dec 2025

### Two kinds of news

Studio keeps track of the work. Site keeps track of what happens to the place that houses it. You can link straight to either tab.

**Features**

- News page refresh: added a tabbed `/news` layout (Studio + Site updates, with placeholders for About/Career/Blog).
- Added site update summaries on `/news`, parsed automatically from `CHANGELOG.md`.

**Enhancements**

- Added action labels for Studio updates (`Added`/`Edited`/`Removed`) and improved styling for tabs/entries.
- Synced `/news` tab + filter state to URL params for shareable, persistent views.
- Improved changelog/news rendering: inline code support, preformatted code styling, and safer HTML escaping in summaries.

**Refactors**

- Standardized `CHANGELOG.md` headings to date-only labels (no version headings); updated changelog summary parsing accordingly.
- Refactored Studio news entries structure for maintainability (segments/links) and expanded content coverage.

## 11 Dec 2025

### Poems in plain text

The poems and blog posts moved out of Notion. They now live in plain text files that the site reads when it builds.

**Features**

- Migrated HFC poems from Notion to local markdown content loaded at build time. (#23)
- Migrated blog from Notion to static markdown (including `posts.json` listing metadata). (#24)
- Migrated postcards to static markdown and updated related components/loaders. (#25)

**Enhancements**

- Added build-time private content fetch for Vercel via `scripts/fetch-content.sh` and `vercel-build`.
- Added `docs/product/CONTENT_MANAGEMENT.md` with content management notes.
- Updated `@notionhq/client` to v5.3.0.

**Refactors**

- Switched content routes to full static prerendering: load all content at build time (no runtime Notion fetches).
- Added build-time content loaders under `src/lib/content/` for blog/poems/postcards.
- Updated poem IDs/slugs to derive from filenames; hardened frontmatter parsing for missing metadata.

**Patches**

- Improved blog migration markdown output (notably list formatting).
- Styling fixes for callouts, dark mode italics, and strong text weight.
- Improved error handling for postcards metadata loading; minor CSS color consistency tweak.

**Breaking changes**

- Blog/poems/postcards content is now expected to be available at build time (Vercel builds can fetch content via `GITHUB_TOKEN`).

## 12 Sep 2025

### The day job gets a door

There’s a new way in from the homepage to the things I’ve built and written for work.

[Go down the rabbit hole](/career)

**Features**

- New career route linked from the homepage.
- New career pages: `/career/vercel` (Vercel work and publications) and `/career/builderio` (Builder.io projects).

**Enhancements**

- Content/IA update: archived the legacy commissions page and assets; added a documented archive at `archived/commissions-page-backup/`.
- Updated homepage/section content and asset paths to use technotes imagery.

**Refactors**

- Notion API migration to v5 conventions: `database_id` → `data_source_id`; added `DataSourceQueryParameters` and updated all Notion queries/parents to use `type: 'data_source_id'`.
- Removed commissions feature integration across the app (routes, API wrappers, docs) and renamed references to career/technotes where applicable.

**Patches**

- Updated `clip-path`/SVG IDs (commissions → career) and fixed internal links/paths after the asset move.
- Minor typography/spacing tweaks on homepage sections and titles; adjusted desktop section positioning.

**Breaking changes**

- Commissions backend removed; `COMMISSIONS_DB` is no longer used.
- Notion wrapper API types and function signatures changed with the v5 migration (`database_id` → `data_source_id`). Update any custom consumers accordingly.

## 11 Aug 2025

### A handful of postcards

The new gallery lets you leaf through short stories. Over in the Arcade, you can adjust the height of a jump.

[Leaf through the postcards](/studio/postcards)

**Enhancements**

- New interactive postcard gallery with some fun animations and even better stories.
- Enhanced arcade game with variable jump height and physics parameters panel. (Experimental character controller.)
- In-progress modal navigation system for half-page navigations.

**Refactors**

- Replaced manual revalidation with utility functions for cleaner codebase.
- Blog CSS variables now use media queries for better responsive design.
- Body background replaced with page-specific CSS classes for better organization.
- Updated subpage layout and image handling for consistency.

**Patches**

- Added blog header component and updated package manager for better development workflow.
- White text color overrides added for blog listing page readability.
- Code formatting standardized and TypeScript type safety improvements.
- Fixed modal scroll and resize behavior across different screen sizes.

## 20 Jan 2025

### The first bit of news

This page came into being. The illustrations got a new gallery, and the little squirrel among the social links got a new face.

**Minor**

- Tailwind stripped out. Fuck it—we're making a design system. Eventually. But this was the first step towards that.
- News section created. More to look forward to here.

**Patches**

- Illustrations gallery given a facelift.
- Updated Svelte and other packages to latest 2025 builds.
- Switch socials from Twitter to Bluesky and updated the little squirrel's mug. All is right with the world.
- OG image meta tags now support Notion file properties.

**Bugfixes**

- Notion fetches for blogs were failing with ISR revalidation. Patched for now, but will refactor to webhook-based revalidation.

## 27 Feb 2024

### A detour around a missing page

Refreshing the homepage and then opening a blog post sometimes led to a dead end. That route works again.

**Refactors**

- Moved application into a monorepo alongside some other projects.
- Internal Notion fetching wasn't super typed, but now it is.

**Bugfixes**

- There was an edge case where you could hit a `404` by trying to visit a blog, which happened if you hard refreshed the homepage and then navigated to the blog + an article. This is fixed.

**Goals from Last Changelog**

- SvelteKit -> Next.js (cancelled). After playing with React and Next.js quite a bit, I decided I like the semantics and native performance of SvelteKit more than I like some of the conveniences of Next.js, like component-level data/caching and font optimization. I'll continue to be on the lookout for how to optimize my own workflow within SvelteKit, especially with 5.0 launching soon.

**Adjusted Upcoming Goals**

- Upgrade to SvelteKit 2.0 and prepare for Svelte 5.0
- Monorepo foundations improved
- Design system foundations improved
- Increased type safety across the application
- Test suite begun
- Fix CLS on homepage and subpages for better Core Web Vitals.
- Use SvelteKit 2 image optimization.

## 21 Nov 2023

### The Studio opens

Poems, paintings and a little corner for experiments with canvas all moved into the Studio.

[Visit the Studio](/studio)

**Honestly, this release is just a lot of random shit I've been working on.**

**Features**

- New studio homepage! (`/studio`)
- Lots of projects coming here, lots of new links. Highly recommend checking it out to see what's coming, creatively speaking.
- New poems page! (`/studio/hfc`)
- New illustrations page! (`/studio/illustrations`)
- New arcade page! (`/studio/arcade`) (But let's be real, this is just a weird place where _I'm_ playing and learning HTML canvas.)
- Vercel Analytics added for shallow info (Basically number of requests coming in for which pages. Nothing too user-tracky.)
