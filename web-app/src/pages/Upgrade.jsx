import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../api/client.js';
import { PAYMENTS_OPEN, PRICE_IDS, PRICE_TO_PLAN } from '../lib/plans.js';
import { clearPendingScan } from '../lib/pendingScan.js';
import PageHeader from '../components/PageHeader.jsx';
import styles from './Upgrade.module.css';


const PLANS = [
  {
    name: 'Trial',
    price: '$0',
    period: '',
    priceId: PRICE_IDS.FREE,
    description: 'Try Rain OS and see how AI reads your content.',
    color: 'var(--text-muted)',
    limit: '5 analyses total',
    features: [
      { label: '5 content analyses (one-time)', included: true },
      { label: 'All 6 core scoring pillars', included: true },
      { label: 'Check My Writing', included: true },
      { label: 'Basic recommendations', included: true },
      { label: 'Check a Web Page', included: true },
      { label: 'GitHub Code Check', included: true },
      { label: 'Is AI Citing Me?', included: false },
      { label: 'Weekly citation tracking', included: false },
      { label: 'How AI Describes Me', included: false },
      { label: 'Who AI Recommends', included: false },
    ],
  },
  {
    name: 'Pro',
    price: '$29',
    period: '/ month',
    priceId: PRICE_IDS.PRO,
    description: 'Everything in Trial, plus the full set of checks for writers, sellers and small businesses.',
    color: 'var(--text)',
    featured: true,
    limit: '200 analyses / month',
    features: [
      { label: '200 analyses / month', included: true },
      { label: 'Everything in Trial', included: true },
      { label: 'Check My Writing', included: true },
      { label: 'Check a Web Page', included: true },
      { label: 'GitHub Code Check', included: true },
      { label: 'Is AI Citing Me?', included: true },
      { label: 'Weekly citation tracking (10 questions)', included: true },
      { label: 'Quick Tools (titles, meta, summarize)', included: true },
      { label: 'Score History', included: true },
      { label: 'How AI Describes Me', included: false },
      { label: 'Who AI Recommends', included: false },
    ],
  },
  {
    name: 'Business',
    price: '$99',
    period: '/ month',
    priceId: PRICE_IDS.BUSINESS,
    description: 'More questions and weekly checks, for a business that wants to watch its AI presence closely.',
    color: 'var(--text)',
    limit: '500 analyses / month',
    features: [
      { label: '500 analyses / month', included: true },
      { label: 'Everything in Pro', included: true },
      { label: 'Is AI Citing Me?', included: true },
      { label: 'Weekly citation tracking (30 questions)', included: true },
      { label: 'How AI Describes Me', included: true },
      { label: 'Who AI Recommends', included: true },
    ],
  },
];

