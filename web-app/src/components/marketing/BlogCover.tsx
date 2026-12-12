import { BLOG_POSTS } from '../../data/blogPosts';

// A flat, geometric cover for a blog post, in the same style as the site's
// illustrations. No text, no photos. Each post gets its own place in a grid of
// 8 layouts x 4 palettes, by its position in the post list. Neighbouring posts
// never share a layout, and the first 32 posts each get a different combination.

type Palette = { ground: string; ink: string; a: string; b: string; c: string; paper: string };

const PALETTES: Palette[] = [
  // Cream, black, red, orange, blue.
  { ground: '#F4EFE4', ink: '#161616', a: '#D8432A', b: '#F59A1B', c: '#1F4FBF', paper: '#FBF8F1' },
  // Sage, navy, green, yellow, white.
  { ground: '#E4ECDF', ink: '#14213D', a: '#2F6F4E', b: '#F2C14E', c: '#3E7CB1', paper: '#FFFFFF' },
  // Dark, cream lines, coral, amber, sky.
  { ground: '#1B1B1F', ink: '#F4EFE4', a: '#FF5A36', b: '#FFB347', c: '#4CC9F0', paper: '#2A2A31' },
  // Blush, plum, magenta, peach, violet.
  { ground: '#F6D6E0', ink: '#2B1B3D', a: '#E63B6F', b: '#FFB35C', c: '#7B5CF0', paper: '#FFF5F8' },
];

const STROKE = 10;

function Layout({ index, p }: { index: number; p: Palette }) {
  const frame = { stroke: p.ink, strokeWidth: STROKE };
  switch (index) {
    case 0:
      // A framed half-disc with a circle on a blue panel.
      return (
        <>
          <rect x="40" y="40" width="190" height="280" fill={p.paper} {...frame} />
          <path d="M135 80 A 90 90 0 0 1 135 260 Z" fill={p.a} />
          <path d="M135 80 A 90 90 0 0 0 135 260 Z" fill={p.ink} />
          <rect x="250" y="40" width="190" height="280" fill={p.c} {...frame} />
          <circle cx="345" cy="180" r="70" fill={p.paper} />
        </>
      );
    case 1:
      // An orange panel with a sun and a hanging block.
      return (
        <>
          <rect x="50" y="60" width="380" height="240" fill={p.b} {...frame} />
          <circle cx="200" cy="200" r="60" fill={p.a} />
          <rect x="270" y="120" width="70" height="120" fill={p.ink} />
          <path d="M240 50 L380 50 L360 110 L260 110 Z" fill={p.ink} />
        </>
      );
    case 2:
      // A disc on paper beside a stacked bar.
      return (
        <>
          <rect x="60" y="50" width="200" height="260" fill={p.paper} {...frame} />
          <circle cx="160" cy="180" r="80" fill={p.c} />
          <rect x="290" y="50" width="130" height="120" fill={p.a} />
          <rect x="290" y="190" width="130" height="120" fill={p.b} />
          <rect x="290" y="190" width="130" height="120" fill="none" {...frame} />
        </>
      );
    case 3:
      // A large half-disc rising from a base bar.
      return (
        <>
          <rect x="0" y="260" width="480" height="100" fill={p.ink} />
          <path d="M100 260 A 140 140 0 0 1 380 260 Z" fill={p.a} />
          <rect x="290" y="70" width="110" height="110" fill={p.c} />
          <circle cx="120" cy="120" r="34" fill={p.b} />
        </>
      );
    case 4:
      // Concentric rings, alternating colours, around an off-centre dot.
      return (
        <>
          <circle cx="240" cy="180" r="150" fill={p.a} />
          <circle cx="240" cy="180" r="115" fill={p.paper} />
          <circle cx="240" cy="180" r="85" fill={p.c} />
          <circle cx="240" cy="180" r="55" fill={p.paper} />
          <circle cx="240" cy="180" r="25" fill={p.ink} />
        </>
      );
    case 5:
      // Horizontal bands with a sun sitting on the top band.
      return (
        <>
          <rect x="0" y="0" width="480" height="120" fill={p.c} />
          <rect x="0" y="120" width="480" height="60" fill={p.paper} />
          <rect x="0" y="180" width="480" height="60" fill={p.a} />
          <rect x="0" y="240" width="480" height="60" fill={p.paper} />
          <rect x="0" y="300" width="480" height="60" fill={p.ink} />
          <circle cx="330" cy="120" r="60" fill={p.b} />
        </>
      );
    case 6:
      // A diagonal split with a block in each half.
      return (
        <>
          <polygon points="0,0 480,0 480,220 0,300" fill={p.c} />
          <polygon points="0,300 480,220 480,360 0,360" fill={p.a} />
          <rect x="60" y="60" width="120" height="120" fill={p.b} {...frame} />
          <circle cx="360" cy="260" r="45" fill={p.paper} />
        </>
      );
    default:
      // A dot grid, with some squares filled in.
      return (
        <>
          {[0, 1, 2, 3].map(col =>
            [0, 1, 2].map(row => {
              const filled = (col + row * 2) % 3 === 0;
              const colour = filled ? (col % 2 === 0 ? p.a : p.b) : p.paper;
              return (
                <rect
                  key={`${col}-${row}`}
                  x={50 + col * 100}
                  y={40 + row * 100}
                  width="80"
                  height="80"
                  fill={colour}
                  {...frame}
                />
              );
            })
          )}
        </>
      );
  }
}

function variantFor(slug: string): { layout: number; palette: number } {
  const position = Math.max(0, BLOG_POSTS.findIndex(post => post.slug === slug));
  return { layout: position % 8, palette: Math.floor(position / 8) % PALETTES.length };
}

export default function BlogCover({ slug, className = '' }: { slug: string; className?: string }) {
  const { layout, palette } = variantFor(slug);
  const p = PALETTES[palette];
  return (
    <svg
      viewBox="0 0 480 360"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={`block w-full h-full ${className}`}
    >
      <rect width="480" height="360" fill={p.ground} />
      <Layout index={layout} p={p} />
    </svg>
  );
}
