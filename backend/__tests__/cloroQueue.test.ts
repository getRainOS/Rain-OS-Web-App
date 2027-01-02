import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cloroAnswer } from '../services/engines/cloro';

const ok = () => new Response(JSON.stringify({ success: true, result: { text: 'hi', sources: [] } }), { status: 200 });
const tick = async (n = 30) => { for (let i = 0; i < n; i++) await Promise.resolve(); };

describe('the ChatGPT queue', () => {
  beforeEach(() => { process.env.CLORO_API_KEY = 'test-key'; vi.spyOn(console, 'error').mockImplementation(() => {}); });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

  it('never runs two checks at once, and finishes them all', async () => {
    let now = 0, most = 0;
    vi.stubGlobal('fetch', vi.fn(async () => {
      most = Math.max(most, ++now);
      await new Promise(r => setTimeout(r, 2));
      now--;
      return ok();
    }));
    const all = await Promise.all(Array.from({ length: 8 }, (_, i) => cloroAnswer('chatgpt', `q${i}`)));
    expect(all).toHaveLength(8);
    expect(most).toBe(1);
  });

  it('a new request cannot jump in while a slot passes to a waiting one', async () => {
    // Try a new arrival at every step around the hand-over.
    for (let step = 0; step < 25; step++) {
      let now = 0, most = 0;
      const finish: Array<() => void> = [];
      vi.stubGlobal('fetch', vi.fn(() => {
        most = Math.max(most, ++now);
        return new Promise(r => finish.push(() => { now--; r(ok()); }));
      }));
      const jobs = [cloroAnswer('chatgpt', 'a'), cloroAnswer('chatgpt', 'b')];
      await tick();
      // Reading the reply is real async work, so arrive right as the first job resolves.
      const late = jobs[0].then(async () => { await tick(step); return cloroAnswer('chatgpt', 'c'); });
      const direct = new Promise(r => jobs[0].finally(() => r(cloroAnswer('chatgpt', 'd'))));
      let done = false;
      const all = Promise.all([...jobs, late, direct]).then(() => { done = true; });
      while (!done) { finish.shift()?.(); await new Promise(r => setTimeout(r, 0)); }
      await all;
      expect(most).toBe(1);
    }
  });

  it('waits and tries again when cloro says it is busy, and frees the slot after', async () => {
    vi.useFakeTimers();
    const replies = [429, 429, 200, 200];
    const fetchMock = vi.fn(async () => { const s = replies.shift(); return s === 200 ? ok() : new Response('{}', { status: s }); });
    vi.stubGlobal('fetch', fetchMock);
    const first = cloroAnswer('chatgpt', 'a');
    await vi.advanceTimersByTimeAsync(4999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(10001);
    expect((await first).text).toBe('hi');
    expect((await cloroAnswer('chatgpt', 'b')).text).toBe('hi');
  });

  it('a failed check does not block the next one', async () => {
    let n = 0;
    vi.stubGlobal('fetch', vi.fn(async () => (n++ ? ok() : new Response('{}', { status: 500 }))));
    const [a, b] = await Promise.allSettled([cloroAnswer('chatgpt', 'a'), cloroAnswer('chatgpt', 'b')]);
    expect(a.status).toBe('rejected');
    expect(b.status).toBe('fulfilled');
  });
});
