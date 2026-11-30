# Dependency migration report — 2026-11-30

Safe in-range updates were applied to the root and `admin/` packages. Nothing that changes a semver-major (or a `0.x` minor) was installed. This file covers every remaining breaking jump: upgrade guides read, impact on this repo, and the decision not to upgrade yet.

## What this change already applied

Root lockfile (caret/tilde ranges moved inside the existing major; UnoCSS exact pins bumped together):

| Package | Before | After |
| --- | --- | --- |
| `katex` | 0.16.28 | 0.16.47 |
| `feed` | 5.2.0 | 5.2.1 |
| `markdown-it` | 14.1.0 | 14.3.3 |
| `mermaid` | 11.12.2 | 11.17.2 |
| `node-html-parser` | 7.0.2 | 7.1.0 |
| `twikoo` | 1.6.44 | 1.7.24 |
| `lite-youtube-embed` | 0.3.4 | 0.3.5 |
| `lint-staged` | 16.2.7 | 16.4.0 |
| `@types/node` | 25.9.9 | 25.9.12 |
| `wrangler` | 4.151.3 | 4.169.1 |
| `sanitize-html` | 2.18.1 | 2.18.2 |
| `sharp` | 0.35.5 | 0.35.6 |
| `@waline/client` | 3.16.1 | 3.16.3 |
| `@botpoison/browser` | 1.1.0 | 1.2.0 |
| `unist-util-visit` | 5.1.0 | 5.2.0 |
| `playwright` | 1.64.1 | 1.65.1 |
| `astro-compress` | 2.4.3 | 2.4.4 |
| `astro-og-canvas` | 0.13.2 | 0.13.3 |
| `@astrojs/sitemap` | 3.7.4 | 3.7.6 |
| `@astrojs/check` | 0.9.11 | 0.9.12 |
| `unocss` + `@unocss/*` | 66.11.0 | 66.13.0 |

Admin lockfile: `wrangler` 4.169.1, `@types/node` 25.9.12, `@types/react` 19.3.3, `vite` 6.4.6.

### Held after a failed “safe” attempt

- **`@antfu/eslint-config`**: tried `7.2.0` → `7.7.3`, then reverted. `7.7.3` enabled `e18e/*` rules (`prefer-static-regex`, `prefer-array-from-map`, `prefer-array-fill`) and raised lint from 8 pre-existing errors to 40. That is a dedicated lint pass, not an in-range dependency bump.
- **`@astrojs/partytown`**: stays exact `2.1.4`. See the Partytown section below.

### Verification

- `pnpm test`: 37 pass
- `pnpm exec astro check`: 0 errors
- `pnpm --dir admin exec tsc --noEmit`: clean
- `pnpm lint`: still fails on 8 pre-existing findings (unchanged by this update set)

`wrangler@4.169.1` warns of an unmet peer `@cloudflare/workers-types@^5.20261127.1` while the tree still has a v4 types package. Track that with the Astro/Cloudflare major, not as a silent transitive bump.

---

## 1. Astro 5.18.2 → 7.4.13 (and peers)

| Package | Was (safe-update day) | Now (Astro 6 step) | Latest |
| --- | --- | --- | --- |
| `astro` (root + admin) | 5.18.2 | 6.4.8 | 7.4.13 |
| `@astrojs/cloudflare` | 12.6.13 | 13.7.0 | 14.4.9 |
| `@astrojs/markdoc` | 0.15.11 | 1.0.6 | 2.1.5 |
| `@astrojs/mdx` | 4.3.14 | 5.0.6 | 8.1.6 |
| `@astrojs/react` (admin) | 4.4.2 | 5.0.7 | 7.1.9 |
| `vite` (admin) | 6.4.6 | 7.3.8 | 8.4.0 |

### Links read

