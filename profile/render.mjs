import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT, 'README.md');

const FONT_REGULAR_PATH = path.join(
  ROOT,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-400-normal.woff2'
);
const FONT_BOLD_PATH = path.join(
  ROOT,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-700-normal.woff2'
);

// 5x7 uppercase pixel font (supports A-Z, 0-9, space, underscore, hyphen, dot)
const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['000', '000', '000', '000', '000', '010', '010']
};

// Clean 24x24 fallback line/brand icons when not in simple-icons
const FALLBACK_ICONS = {
  globe: {
    type: 'stroke',
    markup:
      '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19"/><path d="M12 2.5a14.5 14.5 0 0 1 0 19a14.5 14.5 0 0 1 0-19"/>'
  },
  mail: {
    type: 'stroke',
    markup:
      '<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M3.5 6l8.5 6.5L20.5 6"/>'
  },
  linkedin: {
    type: 'fill',
    path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'
  },
  code: {
    type: 'stroke',
    markup: '<path d="M8 7l-5 5 5 5"/><path d="M16 7l5 5-5 5"/><path d="M14 4l-4 16"/>'
  }
};

function escXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function formatDate(iso) {
  if (!iso) return 'N/A';
  const [y, m, d] = iso.split('-').map(Number);
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];
  return `${months[(m || 1) - 1]} ${d}, ${y}`;
}

function formatRange(start, end) {
  if (!start || !end) return 'No active streak';
  if (start === end) return formatDate(start);
  return `${formatDate(start)} - ${formatDate(end)}`;
}

function wrapText(text, maxChars) {
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function truncate(text, maxChars) {
  const s = String(text);
  return s.length > maxChars ? s.slice(0, maxChars - 1) + '...' : s;
}

function renderIconSvg(iconKey, size, color) {
  const si = simpleIcons[iconKey];
  if (si?.path) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}"><path d="${si.path}"/></svg>`;
  }
  const fb = FALLBACK_ICONS[iconKey] || FALLBACK_ICONS.code;
  if (fb.type === 'fill') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}"><path d="${fb.path}"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${fb.markup}</svg>`;
}

// Build realistic sample data when profile/data/github.json is absent
function buildSampleData(username) {
  const rand = seededRand(20261229);
  const weeks = [];
  const end = new Date('2026-12-28T00:00:00Z');
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 52 * 7 + 1);
  // Align to Sunday
  while (start.getUTCDay() !== 0) {
    start.setUTCDate(start.getUTCDate() - 1);
  }

  let cur = new Date(start);
  let total = 0;
  const allDays = [];
  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const iso = cur.toISOString().slice(0, 10);
      // Create a nice 18-day streak around weeks 40..42
      const inHighlightStreak = w >= 40 && w <= 42 && (w * 7 + d >= 282 && w * 7 + d <= 299);
      let count = 0;
      if (inHighlightStreak) {
        count = 4 + Math.floor(rand() * 9);
      } else if (rand() > 0.42) {
        count = 1 + Math.floor(Math.pow(rand(), 2) * 10);
      }
      const level =
        count === 0
          ? 'NONE'
          : count <= 2
            ? 'FIRST_QUARTILE'
            : count <= 5
              ? 'SECOND_QUARTILE'
              : count <= 8
                ? 'THIRD_QUARTILE'
                : 'FOURTH_QUARTILE';
      const item = { date: iso, contributionCount: count, contributionLevel: level };
      days.push(item);
      allDays.push(item);
      total += count;
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    weeks.push({ contributionDays: days });
  }

  // Recompute streaks cleanly
  let bestLen = 0, bestStart = null, bestEnd = null, bestDates = [];
  let rLen = 0, rStart = null, rDates = [];
  for (const d of allDays) {
    if (d.contributionCount > 0) {
      if (rLen === 0) rStart = d.date;
      rLen++;
      rDates.push(d.date);
      if (rLen >= bestLen) {
        bestLen = rLen;
        bestStart = rStart;
        bestEnd = d.date;
        bestDates = [...rDates];
      }
    } else {
      rLen = 0; rStart = null; rDates = [];
    }
  }
  let cLen = 0, cStart = null, cEnd = null;
  let i = allDays.length - 1;
  if (allDays[i]?.contributionCount === 0) i--;
  while (i >= 0 && allDays[i].contributionCount > 0) {
    if (cLen === 0) cEnd = allDays[i].date;
    cStart = allDays[i].date;
    cLen++;
    i--;
  }

  return {
    isSample: true,
    username,
    stats: {
      commits: 642,
      prs: 28,
      issues: 14,
      stars: 96,
      repos: 24,
      followers: 18
    },
    languages: [
      { name: 'TypeScript', bytes: 420000 },
      { name: 'Rust', bytes: 240000 },
      { name: 'JavaScript', bytes: 140000 },
      { name: 'Python', bytes: 90000 },
      { name: 'CSS', bytes: 60000 },
      { name: 'HTML', bytes: 50000 }
    ],
    calendar: {
      totalContributions: total,
      weeks,
      firstDate: allDays[0]?.date ?? null,
      lastDate: allDays[allDays.length - 1]?.date ?? null,
      currentStreak: { length: cLen, start: cStart, end: cEnd },
      longestStreak: { length: bestLen, start: bestStart, end: bestEnd, dates: bestDates }
    }
  };
}

// Compute 40x40 portrait shade matrix (0 = background/empty, 1..7 = portrait shades)
async function buildPortraitGrid(avatarPath) {
  const N = 40;
  const S = 400; // 10x10 pixels per cell for foreground-aware averaging
  const { data, info } = await sharp(avatarPath)
    .rotate()
    .resize(S, S, { fit: 'cover', position: 'centre' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const step = S / N;
  const cells = Array.from({ length: N }, () => new Float32Array(N).fill(-1));
  const fgVals = [];

  for (let r = 0; r < N; r++) {
    const y0 = Math.floor(r * step);
    const y1 = Math.floor((r + 1) * step);
    for (let c = 0; c < N; c++) {
      const x0 = Math.floor(c * step);
      const x1 = Math.floor((c + 1) * step);
      let fgCount = 0;
      let totalCount = 0;
      let lumSum = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const idx = (y * info.width + x) * info.channels;
          const R = data[idx];
          const G = data[idx + 1];
          const B = data[idx + 2];
          totalCount++;
          const isBg = R > 244 && G > 244 && B > 244;
          if (!isBg) {
            fgCount++;
            lumSum += 0.299 * R + 0.587 * G + 0.114 * B;
          }
        }
      }
      if (fgCount / totalCount >= 0.42) {
        const avg = lumSum / fgCount;
        cells[r][c] = avg;
        fgVals.push(avg);
      }
    }
  }

  fgVals.sort((a, b) => a - b);
  const lo = fgVals.length ? fgVals[Math.floor(fgVals.length * 0.05)] : 0;
  const hi = fgVals.length ? fgVals[Math.floor(fgVals.length * 0.96)] : 255;
  const span = Math.max(1, hi - lo);
  const normTanh = Math.tanh(1.2);

  // Return normalized brightness t in [0..1] (or -1 for empty)
  const grid = Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (_, c) => {
      const v = cells[r][c];
      if (v < 0) return -1;
      const rawT = Math.max(0, Math.min(1, (v - lo) / span));
      // Mild S-curve for crisp facial definition
      const t = Math.max(0, Math.min(1, 0.5 + (0.5 * Math.tanh(2.4 * (rawT - 0.5))) / normTanh));
      return t;
    })
  );
  return grid;
}

