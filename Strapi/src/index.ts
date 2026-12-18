import fs from 'node:fs';
import path from 'node:path';
import type { Core } from '@strapi/strapi';
import { defineApp } from '@strapi/strapi';

/** Content types the Astro site reads. Published entries are public (read-only). */
const PUBLIC_READ = ['api::service.service', 'api::team-member.team-member', 'api::post.post'] as const;

const MIME: Record<string, string> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

/**
 * Grants the Public role `find` and `findOne` on the site's content types, so the Astro build can
 * read published content without a token. Runs on every start and only adds what is missing.
 */
async function grantPublicRead(strapi: Core.Strapi) {
  const publicRole = await strapi.db.query('plugin::users-permissions.role').findOne({ where: { type: 'public' } });
  if (!publicRole) return;
  for (const uid of PUBLIC_READ) {
    for (const action of ['find', 'findOne']) {
      const name = `${uid}.${action}`;
      const existing = await strapi.db
        .query('plugin::users-permissions.permission')
        .findOne({ where: { action: name, role: publicRole.id } });
      if (!existing) {
        await strapi.db.query('plugin::users-permissions.permission').create({ data: { action: name, role: publicRole.id } });
        strapi.log.info(`[bootstrap] Public role can now ${action} ${uid}`);
      }
    }
  }
}

/**
 * Loads the theme's demo content from seed/ the first time the app starts with an empty database:
 * images go to the Media Library (with their alt text), then team members, services and posts are
 * created and published (posts are linked to their author). It runs once: a flag in the core store
 * keeps it from coming back after you delete the demo entries. Set SEED_DEMO_CONTENT=false to start empty.
 */
async function seedDemoContent(strapi: Core.Strapi) {
  if (process.env.SEED_DEMO_CONTENT === 'false') return;
  const store = strapi.store({ type: 'core', name: 'nestrova' });
  if (await store.get({ key: 'demoSeeded' })) return;

  for (const uid of PUBLIC_READ) {
    if ((await strapi.documents(uid).count({})) > 0) {
      await store.set({ key: 'demoSeeded', value: true });
      return;
    }
  }

  const seedDir = path.join(strapi.dirs.app.root, 'seed');
  const dataFile = path.join(seedDir, 'data.json');
  if (!fs.existsSync(dataFile)) return;
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  const meta: Record<string, { alt?: string }> = data.images ?? {};
  const uploaded = new Map<string, any>();

  /** Uploads seed/images/<file> once and returns the Media Library file. */
  async function upload(file: string, fallbackAlt: string) {
    if (uploaded.has(file)) return uploaded.get(file);
    const filepath = path.join(seedDir, 'images', file);
    const [result] = await strapi
      .plugin('upload')
      .service('upload')
      .upload({
        data: { fileInfo: { name: file, alternativeText: meta[file]?.alt || fallbackAlt } },
        files: {
          filepath,
          originalFilename: file,
          mimetype: MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
          size: fs.statSync(filepath).size,
        },
      });
    uploaded.set(file, result);
    return result;
  }

  const id = async (file: string | null | undefined, alt: string) => (file ? (await upload(file, alt)).id : null);

  /** Rich text image nodes reference a seed file; replace it with the uploaded media object. */
  async function blocks(nodes: any[] | null | undefined, alt: string) {
    if (!nodes) return null;
    return Promise.all(
      nodes.map(async (node) => {
        if (node.type !== 'image' || !node.file) return node;
        const file = await upload(node.file, node.alt || alt);
        const { file: _file, alt: _alt, ...rest } = node;
        return { ...rest, image: file };
      }),
    );
  }

  strapi.log.info('[seed] Loading Nestrova demo content…');

  const members = new Map<string, string>();
  for (const member of data['team-members'] ?? []) {
    const doc = await strapi.documents('api::team-member.team-member').create({
      status: 'published',
      data: {
        ...member,
        portrait: await id(member.portrait, member.name),
        biography: await blocks(member.biography, member.name),
        questions: await Promise.all(
          (member.questions ?? []).map(async (q: any) => ({ question: q.question, answer: await blocks(q.answer, member.name) })),
        ),
      },
    });
    members.set(member.slug, doc.documentId);
  }

  for (const service of data.services ?? []) {
    await strapi.documents('api::service.service').create({
      status: 'published',
      data: {
        ...service,
        image: await id(service.image, service.name),
        whatIsIncluded: await blocks(service.whatIsIncluded, service.name),
        includedItems: await blocks(service.includedItems, service.name),
        notes: await blocks(service.notes, service.name),
      },
    });
  }

  for (const post of data.posts ?? []) {
    await strapi.documents('api::post.post').create({
      status: 'published',
      data: {
        ...post,
        author: post.author ? members.get(post.author) ?? null : null,
        coverImage: await id(post.coverImage, post.title),
        intro: await blocks(post.intro, post.title),
        sections: await Promise.all(
          (post.sections ?? []).map(async (s: any) => ({ title: s.title, body: await blocks(s.body, post.title) })),
        ),
      },
    });
  }

  strapi.log.info(
    `[seed] ${members.size} team members, ${(data.services ?? []).length} services, ${(data.posts ?? []).length} posts, ${uploaded.size} images`,
  );
  await store.set({ key: 'demoSeeded', value: true });
}

export default defineApp({
  register() {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await grantPublicRead(strapi);
    try {
      await seedDemoContent(strapi);
    } catch (error) {
      strapi.log.error(`[seed] Demo content failed: ${(error as Error).message}`);
    }
  },
});