- [Upgrade to Astro v6](https://docs.astro.build/en/guides/upgrade-to/v6/)
- [Upgrade to Astro v7](https://docs.astro.build/en/guides/upgrade-to/v7/)
- [Cloudflare adapter — Upgrading to v13 and Astro 6](https://docs.astro.build/en/guides/integrations-guide/cloudflare/#upgrading-to-v13-and-astro-6)
- npm peers: `@astrojs/cloudflare@13` → `astro@^6`; `@astrojs/cloudflare@14` → `astro@^7`
- [GHSA-26w7-cxv4-gfx2](https://github.com/advisories/GHSA-26w7-cxv4-gfx2) (Astro AVIF / libheif RCE; patched in `astro >= 7.2.8` only — no 5.x release)

### Breaking changes that affect this repo

**Must do on the path to Astro 6 (Cloudflare adapter v13):**

1. **Node ≥ 22.12** for Astro 6. Confirm Cloudflare build image and local Node.
2. **Vite 7** with Astro 6, then **Vite 8** with Astro 7. Admin’s direct `vite` pin must move with Astro.
3. **Zod 4** via Astro 6. [`src/content.config.ts`](../../src/content.config.ts) uses `z.object`, `z.string().optional().default(...)`, `z.date()`, `z.preprocess`, `z.array`, `z.enum`, `z.boolean`, `z.number().int().min().max()`. No `z.string().email()` / `.url()`. Re-check `.default()` after transforms (Zod 4 defaults must match output type). Prefer `import { z } from 'astro/zod'` once on v6+.
4. **Content Layer** is already in use (`loader: glob(...)`). Temporary `legacy.collectionsBackwardsCompat` is unnecessary if the collections keep building.
5. **Cloudflare `wrangler` entrypoint**: both [`wrangler.jsonc`](../../wrangler.jsonc) and [`admin/wrangler.jsonc`](../../admin/wrangler.jsonc) still set `"main": "dist/_worker.js/index.js"`. Astro 6 + adapter v13 require `"main": "@astrojs/cloudflare/entrypoints/server"`.
6. **`astro dev` / prerender run in `workerd`**. This site optimizes remote JPEGs from `cdn.chenin.fr` at build (`imageService: 'compile'` in [`astro.config.ts`](../../astro.config.ts)). If Sharp or filesystem access fails under workerd prerender, set `prerenderEnvironment: 'node'`.
7. **`imageService` default** becomes `'cloudflare-binding'`. Keep the explicit `'compile'` (or the object form `{ build: 'compile', runtime: 'passthrough' }` on adapter ≥ 14.2) so build-time Sharp behavior stays.
8. **`Astro.locals.runtime` removed**. Grep shows no uses in this repo. Env access in Workers would move to `cloudflare:workers` / `astro:env`.
9. **Cloudflare Pages support removed** from the adapter. This project already deploys Workers (`darkness-litt`, `darkness-litt-admin`), so that removal matches the current deploy path.
10. **Trailing-slash endpoints**: `trailingSlash: 'always'` is set. Review `.xml` feed routes so links do not keep a trailing slash after the file extension.

**Must do on the path to Astro 7:**

1. **Rust compiler** is the only compiler: unclosed tags fail the build; invalid nesting is no longer auto-fixed. Run a full `astro build` and fix templates.
2. **Default Markdown processor becomes Sätteri**. This project relies on remark/rehype (`remark-math`, `rehype-katex`, `rehype-mermaid`, custom plugins in [`astro.config.ts`](../../astro.config.ts)). Install `@astrojs/markdown-remark` and set `markdown: { processor: unified() }` (or port plugins).
3. **`compressHTML` default `'jsx'`** can drop spaces between inline elements. Visually check listing pages and prose, or set `compressHTML: true`.
4. **`getContainerRenderer` import path** moves to `.../container-renderer`. [`src/utils/feed.ts`](../../src/utils/feed.ts) imports `getContainerRenderer` from `@astrojs/mdx` today; update when on Astro 7. Markdoc still has no container renderer (see audit F049).
5. No `src/fetch.ts` in this repo — no collision with advanced routing.

### Decision

**Astro 6 done (2026-11-30).** Root and admin are on `astro@6.4.8` and `@astrojs/cloudflare@13.7.0`, with Markdoc `1.0.6`, MDX `5.0.6`, admin React `5.0.7`, Vite `7.3.8`. Wrangler `main` is `@astrojs/cloudflare/entrypoints/server`; assets serve from `./dist/client`. Public adapter keeps `imageService: 'compile'` and `prerenderEnvironment: 'node'`. Admin uses `passthrough` plus `prerenderEnvironment: 'node'` and Vite optimizeDeps exclusions so Keystatic’s virtual config module builds. LQIP scans `dist/client/_astro`. GHSA-26w7-cxv4-gfx2 is still open until Astro ≥ 7.2.8.

**Do not take Astro 7 yet.** Next: Astro 7 + `@astrojs/cloudflare@14` + Markdoc/MDX majors + unified Markdown processor + feed `container-renderer` import.

---

## 2. ESLint 9.39.5 → 10.16.0

| Package | Installed | Applied this change | Latest |
| --- | --- | --- | --- |
| `eslint` | 9.39.5 | none | 10.16.0 |
| `@antfu/eslint-config` | 7.2.0 | reverted 7.7.3 | 10.0.0 |
| `eslint-plugin-astro` | 1.7.0 | none | 3.2.3 |
| `astro-eslint-parser` | 1.4.0 | none | 3.2.0 |

### Links read

- [Migrate to ESLint v10](https://eslint.org/docs/latest/use/migrate-to-10.0.0)
- [antfu/eslint-config releases](https://github.com/antfu/eslint-config/releases) (`v10.0.0`, mid-line `v7.7.x` / `v9.x`)

### Breaking changes that affect this repo

- ESLint 10 drops Node &lt; 20.19 / odd versions; requires flat config only (this repo already uses `eslint.config.mjs`).
- `eslint:recommended` gains `no-unassigned-vars`, `no-useless-assignment`, `preserve-caught-error`.
- Config lookup starts from each linted file. Root config must still cover `admin/` or admin needs its own config.
- `@antfu/eslint-config@10` is a major with dependency upgrades and stricter newline rules. Even the in-range `7.7.3` already added ~32 new `e18e/*` findings; jumping to 10 will need a lint-focused PR.
- Astro ESLint plugin/parser majors must move with ESLint 10 / Antfu 10.

### Decision

**Do not upgrade yet.** First clear or waive the current 8 lint errors, optionally land Antfu `7.7.3` with an intentional `e18e` cleanup, then plan ESLint 10 + Antfu 10 + Astro ESLint majors together.

---

## 3. TypeScript 5.9.3 → 7.0.2 and `@types/node` 25 → 26

| Package | Installed | Applied this change | Latest |
| --- | --- | --- | --- |
| `typescript` (root + admin) | 5.9.3 (`~5.9.3`) | none | 7.0.2 |
| `@types/node` (root + admin) | 25.9.12 | 25.9.9 → 25.9.12 | 26.6.11 |

### Links read

- npm `typescript@7.0.2`, `@types/node@26.6.11`
- Astro 6 Node floor (22.12+) overlaps with newer types packages

### Impact on this repo

- The tilde on TypeScript intentionally blocks 6.x and 7.x until a deliberate bump.
- `@types/node` 26 aligns with Node 26 typings; runtime today is whatever Cloudflare build and local Node provide. Keep major alignment with the Astro 6 Node 22+ move rather than jumping to Node 26 types alone.

### Decision

**Do not upgrade yet.** Keep `~5.9.3` and `@types/node@^25.9.12` until the Astro major decides the Node line.

---

## 4. Keystatic `@keystatic/astro` 5 → 6 and `@keystatic/core` 0.5 → 0.6

| Package | Installed (lock) | Range in package.json | Latest |
| --- | --- | --- | --- |
| `@keystatic/astro` | 5.2.0 | `^5.0.6` | 6.0.0 |
| `@keystatic/core` | 0.5.51 | `^0.5.48` | 0.6.10 |

### Links read

- [packages/astro/CHANGELOG.md](https://github.com/Thinkmill/keystatic/blob/main/packages/astro/CHANGELOG.md)
- npm `@keystatic/astro@6.0.0` peers: `astro: "5 || 6 || 7"`
- Keystatic PRs adding Astro 6/7 peer support on the 5.x line (`5.1.0`, `5.2.0`)

### Breaking changes that affect this repo

- `@keystatic/astro@6.0.0` major change is “requires Astro 5 or above” (drops Astro 4). This admin app is already on Astro 5.18.2, so the floor alone is already met.
- `6.0.0` also fixes env reading with newer Cloudflare Astro adapters — useful once admin moves to adapter v13/v14.
- `@keystatic/core@0.6` is a `0.x` minor (treated as breaking). Pair it with `@keystatic/astro@6` and re-run the Keystatic UI against Markdoc collections in [`admin/keystatic.config.ts`](../../admin/keystatic.config.ts).
- Current `5.2.0` already declares Astro 7 in peers, so Keystatic does **not** block an Astro 7 admin upgrade by itself. Prefer upgrading Keystatic **with** the Cloudflare adapter env fix when admin leaves adapter v12.

### Decision

**Do not upgrade yet.** Order: Astro/Cloudflare admin migration first (or in the same PR), then `@keystatic/astro@6` + `@keystatic/core@0.6`, then smoke-test Markdoc collections and GitHub storage deploy.

---

## 5. Libraries (majors held)

### `feed` 5.2.1 → 6.0.0

- **Used in:** [`src/utils/feed.ts`](../../src/utils/feed.ts) (`new Feed({...})`, RSS/Atom).
- **Links:** [feed 6.0.0 release](https://github.com/jpmonette/feed/releases/tag/v6.0.0), PR [#252](https://github.com/jpmonette/feed/pull/252).
- **Notes:** 5.2.1 (applied) fixes exports and enclosure URL sanitizing. 6.0.0 bundles maintenance updates and `generator: false`; public constructor usage here looks compatible but needs a feed fixture check after install.
- **Decision:** Do not upgrade yet. Low urgency after 5.2.1.

### `markdown-it` 14.3.3 → 15.0.3

- **Used in:** [`src/utils/description.ts`](../../src/utils/description.ts) (`new MarkdownIt()` default parser).
- **Links:** [markdown-it CHANGELOG](https://github.com/markdown-it/markdown-it/blob/master/CHANGELOG.md).
- **Notes:** 15.0.0 ships TypeScript, bundled types (can drop `@types/markdown-it`), linkify-it v6 (no fuzzy links by default), package layout under `dist/`, removed `markdown-it/lib/*` subpath exports. This repo only imports the package root.
- **Decision:** Do not upgrade yet. When upgrading, re-run description tests and remove `@types/markdown-it` if types come from the package.

### `mermaid` 11.17.2 → 12.4.0

- **Used in:** [`astro.config.ts`](../../astro.config.ts) via `rehype-mermaid`, and client import in MediaEmbed (audit F030 notes Mermaid is unused in current content).
- **Links:** [mermaid@12.0.0 release notes](https://github.com/mermaid-js/mermaid/releases).
- **Notes:** ES2024 / Safari 17.4+ / Node 22.12+; new default layout (ELK) and theme. Flowcharts re-lay out unless `layout: dagre`, `theme: default`, `look: classic` are set. Prefer dropping Mermaid (F030) over a major bump while no page needs it.
- **Decision:** Do not upgrade yet.

### `node-html-parser` 7.1.0 → 9.0.7

- **Used in:** [`scripts/apply-lqip.ts`](../../scripts/apply-lqip.ts) (`parse`, `HTMLElement`).
- **Links:** [CHANGELOG](https://github.com/taoqf/node-fast-html-parser/blob/master/CHANGELOG.md).
- **Notes:** 8.0.0 replaces `he` with `entities`; 9.0.0 changes packaging to tsdown. Call sites are `parse()` + attribute/style writes; likely fine after the LQIP tests, but it is two majors.
- **Decision:** Do not upgrade yet. When upgrading, run `scripts/apply-lqip.test.ts` and a sample `dist` HTML pass.

### `twikoo` 1.7.24 → 2.0.18

- **Used in:** [`src/components/Comment/Twikoo.astro`](../../src/components/Comment/Twikoo.astro); comments are disabled in [`src/config.ts`](../../src/config.ts).
- **Links:** [twikoo releases](https://github.com/twikoojs/twikoo/releases).
- **Notes:** 2.x continues product features (totals API, admin editing, safer OwO rendering, fetch-based errors). Asset paths (`twikoo/dist/twikoo.css`, `twikoo.nocss.js`) must be re-verified.
- **Decision:** Do not upgrade yet while comments stay off.

### `katex` 0.16.47 → 0.19.1

- **Used in:** CSS import in [`src/layouts/Head.astro`](../../src/layouts/Head.astro); `rehype-katex` in config. `themeConfig.global.katex` is `false`.
- **Links:** KaTeX GitHub releases `v0.17`–`v0.19`.
- **Notes:** `0.16` → `0.19` is a `0.x` minor chain (breaking under this policy). CSS URL and rehype-katex peer range must stay aligned.
- **Decision:** Do not upgrade yet. Same as Mermaid: prefer removing unused KaTeX (F030) before a major jump.

### `lite-youtube-embed` 0.3.5 → 0.4.0

- **Used in:** [`src/components/Widgets/MediaEmbed.astro`](../../src/components/Widgets/MediaEmbed.astro).
- **Links:** [paulirish/lite-youtube-embed releases](https://github.com/paulirish/lite-youtube-embed/releases).
- **Notes:** `0.4.0` exists on npm; GitHub release notes currently document 0.3.x (referrer-policy fix already relevant to 0.3.4+). Treat `0.4.0` as an unreviewed `0.x` minor.
- **Decision:** Do not upgrade yet. Re-check import paths (`lite-youtube-embed`, CSS) before accepting 0.4.

### `lint-staged` 16.4.0 → 17.6.3

- **Used in:** [`package.json`](../../package.json) `lint-staged` config; pre-commit hook currently echoes a skip message (audit F019).
- **Links:** [lint-staged v17.0.0](https://github.com/lint-staged/lint-staged/releases/tag/v17.0.0).
- **Notes:** Node floor becomes 22.22.1; Git ≥ 2.32; YAML config needs optional `yaml` package. JSON config in `package.json` is fine.
- **Decision:** Do not upgrade yet. Revisit when the pre-commit hook is re-enabled and Node 22+ is standard.

---

## 6. Partytown hold (`@astrojs/partytown` 2.1.4)

| Package | Installed | Latest seen on npm |
| --- | --- | --- |
| `@astrojs/partytown` | 2.1.4 (exact) | 2.1.9 |
| patched `@qwik.dev/partytown` | 0.11.2 | 1.0.5 |

### Links read

- [Astro partytown CHANGELOG](https://github.com/withastro/astro/blob/main/packages/integrations/partytown/CHANGELOG.md) (2.1.5–2.1.7+)
- [QwikDev/partytown CHANGELOG](https://github.com/QwikDev/partytown/blob/main/CHANGELOG.md) (0.13 → 1.0.5)
- Local patch [`patches/@qwik.dev__partytown@0.11.2.patch`](../../patches/@qwik.dev__partytown@0.11.2.patch)

### Why it stays

The patch renames minified identifiers (`t`/`e` → `tp`/`ep`, `tg`/`eg`) in the Partytown snippet. Upstream Astro notes for 2.1.5–2.1.7 cover publish fixes, stream cleanup, and bumping `@qwik.dev/partytown` (toward 0.13.2, then later 1.x). None of those notes claim the minified-identifier collision is fixed. `@astrojs/partytown@2.1.9` depends on `@qwik.dev/partytown@^1.0.1`, which invalidates the `patchedDependencies` key for `0.11.2`.

Analytics IDs are empty and Partytown is low-value today (audit F030), but dropping the patch without verifying the collision is a behavior risk.

### Decision

**Keep `2.1.4` and the patch.** When removing Partytown entirely (preferred) or moving to Partytown 1.x, delete the patch entry in the same change.

---

## Suggested follow-up order

1. ~~Astro 6 + Cloudflare adapter v13 (both apps) + Wrangler `main` entrypoint + imageService/`prerenderEnvironment` choices~~ **Done 2026-11-30.**
2. Astro 7.2.8+ + Cloudflare adapter v14 + Markdoc/MDX + unified Markdown processor → clears GHSA-26w7-cxv4-gfx2.
3. Keystatic 6 / core 0.6 on the admin app (includes Cloudflare `locals.runtime.env` → `cloudflare:workers` env fix from `@keystatic/astro@6`).
4. ESLint 10 + Antfu 10 after a dedicated lint cleanup (including or skipping Antfu 7.7.3).
5. Library majors as needed (`feed`, `markdown-it`, `node-html-parser`); drop or upgrade unused KaTeX/Mermaid/Twikoo with F030.
