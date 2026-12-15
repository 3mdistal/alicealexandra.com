# News / Changelog System

This folder powers the `/news` page, which tracks updates across the site.

## Studio Changelog

The Studio filter only shows collections with dated entries. Blog categories come from each post's `category` field. A link such as `/news?tab=blog&category=Lyric` opens a filtered list.

Hymns for Calliope, Postcards and Tall Tales have a manual history in `updates.ts`. The other collections use `studio-history.ts`. Paintings come straight from the gallery data at build time. Use the artwork's own date and stable ID there. Undated work stays in the gallery.

For the other collections, add an entry to `milestones` with the published date and link. Use `archived` when the only known date is when the work entered the archive. External links use HTTPS. The page does not fetch third-party sites during a build.

### Sources for the historical entries

- [SoundCloud](https://soundcloud.com/tempoimmaterial/tracks) gives each track a publication timestamp. Use its UTC date. [Feeling Machines](https://feelingmachines.alicealexandra.com/rss.xml) lists publication dates and essay links in its feed.
- The changelog records the Arcade opening on 21 November 2023 and the Jump controls on 11 August 2025. The first four experiments appeared together in [the restored routes](https://github.com/3mdistal/alicealexandra.com/pull/2) on 14 October 2024. Their original release dates are unknown. [Flow](https://github.com/3mdistal/alicealexandra.com/pull/142) has its own merge date.
- The first successful production deployments recorded for Birds of Malaiseville (1825573283) and Betson (1873533175) date the websites. The Studio card import on 26 December 2025 dates the archive entry for Anthropotpourri.

### Adding a changelog entry

When you add or edit content in `content/poems/` or `content/postcards/`, add a corresponding entry to `STUDIO_NEWS` in `src/lib/news/updates.ts`.

Entry structure:

```ts
{
  id: 'studio-{category}-{YYYY-MM-DD}-{slugified-title}',
  date: 'YYYY-MM-DD',
  area: 'studio',
  category: 'hfc' | 'postcards',
  action: 'added' | 'edited' | 'removed',
  title: 'entry title as shown',
  href: '/studio/hfc' // or '/studio/postcards/{slug}'
}
```

### Examples

**Adding a new hymn:**

```ts
{
  id: 'studio-hfc-2025-12-23-my-new-poem',
  date: '2025-12-23',
  area: 'studio',
  category: 'hfc',
  action: 'added',
  title: 'my new poem',
  href: '/studio/hfc'
}
```

**Editing an existing hymn:**

```ts
{
  id: 'studio-hfc-2025-12-23-portrait-of-the-body-as-a-failed-industry',
  date: '2025-12-23',
  area: 'studio',
  category: 'hfc',
  action: 'edited',
  title: 'portrait of the body as a failed industry',
  href: '/studio/hfc'
}
```

**Adding a new postcard:**

```ts
{
  id: 'studio-postcards-2025-12-23-my-postcard',
  date: '2025-12-23',
  area: 'studio',
  category: 'postcards',
  action: 'added',
  title: 'My Postcard',
  href: '/studio/postcards/my-postcard'
}
```

### Notes

- The array is auto-sorted by date (descending), so order in the file doesn't matter.
- For postcards, the `href` should use the slugified title (kebab-case). For hymns, all link to `/studio/hfc`.
- Hymn titles are lowercase; postcard titles use title case.

## Site Changelog

The Site tab reads `CHANGELOG.md` at the repository root. Start a date with an optional headline, a short paragraph and an optional local link, each separated by a blank line. Keep technical bullets below. For example:

```md
## 23 Dec 2025

### Send someone a poem

Each poem has its own address now.

[Find a poem](/studio/hfc)

**Features**

- Added individual poem routes. (#44)
```

Without a note, the page uses the first section heading and change. If several releases share a date, put the note on the first one in the file. The full changelog keeps all the releases.
