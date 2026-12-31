import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppContext } from '../context/AppContext.jsx';
import { api } from '../api/client.js';
import Upgrade from '../pages/Upgrade.jsx';
import { Pricing } from '../components/marketing/MarketingComponents';
import { nextPathAfterAuth, clearPendingScan } from '../lib/pendingScan.js';

vi.mock('../api/client.js', () => ({
  api: { planInterest: vi.fn(), joinPlanInterest: vi.fn(), createCheckoutSession: vi.fn() },
  getApiKey: vi.fn(() => ''),
}));

vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} });

const show = path => render(
  <AppContext.Provider value={{ user: { email: 'a@b.co', subscriptionStatus: 'active', stripePriceId: null }, refreshUser: vi.fn(), refreshUserUntilPlanChanges: vi.fn() }}>
    <MemoryRouter initialEntries={[path]}><Upgrade /></MemoryRouter>
  </AppContext.Provider>
);

beforeEach(() => {
  vi.clearAllMocks(); clearPendingScan();
  api.planInterest.mockResolvedValue({ data: { plans: [] } });
  api.joinPlanInterest.mockImplementation(async plan => ({ data: { plans: [plan] } }));
});
afterEach(cleanup);

describe('early access', () => {
  it('adds the person to the list from the Plans page, with no checkout', async () => {
    show('/upgrade');
    fireEvent.click(screen.getAllByRole('button', { name: 'Get early access' })[0]);
    expect(await screen.findByText("You're on the list")).toBeTruthy();
    expect(api.joinPlanInterest).toHaveBeenCalledWith('pro');
    expect(api.createCheckoutSession).not.toHaveBeenCalled();
    expect(screen.queryByText(/Manage Billing/)).toBeNull();
  });

  it('says so when the free month is on', async () => {
    api.planInterest.mockResolvedValue({ data: { plans: [], founder: { places: 20, days: 30, placesLeft: 7, active: false, until: null } } });
    api.joinPlanInterest.mockResolvedValue({ data: { plans: ['pro'], founder: { places: 20, days: 30, placesLeft: 6, active: true, until: '2027-01-30T12:00:00Z' } } });
    show('/upgrade');
    expect(await screen.findByText(/7 places left/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Get early access' })[0]);
    expect(await screen.findByText(/Pro is on, free until January 30/)).toBeTruthy();
  });

  it('finishes a request made on the pricing page before signup', async () => {
    render(<MemoryRouter><Pricing /></MemoryRouter>);
    fireEvent.click(screen.getAllByText('Get early access')[1]);
    expect(nextPathAfterAuth()).toBe('/upgrade?early=business');
    cleanup();
    show('/upgrade?early=business');
    expect(await screen.findByText("You're on the list")).toBeTruthy();
    expect(api.joinPlanInterest).toHaveBeenCalledWith('business');
    expect(nextPathAfterAuth()).toBe('/dashboard');
  });
});
