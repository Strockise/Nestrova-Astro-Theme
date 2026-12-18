/**
 * Strapi data layer for the Service, Team Member and Post collections.
 *
 * - With `STRAPI_URL` set, every build reads the published entries from the Strapi REST API.
 * - Without it, the build uses the snapshot in `src/data/cms/` (written by `npm run sync`),
 *   so the theme builds and deploys anywhere, even when no Strapi server is reachable.
 *
 * Order, as in the original design: services by their sort order, team members by their number,
 * posts newest first.
 */
import serviceSnapshot from '../data/cms/services.json';
import memberSnapshot from '../data/cms/team-members.json';
import postSnapshot from '../data/cms/posts.json';
import type { BlockNode } from './blocks';

export interface StrapiImage {
  url: string;
  alternativeText?: string | null;
  caption?: string | null;
  width?: number | null;
  height?: number | null;
}

interface Entry {
  documentId: string;
  slug: string;
}

export interface Stat {
  value: string;
  label?: string | null;
}

export interface ChecklistArea {
  name: string;
  points: number;
}

export interface Service extends Entry {
  name: string;
  serviceNumber: string;
  headline: string;
  summary?: string | null;
  image?: StrapiImage | null;
  priceFrom?: string | null;
  stats?: Stat[] | null;
  checklist?: ChecklistArea[] | null;
  whatIsIncluded?: BlockNode[] | null;
  includedItems?: BlockNode[] | null;
  notes?: BlockNode[] | null;
  sortOrder?: number | null;
}

export interface Question {
  question: string;
  answer?: BlockNode[] | null;
}

export interface TeamMember extends Entry {
  name: string;
  memberNumber: string;
  role: string;
  specialityTag?: string | null;
  portrait?: StrapiImage | null;
  joined?: string | null;
  homesCaredFor?: string | null;
  area?: string | null;
  email?: string | null;
  quote?: string | null;
  headline?: string | null;
  intro?: string | null;
  biography?: BlockNode[] | null;
  questions?: Question[] | null;
}

export interface PostSection {
  title: string;
  body?: BlockNode[] | null;
}

export interface Post extends Entry {
  title: string;
  excerpt?: string | null;
  coverImage?: StrapiImage | null;
  publishedOn: string;
  readTime?: string | null;
  category?: string | null;
  author?: Pick<TeamMember, 'name' | 'role' | 'slug'> | null;
  intro?: BlockNode[] | null;
  sections?: PostSection[] | null;
}

const STRAPI_URL = (import.meta.env.STRAPI_URL ?? '').replace(/\/+$/, '');
const STRAPI_API_TOKEN = import.meta.env.STRAPI_API_TOKEN ?? '';
const PAGE_SIZE = 100;

/**
 * Per collection: what to populate (Strapi 5 populates nothing by default), the media and rich
 * text fields to normalise (`component.field` for rich text inside a repeatable component), and
 * the sort order. Kept in sync with scripts/sync-strapi.mjs.
 */
export const COLLECTIONS = {
  services: {
    populate: ['image', 'stats', 'checklist'],
    media: ['image'],
    blocks: ['whatIsIncluded', 'includedItems', 'notes'],
    sort: ['sortOrder:asc', 'id:asc'],
  },
  'team-members': {
    populate: ['portrait', 'questions'],
    media: ['portrait'],
    blocks: ['biography', 'questions.answer'],
    sort: ['memberNumber:asc', 'id:asc'],
  },
  posts: {
    populate: ['coverImage', 'author', 'sections'],
    media: ['coverImage'],
    blocks: ['intro', 'sections.body'],
    sort: ['publishedOn:desc', 'id:desc'],
  },
} as const;
type Collection = keyof typeof COLLECTIONS;

/** Strapi's local upload provider returns site-relative URLs; make them absolute. */
function absoluteMedia(image: StrapiImage | null | undefined): StrapiImage | null {
  if (!image?.url) return null;
  const url = image.url.startsWith('/') ? `${STRAPI_URL}${image.url}` : image.url;
  return {
    url,
    alternativeText: image.alternativeText ?? null,
    caption: image.caption ?? null,
    width: image.width ?? null,
    height: image.height ?? null,
  };
}

