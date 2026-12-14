import { useState, useEffect, useRef, Suspense } from 'react';
import { lazyWithRetry } from './lib/lazyWithRetry.js';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { getApiKey, setApiKey, clearApiKey, api } from './api/client.js';
import { supabase } from './lib/supabase.js';
import { isDemo, startDemo, exitDemo } from './lib/demo.js';
import { AppContext } from './context/AppContext.jsx';
import AuthModal from './components/AuthModal.jsx';
import Layout from './components/Layout.jsx';
import Report from './pages/Report.jsx';
import AdminUsage from './pages/AdminUsage.jsx';
import { LANES } from './lib/lanes.js';
import Dashboard from './pages/Dashboard.jsx';
import ContentAnalyzer from './pages/ContentAnalyzer.jsx';
import UrlScanner from './pages/UrlScanner.jsx';
import RepoAnalysis from './pages/RepoAnalysis.jsx';
import CitationMonitor from './pages/CitationMonitor.jsx';
import Questions from './pages/Questions.jsx';
import Opportunities from './pages/Opportunities.jsx';
import ImproveQuestion from './pages/ImproveQuestion.jsx';
import FullCheck from './pages/FullCheck.jsx';
import BrandVisibility from './pages/BrandVisibility.jsx';
import ShareOfVoice from './pages/ShareOfVoice.jsx';
import History from './pages/History.jsx';
import ProductFacts from './pages/ProductFacts.jsx';
import Upgrade from './pages/Upgrade.jsx';
import Settings from './pages/Settings.jsx';
import ConfirmEmail from './pages/ConfirmEmail.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';

const Home = lazyWithRetry(() => import('./pages/Home.tsx'));
const LocalBusinessPage = lazyWithRetry(() => import('./pages/LocalBusinessPage.tsx'));
const ContentWriters = lazyWithRetry(() => import('./pages/ContentWriters.tsx'));
const VibeCoders = lazyWithRetry(() => import('./pages/VibeCoders.tsx'));
const PricingPage = lazyWithRetry(() => import('./pages/PricingPage.tsx'));
const ProductSellers = lazyWithRetry(() => import('./pages/ProductSellers.tsx'));
const Developers = lazyWithRetry(() => import('./pages/Developers.tsx'));
const DocsPage = lazyWithRetry(() => import('./pages/DocsPage.tsx'));
const PrivacyPolicy = lazyWithRetry(() => import('./pages/PrivacyPolicy.tsx'));
const TrustPage = lazyWithRetry(() => import('./pages/TrustPage.tsx'));
const TermsOfService = lazyWithRetry(() => import('./pages/TermsOfService.tsx'));
const SupportPage = lazyWithRetry(() => import('./pages/SupportPage.tsx'));
const ToolPage = lazyWithRetry(() => import('./pages/ToolPage.tsx'));
const BlogIndex = lazyWithRetry(() => import('./pages/BlogIndex.tsx'));
const BlogPost = lazyWithRetry(() => import('./pages/BlogPost.tsx'));
const AIReadabilityPage = lazyWithRetry(() => import('./pages/AIReadabilityPage.tsx'));
const HowWeScorePage = lazyWithRetry(() => import('./pages/HowWeScorePage.tsx'));

const BASE_API = 'https://api.getrainos.com';

