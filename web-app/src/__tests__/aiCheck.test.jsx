import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { api } from '../api/client.js';
import AiCheckPage from '../pages/AiCheckPage.jsx';
import { nextPathAfterAuth, clearPendingScan } from '../lib/pendingScan.js';

vi.mock('../api/client.js', () => ({ api: { aiCheck: vi.fn() }, getApiKey: vi.fn(() => '') }));

const base = { url: 'https://acme.com', words: 0, sample: '', builder: null, blockedCrawlers: [], checks: { title: true, description: false, heading: false, indexable: true } };
const Where = () => <p>at {useLocation().pathname}</p>;

async function run(result) {
  api.aiCheck.mockResolvedValue({ data: { ...base, ...result } });
  render(
    <MemoryRouter initialEntries={['/ai-check?ref=reddit']}>
      <Routes><Route path="/ai-check" element={<AiCheckPage />} /><Route path="*" element={<Where />} /></Routes>
    </MemoryRouter>
  );
  fireEvent.change(screen.getByLabelText('Your web address'), { target: { value: 'acme.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'Check my site' }));
  await screen.findByText('What we could read');
}

describe('the free AI check page', () => {
  beforeEach(() => { api.aiCheck.mockReset(); clearPendingScan(); });
  afterEach(cleanup);

  it('shows an empty page result with a fix prompt, and passes on where the visitor came from', async () => {
    await run({ verdict: 'empty' });
    expect(api.aiCheck).toHaveBeenCalledWith('acme.com', 'reddit');
    expect(screen.getByRole('button', { name: 'Copy fix prompt' })).toBeTruthy();
  });

  it('names the builder and gives no fix prompt when it cannot tell', async () => {
    await run({ verdict: 'unsure', builder: 'Lovable' });
    expect(screen.getByText("We can't tell from here.")).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Copy fix prompt' })).toBeNull();
  });

  it('carries the address through signup to the scanner', async () => {
    await run({ verdict: 'readable', words: 300, sample: 'Hello' });
    fireEvent.click(screen.getByRole('button', { name: /Get my full report/ }));
    expect(screen.getByText('at /login')).toBeTruthy();
    expect(nextPathAfterAuth()).toBe('/url-scanner?url=https%3A%2F%2Facme.com');
    clearPendingScan();
    expect(nextPathAfterAuth()).toBe('/dashboard');
  });
});