export default function Upgrade() {
  const { user, refreshUser, refreshUserUntilPlanChanges } = useApp();
  const navigate = useNavigate();
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [error, setError] = useState('');
  const [updateSuccess, setUpdateSuccess] = useState(false);
  // Plans this person has asked for while payments are closed.
  const [joined, setJoined] = useState([]);
  const [founder, setFounder] = useState(null); // { until, active, placesLeft }
  const [searchParams] = useSearchParams();
  const asked = searchParams.get('early');
  const canJoin = !PAYMENTS_OPEN && !!user && !user.isDemo;

  async function joinEarlyAccess(plan) {
    setError('');
    setLoadingPlan(plan);
    try {
      const { data } = await api.joinPlanInterest(plan);
      setJoined(data.plans);
      setFounder(data.founder);
      if (data.founder?.active) refreshUser();
    } catch (err) {
      setError(err.message || 'Could not add you to the list. Please try again.');
    } finally {
      setLoadingPlan(null);
    }
  }

  useEffect(() => {
    if (!canJoin) return;
    clearPendingScan();
    // They already asked on the pricing page, so finish that request here.
    if (asked === 'pro' || asked === 'business') { joinEarlyAccess(asked); return; }
    api.planInterest().then(({ data }) => { setJoined(data.plans); setFounder(data.founder); }).catch(() => {});
  }, [canJoin, asked]);

  const currentPriceId = user?.stripePriceId ?? null;

  function getCurrentPlanName() {
    const name = PRICE_TO_PLAN[currentPriceId];
    return !currentPriceId || !name || name === 'Free' ? 'Trial' : name;
  }

  const currentPlan = getCurrentPlanName();
  const isSubscribed = user?.subscriptionStatus === 'active';

  async function handleUpgrade(priceId) {
    setError('');
    setUpdateSuccess(false);
    setLoadingPlan(priceId);
    const successUrl = window.location.origin + '/dashboard';
    const cancelUrl = window.location.origin + '/upgrade';
    try {
      const { data } = await api.createCheckoutSession(priceId, successUrl, cancelUrl);
      if (data?.url) {
        // New subscriber — no active subscription yet, redirect to Checkout.
        // Remember the current plan so the app can poll for the change on return.
        try { sessionStorage.setItem('rain_os_prev_price', currentPriceId ?? ''); } catch (_) {}
        window.location.href = data.url;
      } else if (data?.updated) {
        // Existing subscription was changed in place (upgrade/downgrade) —
        // no payment step needed. Confirm on this page instead of a silent redirect.
        setUpdateSuccess(true);
        refreshUserUntilPlanChanges(currentPriceId);
      } else {
        throw new Error('No checkout URL returned');
      }
    } catch (err) {
      setError(err.message || 'Could not start checkout. Please try at getrainos.com.');
    } finally {
      setLoadingPlan(null);
    }
  }

  async function handleManageBilling() {
    setError('');
    setPortalLoading(true);
    try {
      const { data } = await api.createBillingPortal(window.location.origin + '/upgrade');
      if (data?.url) {
        window.location.href = data.url;
      } else {
        throw new Error('No portal URL returned');
      }
    } catch (err) {
      setError(err.message || 'Could not open billing portal.');
    } finally {
      setPortalLoading(false);
    }
  }

  return (
    <div className={`${styles.root} fade-in`}>
      <PageHeader title="Plans" subtitle={PAYMENTS_OPEN
        ? 'An analysis is one check of one page or one question. Pick the plan that fits how many you run. Change or cancel any time.'
        : 'An analysis is one check of one page or one question. Paid plans open soon. Ask for early access and we\'ll email you first.'} />

      {error && <p className={styles.error}>{error}</p>}

      {!PAYMENTS_OPEN && joined.length === 0 && founder?.placesLeft > 0 && currentPlan === 'Trial' && (
        <p className={styles.note} style={{ textAlign: 'left', marginBottom: 16 }}>
          The first {founder.places} people to ask get Pro free for {founder.days} days. {founder.placesLeft} {founder.placesLeft === 1 ? 'place' : 'places'} left. No card needed.
        </p>
      )}

      {!PAYMENTS_OPEN && founder?.active && (
        <div className={styles.updateSuccess} role="status">
          <span>
            Pro is on, free until {new Date(founder.until).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}. No card, and nothing to cancel.
            After that you go back to the free plan and keep your results.
          </span>
          <button type="button" className={styles.backToDashboardBtn} onClick={() => navigate('/dashboard')}>Start using Pro</button>
        </div>
      )}

      {!PAYMENTS_OPEN && joined.length > 0 && !founder?.active && (
        <div className={styles.updateSuccess} role="status">
          <span>You're on the early access list. We'll email {user?.email} when paid plans open. You haven't been charged.</span>
        </div>
      )}

      {updateSuccess && (
        <div className={styles.updateSuccess}>
          <span>Your plan has been updated.</span>
          <button type="button" className={styles.backToDashboardBtn} onClick={() => navigate('/dashboard')}>
            Back to dashboard
          </button>
        </div>
      )}

      <div className={styles.plans}>
        {PLANS.map((plan, idx) => {
          const isCurrent = currentPlan === plan.name;
          // On a paid plan, your plan is the highlighted one and lower plans
          // are a quiet "switch", not a sales pitch.
          const currentIdx = PLANS.findIndex(p => p.name === currentPlan);
          const onPaid = isSubscribed && currentIdx > 0;
          const highlighted = onPaid ? isCurrent : plan.featured;
          const isLower = onPaid && idx < currentIdx;
          const isLoading = loadingPlan === plan.priceId;
          return (
            <div
              key={plan.name}
              className={`${styles.plan} ${highlighted ? styles.planFeatured : ''}`}
              style={{ '--plan-color': plan.color }}
            >
              {highlighted && <div className={styles.badge}>{onPaid ? 'Your plan' : 'Most Popular'}</div>}

              <div className={styles.planTop}>
                <div className={styles.planName} style={{ color: plan.color }}>{plan.name}</div>
                <div className={styles.planPrice}>
                  {plan.price}
                  <span className={styles.planPeriod}>{plan.period}</span>
                </div>
                <p className={styles.planDesc}>{plan.description}</p>
              </div>

              <div className={styles.planLimit}>{plan.limit}</div>
              <ul className={styles.features}>
                {plan.features.map((f, i) => (
                  <li key={i} className={`${styles.feature} ${!f.included ? styles.featureLocked : ''}`}>
                    <span className={styles.checkmark} style={{ color: f.included ? plan.color : 'var(--text-dim)' }}>
                      {f.included ? '✓' : '—'}
                    </span>
                    <span>{!f.included && <span className="sr-only">Not included: </span>}{f.label}</span>
                  </li>
                ))}
              </ul>

              <div className={styles.planBottom}>
                {isCurrent ? (
                  <span className={styles.currentBadge}>Current Plan</span>
                ) : plan.priceId === 'price_1SeCHg3NMjs4uYdguOgkr3SQ' ? (
                  <span className={styles.currentBadge} style={{ opacity: 0.5 }}>Trial</span>
                ) : !PAYMENTS_OPEN ? (
                  isLower || user?.isDemo ? null : joined.includes(plan.name.toLowerCase()) ? (
                    <span className={styles.currentBadge}>You're on the list</span>
                  ) : (
                    <button
                      className={styles.ctaBtn}
                      style={{ background: plan.color }}
                      onClick={() => joinEarlyAccess(plan.name.toLowerCase())}
                      disabled={loadingPlan === plan.name.toLowerCase()}
                    >
                      {loadingPlan === plan.name.toLowerCase() ? 'Adding you…' : 'Get early access'}
                    </button>
                  )
                ) : (
                  <button
                    className={isLower ? `btn btn-ghost ${styles.ctaBtn}` : styles.ctaBtn}
                    style={isLower ? { background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border)' } : { background: plan.color }}
                    onClick={() => handleUpgrade(plan.priceId)}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <><span className="spinner" style={{ width: 14, height: 14 }} /> Processing…</>
                    ) : (
                      isLower ? `Switch to ${plan.name}` : `Upgrade to ${plan.name}`
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {PAYMENTS_OPEN && isSubscribed && (
        <div className={styles.billingRow}>
          <span className={styles.billingText}>Manage your subscription, invoices, and payment methods:</span>
          <button
            className="btn btn-ghost"
            onClick={handleManageBilling}
            disabled={portalLoading}
          >
            {portalLoading ? <><span className="spinner" /> Opening…</> : 'Manage Billing →'}
          </button>
        </div>
      )}

      {PAYMENTS_OPEN ? (
      <p className={styles.note}>
        All plans billed monthly. Cancel anytime. Subscribed users can manage billing directly from the
        "Manage Billing" button above or from{' '}
        <a href="https://www.getrainos.com" target="_blank" rel="noopener noreferrer" className={styles.link}>
          getrainos.com
        </a>.
      </p>
      ) : (
        <p className={styles.note}>No payment is taken today. When paid plans open, you choose whether to join.</p>
      )}
    </div>
  );
}