async function syncWithBackend(accessToken) {
  const res = await fetch(`${BASE_API}/api/auth/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) throw new Error('Account sync failed');
  return res.json();
}

export default function App() {
  const [apiKey, setApiKeyState] = useState(() => getApiKey());
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(true);
  const [userLane, setUserLaneState] = useState(() => {
    // A saved lane that no longer exists would hide every tool in the menu.
    const saved = localStorage.getItem('rain_os_user_lane');
    return LANES.some(l => l.id === saved) ? saved : null;
  });

  function setUserLane(lane) {
    if (lane) localStorage.setItem('rain_os_user_lane', lane);
    else localStorage.removeItem('rain_os_user_lane');
    setUserLaneState(lane);
  }

  useEffect(() => {
    async function initAuth() {
      // Demo: a sample account answered in the browser; no real sign-in.
      if (isDemo()) {
        try { const { data } = await api.me(); setUser(data); } catch (_) {}
        return;
      }
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        try {
          const userData = await syncWithBackend(session.access_token);
          setApiKey(userData.apiKey);
          setApiKeyState(userData.apiKey);
          setUser(userData);
        } catch (_) {
          const existingKey = getApiKey();
          if (existingKey) {
            try {
              const { data } = await api.me();
              setUser(data);
            } catch (_2) {}
          }
        }
      } else if (getApiKey()) {
        try {
          const { data } = await api.me();
          setUser(data);
        } catch (_) {}
      }
      // Auth initialization complete
    }
    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') {
        clearApiKey();
        setApiKeyState('');
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  function onAuth(key, userData) {
    setApiKeyState(key);
    setUser(userData);
  }

  function onLogout() {
    if (isDemo()) { exitDemo(); window.location.replace('/'); return; }
    supabase.auth.signOut().catch(() => {});
    clearApiKey();
    setApiKeyState('');
    setUser(null);
  }

  function refreshUser() {
    api.me()
      .then(({ data }) => setUser(data))
      .catch(() => {});
  }

  // After a plan change the Stripe webhook may land after the user returns, so
  // refetch now and, if the plan still matches the old one, poll every 2s for
  // up to 10s. Runs in the background; a newer call cancels the previous one.
  const planPollRef = useRef(null);
  function refreshUserUntilPlanChanges(prevPriceId) {
    clearTimeout(planPollRef.current);
    let attempts = 0;
    const tick = () => {
      api.me()
        .then(({ data }) => {
          setUser(data);
          if ((data?.stripePriceId ?? null) === (prevPriceId ?? null) && attempts < 5) {
            attempts += 1;
            planPollRef.current = setTimeout(tick, 2000);
          }
        })
        .catch(() => {});
    };
    tick();
  }

  useEffect(() => () => clearTimeout(planPollRef.current), []);

  // Returning from Stripe Checkout: Upgrade.jsx stashes the pre-checkout price
  // before redirecting, so poll for the new plan once the user is loaded.
  useEffect(() => {
    if (!user) return;
    let prev;
    try { prev = sessionStorage.getItem('rain_os_prev_price'); } catch (_) { return; }
    if (prev === null) return;
    try { sessionStorage.removeItem('rain_os_prev_price'); } catch (_) {}
    refreshUserUntilPlanChanges(prev === '' ? null : prev);
  }, [!!user]);

  return (
    <AppContext.Provider value={{ apiKey, user, setUser, onLogout, refreshUser, refreshUserUntilPlanChanges, userLane, setUserLane }}>
      <BrowserRouter>
        <ScrollToTop />
        <AppRoutes apiKey={apiKey} onAuth={onAuth} onLogout={onLogout} refreshUser={refreshUser} />
      </BrowserRouter>
    </AppContext.Provider>
  );
}

function AuthCallbackRoute({ onAuth }) {
  const navigate = useNavigate();

  useEffect(() => {
    async function handleCallback() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        try {
          const userData = await syncWithBackend(session.access_token);
          setApiKey(userData.apiKey);
          onAuth(userData.apiKey, userData);
          navigate('/dashboard', { replace: true });
        } catch {
          navigate('/login', { replace: true });
        }
      } else {
        navigate('/login', { replace: true });
      }
    }
    handleCallback();
  }, []);

  return <div style={{ minHeight: '100vh', background: '#000000' }} />;
}

// /demo: switch this tab into the live demo and open the dashboard. A full
// page load so every part of the app starts from the sample account.
function DemoStart() {
  useEffect(() => { startDemo(); window.location.replace('/dashboard'); }, []);
  return null;
}

function AuthModalRoute({ onAuth }) {
  const navigate = useNavigate();
  const location = useLocation();
  const pending = location.state || {};
  const params = new URLSearchParams(location.search);
  const initialMode = params.get('mode') === 'login' ? 'login' : 'signup';

  return (
    <LandingWrapper light>
      <Home />
      <AuthModal
        onAuth={(key, userData) => {
          onAuth(key, userData);
          if (pending.pendingContent) {
            navigate('/analyze', { replace: true, state: { pendingContent: pending.pendingContent } });
          } else {
            navigate('/dashboard', { replace: true });
          }
        }}
        onBack={() => navigate('/')}
        initialMode={initialMode}
        pendingContent={pending.pendingContent}
      />
    </LandingWrapper>
  );
}

function AppRoutes({ apiKey, onAuth }) {
  const navigate = useNavigate();

  if (!apiKey) {
    return (
      <Suspense fallback={null}>
        <Routes>
          <Route
            path="/"
            element={
              <LandingWrapper light>
                <Home />
              </LandingWrapper>
            }
          />
          <Route path="/demo" element={<DemoStart />} />
          <Route path="/local-business" element={<LandingWrapper><LocalBusinessPage onBack={() => navigate('/')} /></LandingWrapper>} />
          <Route path="/login" element={<AuthModalRoute onAuth={onAuth} />} />
            <Route path="/confirm" element={<ConfirmEmail />} />
          <Route path="/auth/callback" element={<AuthCallbackRoute onAuth={onAuth} />} />
          <Route path="/content-writers" element={<LandingWrapper><ContentWriters /></LandingWrapper>} />
          <Route path="/pricing" element={<LandingWrapper><PricingPage /></LandingWrapper>} />
          <Route path="/product-sellers" element={<LandingWrapper><ProductSellers /></LandingWrapper>} />
          <Route path="/vibe-coders" element={<LandingWrapper light><VibeCoders light /></LandingWrapper>} />
          <Route path="/developers" element={<LandingWrapper><Developers /></LandingWrapper>} />
          <Route path="/docs" element={<LandingWrapper><DocsPage /></LandingWrapper>} />
          <Route path="/privacy" element={<LandingWrapper><PrivacyPolicy /></LandingWrapper>} />
          <Route path="/trust" element={<LandingWrapper><TrustPage /></LandingWrapper>} />
          <Route path="/terms" element={<LandingWrapper><TermsOfService /></LandingWrapper>} />
          <Route path="/support" element={<LandingWrapper><SupportPage /></LandingWrapper>} />
          <Route path="/blog" element={<LandingWrapper><BlogIndex /></LandingWrapper>} />
          <Route path="/blog/:slug" element={<LandingWrapper><BlogPost /></LandingWrapper>} />
          <Route path="/ai-readability" element={<LandingWrapper><AIReadabilityPage /></LandingWrapper>} />
          <Route path="/how-we-score" element={<LandingWrapper><HowWeScorePage /></LandingWrapper>} />
          <Route path="/analyze" element={<LandingWrapper><ToolPage slug="content-optimizer" /></LandingWrapper>} />
          <Route path="/url-scanner" element={<LandingWrapper><ToolPage slug="url-scanner" /></LandingWrapper>} />
          <Route path="/repo-analysis" element={<LandingWrapper><ToolPage slug="repo-analysis" /></LandingWrapper>} />
          <Route path="/citation-monitor" element={<LandingWrapper><ToolPage slug="citation-monitor" /></LandingWrapper>} />
          <Route path="/share-of-voice" element={<LandingWrapper><ToolPage slug="share-of-voice" /></LandingWrapper>} />
          <Route path="/brand-visibility" element={<LandingWrapper><ToolPage slug="brand-visibility" /></LandingWrapper>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/demo" element={<DemoStart />} />
        <Route path="/login" element={<Navigate to="/dashboard" replace />} />
        <Route path="/auth/callback" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/analyze" element={<ContentAnalyzer />} />
          <Route path="/analyze/:id" element={<ContentAnalyzer />} />
        <Route path="/url-scanner" element={<UrlScanner />} />
        <Route path="/repo-analysis" element={<RepoAnalysis />} />
        <Route path="/prompt-research" element={<Questions />} />
        <Route path="/questions" element={<Navigate to="/prompt-research" replace />} />
        <Route path="/opportunities" element={<Opportunities />} />
        <Route path="/improve" element={<ImproveQuestion />} />
        <Route path="/full-check" element={<FullCheck />} />
        <Route path="/citation-monitor" element={<CitationMonitor />} />
        <Route path="/brand-visibility" element={<BrandVisibility />} />
        <Route path="/share-of-voice" element={<ShareOfVoice />} />
        <Route path="/history" element={<History />} />
        <Route path="/products" element={<ProductFacts />} />
        <Route path="/report" element={<Report />} />
        <Route path="/admin/usage" element={<AdminUsage />} />
        <Route path="/upgrade" element={<Upgrade />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/local-business" element={<Navigate to="/dashboard" replace />} />
        <Route path="/content-writers" element={<LandingWrapper><ContentWriters /></LandingWrapper>} />
        <Route path="/pricing" element={<LandingWrapper><PricingPage /></LandingWrapper>} />
        <Route path="/product-sellers" element={<LandingWrapper><ProductSellers /></LandingWrapper>} />
        <Route path="/vibe-coders" element={<LandingWrapper light><VibeCoders light /></LandingWrapper>} />
        <Route path="/developers" element={<LandingWrapper><Developers /></LandingWrapper>} />
        <Route path="/docs" element={<LandingWrapper><DocsPage /></LandingWrapper>} />
        <Route path="/privacy" element={<LandingWrapper><PrivacyPolicy /></LandingWrapper>} />
          <Route path="/trust" element={<LandingWrapper><TrustPage /></LandingWrapper>} />
        <Route path="/terms" element={<LandingWrapper><TermsOfService /></LandingWrapper>} />
        <Route path="/support" element={<LandingWrapper><SupportPage /></LandingWrapper>} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Layout>
  );
}

function LandingWrapper({ children, light }) {
  if (light) {
    return (
      <div className="min-h-screen text-[18px] text-white font-sans relative" style={{ background: '#000000' }}>
        <div className="fixed inset-0 z-0" style={{ background: '#000000' }} />
        <div className="relative z-10 flex flex-col min-h-screen">
          {children}
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-screen text-[18px] text-neutral-50 font-sans relative" style={{ background: '#000000' }}>
      <div className="fixed inset-0 z-0" style={{ background: '#000000' }} />
      <div className="fixed top-[-20%] left-[-10%] w-[800px] h-[800px] rounded-full pointer-events-none z-[2]"
        style={{ background: 'rgba(255,255,255,0.04)', filter: 'blur(150px)', mixBlendMode: 'screen' }} />
      <div className="fixed bottom-[-20%] right-[-10%] w-[800px] h-[800px] rounded-full pointer-events-none z-[2]"
        style={{ background: 'rgba(255,255,255,0.04)', filter: 'blur(150px)', mixBlendMode: 'screen' }} />
      <div className="fixed inset-0 pointer-events-none z-[4]"
        style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.4), transparent, #000000)' }} />
      <div className="relative z-10 flex flex-col min-h-screen">
        {children}
      </div>
    </div>
  );
}
