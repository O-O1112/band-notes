'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const RAW_LOGO = path.join(ROOT, 'docs', 'store', 'raw', 'logo_768.png');
fs.mkdirSync(path.dirname(RAW_LOGO), { recursive: true });

const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => fs.existsSync(p));

if (!BROWSER) throw new Error('Headless Edge/Chrome not found');

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body {
    width: 768px; height: 768px; overflow: hidden;
    background: transparent !important;
  }
</style>
</head>
<body>
<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="0 0 768 768">
  <defs>
    <!-- Deep obsidian medallion backdrop -->
    <radialGradient id="bgGrad" cx="34%" cy="24%" r="78%">
      <stop offset="0%" stop-color="#27364F"/>
      <stop offset="52%" stop-color="#111827"/>
      <stop offset="100%" stop-color="#070B14"/>
    </radialGradient>

    <!-- Warm amber ambient glow under stationery -->
    <radialGradient id="amberAura" cx="48%" cy="46%" r="48%">
      <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.34"/>
      <stop offset="55%" stop-color="#D97706" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#D97706" stop-opacity="0"/>
    </radialGradient>

    <!-- Cool indigo lower-right subtle aura -->
    <radialGradient id="blueAura" cx="76%" cy="74%" r="42%">
      <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#3B82F6" stop-opacity="0"/>
    </radialGradient>

    <!-- Specular metallic rim gradient -->
    <linearGradient id="rimGrad" x1="12%" y1="10%" x2="88%" y2="90%">
      <stop offset="0%" stop-color="#FDE68A" stop-opacity="0.82"/>
      <stop offset="32%" stop-color="#FFFFFF" stop-opacity="0.32"/>
      <stop offset="68%" stop-color="#60A5FA" stop-opacity="0.30"/>
      <stop offset="100%" stop-color="#F59E0B" stop-opacity="0.65"/>
    </linearGradient>

    <!-- Back sheet cream -->
    <linearGradient id="backPaperGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#EAD8B8"/>
      <stop offset="100%" stop-color="#CFB78E"/>
    </linearGradient>

    <!-- Front vellum paper -->
    <linearGradient id="frontPaperGrad" x1="0%" y1="0%" x2="18%" y2="100%">
      <stop offset="0%" stop-color="#FFFDF8"/>
      <stop offset="60%" stop-color="#FAF0DB"/>
      <stop offset="100%" stop-color="#EEDBBE"/>
    </linearGradient>

    <!-- Amber leather binding band -->
    <linearGradient id="headerBandGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F59E0B"/>
      <stop offset="48%" stop-color="#D97706"/>
      <stop offset="100%" stop-color="#9A3412"/>
    </linearGradient>

    <!-- Checkbox gradient -->
    <linearGradient id="checkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F59E0B"/>
      <stop offset="100%" stop-color="#B45309"/>
    </linearGradient>

    <!-- Stylus cylindrical metallic blue body -->
    <linearGradient id="penBodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#93C5FD"/>
      <stop offset="28%" stop-color="#3B82F6"/>
      <stop offset="72%" stop-color="#1D4ED8"/>
      <stop offset="100%" stop-color="#1E3A8A"/>
    </linearGradient>

    <!-- Champagne gold cap & collar -->
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FEF3C7"/>
      <stop offset="42%" stop-color="#FBBF24"/>
      <stop offset="100%" stop-color="#B45309"/>
    </linearGradient>

    <!-- Drop shadows -->
    <filter id="cardShadow" x="-25%" y="-25%" width="160%" height="160%">
      <feDropShadow dx="0" dy="18" stdDeviation="20" flood-color="#020617" flood-opacity="0.58"/>
    </filter>
    <filter id="penShadow" x="-35%" y="-35%" width="180%" height="180%">
      <feDropShadow dx="-8" dy="16" stdDeviation="14" flood-color="#1E150C" flood-opacity="0.42"/>
    </filter>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#78350F" flood-opacity="0.22"/>
    </filter>

    <clipPath id="circleClip">
      <circle cx="384" cy="384" r="370"/>
    </clipPath>
    <clipPath id="paperClip">
      <rect x="0" y="0" width="376" height="444" rx="54"/>
    </clipPath>
  </defs>

  <!-- Outer Circular Medallion (clipped) -->
  <g clip-path="url(#circleClip)">
    <circle cx="384" cy="384" r="370" fill="url(#bgGrad)"/>
    <circle cx="384" cy="384" r="370" fill="url(#amberAura)"/>
    <circle cx="384" cy="384" r="370" fill="url(#blueAura)"/>

    <!-- Subtle inner top glass highlight arc -->
    <ellipse cx="384" cy="128" rx="280" ry="120" fill="#FFFFFF" opacity="0.06"/>

    <!-- Back stacked parchment card for tactile depth -->
    <g transform="translate(178, 174) rotate(-8 188 222)" filter="url(#cardShadow)">
      <rect x="0" y="0" width="376" height="444" rx="54" fill="url(#backPaperGrad)" stroke="#FDE68A" stroke-opacity="0.25" stroke-width="2"/>
    </g>

    <!-- Main foreground stationery sheet -->
    <g transform="translate(190, 160) rotate(-1.5 188 222)" filter="url(#cardShadow)">
      <g clip-path="url(#paperClip)">
        <rect x="0" y="0" width="376" height="444" rx="54" fill="url(#frontPaperGrad)"/>

        <!-- Amber leather top band -->
        <rect x="0" y="0" width="376" height="96" fill="url(#headerBandGrad)"/>
        <!-- Subtle top specular strip on header -->
        <rect x="0" y="0" width="376" height="10" fill="#FEF3C7" opacity="0.34"/>
        <!-- Subtle embossed seam line -->
        <line x1="20" y1="82" x2="356" y2="82" stroke="#FEF3C7" stroke-opacity="0.35" stroke-width="2.5" stroke-dasharray="10 8"/>

        <!-- Dual metallic binding notches / eyelets -->
        <circle cx="96" cy="44" r="11" fill="#451A03" opacity="0.65"/>
        <circle cx="96" cy="44" r="7" fill="#FDE68A" opacity="0.88"/>
        <circle cx="280" cy="44" r="11" fill="#451A03" opacity="0.65"/>
        <circle cx="280" cy="44" r="7" fill="#FDE68A" opacity="0.88"/>

        <!-- Row 1: Checked interactive Todo Pill + crisp check + headline ink bar -->
        <g transform="translate(46, 146)">
          <rect x="0" y="0" width="52" height="52" rx="16" fill="url(#checkGrad)" filter="url(#softShadow)"/>
          <path d="M14 27 L23 36 L39 17" fill="none" stroke="#FFFFFF" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="74" y="13" width="198" height="24" rx="12" fill="#4A3723"/>
        </g>

        <!-- Row 2: Unchecked todo box + ink line -->
        <g transform="translate(46, 232)">
          <rect x="2" y="2" width="48" height="48" rx="15" fill="#FFFDF8" stroke="#B45309" stroke-width="5"/>
          <rect x="74" y="13" width="164" height="22" rx="11" fill="#8C7256" opacity="0.72"/>
        </g>

        <!-- Row 3: Shorter ink line -->
        <g transform="translate(46, 316)">
          <rect x="2" y="2" width="48" height="48" rx="15" fill="#FFFDF8" stroke="#B45309" stroke-opacity="0.45" stroke-width="5"/>
          <rect x="74" y="13" width="118" height="22" rx="11" fill="#A68B6B" opacity="0.52"/>
        </g>
      </g>
      <!-- Outer crisp paper border -->
      <rect x="1.5" y="1.5" width="373" height="441" rx="52.5" fill="none" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="3"/>
    </g>

    <!-- Luxury Two-Tone Stylus Pen overlapping bottom-right -->
    <g transform="translate(526, 444) rotate(37)" filter="url(#penShadow)">
      <!-- Champagne gold top eraser/cap -->
      <rect x="-32" y="-172" width="64" height="42" rx="20" fill="url(#goldGrad)"/>
      <!-- Dark separator ring -->
      <rect x="-32" y="-136" width="64" height="10" fill="#1E293B"/>
      <!-- Cobalt metallic barrel -->
      <rect x="-32" y="-128" width="64" height="214" rx="4" fill="url(#penBodyGrad)"/>
      <!-- Subtle specular highlight line down barrel -->
      <rect x="-18" y="-120" width="10" height="198" rx="5" fill="#FFFFFF" opacity="0.28"/>
      <!-- Champagne gold collar ring -->
      <rect x="-33" y="84" width="66" height="18" rx="5" fill="url(#goldGrad)"/>
      <!-- Tapered ivory-gold cone -->
      <polygon points="-32,102 32,102 8,162 -8,162" fill="#FFF8EB"/>
      <polygon points="-32,102 -4,102 -2,162 -8,162" fill="#E2C99E" opacity="0.55"/>
      <!-- Precision dark-gold nib tip -->
      <polygon points="-8,162 8,162 0,186" fill="#B45309"/>
    </g>
  </g>

  <!-- Crisp metallic specular circular rim -->
  <circle cx="384" cy="384" r="365" fill="none" stroke="url(#rimGrad)" stroke-width="10"/>
  <circle cx="384" cy="384" r="356" fill="none" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="2"/>
</svg>
</body>
</html>`;

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bandnotes-logo-'));
const htmlPath = path.join(tmpDir, 'logo.html');
fs.writeFileSync(htmlPath, html, 'utf8');
try {
  execFileSync(
    BROWSER,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--default-background-color=00000000',
      `--screenshot=${RAW_LOGO}`,
      '--window-size=768,768',
      '--force-device-scale-factor=1',
      `file:///${htmlPath.replace(/\\/g, '/')}`,
    ],
    { stdio: 'pipe' }
  );
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
console.log('Rendered raw 768x768 transparent logo PNG ->', RAW_LOGO);