// Font subsetter cache
let fontRegularBuf = null;
let fontBoldBuf = null;

async function buildFontCss(textContent, needBold = true) {
  const uniqueChars = [...new Set(textContent + ' ')].join('');
  const regSub = await subsetFont(fontRegularBuf, uniqueChars, { targetFormat: 'woff2' });
  let css = `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400;src:url(data:font/woff2;base64,${regSub.toString('base64')}) format('woff2');}`;
  if (needBold) {
    const boldSub = await subsetFont(fontBoldBuf, uniqueChars, { targetFormat: 'woff2' });
    css += `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:700;src:url(data:font/woff2;base64,${boldSub.toString('base64')}) format('woff2');}`;
  }
  return css;
}

function wrapSvg({ width, height, title, fontCss, extraCss, body, themeColors }) {
  const c = themeColors;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escXml(title)}">
  <title>${escXml(title)}</title>
  <style><![CDATA[
    ${fontCss}
    svg { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .bg { fill: ${c.card}; stroke: ${c.border}; stroke-width: 1.5; }
    .title { fill: ${c.text}; font-size: 20px; font-weight: 700; }
    .text { fill: ${c.text}; font-size: 15px; font-weight: 400; }
    .muted { fill: ${c.secondary}; font-size: 14px; font-weight: 400; }
    .accent { fill: ${c.squares[3]}; }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        opacity: 1 !important;
        transform: none !important;
      }
      .sweep-bar, .n-noise { opacity: 0 !important; }
    }
  ]]></style>
  <rect class="bg" x="1" y="1" width="${width - 2}" height="${height - 2}" rx="16"/>
  ${body}
