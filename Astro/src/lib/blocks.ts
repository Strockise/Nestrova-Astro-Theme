/**
 * Renders Strapi "Blocks" rich text to the HTML the original template's rich text elements
 * produced (headings, paragraphs, lists, quotes and image figures), so the existing
 * `.blog-details`, `.team-details`, `.team-list` and `.service-details` (`.w-richtext`) styles apply unchanged.
 *
 * - A line break inside a block (Shift+Enter in the editor) becomes `<br>`.
 * - An image block renders as a full-width figure; the image's Caption (Media Library) becomes
 *   its `<figcaption>`.
 */
import type { StrapiImage } from './strapi';

export interface BlockText {
  type: 'text';
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
}
export interface BlockLink {
  type: 'link';
  url: string;
  children: BlockText[];
}
export type BlockInline = BlockText | BlockLink;
export type BlockNode =
  | { type: 'paragraph'; children: BlockInline[] }
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; children: BlockInline[] }
  | { type: 'quote'; children: BlockInline[] }
  | { type: 'code'; children: BlockInline[] }
  | { type: 'list'; format: 'ordered' | 'unordered'; children: BlockNode[] }
  | { type: 'list-item'; children: BlockInline[] }
  | { type: 'image'; image: StrapiImage; children?: BlockInline[] };

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(node: BlockInline): string {
  if (node.type === 'link') {
    return `<a href="${escapeHtml(node.url)}">${node.children.map(inline).join('')}</a>`;
  }
  let html = escapeHtml(node.text).replace(/\n/g, '<br>');
  if (node.code) html = `<code>${html}</code>`;
  if (node.bold) html = `<strong>${html}</strong>`;
  if (node.italic) html = `<em>${html}</em>`;
  if (node.underline) html = `<u>${html}</u>`;
  if (node.strikethrough) html = `<s>${html}</s>`;
  return html;
}

function figure(image: StrapiImage): string {
  const size = image.width && image.height ? ` width="${image.width}" height="${image.height}"` : '';
  const img = `<img src="${escapeHtml(image.url)}" alt="${escapeHtml(image.alternativeText ?? '')}"${size} loading="lazy">`;
  const max = image.width ? ` style="max-width:${image.width}px"` : '';
  const caption = image.caption ? `<figcaption>${escapeHtml(image.caption)}</figcaption>` : '';
  return `<figure class="w-richtext-figure-type-image w-richtext-align-fullwidth"${max} data-rt-type="image" data-rt-align="fullwidth"><div>${img}</div>${caption}</figure>`;
}

function block(node: BlockNode): string {
  switch (node.type) {
    case 'paragraph':
      return `<p>${node.children.map(inline).join('')}</p>`;
    case 'heading':
      return `<h${node.level}>${node.children.map(inline).join('')}</h${node.level}>`;
    case 'quote':
      return `<blockquote>${node.children.map(inline).join('')}</blockquote>`;
    case 'code':
      return `<pre><code>${node.children.map(inline).join('')}</code></pre>`;
    case 'list': {
      const tag = node.format === 'ordered' ? 'ol' : 'ul';
      return `<${tag}>${node.children.map(block).join('')}</${tag}>`;
    }
    case 'list-item':
      return `<li>${node.children.map(inline).join('')}</li>`;
    case 'image':
      return node.image?.url ? figure(node.image) : '';
    default:
      return '';
  }
}

export function renderBlocks(nodes: BlockNode[] | null | undefined): string {
  return (nodes ?? []).map(block).join('');
}
