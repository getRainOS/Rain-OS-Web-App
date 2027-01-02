// Public descriptions of the six tools, shown to logged-out visitors at the
// same paths the signed-in app uses. Every claim here matches what the tool
// does in the app. Results are never promised.

export interface ToolPageContent {
  slug: string;
  label: string;
  title: string;
  intro: string;
  group: 'Analysis' | 'Monitoring';
  whatItDoes: string[];
  youGet: string[];
  plan?: string;
  note?: string;
}

export const TOOL_PAGES: Record<string, ToolPageContent> = {
  'content-optimizer': {
    slug: 'content-optimizer',
    label: 'Check My Writing',
    group: 'Analysis',
    title: 'Check whether AI can read and use your content',
    intro: 'Paste an article, landing page, blog post or product description. Check My Writing scores how easily AI can read and quote it, then lists the fixes for each gap.',
    whatItDoes: [
      'You paste the text you want to check. Product descriptions have a length guide, because shoppers and AI shopping answers pull the key facts from the top.',
      'The analysis returns one Rain Score, the four core pillars, and one pillar for your kind of business.',
      'Each gap comes with a specific fix you can act on.',
    ],
    youGet: [
      'A Rain Score, with each item marked as checked by rule or judged by AI',
      'Fixes for each pillar that needs work',
    ],
  },
  'url-scanner': {
    slug: 'url-scanner',
    label: 'Check a Web Page',
    group: 'Analysis',
    title: 'Scan a live page the way AI reads it',
    intro: 'Enter the address of a page that is already live. Check a Web Page reads the page and scores it the same way as Check My Writing.',
    whatItDoes: [
      'You enter a web address. The scanner reads the page as it is published.',
      'The results show what the page is missing, so you can see what to change.',
      'When the scan is done, you can go straight on to check whether AI cites that address.',
    ],
    youGet: [
      'A scan of the live page, with what is missing',
      'Fixes for each gap',
    ],
  },
  'repo-analysis': {
    slug: 'repo-analysis',
    label: 'GitHub Code Check',
    group: 'Analysis',
    title: 'See how easily AI can read and explain your code',
    intro: 'Connect a GitHub repository. GitHub Code Check shows how easily AI can read and explain your project, and lists what to change.',
    whatItDoes: [
      'You connect a GitHub repository and choose which one to check.',
      'The analysis reads the project and scores how clear it is to an AI.',
      'Suggested fixes can be pushed to GitHub from the same screen.',
    ],
    youGet: [
      'A Rain Score for the repository',
      'Fixes you can review, and push to GitHub when you are ready',
    ],
  },
  'citation-monitor': {
    slug: 'citation-monitor',
    label: 'Is AI Citing Me?',
    group: 'Monitoring',
    title: 'Find out whether AI links to your site',
    intro: 'Is AI Citing Me? checks whether AI tools link to your website when people ask the questions you care about. It is a citation monitor for AI answers.',
    whatItDoes: [
      'You enter a question your customers would ask.',
      'Is AI Citing Me? asks the AI tools that question and records which pages they link to, and whether your site is one of them.',
      'You can check the same questions again later to see whether anything has changed.',
    ],
    youGet: [
      'A record of which AI tools cite your pages for each question',
      'The pages each AI tool links to',
    ],
    plan: 'Available on paid plans.',
    note: 'Each AI tool decides what to cite, and we cannot see how it chooses.',
  },
  'share-of-voice': {
    slug: 'share-of-voice',
    label: 'Who AI Recommends',
    group: 'Monitoring',
    title: 'See how often AI recommends your business',
    intro: 'Who AI Recommends shows how often AI names your business for the questions your customers ask, next to the businesses you compete with. Marketers call this share of voice.',
    whatItDoes: [
      'You enter the questions your customers would ask and the businesses you compete with.',
      'Who AI Recommends asks the AI tools those questions and counts how often each business is named.',
      'The results show your share next to your competitors, and the average position in each answer.',
    ],
    youGet: [
      'Your share of AI mentions next to each competitor',
      'The average position your business appears in an answer',
    ],
    plan: 'Available on the Business plan.',
  },
  'brand-visibility': {
    slug: 'brand-visibility',
    label: 'How AI Describes Me',
    group: 'Monitoring',
    title: 'See what AI says about your business',
    intro: 'How AI Describes Me shows whether AI mentions your brand, how it describes you, and what to do if it does not mention you.',
    whatItDoes: [
      'You enter your brand and the topic you want to check.',
      'The tool asks the AI tools about your brand and records what they say.',
      'Where AI does not mention you, the results show what to change so it can.',
    ],
    youGet: [
      'Whether each AI tool mentions your brand',
      'The description each AI gives of your business',
      'Suggested changes when AI does not mention you',
    ],
    plan: 'Available on the Business plan.',
  },
};