</svg>
`;
}

function sampleBadge(xRight, y, themeColors) {
  const w = 104;
  const x = xRight - w;
  return `<g class="sample-badge">
    <rect x="${x}" y="${y - 16}" width="${w}" height="22" rx="6" fill="${themeColors.tileBg}" stroke="${themeColors.border}" stroke-width="1"/>
    <text x="${x + w / 2}" y="${y - 1}" text-anchor="middle" fill="${themeColors.secondary}" font-size="11" font-weight="400">Sample data</text>
  </g>`;
}

// ============================================================================
// 1. HEADER CARD (1280 x 420)
// ============================================================================
async function renderHeaderCard(config, portraitGrid, mode) {
  const c = config.colors[mode];
  const isDark = mode === 'dark';
  const name = (config.headerName || config.username).toUpperCase();
  const roleLines = wrapText(config.role, 44).slice(0, 2);
  const locationText = `+ ${config.location}`;

  // Build 40x40 portrait squares on the left (360x360 at x=30, y=30)
  const pPitch = 9;
  const pSize = 7.4;
  const pX0 = 30;
  const pY0 = 30;
  const portraitRects = [];

  for (let r = 0; r < 40; r++) {
    for (let col = 0; col < 40; col++) {
      const t = portraitGrid[r][col];
      let shadeIdx = 0;
      if (t >= 0) {
        shadeIdx = isDark ? 1 + Math.round(t * 6) : 1 + Math.round((1 - t) * 6);
      }
      const x = (pX0 + col * pPitch).toFixed(1);
      const y = (pY0 + r * pPitch).toFixed(1);
      const fill = c.portrait[shadeIdx];
      if (shadeIdx === 0) {
        portraitRects.push(
          `<rect x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.6" fill="${fill}"/>`
        );
      } else {
        const delay = ((r * 0.42 + col * 0.58) * 0.042).toFixed(2);
        portraitRects.push(
          `<rect class="p-sq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.6" fill="${fill}"/>`
        );
      }
    }
  }

  // Build pixel-font name grid on the right (x=420..1250 -> 830px wide)
  const glyphs = [...name].map((ch) => PIXEL_FONT_5X7[ch] || PIXEL_FONT_5X7[' ']);
  const letterW = glyphs.reduce((sum, g, i) => sum + g[0].length + (i > 0 ? 1 : 0), 0);
  const padCols = Math.max(3, Math.floor((45 - letterW) / 2));
  const totalCols = letterW + padCols * 2;
  const totalRows = 13;
  const padRows = 3;

  const availW = 816;
  const nPitch = Math.min(18, Math.floor(availW / totalCols));
  const nSize = +(nPitch * 0.82).toFixed(1);
  const gridW = totalCols * nPitch - (nPitch - nSize);
  const gridH = totalRows * nPitch - (nPitch - nSize);
  const nX0 = Math.round(420 + (830 - gridW) / 2);
  const nY0 = Math.round(44 + (226 - gridH) / 2);

  // Mark active letter cells
  const activeSet = new Set();
  let cursor = padCols;
  for (const g of glyphs) {
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < g[r].length; col++) {
        if (g[r][col] === '1') {
          activeSet.add(`${padRows + r},${cursor + col}`);
        }
      }
    }
    cursor += g[0].length + 1;
  }

  const rand = seededRand(88617635);
  const nameBgRects = [];
  const nameLitRects = [];
  const nameClipRects = [];
  const litColor = isDark ? c.squares[3] : c.squares[3];
  const litBright = isDark ? c.squares[4] : c.squares[4];

  for (let r = 0; r < totalRows; r++) {
    for (let col = 0; col < totalCols; col++) {
      const x = +(nX0 + col * nPitch).toFixed(1);
      const y = +(nY0 + r * nPitch).toFixed(1);
      const key = `${r},${col}`;
      const rVal = rand();
      const noiseLevel = rVal < 0.56 ? 0 : rVal < 0.78 ? 1 : rVal < 0.93 ? 2 : 3;

      if (activeSet.has(key)) {
        const colNorm = (col - padCols) / Math.max(1, letterW - 1);
        const delay = (0.45 + colNorm * 1.4 + r * 0.025).toFixed(2);
        // Empty base square underneath
        nameBgRects.push(
          `<rect x="${x}" y="${y}" width="${nSize}" height="${nSize}" rx="2.6" fill="${c.squares[0]}"/>`
        );
        // Initial random noise flash before letter lights up
        if (noiseLevel > 0) {
          nameBgRects.push(
            `<rect class="n-noise" x="${x}" y="${y}" width="${nSize}" height="${nSize}" rx="2.6" fill="${c.squares[Math.min(noiseLevel, 2)]}" opacity="0"/>`
          );
        }
        const shade = (r + col) % 5 === 0 ? litBright : litColor;
        nameLitRects.push(
          `<rect class="n-lit" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${nSize}" height="${nSize}" rx="2.6" fill="${shade}"/>`
        );
        nameClipRects.push(
          `<rect x="${x}" y="${y}" width="${nSize}" height="${nSize}" rx="2.6"/>`
        );
      } else {
        const bgDelay = (rand() * 0.35).toFixed(2);
        // Resting state is clean empty square so the name pops unmistakably
        nameBgRects.push(
          `<rect x="${x}" y="${y}" width="${nSize}" height="${nSize}" rx="2.6" fill="${c.squares[0]}"/>`
        );
        if (noiseLevel > 0) {
          nameBgRects.push(
            `<rect class="n-noise" style="animation-delay:${bgDelay}s" x="${x}" y="${y}" width="${nSize}" height="${nSize}" rx="2.6" fill="${c.squares[noiseLevel]}" opacity="0"/>`
          );
        }
      }
    }
  }

  const centerX = 835;
  const roleStartY = roleLines.length === 1 ? 332 : 318;
  const roleMarkup = roleLines
    .map(
      (line, idx) =>
        `<text class="role-line" x="${centerX}" y="${roleStartY + idx * 28}" text-anchor="middle" fill="${c.text}" font-size="20" font-weight="700">${escXml(line)}</text>`
    )
    .join('\n  ');
  const locY = roleStartY + roleLines.length * 28 + 12;

  const textUsed = `${roleLines.join(' ')} ${locationText}`;
  const fontCss = await buildFontCss(textUsed, true);

  const sweepColor = isDark ? '#FFFFFF' : '#FFF7F5';
  const extraCss = `
    .p-sq { transform-box: fill-box; transform-origin: center; }
    .n-lit { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      .p-sq { animation: sqPop 13s cubic-bezier(0.22, 1, 0.36, 1) infinite both; }
      .n-noise { animation: noiseFade 13s ease-in-out infinite both; }
      .n-lit { animation: litPop 13s cubic-bezier(0.22, 1, 0.36, 1) infinite both; }
      .sweep-bar { animation: lightSweep 13s ease-in-out infinite both; }
      .role-line, .loc-line { animation: textFade 13s ease-out infinite both; }
      .loc-line { animation-delay: 0.25s; }
    }
    @keyframes sqPop {
      0%, 2% { opacity: 0; transform: scale(0.35); }
      10%, 80% { opacity: 1; transform: scale(1); }
      88%, 100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes noiseFade {
      0% { opacity: 0.85; }
      7% { opacity: 0.9; }
      16%, 82% { opacity: 0; }
      90% { opacity: 0.85; }
      100% { opacity: 0.85; }
    }
    @keyframes litPop {
      0%, 3% { opacity: 0; transform: scale(0.5); }
      12%, 82% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0; transform: scale(0.5); }
    }
    @keyframes lightSweep {
      0%, 24% { transform: translateX(-260px); opacity: 0; }
      28% { opacity: 0.55; }
      44% { transform: translateX(${gridW + 260}px); opacity: 0.55; }
      48%, 62% { transform: translateX(-260px); opacity: 0; }
      66% { opacity: 0.45; }
      80% { transform: translateX(${gridW + 260}px); opacity: 0.45; }
      84%, 100% { transform: translateX(${gridW + 260}px); opacity: 0; }
    }
    @keyframes textFade {
      0%, 6% { opacity: 0; transform: translateY(8px); }
      16%, 82% { opacity: 1; transform: translateY(0); }
      90%, 100% { opacity: 0; transform: translateY(6px); }
    }
  `;

  const body = `
  <defs>
    <clipPath id="name-clip">
      ${nameClipRects.join('')}
    </clipPath>
    <linearGradient id="sweep-grad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${sweepColor}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${sweepColor}" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="${sweepColor}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <g id="portrait">${portraitRects.join('')}</g>
  <g id="name-bg">${nameBgRects.join('')}</g>
  <g id="name-lit">${nameLitRects.join('')}</g>
  <g clip-path="url(#name-clip)">
    <rect class="sweep-bar" x="${nX0}" y="${nY0 - 10}" width="180" height="${gridH + 20}" fill="url(#sweep-grad)" opacity="0"/>
  </g>
  ${roleMarkup}
  <text class="loc-line" x="${centerX}" y="${locY}" text-anchor="middle" fill="${c.secondary}" font-size="16" font-weight="400">${escXml(locationText)}</text>
  `;

  return wrapSvg({
    width: 1280,
    height: 420,
    title: `${config.headerName} - ${config.role}`,
    fontCss,
    extraCss,
    body,
    themeColors: c
  });
}

