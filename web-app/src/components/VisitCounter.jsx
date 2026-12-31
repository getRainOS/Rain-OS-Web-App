import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { api, getApiKey } from '../api/client.js';
import { getPageMeta } from '../lib/pageMeta.js';
import { getSource } from '../lib/visits.js';

// Adds one to today's total for a public page. Signed-in visits, app pages and
// browsers that ask not to be tracked are left out.
export default function VisitCounter() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (navigator.globalPrivacyControl) return;
    const path = pathname.replace(/\/+$/, '') || '/';
    if (path !== '/login' && !getPageMeta(path)) return;
    const source = getSource();
    if (getApiKey()) return;
    api.countVisit(path, source).catch(() => {});
  }, [pathname]);
  return null;
}
