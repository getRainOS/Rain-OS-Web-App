// Title and description for each public page. Used at build time for the HTML
// that crawlers read, and in the browser when a visitor moves between pages.
import { BLOG_POSTS, getPostBySlug } from '../data/blogPosts';
import { TOOL_PAGES } from '../content/toolPages';

export const SITE = 'https://www.getrainos.com';

export const DEFAULT_META = {
  title: 'Rain OS: Be readable by AI',
  description: 'Rain OS checks whether AI can read and quote your website, then shows you what to fix in plain English. Start with a free check, no signup.',
};

const PAGES = {
  '/': DEFAULT_META,
  '/ai-check': { title: 'Can AI read your site? Free check | Rain OS', description: 'Paste your web address and see the text AI crawlers get without running JavaScript. Free, no signup.' },
  '/pricing': { title: 'Pricing | Rain OS', description: 'Compare the Free, Pro and Business plans. Start with 5 free analyses, no credit card needed.' },
  '/local-business': { title: 'AI search for local businesses | Rain OS', description: 'Check what AI tools say about your local business and what to change on your website, in plain English.' },
  '/product-sellers': { title: 'AI shopping visibility for product sellers | Rain OS', description: 'Score your product page on the facts AI shopping assistants look for, and see the fix for each gap.' },
  '/vibe-coders': { title: 'Make your vibe-coded site readable to AI | Rain OS', description: "Sites built with Bolt, Lovable, Cursor or v0 often hide their content from AI. See what's missing and how to fix it." },
  '/content-writers': { title: 'AI readability for writers and marketers | Rain OS', description: 'Check how easily AI can read and quote your writing, and get specific fixes for each gap.' },
  '/developers': { title: 'For developers | Rain OS', description: 'Check how easily AI can read and explain your docs, README and code, and see what to change.' },
  '/docs': { title: 'Docs | Rain OS', description: 'How to use Rain OS: analyses, scores and monitoring.' },
  '/ai-readability': { title: 'What is AI readability? | Rain OS', description: 'What makes a page easy for AI tools to read and quote, and why it matters.' },
  '/how-we-score': { title: 'How we score | Rain OS', description: 'How Rain OS scores a page, and the evidence behind it.' },
  '/trust': { title: 'Trust | Rain OS', description: 'How Rain OS handles your data.' },
  '/support': { title: 'Support | Rain OS', description: 'Answers to common questions about Rain OS, and how to contact us.' },
  '/privacy': { title: 'Privacy policy | Rain OS', description: 'The Rain OS privacy policy.' },
  '/terms': { title: 'Terms of service | Rain OS', description: 'The Rain OS terms of service.' },
  '/blog': { title: 'Blog | Rain OS', description: 'Plain-English guides to being found, read and cited by AI.' },
};

// /analyze is left out: robots.txt keeps crawlers away from it.
export const TOOL_PATHS = Object.keys(TOOL_PAGES).filter(slug => slug !== 'content-optimizer').map(slug => `/${slug}`);

export const PUBLIC_PATHS = [...Object.keys(PAGES), ...TOOL_PATHS, ...BLOG_POSTS.map(p => `/blog/${p.slug}`)];

// Null for app pages and addresses that don't exist.
export function getPageMeta(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (PAGES[path]) return { ...PAGES[path], url: SITE + path };
  if (TOOL_PATHS.includes(path)) {
    const tool = TOOL_PAGES[path.slice(1)];
    return { title: `${tool.label.replace(/\?$/, '')}: ${tool.title} | Rain OS`, description: tool.intro, url: SITE + path };
  }
  if (path.startsWith('/blog/')) {
    const post = getPostBySlug(path.slice(6));
    if (post) return { title: `${post.title} | Rain OS`, description: post.subtitle, url: `${SITE}/blog/${post.slug}` };
  }
  return null;
}