// ============================================================================
// 2. ABOUT CARD (1280 x dynamic)
// ============================================================================
async function renderAboutCard(config, mode) {
  const c = config.colors[mode];
  const commits = config.about || [];
  const rowH = 42;
  const startY = 92;
  const height = Math.max(220, startY + commits.length * rowH + 24);
  const lineLen = Math.max(1, (commits.length - 1) * rowH);
  const headerCmd = '$ git log --graph';

  const rowsMarkup = [];
  const chars = [headerCmd, '(HEAD -> main)'];

  commits.forEach((item, idx) => {
    const y = startY + idx * rowH;
    const hash = shortHash(`${item.message}|${item.date}`);
    chars.push(hash, item.message, item.date);
    const delay = (0.25 + idx * 0.32).toFixed(2);
    const headTag =
      idx === 0
        ? `<tspan dx="14" fill="${c.squares[3]}" font-weight="700">(HEAD -&gt; main)</tspan>`
        : '';

    rowsMarkup.push(`
    <g class="log-row" style="animation-delay:${delay}s">
      <rect x="34" y="${y - 11}" width="12" height="12" rx="2.5" fill="${c.squares[3]}"/>
      <text x="64" y="${y}" font-size="16">
        <tspan fill="${c.squares[mode === 'dark' ? 4 : 3]}" font-weight="700">${hash}</tspan>${headTag}<tspan dx="14" fill="${c.text}">${escXml(item.message)}</tspan>
      </text>
      <text x="1248" y="${y}" text-anchor="end" fill="${c.secondary}" font-size="15">${escXml(item.date)}</text>
    </g>`);
  });

  const fontCss = await buildFontCss(chars.join(' '), true);
  const extraCss = `
    .branch-line { stroke: ${c.squares[2]}; stroke-width: 2.5; stroke-linecap: round; stroke-dasharray: ${lineLen}; stroke-dashoffset: 0; }
    @media (prefers-reduced-motion: no-preference) {
      .branch-line { animation: drawBranch 12s ease-out infinite both; }
      .log-row { animation: rowAppear 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both; }
    }
    @keyframes drawBranch {
      0%, 3% { stroke-dashoffset: ${lineLen}; opacity: 0.4; }
      18%, 82% { stroke-dashoffset: 0; opacity: 1; }
      90%, 100% { stroke-dashoffset: ${lineLen}; opacity: 0.4; }
    }
    @keyframes rowAppear {
      0%, 2% { opacity: 0; transform: translateX(-14px); }
      10%, 82% { opacity: 1; transform: translateX(0); }
      90%, 100% { opacity: 0; transform: translateX(-10px); }
    }
  `;

  const body = `
  <text class="title" x="32" y="46">${escXml(headerCmd)}</text>
  <line class="branch-line" x1="40" y1="${startY - 5}" x2="40" y2="${startY + (commits.length - 1) * rowH - 5}"/>
  ${rowsMarkup.join('')}
  `;

  return wrapSvg({
    width: 1280,
    height,
    title: 'About - Git Log',
    fontCss,
    extraCss,
    body,
    themeColors: c
  });
}

// ============================================================================
// 3. STACK CARD (1280 x 340)
// ============================================================================
async function renderStackCard(config, mode) {
  const c = config.colors[mode];
  const tools = (config.stack || []).slice(0, 16);
  const cols = 8;
  const rows = Math.ceil(tools.length / cols);
  const gap = 14;
  const padX = 32;
  const tileW = (1280 - padX * 2 - gap * (cols - 1)) / cols;
  const tileH = 116;
  const startY = 74;
  const height = startY + rows * tileH + (rows - 1) * gap + 28;
  const headerCmd = '$ ls stack/';

  const tiles = [];
  const chars = [headerCmd];

  tools.forEach((tool, idx) => {
    const r = Math.floor(idx / cols);
    const col = idx % cols;
    const x = +(padX + col * (tileW + gap)).toFixed(1);
    const y = +(startY + r * (tileH + gap)).toFixed(1);
    const delay = (0.12 + idx * 0.1).toFixed(2);
    chars.push(tool.name);

    const iconSize = 38;
    const iconX = +(x + (tileW - iconSize) / 2).toFixed(1);
    const iconY = +(y + 22).toFixed(1);
    const iconSvg = renderIconSvg(tool.icon, iconSize, c.text);

    tiles.push(`
    <g class="stack-tile" style="animation-delay:${delay}s">
      <rect x="${x}" y="${y}" width="${tileW.toFixed(1)}" height="${tileH}" rx="12" fill="${c.tileBg}" stroke="${c.border}" stroke-width="1"/>
      <g transform="translate(${iconX}, ${iconY})">${iconSvg}</g>
      <text x="${(x + tileW / 2).toFixed(1)}" y="${(y + 92).toFixed(1)}" text-anchor="middle" fill="${c.text}" font-size="13.5" font-weight="400">${escXml(truncate(tool.name, 13))}</text>
    </g>`);
  });

  const fontCss = await buildFontCss(chars.join(' '), true);
  const extraCss = `
    .stack-tile { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      .stack-tile { animation: tileFlip 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both; }
    }
    @keyframes tileFlip {
      0%, 2% { opacity: 0; transform: scaleX(0.08) scaleY(0.92); }
      10%, 82% { opacity: 1; transform: scaleX(1) scaleY(1); }
      90%, 100% { opacity: 0; transform: scaleX(0.08) scaleY(0.92); }
    }
  `;

  const body = `
  <text class="title" x="32" y="46">${escXml(headerCmd)}</text>
  ${tiles.join('')}
  `;

  return wrapSvg({
    width: 1280,
    height,
    title: 'Tech Stack',
    fontCss,
    extraCss,
    body,
    themeColors: c
  });
}

