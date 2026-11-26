import { cx } from "./ui";

/**
 * Illustrated covers used where a pro hasn't uploaded photos yet.
 * Each category gets its own scene; hue and variant keep cards distinct.
 */
export function CategoryArt({ slug, hue = 160, variant = 0, className, label }: { slug: string; hue?: number; variant?: number; className?: string; label?: string }) {
  const bg = `hsl(${hue} 32% 86%)`;
  const mid = `hsl(${hue} 28% 74%)`;
  const deep = `hsl(${hue} 45% 32%)`;
  const v = variant % 3;
  return (
    <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" className={cx("block h-full w-full", className)} role="img" aria-label={label ?? `${slug} illustration`}>
      <rect width="400" height="260" fill={bg} />
      <rect x="0" y="190" width="400" height="70" fill={mid} />
      {v === 0 && <rect x="250" y="40" width="110" height="90" rx="6" fill="#fff" opacity=".55" />}
      {v === 1 && <circle cx="320" cy="70" r="38" fill="#fff" opacity=".5" />}
      {v === 2 && <rect x="40" y="40" width="80" height="110" rx="6" fill="#fff" opacity=".5" />}
      <g transform={`translate(${v === 2 ? 220 : 130} 70)`}>{SCENES[slug]?.(deep) ?? SCENES.default!(deep)}</g>
    </svg>
  );
}

const SCENES: Record<string, (c: string) => React.ReactNode> = {
  cleaning: (c) => (
    <g>
      <rect x="10" y="40" width="22" height="100" rx="6" fill={c} />
      <rect x="0" y="130" width="42" height="22" rx="8" fill="#FFC93C" />
      <path d="M60 150 h80 l-10 -70 h-60 z" fill="#fff" />
      <rect x="78" y="62" width="24" height="20" rx="4" fill={c} />
      <circle cx="160" cy="40" r="8" fill="#fff" />
      <circle cx="178" cy="62" r="5" fill="#fff" />
    </g>
  ),
  plumbing: (c) => (
    <g fill="none" stroke={c} strokeWidth="18" strokeLinecap="round">
      <path d="M0 40 h80 v70 h90" />
      <path d="M170 110 v40" stroke="#FFC93C" />
      <circle cx="80" cy="40" r="4" fill={c} />
    </g>
  ),
  electrical: (c) => (
    <g>
      <rect x="20" y="10" width="120" height="140" rx="14" fill="#fff" />
      <rect x="46" y="44" width="20" height="34" rx="6" fill={c} />
      <rect x="94" y="44" width="20" height="34" rx="6" fill={c} />
      <path d="M90 90 l-24 36 h18 l-6 26 l26 -38 h-18 z" fill="#FFC93C" />
    </g>
  ),
  handyman: (c) => (
    <g>
      <rect x="0" y="120" width="200" height="16" rx="4" fill={c} />
      <rect x="20" y="70" width="60" height="50" rx="4" fill="#fff" />
      <rect x="100" y="40" width="70" height="80" rx="4" fill="#fff" opacity=".85" />
      <rect x="140" y="-10" width="14" height="70" rx="5" fill="#FFC93C" transform="rotate(30 147 25)" />
      <rect x="128" y="-18" width="40" height="20" rx="5" fill={c} transform="rotate(30 147 25)" />
    </g>
  ),
  painting: (c) => (
    <g>
      <rect x="0" y="0" width="70" height="150" fill="#fff" />
      <rect x="70" y="0" width="70" height="150" fill="#FFC93C" opacity=".85" />
      <rect x="120" y="50" width="70" height="34" rx="10" fill={c} />
      <rect x="150" y="84" width="10" height="70" rx="4" fill={c} />
    </g>
  ),
  gardening: (c) => (
    <g>
      <ellipse cx="60" cy="110" rx="60" ry="50" fill={c} />
      <ellipse cx="150" cy="120" rx="44" ry="38" fill={c} opacity=".8" />
      <rect x="54" y="120" width="12" height="40" fill="#7a5a3a" />
      <circle cx="40" cy="90" r="6" fill="#FFC93C" />
      <circle cx="160" cy="105" r="6" fill="#FFC93C" />
    </g>
  ),
  moving: (c) => (
    <g>
      <rect x="0" y="50" width="130" height="90" rx="8" fill={c} />
      <path d="M130 80 h40 l30 30 v30 h-70 z" fill="#fff" />
      <circle cx="40" cy="146" r="16" fill="#10201A" />
      <circle cx="160" cy="146" r="16" fill="#10201A" />
      <rect x="20" y="70" width="40" height="34" fill="#FFC93C" />
    </g>
  ),
  "appliance-repair": (c) => (
    <g>
      <rect x="20" y="0" width="140" height="160" rx="14" fill="#fff" />
      <rect x="20" y="0" width="140" height="30" rx="14" fill={c} />
      <circle cx="90" cy="95" r="42" fill={c} />
      <circle cx="90" cy="95" r="28" fill="#cfe3ee" />
      <circle cx="140" cy="15" r="6" fill="#FFC93C" />
    </g>
  ),
  default: (c) => <rect x="0" y="0" width="160" height="140" rx="16" fill={c} />,
};

/** Renders an uploaded image URL, or an illustration for seeded "art:" references. */
export function Photo({ src, slug = "cleaning", hue = 160, alt, className }: { src: string; slug?: string; hue?: number; alt: string; className?: string }) {
  if (src.startsWith("art:")) {
    const key = src.slice(4);
    const map: Record<string, string> = { gauge: "plumbing", tap: "plumbing", sink: "plumbing", clean: "cleaning", hedge: "gardening", bags: "gardening", scratch: "handyman" };
    return <CategoryArt slug={map[key] ?? slug} hue={hue + key.length * 20} variant={key.length} className={className} label={alt} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={cx("h-full w-full object-cover", className)} />;
}
