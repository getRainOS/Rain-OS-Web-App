import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import PillarScores from '../components/PillarScores.jsx';
import { LANES } from '../lib/lanes.js';

afterEach(cleanup);

const LABEL = 'Page Text Readable Without JavaScript';

function show(technical_signals, lane) {
  const pillarScores = { aiReadability: 60, digitalAuthority: 60, conversionReadiness: 60 };
  render(<PillarScores result={{ overallScore: 60, pillarScores, module: lane, technical_signals }} lane={lane} />);
  screen.queryAllByRole('button').forEach(b => fireEvent.click(b));
}

describe('the page text check under AI Readability', () => {
  it.each(LANES.map(l => l.id))('shows for the %s lane', lane => {
    show({ hasRobotsTxt: true, aiCrawlerAccess: [], isJsRendered: true }, lane);
    expect(screen.queryAllByText(LABEL).length).toBeGreaterThan(0);
  });

  // The shape a real scan returns: scored with a content type's measured checks.
  it.each(LANES.map(l => l.id))('shows in a full scan result for the %s lane', lane => {
    const result = { overallScore: 60, pillarScores: { aiReadability: 60 }, measured_checks: [], page_access: { isJsRendered: true, hasRobotsTxt: true, aiCrawlerAccess: [] } };
    render(<PillarScores result={result} lane={lane} />);
    screen.queryAllByRole('button').forEach(b => fireEvent.click(b));
    expect(screen.queryAllByText(LABEL)).toHaveLength(1);
  });

  it('is left out when no page was scanned', () => {
    show(undefined, 'general');
    expect(screen.queryAllByText(LABEL)).toHaveLength(0);
  });
});