// ============================================================================
// 4. STATS CARD (630 x 356)
// ============================================================================
async function renderStatsCard(config, data, mode) {
  const c = config.colors[mode];
  const headerCmd = '$ git stats';
  const metrics = [
    { label: 'commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'issues', value: data.stats.issues },
    { label: 'stars', value: data.stats.stars },
    { label: 'repos', value: data.stats.repos }
  ];

  const maxRows = 13;
  const blockSize = 12;
  const blockGap = 3;
  const pitch = blockSize + blockGap;
  const colsPerTower = 4;
  const towerW = colsPerTower * blockSize + (colsPerTower - 1) * blockGap;
  const baseY = 304;
  const startX = 48;
  const colStep = 118;

  const towersMarkup = [];
  const chars = [headerCmd, 'Sample data'];

  metrics.forEach((m, colIdx) => {
    const valStr = formatNumber(m.value);
    chars.push(m.label, valStr);

    const rows =
      m.value <= 0
        ? 0
        : Math.min(maxRows, Math.max(1, Math.round(Math.log10(m.value + 1) * 4.2)));
    const tx = startX + colIdx * colStep;
    const centerX = tx + towerW / 2;

    const blocks = [];
    for (let r = 0; r < rows; r++) {
      const y = baseY - (r + 1) * pitch;
      const frac = rows <= 1 ? 1 : r / (rows - 1);
      const shadeIdx = 1 + Math.min(3, Math.floor(frac * 3.99));
      const fill = c.squares[shadeIdx];
      const delay = (0.15 + colIdx * 0.16 + r * 0.055).toFixed(2);
      for (let b = 0; b < colsPerTower; b++) {
        const x = tx + b * pitch;
        blocks.push(
          `<rect class="stat-blk" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${blockSize}" height="${blockSize}" rx="2.2" fill="${fill}"/>`
        );
      }
    }

    const numY = rows > 0 ? baseY - rows * pitch - 12 : baseY - 12;
    const numDelay = (0.25 + colIdx * 0.16 + rows * 0.055).toFixed(2);

    towersMarkup.push(`
    <g>
      ${blocks.join('')}
      <text class="stat-num" style="animation-delay:${numDelay}s" x="${centerX}" y="${numY}" text-anchor="middle" fill="${c.text}" font-size="18" font-weight="700">${escXml(valStr)}</text>
      <text x="${centerX}" y="${baseY + 26}" text-anchor="middle" fill="${c.secondary}" font-size="14">${escXml(m.label)}</text>
    </g>`);
  });

  const fontCss = await buildFontCss(chars.join(' '), true);
  const extraCss = `
    .stat-blk, .stat-num { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      .stat-blk { animation: blockDrop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both; }
      .stat-num { animation: numPop 12s ease-out infinite both; }
    }
    @keyframes blockDrop {
      0%, 2% { opacity: 0; transform: translateY(-20px) scale(0.75); }
      10%, 82% { opacity: 1; transform: translateY(0) scale(1); }
      90%, 100% { opacity: 0; transform: translateY(8px) scale(0.75); }
    }
    @keyframes numPop {
      0%, 4% { opacity: 0; transform: translateY(-8px); }
      12%, 82% { opacity: 1; transform: translateY(0); }
      90%, 100% { opacity: 0; transform: translateY(-4px); }
    }
  `;

  const body = `
  <text class="title" x="28" y="46">${escXml(headerCmd)}</text>
  ${data.isSample ? sampleBadge(602, 46, c) : ''}
  ${towersMarkup.join('')}
  `;

  return wrapSvg({
    width: 630,
    height: 356,
    title: 'GitHub Stats',
    fontCss,
    extraCss,
    body,
    themeColors: c
  });
}

// ============================================================================
// 5. LANGUAGES CARD (630 x 356)
// ============================================================================
function apportionPercentages(rawLangs) {
  const valid = (rawLangs || []).filter((l) => l.bytes > 0);
  if (valid.length === 0) return [{ name: 'None', pct: 100 }];

  const top = valid.slice(0, 5);
  const restBytes = valid.slice(5).reduce((s, l) => s + l.bytes, 0);
  const buckets = [...top.map((l) => ({ name: l.name, bytes: l.bytes }))];
  if (restBytes > 0) buckets.push({ name: 'Other', bytes: restBytes });

  const total = buckets.reduce((s, b) => s + b.bytes, 0);
  const exact = buckets.map((b) => ({
    name: b.name,
    raw: (b.bytes / total) * 100,
    floor: Math.floor((b.bytes / total) * 100)
  }));
  let rem = 100 - exact.reduce((s, e) => s + e.floor, 0);
  const order = exact
    .map((e, i) => ({ i, frac: e.raw - e.floor }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < rem; k++) {
    exact[order[k % order.length].i].floor += 1;
  }
  // Ensure any non-empty top bucket doesn't collapse to 0 if possible
  return exact
    .map((e) => ({ name: e.name, pct: e.floor }))
    .filter((e) => e.pct > 0);
}

async function renderLanguagesCard(config, data, mode) {
  const c = config.colors[mode];
  const headerCmd = '$ cloc --languages';
  const langs = apportionPercentages(data.languages);

  const palette =
    mode === 'dark'
      ? [c.squares[4], c.squares[3], c.squares[2], c.squares[1], '#7C6D6B', '#544746']
      : [c.squares[4], c.squares[3], c.squares[2], c.squares[1], '#9E8B87', '#C8B8B4'];

  // Expand 100 squares
  const cellColors = [];
  langs.forEach((lang, idx) => {
    const fill = palette[idx % palette.length];
    for (let k = 0; k < lang.pct && cellColors.length < 100; k++) {
      cellColors.push(fill);
    }
  });
  while (cellColors.length < 100) cellColors.push(c.squares[0]);

  const gridX0 = 28;
  const gridY0 = 80;
  const sqSize = 21;
  const sqGap = 4;
  const sqPitch = sqSize + sqGap;

  const gridMarkup = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const col = i % 10;
    const x = gridX0 + col * sqPitch;
    const y = gridY0 + r * sqPitch;
    const delay = (0.08 + i * 0.022).toFixed(2);
    gridMarkup.push(
      `<rect class="lang-sq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="4" fill="${cellColors[i]}"/>`
    );
  }

  const chars = [headerCmd, 'Sample data'];
  const legendMarkup = langs.map((lang, idx) => {
    const y = 104 + idx * 42;
    const fill = palette[idx % palette.length];
    const nameStr = truncate(lang.name, 14);
    const pctStr = `${lang.pct}%`;
    chars.push(nameStr, pctStr);
    const delay = (0.2 + idx * 0.25).toFixed(2);
    return `
    <g class="lang-row" style="animation-delay:${delay}s">
      <rect x="312" y="${y - 12}" width="14" height="14" rx="3" fill="${fill}"/>
      <text x="338" y="${y}" fill="${c.text}" font-size="16" font-weight="700">${escXml(nameStr)}</text>
      <text x="602" y="${y}" text-anchor="end" fill="${c.secondary}" font-size="15">${escXml(pctStr)}</text>
    </g>`;
  });

  const fontCss = await buildFontCss(chars.join(' '), true);
  const extraCss = `
    .lang-sq { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      .lang-sq { animation: cellIn 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both; }
      .lang-row { animation: legIn 12s ease-out infinite both; }
    }
    @keyframes cellIn {
      0%, 1% { opacity: 0; transform: scale(0.35); }
      8%, 82% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes legIn {
      0%, 2% { opacity: 0; transform: translateX(10px); }
      10%, 82% { opacity: 1; transform: translateX(0); }
      90%, 100% { opacity: 0; transform: translateX(6px); }
    }
  `;

  const body = `
  <text class="title" x="28" y="46">${escXml(headerCmd)}</text>
  ${data.isSample ? sampleBadge(602, 46, c) : ''}
  ${gridMarkup.join('')}
  ${legendMarkup.join('')}
  `;

  return wrapSvg({
    width: 630,
    height: 356,
    title: 'Languages Breakdown',
    fontCss,
    extraCss,
    body,
    themeColors: c
  });
}

// ============================================================================
// 6. STREAK CARD (1280 x 312)
// ============================================================================
async function renderStreakCard(config, data, mode) {
  const c = config.colors[mode];
  const headerCmd = '$ git log --since="1 year ago"';
  const cal = data.calendar;
  const weeks = (cal.weeks || []).slice(-53);
  const longestDates = cal.longestStreak?.dates || [];
  const longestIndex = new Map(longestDates.map((d, i) => [d, i]));

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4
  };

  const gX0 = 32;
  const gY0 = 104;
  const sqSize = 13;
  const sqGap = 3;
  const pitch = sqSize + sqGap;

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabels = [];
  let lastMonth = -1;
  let lastLabelWeek = -10;
  const baseSquares = [];
  const streakSquares = [];
  const outlineStroke = mode === 'dark' ? '#FBF3EC' : '#1E0B0C';

  weeks.forEach((week, wIdx) => {
    const days = week.contributionDays || [];
    if (days.length > 0) {
      // Pick month of Wednesday (or last day) in the week so partial end-of-year weeks don't crowd Jan
      const refDay = days[Math.min(3, days.length - 1)];
      const m = Number(refDay.date.split('-')[1]) - 1;
      if (m !== lastMonth && wIdx < weeks.length - 1 && wIdx - lastLabelWeek >= 3) {
        monthLabels.push(
          `<text x="${gX0 + wIdx * pitch}" y="${gY0 - 12}" fill="${c.secondary}" font-size="12">${monthNames[m]}</text>`
        );
        lastMonth = m;
        lastLabelWeek = wIdx;
      }
    }

    days.forEach((day, dIdx) => {
      const x = gX0 + wIdx * pitch;
      const y = gY0 + dIdx * pitch;
      const lvl = levelMap[day.contributionLevel] ?? (day.contributionCount > 0 ? 2 : 0);
      const fill = c.squares[lvl];
      const baseDelay = (0.04 + wIdx * 0.022 + dIdx * 0.015).toFixed(2);

      if (lvl === 0) {
        baseSquares.push(
          `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${fill}"/>`
        );
      } else {
        baseSquares.push(
          `<rect class="cal-sq" style="animation-delay:${baseDelay}s" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${fill}"/>`
        );
      }

      if (longestIndex.has(day.date)) {
        const order = longestIndex.get(day.date);
        const sDelay = (1.65 + order * 0.09).toFixed(2);
        streakSquares.push(
          `<rect class="streak-hi" style="animation-delay:${sDelay}s" x="${x + 0.75}" y="${y + 0.75}" width="${sqSize - 1.5}" height="${sqSize - 1.5}" rx="2.2" fill="${c.squares[4]}" stroke="${outlineStroke}" stroke-width="1.8"/>`
        );
      }
    });
  });

  const totalVal = formatNumber(cal.totalContributions);
  const totalRange = formatRange(cal.firstDate, cal.lastDate);
  const curLen = cal.currentStreak?.length || 0;
  const curVal = `${curLen} ${curLen === 1 ? 'day' : 'days'}`;
  const curRange = formatRange(cal.currentStreak?.start, cal.currentStreak?.end);
  const bestLen = cal.longestStreak?.length || 0;
  const bestVal = `${bestLen} ${bestLen === 1 ? 'day' : 'days'}`;
  const bestRange = formatRange(cal.longestStreak?.start, cal.longestStreak?.end);
  const note = 'outlined squares = longest streak';

  const chars = [
    headerCmd,
    'Sample data',
    ...monthNames,
    note,
    'total contributions',
    totalVal,
    totalRange,
    'current streak',
    curVal,
    curRange,
    'longest streak',
    bestVal,
    bestRange
  ];

  const fontCss = await buildFontCss(chars.join(' '), true);
  const extraCss = `
    .cal-sq, .streak-hi { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      .cal-sq { animation: calIn 14s ease-out infinite both; }
      .streak-hi { animation: streakLight 14s cubic-bezier(0.22, 1, 0.36, 1) infinite both; }
      .metric-blk { animation: metIn 14s ease-out infinite both; }
    }
    @keyframes calIn {
      0%, 1% { opacity: 0; transform: scale(0.4); }
      7%, 85% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes streakLight {
      0%, 4% { opacity: 0; transform: scale(0.5); }
      10%, 84% { opacity: 1; transform: scale(1); }
      92%, 100% { opacity: 0; transform: scale(0.5); }
    }
    @keyframes metIn {
      0%, 3% { opacity: 0; transform: translateX(12px); }
      12%, 85% { opacity: 1; transform: translateX(0); }
      93%, 100% { opacity: 0; transform: translateX(8px); }
    }
  `;

  const mx = 924;
  const body = `
  <text class="title" x="32" y="46">${escXml(headerCmd)}</text>
  ${data.isSample ? sampleBadge(1248, 46, c) : ''}
  <g id="months">${monthLabels.join('')}</g>
  <g id="calendar">${baseSquares.join('')}</g>
  <g id="longest-streak">${streakSquares.join('')}</g>
  <text x="32" y="254" fill="${c.secondary}" font-size="13">${escXml(note)}</text>

  <g class="metric-blk" style="animation-delay:0.25s">
    <text x="${mx}" y="86" fill="${c.secondary}" font-size="13.5">total contributions</text>
    <text x="${mx}" y="118" fill="${c.squares[mode === 'dark' ? 4 : 3]}" font-size="28" font-weight="700">${escXml(totalVal)}</text>
    <text x="${mx}" y="137" fill="${c.secondary}" font-size="12.5">${escXml(totalRange)}</text>
  </g>
  <g class="metric-blk" style="animation-delay:0.55s">
    <text x="${mx}" y="170" fill="${c.secondary}" font-size="13.5">current streak</text>
    <text x="${mx}" y="202" fill="${c.squares[mode === 'dark' ? 4 : 3]}" font-size="28" font-weight="700">${escXml(curVal)}</text>
    <text x="${mx}" y="221" fill="${c.secondary}" font-size="12.5">${escXml(curRange)}</text>
  </g>
  <g class="metric-blk" style="animation-delay:0.85s">
    <text x="${mx}" y="254" fill="${c.secondary}" font-size="13.5">longest streak</text>
    <text x="${mx}" y="286" fill="${c.squares[mode === 'dark' ? 4 : 3]}" font-size="28" font-weight="700">${escXml(bestVal)}</text>
    <text x="${mx}" y="302" fill="${c.secondary}" font-size="12.5">${escXml(bestRange)}</text>
  </g>
  `;

  return wrapSvg({
    width: 1280,
    height: 320,
    title: 'Contribution Streak',
    fontCss,
    extraCss,
    body,
    themeColors: c
  });
}

