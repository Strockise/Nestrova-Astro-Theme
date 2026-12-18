# Nestrova: Strapi CMS

The content backend for the Nestrova Astro theme (Strapi 5, SQLite by default).

## Setup

Requires Node.js 22 or newer.

```sh
npm install
cp .env.example .env     # then replace every "tobemodified" value with a random secret
npm run develop          # admin panel: http://localhost:1337/admin
```

Generate secrets with `node -e "console.log(require('crypto').randomBytes(16).toString('base64'))"`
(`APP_KEYS` takes two or more, comma separated). Change `PORT` in `.env` if 1337 is taken, and use
the same address for `STRAPI_URL` in the Astro project.

On first start, create your administrator in the admin panel. On every start the project gives the
Public role read-only access (`find`, `findOne`) to the content types below, so the Astro site can
read published content without a token (see `src/index.ts`).

## Content types

| Type | Used for | Fields |
| --- | --- | --- |
| **Service** (`/api/services`) | Home (first 4), Services page, `/service/[slug]` | `name`, `slug` (from name), `serviceNumber` (e.g. "01"), `headline`, `summary`, `image`, `priceFrom`, `stats` (up to 3 × `value` + `label`), `checklist` (areas: `name` + `points`), `whatIsIncluded`, `includedItems`, `notes` (rich text), `sortOrder` |
| **Team Member** (`/api/team-members`) | Home (first 4), Specialists page, `/team-member/[slug]`, post author | `name`, `slug` (from name), `memberNumber`, `role`, `specialityTag`, `portrait`, `joined`, `homesCaredFor`, `area`, `email`, `quote`, `headline` + `intro` (profile heading), `biography` (rich text), `questions` (`question` + rich text `answer`) |
| **Post** (`/api/posts`) | Home (latest 3), Journal, `/post/[slug]` | `title`, `slug` (from title), `excerpt`, `coverImage`, `publishedOn`, `readTime` (e.g. "6 min read"), `category`, `author` (→ Team Member), `intro` (rich text), `sections` (`title` + rich text `body`; also the post's table of contents) |

All three use Draft & Publish: only published entries appear on the site. Services are listed by
`sortOrder` (lowest first), team members by `memberNumber`, posts newest first by `publishedOn`.
A team member has many posts; set a post's author from either side.

## Demo content

On the first start with an empty database, the demo content in `seed/` (6 services, 7 team members,
9 posts and their images) is loaded: images go to the Media Library, then every entry is created and
published, with each post linked to its author. It runs once; it is skipped when any collection
already has entries. Set `SEED_DEMO_CONTENT=false` to start with an empty CMS.

## Strapi MCP server

The [Strapi MCP server](https://docs.strapi.io/cms/features/strapi-mcp-server) is enabled
(`mcp.enabled` in `config/server.ts`; turn it off with `MCP_ENABLED=false`). AI clients can list,
create, update, publish and unpublish services, team members and posts, and browse the Media
Library, at `POST /mcp`.

1. In the admin panel, create an **Admin token** (Settings → Admin tokens) with the permissions the
   AI client should have (for example read/create/update/publish on Service, Team Member and Post).
2. Connect your client, e.g. Claude Code:

   ```sh
   claude mcp add strapi-mcp --transport http http://localhost:1337/mcp -H "Authorization: Bearer <ADMIN_TOKEN>"
   ```

The tools exposed follow the token's permissions: `list_service`, `get_service`, `create_service`,
`update_service`, `publish_service`, `unpublish_service`, `discard_service_draft`, the same for
`team-member` and `post`, plus `media_*` tools. The MCP server edits content, not the content types
themselves: change fields in the admin's Content-Type Builder (in development) or in
`src/api/*/content-types/*/schema.json`.

## Deploy

Any Node host works: Strapi Cloud, Railway, Render, a VPS. For production:

- set `NODE_ENV=production`, the secrets from `.env.example`, and `PUBLIC_URL` (the public URL of the server);
- use PostgreSQL or MySQL (`DATABASE_CLIENT` and the `DATABASE_*` variables) and a persistent upload
  provider (S3, Cloudinary…), since most hosts wipe the local disk on redeploy (Strapi Cloud
  provides both);
- `npm run build` then `npm run start`.

Then set `STRAPI_URL` in the Astro project, and add a webhook (Settings → Webhooks) to your site's
deploy hook so publishing an entry rebuilds the site.
