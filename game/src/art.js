// The Ninth Lantern — procedural art. Every creature is an inline SVG built
// from layered silhouettes, horns, wings and glowing eyes, tinted per species,
// so the game ships zero image files and still reads at a glance. The keeper
// (player) and the room icons live here too.

function eyes(x1, x2, y, r = 5, color = '#ffd97a') {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="${color}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${color}"/>
    <circle cx="${x1}" cy="${y}" r="${r * 2.1}" fill="${color}" opacity="0.18"/><circle cx="${x2}" cy="${y}" r="${r * 2.1}" fill="${color}" opacity="0.18"/>`;
}

const EXTRAS = {
  imp: (c) => `<path d="M62 58 L40 18 L84 40 Z" fill="${c}"/><path d="M138 58 L160 18 L116 40 Z" fill="${c}"/>
    <path d="M70 168 q30 14 60 0 l-8 18 q-22 8 -44 0 Z" fill="${c}"/>`,
  hound: (c) => `<path d="M48 66 L30 24 L78 48 Z" fill="${c}"/><path d="M152 66 L170 24 L122 48 Z" fill="${c}"/>
    <ellipse cx="100" cy="128" rx="26" ry="17" fill="${c}"/><path d="M86 140 l6 12 l6 -12 M102 140 l6 12 l6 -12" fill="#f4ead2"/>`,
  acolyte: (c) => `<path d="M100 8 q44 26 40 74 l-80 0 q-4 -48 40 -74Z" fill="${c}"/>
    <path d="M60 180 q40 -22 80 0 l0 14 l-80 0Z" fill="${c}" opacity="0.8"/>`,
  wasp: (c) => `<ellipse cx="42" cy="74" rx="38" ry="15" fill="#cfe8ff" opacity="0.4" transform="rotate(-28 42 74)"/>
    <ellipse cx="158" cy="74" rx="38" ry="15" fill="#cfe8ff" opacity="0.4" transform="rotate(28 158 74)"/>
    <path d="M100 168 l-8 30 l16 0Z" fill="${c}"/><path d="M72 108 h56 M70 132 h60" stroke="#10131c" stroke-width="7"/>`,
  knight: (c) => `<path d="M100 6 l10 34 l-20 0Z" fill="#b3392f"/><rect x="58" y="52" width="84" height="16" rx="6" fill="${c}"/>
    <path d="M44 120 h26 v62 h-26Z" fill="${c}"/><path d="M130 120 h26 v62 h-26Z" fill="${c}"/>`,
  leech: (c) => `<path d="M58 150 q42 34 84 0 l-6 26 q-36 18 -72 0Z" fill="${c}"/>
    <circle cx="100" cy="122" r="17" fill="#10131c"/><path d="M88 112 l5 10 l5 -10 M102 112 l5 10 l5 -10" fill="#f4ead2"/>`,
  ringer: (c) => `<path d="M100 4 q40 8 44 52 l6 22 l-100 0 l6 -22 q4 -44 44 -52Z" fill="${c}"/>
    <circle cx="100" cy="88" r="11" fill="#ffd97a"/>`,
  revenant: (c) => `<path d="M56 60 q-30 -34 -14 -52 q22 14 30 40Z M144 60 q30 -34 14 -52 q-22 14 -30 40Z" fill="${c}"/>
    <path d="M64 176 q36 -20 72 0 l4 16 l-80 0Z" fill="${c}"/>`,
  golem: (c) => `<rect x="34" y="84" width="30" height="78" rx="12" fill="${c}"/><rect x="136" y="84" width="30" height="78" rx="12" fill="${c}"/>
    <path d="M78 128 q22 12 44 0" stroke="#ff9a3c" stroke-width="5" fill="none"/><circle cx="100" cy="150" r="9" fill="#ff9a3c"/>`,
  assassin: (c) => `<path d="M100 10 q42 22 38 66 l-76 0 q-4 -44 38 -66Z" fill="${c}"/>
    <path d="M40 150 l-24 34 M160 150 l24 34" stroke="#dfe7f5" stroke-width="6" stroke-linecap="round"/>`,
  warden: (c) => `<path d="M52 44 h96 l-8 30 h-80Z" fill="${c}"/><rect x="30" y="96" width="26" height="80" rx="10" fill="${c}"/>
    <rect x="144" y="96" width="26" height="80" rx="10" fill="${c}"/><circle cx="100" cy="140" r="15" fill="#ff9a3c"/>
    <circle cx="100" cy="140" r="26" fill="#ff9a3c" opacity="0.2"/>`,
  moth: (c) => `<ellipse cx="38" cy="96" rx="42" ry="62" fill="${c}" opacity="0.75" transform="rotate(-24 38 96)"/>
    <ellipse cx="162" cy="96" rx="42" ry="62" fill="${c}" opacity="0.75" transform="rotate(24 162 96)"/>
    <path d="M84 40 q-16 -30 -34 -34 M116 40 q16 -30 34 -34" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="48" cy="88" r="10" fill="#ffd97a" opacity="0.7"/><circle cx="152" cy="88" r="10" fill="#ffd97a" opacity="0.7"/>`,
  cartographer: (c) => `<path d="M44 40 q56 -30 112 0 l-6 26 q-50 -22 -100 0Z" fill="${c}"/>
    <circle cx="100" cy="132" r="24" fill="none" stroke="#ffd97a" stroke-width="4"/><path d="M100 108 v48 M76 132 h48" stroke="#ffd97a" stroke-width="3"/>`,
  keeper: (c) => `<path d="M100 2 q48 26 44 78 l-88 0 q-4 -52 44 -78Z" fill="${c}"/>
    <rect x="140" y="96" width="34" height="48" rx="8" fill="#2a2118" stroke="#c9973f" stroke-width="4"/>
    <circle cx="157" cy="120" r="13" fill="#ffd97a"/><circle cx="157" cy="120" r="24" fill="#ffd97a" opacity="0.25"/>
    <path d="M52 176 q48 -24 96 0 l6 18 l-108 0Z" fill="${c}"/>`,
};

// One enemy portrait: a hooded/blob body in the species hue, darker cloak,
// species extras (horns, wings, bells...), and the amber eyes everything in
// the tower shares. Bosses and elites get a crown of light behind them.
export function enemyArt(kind, hue, big = false) {
  const body = `hsl(${hue} 42% 30%)`;
  const dark = `hsl(${hue} 48% 17%)`;
  const light = `hsl(${hue} 55% 46%)`;
  const halo = big
    ? `<circle cx="100" cy="96" r="86" fill="hsl(${hue} 80% 55%)" opacity="0.14"/>
       <circle cx="100" cy="96" r="70" fill="none" stroke="hsl(${hue} 85% 62%)" stroke-width="2" opacity="0.5" stroke-dasharray="4 7"/>`
    : `<circle cx="100" cy="100" r="78" fill="hsl(${hue} 70% 50%)" opacity="0.10"/>`;
  return `<svg viewBox="0 0 200 200" class="portrait" aria-hidden="true">
    ${halo}
    <ellipse cx="100" cy="188" rx="52" ry="9" fill="#000" opacity="0.35"/>
    <path d="M100 34 q52 0 56 62 q3 52 -20 84 q-36 14 -72 0 q-23 -32 -20 -84 q4 -62 56 -62Z" fill="${body}"/>
    <path d="M100 34 q52 0 56 62 q1 22 -4 44 q-52 20 -104 0 q-5 -22 -4 -44 q4 -62 56 -62Z" fill="${light}" opacity="0.35"/>
    <path d="M64 178 q36 -18 72 0 l6 14 l-84 0Z" fill="${dark}"/>
    ${(EXTRAS[kind] || (() => ''))(dark)}
    ${eyes(80, 120, 92, big ? 6 : 5)}
    <path d="M86 122 q14 8 28 0" stroke="#10131c" stroke-width="5" fill="none" stroke-linecap="round"/>
  </svg>`;
}

// The player: a small keeper in a teal cloak, holding the eighth lantern high.
export function playerArt() {
  return `<svg viewBox="0 0 200 200" class="portrait" aria-hidden="true">
    <circle cx="100" cy="100" r="80" fill="#ffb84d" opacity="0.10"/>
    <ellipse cx="96" cy="188" rx="48" ry="9" fill="#000" opacity="0.35"/>
    <path d="M96 30 q46 0 50 58 q3 54 -18 92 q-32 12 -64 0 q-21 -38 -18 -92 q4 -58 50 -58Z" fill="#1d5c5c"/>
    <path d="M96 30 q46 0 50 58 q1 20 -4 40 q-46 18 -92 0 q-5 -20 -4 -40 q4 -58 50 -58Z" fill="#2a7d7a" opacity="0.55"/>
    <path d="M96 22 q34 14 32 50 l-64 0 q-2 -36 32 -50Z" fill="#14403f"/>
    ${eyes(80, 112, 88, 5, '#ffe9b0')}
    <path d="M84 114 q12 7 24 0" stroke="#0d2423" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M138 108 q22 -14 26 -38" stroke="#1d5c5c" stroke-width="13" fill="none" stroke-linecap="round"/>
    <rect x="148" y="30" width="34" height="46" rx="8" fill="#2a2118" stroke="#c9973f" stroke-width="4"/>
    <circle cx="165" cy="53" r="12" fill="#ffd97a"/>
    <circle cx="165" cy="53" r="26" fill="#ffd97a" opacity="0.28"/>
    <path d="M156 30 q9 -14 18 0" stroke="#c9973f" stroke-width="4" fill="none"/>
    <path d="M62 178 q34 -16 68 0 l6 14 l-80 0Z" fill="#14403f"/>
  </svg>`;
}

export const NODE_ICONS = {
  battle: '⚔', elite: '♛', shop: '◉', rest: '☾', event: '?', boss: '☀',
};
export const NODE_NAMES = {
  battle: 'Battle', elite: 'Elite', shop: 'Shop', rest: 'Rest Site', event: 'Mystery', boss: 'The Keeper',
};
