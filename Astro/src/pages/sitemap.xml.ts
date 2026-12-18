import type { APIRoute } from 'astro';
import { getPosts, getServices, getTeamMembers, memberUrl, postUrl, serviceUrl } from '../lib/strapi';

const STATIC_PAGES = ['/', '/about', '/services', '/specialists', '/blog', '/contact', '/style-guide', '/licenses', '/changelog', '/instructions'];

export const GET: APIRoute = async ({ site }) => {
  const [services, members, posts] = await Promise.all([getServices(), getTeamMembers(), getPosts()]);
  const paths = [...STATIC_PAGES, ...services.map(serviceUrl), ...members.map(memberUrl), ...posts.map(postUrl)];
  const base = site ?? new URL('http://localhost:4321');
  const urls = paths.map((p) => `  <url><loc>${new URL(p, base).href}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
