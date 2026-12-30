/**
 * 23 unique custom vector SVG radio station emblems for Leonida Radio VI.
 */

const BADGES = {
  flash: { top: 'LEONIDA POP', main: ['FLASH', 'FM'], sub: '101.5 FM', size: 30, italic: true },
  vice_city: { top: '80s SYNTH', main: ['VICE', 'CITY'], sub: '99.1 FM', size: 30, italic: true },
  emotion: { top: 'SOFT ROCK', main: ['EMOTION'], sub: '98.3 FM', size: 25, italic: true },
  vrock: { top: 'CLASSIC ROCK', main: ['V-ROCK'], sub: '97.3 FM', size: 30, italic: false },
  vcrr: { top: 'TRAP & DRILL', main: ['VCRR'], sub: '93.5 FM', size: 36, italic: true },
  cocoteo: { top: 'LATINO 24H', main: ['COCOTEO'], sub: '105.9 FM', size: 24, italic: true },
  honey: { top: '90s R&B', main: ['HONEY', 'FM'], sub: '103.1 FM', size: 29, italic: false },
  dirty_south: { top: 'MIAMI & SUL', main: ['DIRTY', 'SOUTH'], sub: '95.7 FM', size: 25, italic: false },
  circoloco: { top: 'HOUSE CLUB', main: ['CIRCO', 'LOCO'], sub: '107.7 FM', size: 25, italic: false },
  vault: { top: 'UNDERGROUND', main: ['THE', 'VAULT'], sub: '104.3 FM', size: 27, italic: false },
  stockyard: { top: 'INDIE ELECTRO', main: ['STOCK', 'YARD'], sub: '91.9 FM', size: 25, italic: true },
  chamber: { top: 'THRASH METAL', main: ['CHAMBER'], sub: '106.6 FM', size: 23, italic: false },
  afrobank: { top: 'AFROBEATS', main: ['AFRO', 'BANK'], sub: '96.3 FM', size: 26, italic: false },
  la_ola: { top: 'SALSA CLÁSSICA', main: ['LA OLA'], sub: '100.7 FM', size: 30, italic: true },
  worldwide: { top: 'GLOBAL GROOVES', main: ['WORLD', 'WIDE'], sub: '89.5 FM', size: 25, italic: false },
  jazz: { top: 'FUSION GROOVE', main: ['LEONIDA', 'JAZZ'], sub: '88.7 FM', size: 23, italic: true },
  country: { top: 'OUTLAW', main: ['BACK', 'COUNTRY'], sub: '92.5 FM', size: 22, italic: false },
  blues: { top: 'ELECTRIC BLUES', main: ['GLORIANA', 'BLUES'], sub: '90.3 FM', size: 21, italic: true },
  mud_club: { top: 'MUD & METAL', main: ['MUD', 'CLUB'], sub: '94.1 FM', size: 28, italic: false },
  on_u: { top: 'DUB & REGGAE', main: ['ON-U'], sub: '99.9 FM', size: 36, italic: false },
  kaleidoscope: { top: 'WORLD POP', main: ['KALEIDO', 'SCOPE'], sub: '102.3 FM', size: 20, italic: true },
  la_perle: { top: 'KOMPA HAITI', main: ['LA PERLE'], sub: '105.1 FM', size: 24, italic: false },
  symphony: { top: 'CLÁSSICA', main: ['SYMPHONY'], sub: '88.1 FM', size: 21, italic: true }
};

