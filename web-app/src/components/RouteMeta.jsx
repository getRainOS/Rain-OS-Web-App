import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { DEFAULT_META, getPageMeta } from '../lib/pageMeta.js';

// Keeps the tab title, description and canonical address right as visitors move
// between pages without a full page load.
export default function RouteMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = getPageMeta(pathname);
    const { title, description } = meta || DEFAULT_META;
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    let link = document.querySelector('link[rel="canonical"]');
    if (!meta) { link?.remove(); return; }
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = meta.url;
  }, [pathname]);
  return null;
}
