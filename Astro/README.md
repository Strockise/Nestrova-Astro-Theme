# Nestrova: Household Care Astro Theme

A theme for home care, cleaning, maintenance and repair businesses, built with Astro 7.
Services, specialists and journal posts come from a Strapi CMS (see [`../Strapi`](../Strapi/README.md)),
or from the bundled content snapshot when no CMS is connected.

## Pages

| Route | Page |
| --- | --- |
| `/` | Home |
| `/about` | About |
| `/services` | Services (all services) |
| `/service/[slug]` | Service |
| `/specialists` | Specialists (all team members) |
| `/team-member/[slug]` | Specialist profile |
| `/blog` | Journal (all posts) |
| `/post/[slug]` | Journal post |
| `/contact` | Contact |
| `/style-guide`, `/licenses`, `/changelog`, `/instructions` | Template pages |
| `/404` | Not found |

## Getting started

Requires Node.js 22 or newer.

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm run preview
```

## Content (Strapi)

| Variable | Purpose |
| --- | --- |
| `STRAPI_URL` | Strapi server to read content from at build time. Empty: use the snapshot in `src/data/cms/`. |
| `STRAPI_API_TOKEN` | Read-only API token, only if the Strapi Public role cannot read the collections. |
| `SITE_URL` | Public URL for canonical links, social images and the sitemap (automatic on Vercel). |

Copy `.env.example` to `.env` and fill in what you need.

- **Live CMS:** set `STRAPI_URL`; every build fetches the published services, team members and posts.
- **Snapshot:** `npm run sync` (with `STRAPI_URL` set) saves the current Strapi content to
  `src/data/cms/*.json` and its images to `public/cms/`. Commit them and the site builds anywhere
  without a CMS.

How the content is used:

- **Services:** listed by *Sort order* (lowest first). The home page shows the first four.
- **Team members:** listed by *Member number*. The home page shows the first four; the specialists
  page shows all of them (a slider on mobile).
- **Posts:** newest first (by *Published on*). The home page shows the latest three. A post page
  shows its author (a relation to a team member) and a table of contents built from its sections.
- **Profile:** a team member's page shows their biography and their questions and answers.

To rebuild the site whenever content changes, add your host's deploy hook as a Strapi webhook
(Settings → Webhooks, events *entry.publish* / *entry.unpublish*).

## Project structure

```text
src/
  config/site.ts           Site name, SEO defaults, per-page interaction ids
  layouts/BaseLayout.astro <head>, header, footer, scripts
  components/
    Header.astro, Footer.astro
    cms/                   Service, team member and post cards
    sections/<page>/       Page sections; post/, service/ and team-member/ are the detail pages
  lib/strapi.ts            Strapi client + snapshot fallback, date formats
  lib/blocks.ts            Strapi rich text (Blocks) to HTML
  pages/                   Routes, sitemap.xml, robots.txt
  scripts/forms.ts         Newsletter and contact form handling
  styles/                  Theme CSS (imported in the layout, built to /_astro/*.css)
public/
  images/, cms/            Static images (cms/ holds the snapshot's images)
  js/site.js               Interaction runtime (navigation, sliders, tabs, scroll and hover animations)
  js/main.js               Smooth scrolling and counters
  js/vendor/               jQuery, GSAP, Lenis (local copies)
scripts/
  sync-strapi.mjs          `npm run sync`
  check-fingerprints.mjs   `npm run check:fingerprints` (after a build)
```

## Customising

- **Site name, phone, email, SEO defaults:** `src/config/site.ts`.
- **Menu:** `src/components/Header.astro`. **Footer links and copy:** `src/components/Footer.astro`.
- **Page text and images:** the section components in `src/components/sections/`.
- **Colours, fonts, spacing:** CSS variables at the top of `src/styles/nestrova.css`.
- **Animations:** elements keep their interaction attributes (`page-load-1`, `heading-style-1`,
  `list-scroll`…) and the page id on `<html>`, which the interaction runtime uses. Keep them when
  you edit or move a section.
- **Forms:** forms without an `action` show the success message (demo mode). Add an `action`
  URL (Formspree, Basin, your own endpoint…) to a `<form>` to post the fields there.

## Deploy

Vercel, Netlify, Cloudflare Pages or any static host: build command `npm run build`, output `dist/`.
On Vercel, set the project's **Root Directory** to `Astro` and add `STRAPI_URL` (and the token if
needed) as environment variables to build from the live CMS.