function escXml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function symbolArtwork(style, p, s) {
  switch (style) {
    case 'flash':
      return `<polygon points="122,28 72,110 106,110 86,184 140,94 104,94" fill="${p}" fill-opacity="0.32" stroke="${s}" stroke-width="3" stroke-linejoin="round"/>`;
    case 'vice_city':
      return `
        <circle cx="105" cy="98" r="56" fill="${s}" fill-opacity="0.28"/>
        <circle cx="105" cy="98" r="56" fill="${p}" fill-opacity="0.18"/>
        <rect x="44" y="108" width="122" height="5" fill="#101119" opacity="0.88"/>
        <rect x="44" y="120" width="122" height="6" fill="#101119" opacity="0.88"/>
        <rect x="44" y="134" width="122" height="8" fill="#101119" opacity="0.88"/>
      `;
    case 'emotion':
      return `
        <path d="M105 156 C30 116 42 52 105 84 C168 52 180 116 105 156Z" fill="${p}" fill-opacity="0.22" stroke="${p}" stroke-width="3"/>
        <polyline points="32,148 78,148 92,130 108,166 122,148 178,148" fill="none" stroke="${s}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.75"/>
      `;
    case 'vrock':
      return `<polygon points="40,68 68,68 105,152 142,68 170,68 118,170 92,170" fill="${p}" fill-opacity="0.28" stroke="${s}" stroke-width="2.8" stroke-linejoin="round"/>`;
    case 'vcrr':
      return `
        <polygon points="105,28 182,105 105,182 28,105" fill="${p}" fill-opacity="0.18" stroke="${p}" stroke-width="3"/>
        <line x1="62" y1="148" x2="148" y2="62" stroke="${s}" stroke-width="6" opacity="0.22"/>
        <line x1="84" y1="168" x2="168" y2="84" stroke="${s}" stroke-width="6" opacity="0.22"/>
      `;
    case 'cocoteo': {
      let rays = '';
      for (let i = 0; i < 12; i++) {
        const a = (i * 30 * Math.PI) / 180;
        const x1 = (105 + 42 * Math.cos(a)).toFixed(1);
        const y1 = (105 + 42 * Math.sin(a)).toFixed(1);
        const x2 = (105 + 84 * Math.cos(a)).toFixed(1);
        const y2 = (105 + 84 * Math.sin(a)).toFixed(1);
        rays += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${i % 2 === 0 ? p : s}" stroke-width="6" stroke-linecap="round" opacity="0.34"/>`;
      }
      return rays;
    }
    case 'honey': {
      const hex = (cx, cy, r, op) => {
        const pts = [];
        for (let k = 0; k < 6; k++) {
          const a = ((k * 60 + 30) * Math.PI) / 180;
          pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
        }
        return `<polygon points="${pts.join(' ')}" fill="${p}" fill-opacity="${op}" stroke="${p}" stroke-width="2" opacity="0.8"/>`;
      };
      return hex(105, 105, 30, 0.24) + hex(60, 79, 24, 0.13) + hex(150, 79, 24, 0.13) + hex(60, 131, 24, 0.13) + hex(150, 131, 24, 0.13);
    }
    case 'dirty_south':
      return `
        <polygon points="64,66 56,36 86,54 105,28 124,54 154,36 146,66" fill="${p}" fill-opacity="0.45" stroke="${p}" stroke-width="2.2"/>
        <circle cx="105" cy="105" r="74" fill="none" stroke="${s}" stroke-width="2.2" opacity="0.5"/>
      `;
    case 'circoloco':
      return `
        <path d="M148,46 A72,72 0 0,1 148,164" fill="none" stroke="${p}" stroke-width="9" stroke-linecap="round" opacity="0.8"/>
        <path d="M62,164 A72,72 0 0,1 62,46" fill="none" stroke="${s}" stroke-width="9" stroke-linecap="round" opacity="0.55"/>
      `;
    case 'vault': {
      let spokes = `<circle cx="105" cy="105" r="68" fill="none" stroke="${p}" stroke-width="5" opacity="0.65"/>`;
      for (let i = 0; i < 6; i++) {
        spokes += `<line x1="105" y1="62" x2="105" y2="36" stroke="${p}" stroke-width="6" stroke-linecap="round" transform="rotate(${i * 60} 105 105)" opacity="0.55"/>`;
      }
      return spokes;
    }
    case 'stockyard':
      return `
        <rect x="44" y="64" width="122" height="82" rx="14" fill="none" stroke="${p}" stroke-width="2.8" opacity="0.7"/>
        <line x1="60" y1="105" x2="150" y2="105" stroke="${s}" stroke-width="1.5" opacity="0.28"/>
        <line x1="105" y1="30" x2="105" y2="180" stroke="${s}" stroke-width="1.5" opacity="0.25"/>
      `;
    case 'chamber': {
      const pts = [];
      for (let i = 0; i < 20; i++) {
        const rad = i % 2 === 0 ? 82 : 55;
        const a = (i * 18 * Math.PI) / 180;
        pts.push(`${(105 + rad * Math.cos(a)).toFixed(1)},${(105 + rad * Math.sin(a)).toFixed(1)}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${p}" fill-opacity="0.25" stroke="${p}" stroke-width="2.6"/>`;
    }
    case 'afrobank': {
      let tris = '';
      for (let i = 0; i < 8; i++) {
        tris += `<polygon points="105,22 92,48 118,48" fill="${i % 2 === 0 ? p : s}" opacity="0.72" transform="rotate(${i * 45} 105 105)"/>`;
      }
      return tris;
    }
    case 'la_ola':
      return `
        <path d="M24,132 Q65,112 105,132 T186,128" fill="none" stroke="${p}" stroke-width="4.5" stroke-linecap="round" opacity="0.7"/>
        <path d="M24,148 Q65,128 105,148 T186,144" fill="none" stroke="${s}" stroke-width="4" stroke-linecap="round" opacity="0.62"/>
        <path d="M24,164 Q65,144 105,164 T186,160" fill="none" stroke="${p}" stroke-width="3.5" stroke-linecap="round" opacity="0.45"/>
      `;
    case 'worldwide':
      return `
        <circle cx="105" cy="105" r="68" fill="none" stroke="${p}" stroke-width="2.2" opacity="0.65"/>
        <ellipse cx="105" cy="105" rx="34" ry="68" fill="none" stroke="${s}" stroke-width="2" opacity="0.52"/>
        <line x1="37" y1="105" x2="173" y2="105" stroke="${p}" stroke-width="2" opacity="0.45"/>
        <line x1="48" y1="74" x2="162" y2="74" stroke="${p}" stroke-width="1.6" opacity="0.34"/>
        <line x1="48" y1="136" x2="162" y2="136" stroke="${p}" stroke-width="1.6" opacity="0.34"/>
      `;
    case 'jazz':
      return `
        <circle cx="105" cy="105" r="74" fill="${p}" fill-opacity="0.16"/>
        <path d="M46,136 A68,68 0 1,1 164,136" fill="none" stroke="${p}" stroke-width="4.5" stroke-linecap="round" opacity="0.78"/>
      `;
    case 'country': {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 78 : 34;
        const a = ((i * 36 - 90) * Math.PI) / 180;
        pts.push(`${(105 + rad * Math.cos(a)).toFixed(1)},${(105 + rad * Math.sin(a)).toFixed(1)}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${p}" fill-opacity="0.22" stroke="${p}" stroke-width="2.4"/>`;
    }
    case 'blues':
      return `
        <circle cx="105" cy="105" r="72" fill="${p}" fill-opacity="0.18"/>
        <line x1="36" y1="78" x2="174" y2="78" stroke="${s}" stroke-width="1.6" opacity="0.36"/>
        <line x1="30" y1="105" x2="180" y2="105" stroke="${s}" stroke-width="1.6" opacity="0.36"/>
        <line x1="36" y1="132" x2="174" y2="132" stroke="${s}" stroke-width="1.6" opacity="0.36"/>
      `;
    case 'mud_club': {
      let treads = '';
      for (let i = 0; i < 16; i++) {
        treads += `<rect x="99" y="18" width="12" height="17" rx="3" fill="${p}" opacity="0.58" transform="rotate(${i * 22.5} 105 105)"/>`;
      }
      return treads;
    }
    case 'on_u':
      return `
        <circle cx="105" cy="105" r="74" fill="none" stroke="#EF4444" stroke-width="4.5" opacity="0.6"/>
        <circle cx="105" cy="105" r="63" fill="none" stroke="${s}" stroke-width="4.5" opacity="0.6"/>
        <circle cx="105" cy="105" r="52" fill="none" stroke="${p}" stroke-width="4.5" opacity="0.68"/>
      `;
    case 'kaleidoscope': {
      let petals = '';
      for (let i = 0; i < 8; i++) {
        petals += `<ellipse cx="105" cy="54" rx="18" ry="30" fill="${i % 2 === 0 ? p : s}" opacity="0.22" transform="rotate(${i * 45} 105 105)"/>`;
      }
      return petals;
    }
    case 'la_perle':
      return `
        <circle cx="105" cy="105" r="66" fill="none" stroke="${p}" stroke-width="3" opacity="0.72"/>
        <line x1="105" y1="20" x2="105" y2="54" stroke="${s}" stroke-width="3.2" opacity="0.82"/>
        <line x1="105" y1="156" x2="105" y2="190" stroke="${s}" stroke-width="3.2" opacity="0.82"/>
        <line x1="20" y1="105" x2="54" y2="105" stroke="${s}" stroke-width="3.2" opacity="0.82"/>
        <line x1="156" y1="105" x2="190" y2="105" stroke="${s}" stroke-width="3.2" opacity="0.82"/>
      `;
    case 'symphony':
      return `
        <circle cx="105" cy="105" r="74" fill="none" stroke="${p}" stroke-width="2.5" opacity="0.65"/>
        <circle cx="105" cy="105" r="64" fill="none" stroke="${s}" stroke-width="4" opacity="0.48"/>
      `;
    default:
      return '';
  }
}

export function renderStationLogoSvg(station, { compact = false } = {}) {
  const b = BADGES[station.logoStyle] || {
    top: station.category.toUpperCase(),
    main: [station.name.toUpperCase()],
    sub: station.frequency,
    size: 22,
    italic: false
  };
  const p = station.accentPrimary || '#FF3366';
  const s = station.accentSecondary || '#FFB020';
  const gid = `lg_${station.id}_${compact ? 'c' : 'f'}`;
  const mainLines = b.main;
  const lineHeight = b.size * 1.02;
  const startY = mainLines.length === 1 ? 112 : 100;

  const textBlock = mainLines
    .map(
      (ln, idx) =>
        `<text x="105" y="${(startY + idx * lineHeight).toFixed(1)}" text-anchor="middle" fill="#FFFFFF" font-family="Outfit, sans-serif" font-size="${b.size}" font-weight="900" font-style="${b.italic ? 'italic' : 'normal'}" letter-spacing="1.4">${escXml(ln)}</text>`
    )
    .join('');

  return `<svg class="logo-svg" viewBox="0 0 210 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escXml(station.name)} ${escXml(station.frequency)}">
    <defs>
      <radialGradient id="${gid}_bg" cx="50%" cy="45%" r="58%">
        <stop offset="0%" stop-color="${p}" stop-opacity="0.34"/>
        <stop offset="60%" stop-color="#14151f"/>
        <stop offset="100%" stop-color="#0a0a10"/>
      </radialGradient>
      <linearGradient id="${gid}_ring" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${p}"/>
        <stop offset="50%" stop-color="${s}"/>
        <stop offset="100%" stop-color="${p}"/>
      </linearGradient>
    </defs>
    <circle cx="105" cy="105" r="97" fill="url(#${gid}_bg)" stroke="url(#${gid}_ring)" stroke-width="${compact ? 7 : 4.5}"/>
    <circle cx="105" cy="105" r="82" fill="none" stroke="#FFFFFF" stroke-opacity="0.06" stroke-width="1"/>
    <circle cx="105" cy="105" r="68" fill="none" stroke="#FFFFFF" stroke-opacity="0.05" stroke-width="1"/>
    ${symbolArtwork(station.logoStyle, p, s)}
    ${
      compact
        ? ''
        : `<text x="105" y="64" text-anchor="middle" fill="${s}" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700" letter-spacing="2.2">${escXml(b.top)}</text>`
    }
    ${textBlock}
    ${
      compact
        ? ''
        : `<rect x="65" y="138" width="80" height="22" rx="11" fill="#0b0b10" fill-opacity="0.72" stroke="${p}" stroke-opacity="0.75" stroke-width="1.2"/>
           <text x="105" y="153" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" letter-spacing="1">${escXml(b.sub)}</text>`
    }
  </svg>`;
}

const FULL_BLEED_IDS = new Set(['thrillbilly_mud_club']);
const FRAMED_SQUARE_IDS = new Set(['the_vault', 'sniper_la_perle']);
const LIGHT_BACKING_IDS = new Set(['symphony_fm', 'worldwide_fm', 'afrobank_fm']);

export function renderStationLogo(station, { compact = false } = {}) {
  const p = station.accentPrimary || '#FF3366';
  const s = station.accentSecondary || '#FFB020';
  const isFullBleed = FULL_BLEED_IDS.has(station.id);
  const isFramed = FRAMED_SQUARE_IDS.has(station.id);
  const isLight = LIGHT_BACKING_IDS.has(station.id);
  const classes = [
    'station-medallion',
    compact ? 'is-compact' : '',
    isLight ? 'is-light-backing' : '',
    isFullBleed ? 'is-full-bleed' : '',
    isFramed ? 'is-framed-square' : ''
  ]
    .filter(Boolean)
    .join(' ');
  const imgClass = isFullBleed ? 'is-cover' : isFramed ? 'is-framed' : 'is-contain';
  const src = `./assets/logos/${encodeURIComponent(station.id)}.webp`;
  const alt = `${station.name} (${station.frequency})`;

  return `<div class="${classes}" data-station-id="${escXml(station.id)}" data-compact="${compact ? '1' : '0'}" style="--m-accent-1:${p};--m-accent-2:${s};">
    <img class="station-logo-img ${imgClass}" src="${src}" alt="${escXml(alt)}" loading="${compact ? 'lazy' : 'eager'}" decoding="async" draggable="false" />
  </div>`;
}

