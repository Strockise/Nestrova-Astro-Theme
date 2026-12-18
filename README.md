# Nestrova: Household Care Astro Theme

A home care and household services theme built with Astro, with services, specialists and journal posts managed in Strapi.

- **Live demo:** https://nestrova-astro-theme.vercel.app
- **Repository:** https://github.com/Strockise/Nestrova-Astro-Theme

| Folder | What it is |
| --- | --- |
| [`Astro/`](Astro/README.md) | The website (Astro 7). Builds on its own from a content snapshot, or reads Strapi live. |
| [`Strapi/`](Strapi/README.md) | The CMS (Strapi 5): Service, Team Member and Post content types, demo content seed, MCP server enabled. |

## Quick start

```sh
# Website only (uses the bundled content snapshot)
cd Astro && npm install && npm run dev

# With the CMS
cd Strapi && npm install && cp .env.example .env   # fill in the secrets
npm run develop          # loads the demo content on first start; create your admin at http://localhost:1337/admin
# then in Astro/.env: STRAPI_URL=http://localhost:1337
```

## Deploy

On Vercel, import this repository and set **Root Directory** to `Astro`. See each folder's README.
