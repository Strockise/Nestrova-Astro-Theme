/**
 * Site-wide settings: name, default SEO text and social image.
 */
export const site = {
  name: 'Nestrova',
  /** Appended to page titles: "About | Nestrova - Household Care Astro Theme". The home page uses it alone. */
  titleSuffix: 'Nestrova - Household Care Astro Theme',
  description:
    'Nestrova is a premium Astro theme for household-care companies offering cleaning, maintenance, repairs, and seasonal services.',
  /** Default social share image (site path or absolute URL). */
  ogImage: '/images/OG-Image.webp',
  lang: 'en',
  /** Contact details used in structured data. */
  phone: '+44 20 7946 0142',
  email: 'care@nestrova.com',
};

/**
 * Interaction ids of the original design. The interaction runtime (public/js/site.js) reads the
 * page id from <html data-wf-page>. Keep them when you edit a page.
 */
export const pages = {
  home: '6aa8c0d7e7bbbb6150353354',
  about: '6aa8c66c7d24ea348565ee10',
  services: '6aa8c66c50231f6413babfed',
  service: '6aa968ef5527721ea5c9d283',
  specialists: '6aa8c66d50231f6413bac03c',
  teamMember: '6aa980ab223eaf500adb1695',
  blog: '6aa8c66f5a71302dc3bf5f48',
  post: '6aa980abe7f0a38653cfc740',
  contact: '6aa8c66fb8071bb7c34dbbd3',
  styleGuide: '6aa8c669a143e6055728cdc2',
  licenses: '6aa8c66a5b452a13838aee9d',
  changelog: '6aa8c66b1637549cd7160cf7',
  instructions: '6aa8c66be7b4fd1e9b5f31c2',
  notFound: '6aaa06108f55dadf26dc717f',
} as const;

export type PageKey = keyof typeof pages;

/** True when `href` is the page being rendered (menu and footer current-page state). */
export function isCurrent(pathname: string, href: string): boolean {
  const clean = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
  return clean(pathname) === clean(href);
}