const absoluteBlocks = (nodes: BlockNode[] | null | undefined) =>
  nodes?.map((node) => (node.type === 'image' ? { ...node, image: absoluteMedia(node.image) ?? node.image } : node)) ?? null;

function normalise(entry: Record<string, any>, collection: Collection) {
  const { media, blocks } = COLLECTIONS[collection];
  const copy: Record<string, any> = { ...entry };
  for (const field of media) copy[field] = absoluteMedia(copy[field]);
  for (const field of blocks) {
    const [first, nested] = field.split('.');
    if (nested) copy[first] = (copy[first] ?? []).map((item: any) => ({ ...item, [nested]: absoluteBlocks(item[nested]) }));
    else copy[first] = absoluteBlocks(copy[first]);
  }
  return copy;
}

async function fetchCollection<T extends Entry>(collection: Collection): Promise<T[]> {
  const { populate, sort } = COLLECTIONS[collection];
  const entries: Record<string, any>[] = [];
  let page = 1;
  let pageCount = 1;
  do {
    const url = new URL(`/api/${collection}`, STRAPI_URL);
    for (const p of populate) url.searchParams.set(`populate[${p}]`, 'true');
    sort.forEach((s, i) => url.searchParams.set(`sort[${i}]`, s));
    url.searchParams.set('pagination[page]', String(page));
    url.searchParams.set('pagination[pageSize]', String(PAGE_SIZE));
    const response = await fetch(url, {
      headers: STRAPI_API_TOKEN ? { Authorization: `Bearer ${STRAPI_API_TOKEN}` } : {},
    });
    if (!response.ok) {
      throw new Error(
        `Strapi request failed (${response.status} ${response.statusText}) for ${url.pathname}. Check STRAPI_URL and STRAPI_API_TOKEN.`,
      );
    }
    const body = (await response.json()) as { data: Record<string, any>[]; meta: { pagination: { pageCount: number } } };
    entries.push(...body.data);
    pageCount = body.meta.pagination.pageCount;
    page += 1;
  } while (page <= pageCount);

  return entries.map((entry) => normalise(entry, collection) as T);
}

const cache = new Map<string, Promise<unknown[]>>();

function load<T extends Entry>(collection: Collection, snapshot: unknown): Promise<T[]> {
  if (!cache.has(collection)) {
    cache.set(collection, STRAPI_URL ? fetchCollection<T>(collection) : Promise.resolve(snapshot as T[]));
  }
  return cache.get(collection) as Promise<T[]>;
}

/** All published services, in their sort order. */
export const getServices = () => load<Service>('services', serviceSnapshot);
/** All published team members, by member number. */
export const getTeamMembers = () => load<TeamMember>('team-members', memberSnapshot);
/** All published posts, newest first. */
export const getPosts = () => load<Post>('posts', postSnapshot);

export const serviceUrl = (s: Pick<Service, 'slug'>) => `/service/${s.slug}`;
export const memberUrl = (m: Pick<TeamMember, 'slug'>) => `/team-member/${m.slug}`;
export const postUrl = (p: Pick<Post, 'slug'>) => `/post/${p.slug}`;

const date = (value: string, options: Intl.DateTimeFormatOptions) =>
  value ? new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' }) : '';

/** "August 12, 2026": cards and the post hero. */
export const formatDate = (value: string) => date(value, { month: 'long', day: 'numeric', year: 'numeric' });

/** "12 Aug 2026": the post sidebar. */
export function formatShortDate(value: string): string {
  if (!value) return '';
  const d = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  return `${d.getUTCDate()} ${d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })} ${d.getUTCFullYear()}`;
}

/** "6 min read" -> "6 minutes" (post sidebar). */
export const readingMinutes = (readTime: string | null | undefined) =>
  (readTime ?? '').replace(/\s*min(ute)?s?\s*read$/i, ' minutes').trim();

/** Two-digit number: 1 -> "01". */
export const pad = (n: number) => String(n).padStart(2, '0');
