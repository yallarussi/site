# yallarussi.com — يلا روسي

Russian for Egyptian Arabic speakers: phrases, words, names, letters, grammar and numbers, each with a Russian line, an Egyptian-Arabic meaning, Arabic-letter pronunciation and an audio file.

Static site. No build step, no framework, no server. Every page is a plain `.html` file, every asset is a file in this repo.

## What is here

- `index.html` — the home page (Arabic, the default language)
- `<arabic-slug>/index.html` — the Arabic pages: lessons, phrase pages, word pages, name pages, letters, grammar, numbers
- `en/`, `tr/` — the English and Turkish versions of the same pages
- `assets/style.css`, `assets/app.js`, `assets/audio.js`, `assets/drill.js`, `assets/pronounce.js`, `assets/numbers.js`, `assets/pwa.js` — the whole front end
- `assets/fonts/` — Cairo, self-hosted, two files (latin + arabic subsets)
- `audio/` — 2,605 mp3 files, one per phrase or word, played on tap (`preload="none"`)
- `sitemap.xml` plus six sibling sitemaps (words, phrases, letters, grammar, numbers, names)
- `robots.txt`, `manifest.webmanifest`, `icons/`, `og.png`

3,109 HTML pages in total.

## How it is served

Cloudflare Pages, project name `rossi-lel-shoghl`. The custom domain `yallarussi.com` is attached to that project, and `rossi-lel-shoghl.pages.dev` 301s to the domain.

## How to deploy

The site is uploaded as-is; Cloudflare Pages does not build anything.

```
npm install -g wrangler          # once
export CLOUDFLARE_API_TOKEN=...  # a token with Account > Cloudflare Pages > Edit
export CLOUDFLARE_ACCOUNT_ID=...
wrangler pages deploy . --project-name rossi-lel-shoghl --branch main
```

A deploy replaces the whole site: everything in this repo goes up, anything not in it goes away. Cloudflare keeps previous deployments, so a bad deploy can be rolled back from the dashboard in one click.

Alternative, no command line: Cloudflare dashboard → Workers & Pages → `rossi-lel-shoghl` → Create deployment → upload this folder as a zip.

## Rules for this site

- **No advertising.** Ad code was removed on 2026-12-20. The Adsterra account served creatives that impersonate the browser (a fake Chrome notification panel), which is unacceptable on a learning site. Do not add a network's code back without a creative-review step that excludes that class.
- **No personal details.** No owner name, no personal email, no address anywhere on the site.
- **Every phrase keeps its audio.** A phrase page without a working `data-audio` file is a broken page.

## Analytics

Cloudflare Web Analytics, snippet in the head of every page (beacon token in `data-cf-beacon`). It is cookieless and needs no consent banner.

## Notes for whoever picks this up

- This repository is a mirror of the live site, captured on 2026-12-20, not the original generator that produced it. The pages are the source of truth. If you change a pattern, change it across all 3,109 files or write a script that does.
- Asset and audio paths are root-absolute (`/assets/...`, `/audio/...`) on purpose. Before 2026-12-20 the English and Turkish pages used `../assets/`, which resolved to `/en/assets/` and 404'd, so 927 pages were served with no CSS and no audio player. Do not reintroduce relative asset paths.