// ============================================================================
// 7. PROJECTS HEADING & CARDS
// ============================================================================
async function renderProjectsHeading(config, mode) {
  const c = config.colors[mode];
  const headerCmd = '$ ls projects/';
  const fontCss = await buildFontCss(headerCmd, true);

  const dots = [];
  const count = 16;
  const startX = 1248 - count * 17;
  for (let i = 0; i < count; i++) {
    const lvl = 1 + (i % 4);
    const delay = (0.1 + i * 0.08).toFixed(2);
    dots.push(
      `<rect class="ph-sq" style="animation-delay:${delay}s" x="${startX + i * 17}" y="29" width="12" height="12" rx="2.5" fill="${c.squares[lvl]}"/>`
    );
  }

  const extraCss = `
    .ph-sq { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      .ph-sq { animation: phPop 11s ease-in-out infinite both; }
    }
    @keyframes phPop {
      0%, 2% { opacity: 0.18; transform: scale(0.5); }
      10%, 82% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0.18; transform: scale(0.5); }
    }
  `;

  const body = `
  <text class="title" x="32" y="43">${escXml(headerCmd)}</text>
  ${dots.join('')}
  `;

  return wrapSvg({
    width: 1280,
    height: 70,
    title: 'Projects Section',
    fontCss,
    extraCss,
    body,
    themeColors: c
  });
}

