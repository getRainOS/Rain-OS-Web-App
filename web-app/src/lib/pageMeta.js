// Title and description for each public page. Used at build time for the HTML
// that crawlers read, and in the browser when a visitor moves between pages.
import { BLOG_POSTS, getPostBySlug } from '../data/blogPosts';
import { TOOL_PAGES } from '../content/toolPages';

export const SITE = 'https://www.getrainos.com';

export const DEFAULT_META = {
  title: 'rain OS: See how AI answers about your business',
  description: 'rain OS shows whether ChatGPT, Google AI, Perplexity and Claude cite your business or content, and walks you through fixing it in plain English.',
};

const PAGES = {
  '/': DEFAULT_META,
  '/ai-check': { title: 'Can AI read your site? Free check | rain OS', description: 'Paste your web address and see the text AI crawlers get without running JavaScript. Free, no signup.' },
  '/pricing': { title: 'Pricing | rain OS', description: 'Compare the Free, Pro and Business plans. Start with 5 free analyses, no credit card needed.' },
  '/local-business': { title: 'AI search for local businesses | rain OS', description: 'Check what AI tools say about your local business and what to change on your website, in plain English.' },
  '/product-sellers': { title: 'AI shopping visibility for product sellers | rain OS', description: 'Score your product page on the facts AI shopping assistants look for, and see the fix for each gap.' },
  '/vibe-coders': { title: 'Make your vibe-coded site readable to AI | rain OS', description: "Sites built with Bolt, Lovable, Cursor or v0 often hide their content from AI. See what's missing and how to fix it." },
  '/content-writers': { title: 'AI readability for writers and marketers | rain OS', description: 'Check how easily AI can read and quote your writing, and get specific fixes for each gap.' },
  '/developers': { title: 'For developers | rain OS', description: 'Check how easily AI can read and explain your docs, README and code, and see what to change.' },
  '/docs': { title: 'Docs | rain OS', description: 'How to use rain OS: analyses, scores and monitoring.' },
  '/ai-readability': { title: 'What is AI readability? | rain OS', description: 'What makes a page easy for AI tools to read and quote, and why it matters.' },
  '/how-we-score': { title: 'How we score | rain OS', description: 'How rain OS scores a page, and the evidence behind it.' },
  '/trust': { title: 'Trust | rain OS', description: 'How rain OS handles your data.' },
  '/support': { title: 'Support | rain OS', description: 'Answers to common questions about rain OS, and how to contact us.' },
  '/privacy': { title: 'Privacy policy | rain OS', description: 'The rain OS privacy policy.' },
  '/terms': { title: 'Terms of service | rain OS', description: 'The rain OS terms of service.' },
  '/blog': { title: 'Blog | rain OS', description: 'Plain-English guides to being found, read and cited by AI.' },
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
    return { title: `${tool.label}: ${tool.title} | rain OS`, description: tool.intro, url: SITE + path };
  }
  if (path.startsWith('/blog/')) {
    const post = getPostBySlug(path.slice(6));
    if (post) return { title: `${post.title} | rain OS`, description: post.subtitle, url: `${SITE}/blog/${post.slug}` };
  }
  return null;
}
