// Java sparrow mascot SVG and animations

import type { MascotMood } from './game';

const BODY_COLOR = '#e8ddd3';
const CHEEK_COLOR = '#f5b0b0';
const BEAK_COLOR = '#f4a0a0';
const EYE_COLOR = '#2c2c2c';
const HEAD_DARK = '#3a3a3a';
const WING_COLOR = '#d4cac0';

function createSVG(): string {
  return `
  <svg viewBox="0 0 120 140" width="120" height="140" xmlns="http://www.w3.org/2000/svg">
    <!-- Branch -->
    <g id="branch">
      <path d="M0 115 Q30 110 60 112 Q90 114 120 108" stroke="#8B7355" stroke-width="4" fill="none"/>
      <path d="M0 115 Q30 110 60 112 Q90 114 120 108 L120 116 Q90 122 60 120 Q30 118 0 123 Z" fill="#8B7355" opacity="0.3"/>
      <!-- Blossoms on branch -->
      <g transform="translate(25, 105)" class="blossom blossom-1">
        <circle cx="0" cy="0" r="4" fill="#f8c8d4" opacity="0.8"/>
        <circle cx="-3" cy="-3" r="3.5" fill="#fad4de"/>
        <circle cx="3" cy="-3" r="3.5" fill="#fad4de"/>
        <circle cx="3" cy="2" r="3.5" fill="#fad4de"/>
        <circle cx="-3" cy="2" r="3.5" fill="#fad4de"/>
        <circle cx="0" cy="0" r="2" fill="#ffe0a0"/>
      </g>
      <g transform="translate(90, 107)" class="blossom blossom-2">
        <circle cx="0" cy="0" r="3.5" fill="#f8c8d4" opacity="0.8"/>
        <circle cx="-2.5" cy="-2.5" r="3" fill="#fce0e8"/>
        <circle cx="2.5" cy="-2.5" r="3" fill="#fce0e8"/>
        <circle cx="2.5" cy="1.5" r="3" fill="#fce0e8"/>
        <circle cx="-2.5" cy="1.5" r="3" fill="#fce0e8"/>
        <circle cx="0" cy="0" r="1.8" fill="#ffe0a0"/>
      </g>
    </g>

    <!-- Bird body -->
    <g id="bird" class="bird-bob">
      <!-- Body -->
      <ellipse cx="60" cy="90" rx="22" ry="25" fill="${BODY_COLOR}"/>
      <!-- Wing -->
      <ellipse cx="42" cy="88" rx="10" ry="14" fill="${WING_COLOR}" transform="rotate(-10, 42, 88)"/>

      <!-- Head -->
      <circle cx="60" cy="58" r="20" fill="${BODY_COLOR}"/>
      <!-- Head cap (dark) -->
      <path d="M40 55 Q42 38 60 35 Q78 38 80 55 Q73 48 60 46 Q47 48 40 55Z" fill="${HEAD_DARK}"/>

      <!-- Eyes -->
      <g id="eyes">
        <g id="eyes-normal">
          <circle cx="52" cy="56" r="3" fill="${EYE_COLOR}"/>
          <circle cx="68" cy="56" r="3" fill="${EYE_COLOR}"/>
          <circle cx="53" cy="55" r="1" fill="white"/>
          <circle cx="69" cy="55" r="1" fill="white"/>
        </g>
        <g id="eyes-happy" style="display:none">
          <path d="M49 56 Q52 52 55 56" stroke="${EYE_COLOR}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <path d="M65 56 Q68 52 71 56" stroke="${EYE_COLOR}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        </g>
        <g id="eyes-surprised" style="display:none">
          <circle cx="52" cy="56" r="4" fill="${EYE_COLOR}"/>
          <circle cx="68" cy="56" r="4" fill="${EYE_COLOR}"/>
          <circle cx="53.5" cy="54.5" r="1.5" fill="white"/>
          <circle cx="69.5" cy="54.5" r="1.5" fill="white"/>
        </g>
        <g id="eyes-blink" style="display:none">
          <line x1="49" y1="56" x2="55" y2="56" stroke="${EYE_COLOR}" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="65" y1="56" x2="71" y2="56" stroke="${EYE_COLOR}" stroke-width="2.5" stroke-linecap="round"/>
        </g>
      </g>

      <!-- Cheeks -->
      <circle cx="46" cy="62" r="5" fill="${CHEEK_COLOR}" opacity="0.5"/>
      <circle cx="74" cy="62" r="5" fill="${CHEEK_COLOR}" opacity="0.5"/>

      <!-- Beak -->
      <g id="beak">
        <path d="M56 60 L60 67 L64 60 Z" fill="${BEAK_COLOR}"/>
      </g>

      <!-- Feet -->
      <g id="feet">
        <path d="M50 113 L48 120 M50 113 L50 120 M50 113 L52 120" stroke="#e0967a" stroke-width="1.5" fill="none" stroke-linecap="round"/>
        <path d="M70 113 L68 120 M70 113 L70 120 M70 113 L72 120" stroke="#e0967a" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      </g>

      <!-- Celebration sparkles (hidden by default) -->
      <g id="sparkles" style="display:none">
        <text x="25" y="40" font-size="14" class="sparkle sparkle-1">✿</text>
        <text x="85" y="35" font-size="12" class="sparkle sparkle-2">❀</text>
        <text x="15" y="70" font-size="10" class="sparkle sparkle-3">✿</text>
        <text x="95" y="65" font-size="11" class="sparkle sparkle-4">❀</text>
      </g>
    </g>
  </svg>`;
}

let blinkInterval: ReturnType<typeof setInterval> | null = null;

export function initMascot(container: HTMLElement) {
  container.innerHTML = createSVG();

  // Random blinking
  blinkInterval = setInterval(() => {
    const el = container.querySelector('#eyes-blink') as SVGElement | null;
    const normal = container.querySelector('#eyes-normal') as SVGElement | null;
    if (!el || !normal) return;
    // Only blink when normal eyes visible
    if (normal.style.display === 'none') return;
    normal.style.display = 'none';
    el.style.display = '';
    setTimeout(() => {
      el.style.display = 'none';
      normal.style.display = '';
    }, 150);
  }, 3000 + Math.random() * 2000);
}

export function setMascotMood(container: HTMLElement, mood: MascotMood) {
  const normal = container.querySelector('#eyes-normal') as SVGElement | null;
  const happy = container.querySelector('#eyes-happy') as SVGElement | null;
  const surprised = container.querySelector('#eyes-surprised') as SVGElement | null;
  const blink = container.querySelector('#eyes-blink') as SVGElement | null;
  const sparkles = container.querySelector('#sparkles') as SVGElement | null;
  const bird = container.querySelector('#bird') as SVGElement | null;

  if (!normal || !happy || !surprised || !blink || !sparkles || !bird) return;

  // Hide all eye variants
  normal.style.display = 'none';
  happy.style.display = 'none';
  surprised.style.display = 'none';
  blink.style.display = 'none';
  sparkles.style.display = 'none';
  bird.classList.remove('bird-celebrate');

  switch (mood) {
    case 'idle':
      normal.style.display = '';
      break;
    case 'happy':
      happy.style.display = '';
      break;
    case 'surprised':
      surprised.style.display = '';
      break;
    case 'celebrating':
      happy.style.display = '';
      sparkles.style.display = '';
      bird.classList.add('bird-celebrate');
      break;
  }
}

export function destroyMascot() {
  if (blinkInterval) {
    clearInterval(blinkInterval);
    blinkInterval = null;
  }
}