async function renderProjectCard(config, project, index, mode) {
  const c = config.colors[mode];
  const descLines = wrapText(project.description, 52).slice(0, 2);
  const tags = (project.tags || []).slice(0, 3);
  const chars = [project.name, ...descLines, ...tags, project.language];
  const fontCss = await buildFontCss(chars.join(' '), true);

  const descMarkup = descLines
    .map(
      (line, i) =>
        `<text class="pr-el" style="animation-delay:${(0.18 + i * 0.1).toFixed(2)}s" x="28" y="${84 + i * 24}" fill="${c.secondary}" font-size="14.5">${escXml(line)}</text>`
    )
    .join('\n  ');

  // Render tag pills
  let tagX = 28;
  const tagY = 148;
  const tagMarkup = tags
    .map((tag, i) => {
      const tw = Math.max(54, tag.length * 8.6 + 22);
      const el = `<g class="pr-el" style="animation-delay:${(0.35 + i * 0.08).toFixed(2)}s">
        <rect x="${tagX}" y="${tagY - 17}" width="${tw.toFixed(0)}" height="24" rx="6" fill="${c.tileBg}" stroke="${c.border}" stroke-width="1"/>
        <text x="${(tagX + tw / 2).toFixed(1)}" y="${tagY - 1}" text-anchor="middle" fill="${c.text}" font-size="12.5">${escXml(tag)}</text>
      </g>`;
      tagX += tw + 10;
      return el;
    })
    .join('\n  ');

  const baseStagger = (index * 0.18).toFixed(2);
  const extraCss = `
    .pr-sq, .pr-el { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      .pr-sq { animation: prSq 11s cubic-bezier(0.22, 1, 0.36, 1) infinite both; animation-delay: ${baseStagger}s; }
      .pr-el { animation: prIn 11s ease-out infinite both; }
    }
    @keyframes prSq {
      0%, 2% { opacity: 0; transform: scale(0.3); }
      10%, 82% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0; transform: scale(0.3); }
    }
    @keyframes prIn {
      0%, 3% { opacity: 0; transform: translateY(6px); }
      12%, 82% { opacity: 1; transform: translateY(0); }
      90%, 100% { opacity: 0; transform: translateY(4px); }
    }
  `;

  const langColor = project.languageColor || c.squares[3];
  const body = `
  <rect class="pr-sq" x="28" y="34" width="12" height="12" rx="2.5" fill="${c.squares[3]}"/>
  <text class="pr-el" style="animation-delay:${baseStagger}s" x="50" y="46" fill="${c.text}" font-size="20" font-weight="700">${escXml(project.name)}</text>
  ${descMarkup}
  ${tagMarkup}
  <g class="pr-el" style="animation-delay:0.55s">
    <rect x="28" y="182" width="10" height="10" rx="2.5" fill="${langColor}"/>
    <text x="46" y="191" fill="${c.secondary}" font-size="13.5">${escXml(project.language)}</text>
  </g>
  `;

  return wrapSvg({
    width: 630,
    height: 218,
    title: `Project: ${project.name}`,
    fontCss,
    extraCss,
    body,
    themeColors: c
  });
}

// ============================================================================
// 8. LINK BUTTON CARDS (305 x 82)
// ============================================================================
async function renderLinkCard(config, link, index, mode) {
  const c = config.colors[mode];
  const fontCss = await buildFontCss(link.label, true);
  const iconSize = 24;
  const approxTextW = link.label.length * 11.4;
  const gap = 12;
  const totalW = iconSize + gap + approxTextW;
  const startX = Math.round((305 - totalW) / 2);
  const iconSvg = renderIconSvg(link.icon, iconSize, c.squares[mode === 'dark' ? 4 : 3]);
  const delay = (0.15 + index * 0.16).toFixed(2);

  const extraCss = `
    .lnk-inner { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      .lnk-inner { animation: lnkPop 11s cubic-bezier(0.22, 1, 0.36, 1) infinite both; animation-delay: ${delay}s; }
    }
    @keyframes lnkPop {
      0%, 2% { opacity: 0; transform: scale(0.86); }
      10%, 82% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0; transform: scale(0.86); }
    }
  `;

  const body = `
  <g class="lnk-inner">
    <g transform="translate(${startX}, 29)">${iconSvg}</g>
    <text x="${startX + iconSize + gap}" y="48" fill="${c.text}" font-size="19" font-weight="700">${escXml(link.label)}</text>
  </g>
  `;

  return wrapSvg({
    width: 305,
    height: 82,
    title: link.label,
    fontCss,
    extraCss,
    body,
    themeColors: c
  });
}

