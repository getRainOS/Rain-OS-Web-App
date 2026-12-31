// The one fix that matters when a page arrives empty.
export const EMPTY_PAGE_FIX = [{
  issue: 'The page arrives empty and its text only appears after JavaScript runs',
  severity: 'high',
  recommendation: 'Put the real text of every public page in the HTML the server sends, using pre-rendering at build time or server-side rendering. Give each page its own title and meta description. Keep the design and behavior the same, and leave signed-in pages as they are. Then tell me how to confirm it with View Page Source (not Inspect).',
}];

export const emptyPagePrompt = url => `My site at ${url} sends an almost empty page, and its text only appears after JavaScript runs. Many AI crawlers don't run JavaScript, so they may see nothing.

${EMPTY_PAGE_FIX[0].recommendation}

Only make the changes this needs. Before you start, tell me which approach you'll use and which files you'll change.`;
