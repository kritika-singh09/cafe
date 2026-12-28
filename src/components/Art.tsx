import { useState, type ReactNode } from 'react';

const PATHS: Record<string, string> = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4',
  cart: 'M3 4h2l2.4 11h10.2L20 8H6M9 20h.01M17 20h.01',
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21c1-4 4.5-6 8-6s7 2 8 6',
  bell: 'M6 17V11a6 6 0 0 1 12 0v6l2 1H4l2-1Zm4 4h4',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  menu: 'M4 7h16M4 12h16M4 17h16',
  bike: 'M6 14a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm12 0a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM6 17.5 10 9h5l3 8.5M9 6h3',
  leaf: 'M5 19C5 9 11 5 20 4c0 10-5 15-13 14M5 20l8-9',
  shield: 'M12 3 4 6v6c0 5 3.5 7.5 8 9 4.5-1.500 8-4 8-9V6l-8-3Zm-3 9 2 2 4-4',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2',
};

export const Icon = ({ name, size = 20 }: { name: keyof typeof PATHS | string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);

const TINTS = ['#fdeedd', '#e9f4e4', '#fde8e4', '#f1eafa', '#fff3d6'];
export const tint = (seed: string): string => TINTS[[...seed].reduce((n, c) => n + c.charCodeAt(0), 0) % TINTS.length]!;

/** Original illustration of a filled bowl, used where the cafe has not uploaded a photo. */
export function Bowl() {
  return (
    <svg viewBox="0 0 200 180" aria-hidden="true" className="bowl">
      <path d="M70 45c-8-10 8-14 0-26M100 40c-8-10 8-14 0-28M130 45c-8-10 8-14 0-26" stroke="#d8b89a" strokeWidth="4" fill="none" strokeLinecap="round" />
      <ellipse cx="100" cy="168" rx="70" ry="8" fill="#000" opacity=".08" />
      <ellipse cx="100" cy="88" rx="82" ry="22" fill="#f6a43a" />
      <circle cx="62" cy="80" r="17" fill="#e8492d" />
      <circle cx="62" cy="80" r="9" fill="#ff8a6b" />
      <path d="M82 84c4-30 34-32 40-8-12 12-28 14-40 8Z" fill="#5fa83f" />
      <circle cx="134" cy="80" r="18" fill="#ffd25e" />
      <circle cx="110" cy="92" r="10" fill="#fff4dc" />
      <path d="M18 88c0 48 36 76 82 76s82-28 82-76c-14 14-46 22-82 22S32 102 18 88Z" fill="var(--brand)" />
      <path d="M38 124c14 10 36 15 62 15s48-5 62-15" stroke="#fff" strokeWidth="5" fill="none" opacity=".55" strokeLinecap="round" />
    </svg>
  );
}

const Shadow = () => <ellipse cx="100" cy="166" rx="72" ry="8" fill="#000" opacity=".08" />;

const DISHES: [RegExp, ReactNode][] = [
  [/burger|sandwich|wrap/i, (
    <>
      <path d="M30 76c0-34 31-52 70-52s70 18 70 52Z" fill="#e29a45" />
      <path d="M70 46h4M100 38h4M128 50h4M92 56h4M52 62h4" stroke="#fff1cf" strokeWidth="5" strokeLinecap="round" />
      <path d="M26 82q12 14 25 0t25 0t25 0t25 0t25 0t23 0v10H26Z" fill="#5fa83f" />
      <rect x="32" y="92" width="136" height="14" rx="7" fill="#e8492d" />
      <path d="M32 104h136l-22 18-14-12-12 10H32Z" fill="#ffc83d" />
      <rect x="28" y="114" width="144" height="22" rx="11" fill="#7a3f22" />
      <path d="M32 138h136c0 16-12 24-28 24H60c-16 0-28-8-28-24Z" fill="#e29a45" />
    </>
  )],
  [/pizza/i, (
    <>
      <circle cx="100" cy="90" r="74" fill="#e29a45" />
      <circle cx="100" cy="90" r="62" fill="#e8492d" />
      <circle cx="100" cy="90" r="56" fill="#ffd25e" />
      <path d="M100 16v148M26 90h148M48 38l104 104M152 38 48 142" stroke="#e29a45" strokeWidth="2" />
      {[[76, 62], [128, 70], [70, 108], [112, 124], [104, 88]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="11" fill="#c93a22" />)}
      {[[100, 56], [136, 104], [86, 130], [62, 84]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="9" ry="5" fill="#4f9433" />)}
    </>
  )],
  [/cake|dessert|brownie|ice|sweet|pastry/i, (
    <>
      <ellipse cx="100" cy="146" rx="82" ry="18" fill="#fff" />
      <path d="M52 92c6-30 90-30 96 0l8 46c-20 16-92 16-112 0Z" fill="#6b3a22" />
      <path d="M52 92c4-22 92-22 96 0 0 10-10 6-12 22-3 12-14 8-14-4-6-6-12 2-14 18-3 10-14 8-15-4-2-18-14-4-18-10-2-8-23-6-23-22Z" fill="#43210f" />
      <circle cx="100" cy="66" r="14" fill="#e8492d" />
      <path d="M100 52c2-12 10-18 20-18" stroke="#4f9433" strokeWidth="4" fill="none" strokeLinecap="round" />
    </>
  )],
  [/drink|coffee|tea|shake|juice|lassi|soda|cola|beverage|smoothie/i, (
    <>
      <path d="M112 62 134 14" stroke="#e8492d" strokeWidth="8" strokeLinecap="round" />
      <path d="M56 52h88l-12 104c-1 8-6 10-12 10H80c-6 0-11-2-12-10Z" fill="#fff" />
      <path d="M62 76h76l-10 82c0 3-3 4-6 4H78c-3 0-6-1-6-4Z" fill="#9b6238" />
      <rect x="80" y="86" width="22" height="22" rx="5" fill="#fff" opacity=".45" transform="rotate(15 91 97)" />
      <rect x="104" y="116" width="20" height="20" rx="5" fill="#fff" opacity=".35" transform="rotate(-18 114 126)" />
      <rect x="50" y="46" width="100" height="12" rx="6" fill="var(--brand)" />
    </>
  )],
];

export function Dish({ name = '' }: { name?: string }) {
  const drawing = DISHES.find(([match]) => match.test(name))?.[1];
  if (!drawing) return <Bowl />;
  return (
    <svg viewBox="0 0 200 180" aria-hidden="true" className="bowl">
      <Shadow />
      {drawing}
    </svg>
  );
}

export function Photo({ src, alt }: { src: string | null | undefined; alt: string }) {
  const [failed, setFailed] = useState<string>();
  return src && failed !== src ? (
    <img src={src} alt={alt} loading="lazy" onError={() => setFailed(src)} className="photo" />
  ) : (
    <div className="photo art" style={{ background: tint(alt) }}>
      <Dish name={alt} />
    </div>
  );
}