// ============================================================================
// 9. FOOTER CARD (1280 x 134)
// ============================================================================
async function renderFooterCard(config, mode) {
  const c = config.colors[mode];
  const cmd = '$ git push origin main';
  const doneMsg = 'Everything up-to-date';
  const fontCss = await buildFontCss(`${cmd} ${doneMsg}`, true);

  const count = 54;
  const x0 = 32;
  const y0 = 64;
  const sqSize = 18;
  const pitch = 22.6;
  const bgCells = [];
  const fillCells = [];

  for (let i = 0; i < count; i++) {
    const x = +(x0 + i * pitch).toFixed(1);
    const frac = i / (count - 1);
    const shadeIdx = frac < 0.25 ? 1 : frac < 0.55 ? 2 : frac < 0.85 ? 3 : 4;
    const delay = (0.2 + i * 0.036).toFixed(2);
    bgCells.push(
      `<rect x="${x}" y="${y0}" width="${sqSize}" height="${sqSize}" rx="3.5" fill="${c.squares[0]}"/>`
    );
    fillCells.push(
      `<rect class="ft-sq" style="animation-delay:${delay}s" x="${x}" y="${y0}" width="${sqSize}" height="${sqSize}" rx="3.5" fill="${c.squares[shadeIdx]}"/>`
    );
  }

  const extraCss = `
    .ft-sq { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      .ft-sq { animation: barFill 11s cubic-bezier(0.22, 1, 0.36, 1) infinite both; }
      .ft-done { animation: doneFade 11s ease-out infinite both; }
    }
    @keyframes barFill {
      0%, 2% { opacity: 0; transform: scale(0.4); }
      8%, 82% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes doneFade {
      0%, 18% { opacity: 0; transform: translateY(4px); }
      25%, 82% { opacity: 1; transform: translateY(0); }
      90%, 100% { opacity: 0; transform: translateY(4px); }
    }
  `;

  const body = `
  <text class="title" x="32" y="44">${escXml(cmd)}</text>
  <g id="bar-bg">${bgCells.join('')}</g>
  <g id="bar-fill">${fillCells.join('')}</g>
  <text class="ft-done" x="32" y="112" fill="${c.secondary}" font-size="15.5">${escXml(doneMsg)}</text>
  `;

  return wrapSvg({
    width: 1280,
    height: 134,
    title: 'Git Push Footer',
    fontCss,
    extraCss,
    body,
    themeColors: c
  });
}

// ============================================================================
// README.md GENERATOR
// ============================================================================
function pictureTag(name, alt, width) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg"><img alt="${escXml(alt)}" src="profile/cards/${name}-dark.svg" width="${width}"></picture>`;
}

function buildReadme(config) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const projectCard = (i) => {
    const p = projects[i];
    if (!p) return '';
    return `<a href="${p.url}">${pictureTag(`project-${i + 1}`, `${p.name} - ${p.description}`, '49%')}</a>`;
  };

  const linkRow = links
    .map(
      (l, i) =>
        `<a href="${l.url}">${pictureTag(`link-${i + 1}`, `${l.label} (${config.username})`, '23%')}</a>`
    )
    .join('\n  ');

  return `<p align="center">
  ${pictureTag('header', `${config.headerName} - ${config.role}`, '100%')}
</p>

<p align="center">
  ${pictureTag('about', `About ${config.username} as git log`, '100%')}
</p>

<p align="center">
  ${pictureTag('stack', `${config.username} tech stack`, '100%')}
</p>

<p align="center">
  ${pictureTag('stats', `${config.username} GitHub statistics`, '49%')}
  ${pictureTag('languages', `${config.username} programming languages breakdown`, '49%')}
</p>

<p align="center">
  ${pictureTag('streak', `${config.username} contribution streak graph`, '100%')}
</p>

<p align="center">
  ${pictureTag('projects-header', 'Featured projects header', '100%')}
</p>

<p align="center">
  ${projectCard(0)}
  ${projectCard(1)}
</p>

<p align="center">
  ${projectCard(2)}
  ${projectCard(3)}
</p>

<p align="center">
  ${linkRow}
</p>

<p align="center">
  ${pictureTag('footer', 'git push origin main - Everything up-to-date', '100%')}
</p>
`;
}

// ============================================================================
// MAIN
// ============================================================================
async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  fontRegularBuf = await fs.readFile(FONT_REGULAR_PATH);
  fontBoldBuf = await fs.readFile(FONT_BOLD_PATH);

  let data;
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    data = { ...JSON.parse(raw), isSample: false };
    console.log(`[render] Using fetched GitHub data from ${path.relative(ROOT, DATA_PATH)}`);
  } catch {
    data = buildSampleData(config.username);
    console.log('[render] No profile/data/github.json found — using Sample data');
  }

  const avatarPath = path.resolve(ROOT, config.avatar || 'profile/avatar.jpg');
  const portraitGrid = await buildPortraitGrid(avatarPath);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const jobs = [];
  for (const mode of ['dark', 'light']) {
    jobs.push(['header', mode, () => renderHeaderCard(config, portraitGrid, mode)]);
    jobs.push(['about', mode, () => renderAboutCard(config, mode)]);
    jobs.push(['stack', mode, () => renderStackCard(config, mode)]);
    jobs.push(['stats', mode, () => renderStatsCard(config, data, mode)]);
    jobs.push(['languages', mode, () => renderLanguagesCard(config, data, mode)]);
    jobs.push(['streak', mode, () => renderStreakCard(config, data, mode)]);
    jobs.push(['projects-header', mode, () => renderProjectsHeading(config, mode)]);

    (config.projects || []).slice(0, 4).forEach((proj, idx) => {
      jobs.push([`project-${idx + 1}`, mode, () => renderProjectCard(config, proj, idx, mode)]);
    });

    (config.links || []).slice(0, 4).forEach((link, idx) => {
      jobs.push([`link-${idx + 1}`, mode, () => renderLinkCard(config, link, idx, mode)]);
    });

    jobs.push(['footer', mode, () => renderFooterCard(config, mode)]);
  }

  let totalBytes = 0;
  for (const [name, mode, fn] of jobs) {
    const svg = await fn();
    const outFile = path.join(CARDS_DIR, `${name}-${mode}.svg`);
    await fs.writeFile(outFile, svg, 'utf8');
    totalBytes += Buffer.byteLength(svg, 'utf8');
  }

  const readme = buildReadme(config);
  await fs.writeFile(README_PATH, readme, 'utf8');

  console.log(
    `[render] Generated ${jobs.length} SVG cards (${(totalBytes / 1024).toFixed(1)} KB total) and updated README.md`
  );
}

main().catch((err) => {
  console.error('[render] Error:', err);
  process.exit(1);
});
