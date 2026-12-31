// Build-time only: turns each public page into HTML. Used by scripts/prerender.mjs.
import { renderToString } from 'react-dom/server';
import { StaticRouter, Routes, Route } from 'react-router-dom';
import { AppContext } from './context/AppContext.jsx';
import LandingWrapper from './components/LandingWrapper.jsx';
import Home from './pages/Home.tsx';
import LocalBusinessPage from './pages/LocalBusinessPage.tsx';
import ContentWriters from './pages/ContentWriters.tsx';
import VibeCoders from './pages/VibeCoders.tsx';
import PricingPage from './pages/PricingPage.tsx';
import ProductSellers from './pages/ProductSellers.tsx';
import Developers from './pages/Developers.tsx';
import DocsPage from './pages/DocsPage.tsx';
import PrivacyPolicy from './pages/PrivacyPolicy.tsx';
import TrustPage from './pages/TrustPage.tsx';
import TermsOfService from './pages/TermsOfService.tsx';
import SupportPage from './pages/SupportPage.tsx';
import ToolPage from './pages/ToolPage.tsx';
import BlogIndex from './pages/BlogIndex.tsx';
import BlogPost from './pages/BlogPost.tsx';
import AIReadabilityPage from './pages/AIReadabilityPage.tsx';
import HowWeScorePage from './pages/HowWeScorePage.tsx';
import AiCheckPage from './pages/AiCheckPage.jsx';
import { PUBLIC_PATHS, SITE, TOOL_PATHS, getPageMeta } from './lib/pageMeta.js';

export { PUBLIC_PATHS, SITE, getPageMeta };

const PAGES = {
  '/': <Home />,
  '/local-business': <LocalBusinessPage onBack={() => {}} />,
  '/content-writers': <ContentWriters />,
  '/pricing': <PricingPage />,
  '/product-sellers': <ProductSellers />,
  '/vibe-coders': <VibeCoders light />,
  '/developers': <Developers />,
  '/docs': <DocsPage />,
  '/privacy': <PrivacyPolicy />,
  '/trust': <TrustPage />,
  '/terms': <TermsOfService />,
  '/support': <SupportPage />,
  '/blog': <BlogIndex />,
  '/blog/:slug': <BlogPost />,
  '/ai-readability': <AIReadabilityPage />,
  '/how-we-score': <HowWeScorePage />,
  '/ai-check': <AiCheckPage />,
  ...Object.fromEntries(TOOL_PATHS.map(path => [path, <ToolPage slug={path.slice(1)} />])),
};

export function render(path) {
  return renderToString(
    <AppContext.Provider value={{ apiKey: '', user: null }}>
      <StaticRouter location={path}>
        <Routes>
          {Object.entries(PAGES).map(([p, page]) => (
            <Route key={p} path={p} element={<LandingWrapper light={['/', '/vibe-coders', '/ai-check'].includes(p)}>{page}</LandingWrapper>} />
          ))}
        </Routes>
      </StaticRouter>
    </AppContext.Provider>
  );
}
