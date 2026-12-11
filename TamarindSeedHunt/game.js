import { audio } from "./audio.js";

/* ═══════════════════════════════════════════════════════════════════════════
   AVATARS — SVG color palettes (replaces emoji heads for platform consistency)
   ═══════════════════════════════════════════════════════════════════════════ */
const AVATARS = [
  { id: "boy-sun",   name: "Sunny",   skin: "#e0ac81", hair: "#b8860b", shirt: "#c0392b",  group: "boys" },
  { id: "boy-river", name: "River",   skin: "#b58363", hair: "#2c3e50", shirt: "#2980b9",  group: "boys" },
  { id: "boy-forest",name: "Forest",  skin: "#7a5a3c", hair: "#1a1a1a", shirt: "#27ae60",  group: "boys" },
  { id: "girl-meadow",name: "Meadow", skin: "#e0ac81", hair: "#f1c40f", shirt: "#e74c3c",  group: "girls" },
  { id: "girl-moon", name: "Moon",    skin: "#b58363", hair: "#8e44ad", shirt: "#9b59b6",  group: "girls" },
  { id: "girl-star", name: "Star",    skin: "#7a5a3c", hair: "#d35400", shirt: "#1abc9c",  group: "girls" }
];

const WALL_NAMES = ["Left wall", "Center wall", "Right wall"];
const game = document.querySelector("#game");
const SAVE_KEY = "tamarindSeedHunt_v1";

/* ═══════════════════════════════════════════════════════════════════════════
   GAME STATE
   ═══════════════════════════════════════════════════════════════════════════ */
const state = {
  phase: "welcome",
  tossWinner: null,
  avatarOrder: [],
  avatarStep: 0,
  playerAvatars: [null, null],
  hider: null,
  round: 1,
  scores: [0, 0],
  seeds: [],
  holdingSeed: false,
  missStreak: 0,
  lastResult: "",
  lastFind: null,
  walkX: 50,
  muted: false,
  volume: 0.55,
  dayNight: 0.35,        // 0 = day, 1 = night
  highScore: 0,
  screenShake: false,
  particles: 0
};

/* ═══════════════════════════════════════════════════════════════════════════
   PERSISTENCE — localStorage so scores survive refresh
   ═══════════════════════════════════════════════════════════════════════════ */
function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    state.scores = data.scores ?? state.scores;
    state.round = data.round ?? state.round;
    state.highScore = data.highScore ?? state.highScore;
    state.muted = data.muted ?? state.muted;
    state.volume = data.volume ?? state.volume;
    audio.setMuted(state.muted);
    audio.setVolume(state.volume);
  } catch (_) { /* ignore corrupt save */ }
}

function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      scores: state.scores,
      round: state.round,
      highScore: state.highScore,
      muted: state.muted,
      volume: state.volume
    }));
  } catch (_) { /* ignore quota errors */ }
}

function resetGame() {
  state.phase = "welcome";
  state.tossWinner = null;
  state.avatarOrder = [];
  state.avatarStep = 0;
  state.playerAvatars = [null, null];
  state.hider = null;
  state.round = 1;
  state.scores = [0, 0];
  state.seeds = [];
  state.holdingSeed = false;
  state.missStreak = 0;
  state.lastResult = "";
  state.lastFind = null;
  state.walkX = 50;
  state.screenShake = false;
  state.particles = 0;
  saveState();
  render();
}

/* ═══════════════════════════════════════════════════════════════════════════
   SVG CHARACTER RENDERER — procedural inline SVG, no external assets
   ═══════════════════════════════════════════════════════════════════════════ */
function avatarFor(player) {
  return state.playerAvatars[player] || AVATARS[0];
}

function findAvatar(id) {
  return AVATARS.find((a) => a.id === id) || AVATARS[0];
}

/* Build an inline SVG character with skin/hair/shirt from the avatar palette */
function characterSVG(avatar, options = {}) {
  const { holdingSeed = false, name = "Explorer", walk = false, showName = false } = options;
  const s = avatar.skin, h = avatar.hair, sh = avatar.shirt;

  const svg = `
    <svg class="character-svg${walk ? " character-svg--walk" : ""}" viewBox="0 0 64 100" preserveAspectRatio="xMidYMid meet" aria-label="${name}" role="img">
      <defs>
        <radialGradient id="skinGrad" cx="30%" cy="30%" r="70%">
          <stop offset="0%" style="stop-color:${s};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${shadeColor(s, -20)};stop-opacity:1" />
        </radialGradient>
      </defs>
      <!-- shadow -->
      <ellipse cx="32" cy="92" rx="20" ry="7" fill="rgba(0,0,0,0.35)" filter="blur(3px)" />
      <!-- torso -->
      <rect x="24" y="36" width="16" height="30" rx="4" fill="${sh}" />
      <rect x="26" y="38" width="12" height="6" rx="2" fill="${shadeColor(sh, -15)}" />
      <!-- head -->
      <circle cx="32" cy="24" r="10" fill="url(#skinGrad)" />
      <circle cx="28" cy="21" r="2" fill="${shadeColor(s, -30)}" opacity="0.6" />
      <!-- hair -->
      <path d="M21 19 Q32 11 43 19 L43 28 Q32 26 21 28 Z" fill="${h}" />
      <path d="M21 21 Q32 17 43 21" fill="none" stroke="${shadeColor(h, -20)}" stroke-width="2" stroke-linecap="round" />
      <!-- arms -->
      <rect x="15" y="44" width="7" height="22" rx="3" fill="${s}" transform="rotate(10 18 55)" />
      <rect x="42" y="44" width="7" height="22" rx="3" fill="${s}" transform="rotate(-10 45 55)" />
      ${walk ? '<animate attributeName="transform" values="rotate(10 18 55);rotate(-5 18 55);rotate(10 18 55)" dur="0.4s" repeatCount="indefinite" />' : ""}
      <!-- legs -->
      <rect x="25" y="66" width="6" height="20" rx="2" fill="#3e2f23" />
      <rect x="33" y="66" width="6" height="20" rx="2" fill="#3e2f23" />
      ${walk ? '<animate attributeName="transform" values="translate(0,0);translate(-1.5,2);translate(0,0)" dur="0.4s" repeatCount="indefinite" />' : ""}
      <!-- shoes -->
      <rect x="23" y="84" width="8" height="5" rx="1" fill="#231f18" />
      <rect x="33" y="84" width="8" height="5" rx="1" fill="#231f18" />
      <!-- held seed -->
      ${holdingSeed
        ? `<circle cx="46" cy="54" r="3" fill="#d4a36f" stroke="#5f3824" stroke-width="1" />
           <circle cx="47" cy="53" r="1" fill="#fff" opacity="0.6" />`
        : ""}
    </svg>
  `;

  if (showName) {
    return `<div class="character" style="position: relative; width: 62px; height: 120px; transform-origin: center bottom;">${svg}<span class="character__name">${name}</span></div>`;
  }
  return svg;
}

function shadeColor(color, percent) {
  const f = parseInt(color.slice(1), 16), t = percent < 0 ? 0 : 255;
  const p = percent < 0 ? percent * -1 : percent;
  const R = f >> 16, G = (f >> 8) & 0x00ff, B = f & 0x00ff;
  const rgb = `rgb(${Math.round((t - R) * p / 100 + R)},${Math.round((t - G) * p / 100 + G)},${Math.round((t - B) * p / 100 + B)})`;
  return rgb;
}

function seedArt(extraClass = "") {
  return `<span class="tamarind-seed ${extraClass}" aria-hidden="true"></span>`;
}

function playerName(player) {
  return `Player ${player + 1}`;
}

/* ═══════════════════════════════════════════════════════════════════════════
   SCREEN RENDERS — template functions (updated with SVG sprites)
   ═══════════════════════════════════════════════════════════════════════════ */
function header() {
  const muteLabel = state.muted ? "Unmute audio" : "Mute audio";
  return `
    <header class="topbar">
      <a class="wordmark" href="../index.html" aria-label="Projects home">
        <span class="wordmark__icon" aria-hidden="true">✦</span>
        <span>OLD HOUSE <b>GAMES</b></span>
      </a>
      <div class="topbar-controls">
        <button class="text-button" type="button" data-action="restart">Start over</button>
        <button class="mute-toggle" type="button" data-action="toggle-audio" aria-label="${muteLabel}" title="${muteLabel}">
          ${state.muted ? "🔇" : "🔊"}
        </button>
      </div>
    </header>`;
}

function sceneDecor() {
  return `
    <div class="scene-sky" aria-hidden="true">
      <span class="moon"></span>
      <span class="dust dust--one"></span>
      <span class="dust dust--two"></span>
      <span class="dust dust--three"></span>
    </div>`;
}

function statusBar() {
  const searcher = state.hider === null ? null : 1 - state.hider;
  return `
    <section class="scoreboard" aria-label="Game status">
      <div class="scoreboard__player ${searcher === 0 ? "is-active" : ""}">
        ${characterSVG(avatarFor(0), { name: playerName(0) })}
        <span class="scoreboard__details">
          <b>PLAYER 1</b>
          <strong>${state.scores[0]} <small>pts</small></strong>
        </span>
      </div>
      <div class="round-chip">
        <span>ROUND</span>
        <strong>${state.round} <i>/ 2</i></strong>
      </div>
      <div class="scoreboard__player scoreboard__player--right ${searcher === 1 ? "is-active" : ""}">
        <span class="scoreboard__details">
          <b>PLAYER 2</b>
          <strong>${state.scores[1]} <small>pts</small></strong>
        </span>
        ${characterSVG(avatarFor(1), { name: playerName(1) })}
      </div>
    </section>`;
}

function introScreen() {
  return `
    <section class="welcome-card">
      <div class="welcome-card__copy">
        <p class="eyebrow"><span class="eyebrow__dot"></span> The old house at the end of the lane</p>
        <h1>Step inside.<br /><em>Finders, keepers.</em></h1>
        <p class="welcome-card__description">
          A forgotten village house, ten little tamarind seeds, and a summer game for two.
          Walk through the doorway to begin.
        </p>
        <button class="primary-button" type="button" data-action="enter-house">
          Walk through the doorway <span aria-hidden="true">↗</span>
        </button>
        <div class="welcome-card__rules">
          <span><b>10</b> seeds to hide</span><span class="rule-divider"></span>
          <span><b>10</b> points per find</span><span class="rule-divider"></span>
          <span><b>3</b> misses ends a turn</span>
        </div>
      </div>
      <button class="facade-scene" type="button" data-action="enter-house" aria-label="Enter the abandoned house">
        ${sceneDecor()}
        <div class="facade-house" aria-hidden="true">
          <div class="facade-roof"><span></span><i></i><b></b></div>
          <div class="facade-side"></div>
          <div class="facade-front">
            <div class="facade-brick facade-brick--one"></div>
            <div class="facade-brick facade-brick--two"></div>
            <div class="facade-window facade-window--one"><i></i><b></b></div>
            <div class="facade-window facade-window--two"><i></i><b></b></div>
            <div class="facade-balcony"><span></span></div>
            <div class="facade-door"><i></i></div>
            <span class="facade-crack facade-crack--one"></span>
            <span class="facade-crack facade-crack--two"></span>
          </div>
          <div class="facade-pillar facade-pillar--one"></div>
          <div class="facade-pillar facade-pillar--two"></div>
          <div class="facade-stairs"><i></i><i></i><i></i></div>
          <svg class="facade-vines" viewBox="0 0 420 340" aria-hidden="true">
            <path d="M22 334C58 279 17 232 59 186S38 104 82 54M383 338c-42-68 5-112-23-166s15-80-16-132M94 331c37-46-2-83 39-129" fill="none" stroke="#304932" stroke-width="7" stroke-linecap="round"/>
            <g fill="#607b48" stroke="#293d2d" stroke-width="2">
              <ellipse cx="46" cy="271" rx="9" ry="18" transform="rotate(-42 46 271)"/><ellipse cx="62" cy="212" rx="9" ry="19" transform="rotate(35 62 212)"/>
              <ellipse cx="49" cy="151" rx="9" ry="18" transform="rotate(-48 49 151)"/><ellipse cx="76" cy="89" rx="9" ry="19" transform="rotate(34 76 89)"/>
              <ellipse cx="370" cy="284" rx="9" ry="19" transform="rotate(42 370 284)"/><ellipse cx="358" cy="225" rx="9" ry="18" transform="rotate(-42 358 225)"/>
              <ellipse cx="369" cy="160" rx="9" ry="19" transform="rotate(39 369 160)"/><ellipse cx="344" cy="100" rx="9" ry="18" transform="rotate(-43 344 100)"/>
              <ellipse cx="118" cy="261" rx="9" ry="18" transform="rotate(38 118 261)"/><ellipse cx="126" cy="205" rx="9" ry="18" transform="rotate(-44 126 205)"/>
            </g>
          </svg>
        </div>
        <div class="facade-yard" aria-hidden="true"></div>
        <div class="character character--outside" style="bottom: 12%; left: 44%; transform: scale(0.8);">${characterSVG(AVATARS[0], { name: "A curious explorer", walk: true })}</div>
        <span class="facade-caption">The house is waiting</span>
        <span class="facade-action">ENTER THE HOUSE <b aria-hidden="true">↗</b></span>
      </button>
    </section>
    <p class="welcome-note">Two players · One screen · No peeking</p>`;
}

function enteringScreen() {
  return `
    <section class="entry-card">
      <div class="entry-scene" aria-hidden="true">
        <div class="entry-hall">
          <div class="entry-ceiling"></div>
          <div class="entry-back-wall"><span class="entry-doorway"></span><span class="entry-glow"></span></div>
          <div class="entry-side entry-side--left"></div>
          <div class="entry-side entry-side--right"></div>
          <div class="entry-floor"></div>
          ${characterSVG(AVATARS[0], { name: "Walking inside", walk: true, showName: true })}
        </div>
      </div>
      <div class="entry-copy">
        <p class="eyebrow">One careful step at a time</p>
        <h1>Walking into<br /><em>the old house…</em></h1>
        <p class="welcome-card__description">The floor creaks. Dust floats in the late-afternoon light.</p>
      </div>
    </section>`;
}

function tossScreen() {
  if (state.phase === "tossing") {
    return `
      <section class="center-card">
        <div class="coin coin--spinning" aria-hidden="true"><span>✦</span></div>
        <p class="eyebrow">The old house decides</p>
        <h1>Flipping the coin…</h1>
        <p class="muted-copy">Heads or tails, the first turn is up for grabs.</p>
      </section>`;
  }
  return `
    <section class="center-card">
      <div class="coin" aria-hidden="true"><span>✦</span></div>
      <p class="eyebrow">A little luck to begin</p>
      <h1>Who hides first?</h1>
      <p class="muted-copy">Give the coin a flip. Winner gets to hide the first ten seeds.</p>
      <button class="primary-button" type="button" data-action="flip">Flip the coin <span aria-hidden="true">↗</span></button>
    </section>`;
}

function avatarScreen() {
  const player = state.avatarOrder[state.avatarStep];
  const isWinner = player === state.tossWinner;
  return `
    <section class="center-card avatar-card">
      <p class="eyebrow">${isWinner ? "The coin chose you" : "Your turn to join in"}</p>
      <h1>${playerName(player)},<br /><em>pick your explorer.</em></h1>
      <p class="muted-copy">${isWinner ? "You get first hiding turn. Choose who will explore the old house." : "Choose an explorer before the hunt begins."}</p>
      <div class="avatar-options" role="group" aria-label="Choose an avatar">
        <p class="avatar-options__label">BOYS</p>
        ${AVATARS.slice(0, 3).map((a) => avatarCard(a)).join("")}
        <p class="avatar-options__label avatar-options__label--girls">GIRLS</p>
        ${AVATARS.slice(3).map((a) => avatarCard(a)).join("")}
      </div>
    </section>`;
}

function avatarCard(avatar) {
  return `
    <button class="avatar-choice" type="button" data-action="choose-avatar" data-avatar="${avatar.id}">
      <span class="avatar-choice__face" aria-hidden="true">
        ${characterSVG(avatar, { name: avatar.name })}
      </span>
      <span>${avatar.name}</span>
    </button>`;
}

function hideReadyScreen() {
  return `
    <section class="center-card handoff-card">
      <div class="handoff-icon" aria-hidden="true">
        ${characterSVG(avatarFor(state.hider), { name: playerName(state.hider) })}<span>✦</span>
      </div>
      <p class="eyebrow">Quiet feet, quick hands</p>
      <h1>${playerName(state.hider)},<br /><em>your turn to hide.</em></h1>
      <p class="muted-copy">Ask ${playerName(1 - state.hider)} to look away. Pick up each seed from your pouch, then tap a wall to hide it.</p>
      <div class="privacy-note"><span aria-hidden="true">◉</span> Keep the hiding spots secret. The other player should turn away now.</div>
      <button class="primary-button" type="button" data-action="begin-hide">I’m ready to hide <span aria-hidden="true">↗</span></button>
    </section>`;
}

function handoffScreen() {
  const searcher = 1 - state.hider;
  return `
    <section class="center-card handoff-card">
      <div class="handoff-icon handoff-icon--search" aria-hidden="true">
        ${characterSVG(avatarFor(searcher), { name: playerName(searcher) })}<span>⌕</span>
      </div>
      <p class="eyebrow">The seeds are tucked away</p>
      <h1>${playerName(searcher)},<br /><em>come find them.</em></h1>
      <p class="muted-copy">The hider has placed all ten seeds. Explore the three walls and click where you think one is hiding.</p>
      <div class="privacy-note"><span aria-hidden="true">↗</span> Hider: pass the screen to ${playerName(searcher)} without showing the board.</div>
      <button class="primary-button" type="button" data-action="begin-find">I’m ready to search <span aria-hidden="true">↗</span></button>
    </section>`;
}

function seedTray() {
  const inPouch = 10 - state.seeds.length - Number(state.holdingSeed);
  return `
    <aside class="side-panel">
      <div class="side-panel__heading">
        <span class="side-icon" aria-hidden="true">✦</span>
        <div><p class="eyebrow">Your pouch</p><h2>Tamarind seeds</h2></div>
      </div>
      <p class="side-copy">Pick up one seed, then choose a hiding spot on the wall.</p>
      <div class="pouch-count" aria-live="polite"><strong>${inPouch}</strong><span>in pouch</span><b>${state.seeds.length} / 10 hidden</b></div>
      <div class="seed-tray" aria-label="${inPouch} tamarind seeds in pouch">
        ${Array.from({ length: inPouch }, () =>
          `<button class="seed-token" type="button" data-action="pick-seed" aria-label="Pick up a tamarind seed" ${state.holdingSeed ? "disabled" : ""}>${seedArt()}</button>`
        ).join("")}
      </div>
      <div class="held-seed-status ${state.holdingSeed ? "held-seed-status--active" : ""}">
        ${state.holdingSeed ? seedArt("tamarind-seed--held") : '<span class="held-seed-placeholder" aria-hidden="true">·</span>'}
        <span>${state.holdingSeed ? "Seed in hand — choose a wall spot" : "Pick up a seed to begin"}</span>
      </div>
      <div class="side-count"><strong>${state.seeds.length}<span> / 10</span></strong><span>hidden</span></div>
      <div class="progress-track"><span style="width:${state.seeds.length * 10}%"></span></div>
      <p class="side-tip"><span aria-hidden="true">✧</span> ${state.holdingSeed ? "Click a wall to tuck your seed away." : "Click one of the seeds in your pouch first."}</p>
    </aside>`;
}

function huntPanel() {
  const searcher = 1 - state.hider;
  const attemptsLeft = 3 - state.missStreak;
  const foundCount = state.seeds.filter((seed) => seed.found).length;
  const isHiding = state.phase === "hide";
  const wallHint = isHiding
    ? state.holdingSeed ? "Choose a wall spot for your seed" : "Pick up a seed from your pouch first"
    : "Move your explorer and click to search";

  state.dayNight = isHiding ? 0.3 : 0.55;

  return `
    <section class="hunt-layout">
      ${isHiding ? seedTray() : `
        <aside class="side-panel side-panel--search">
          <div class="side-panel__heading">
            <span class="side-icon" aria-hidden="true">⌕</span>
            <div><p class="eyebrow">Your turn</p><h2>Search the house</h2></div>
          </div>
          <p class="side-copy">Look closely at the cracks, corners, and patches of old paint.</p>
          <div class="search-progress"><span class="search-progress__number">${foundCount}<small> / 10</small></span><span>seeds found</span></div>
          <div class="miss-indicator" aria-label="${attemptsLeft} misses remaining">
            ${Array.from({ length: 3 }, (_, index) => `<span class="${index < state.missStreak ? "is-used" : ""}">✦</span>`).join("")}
          </div>
          <p class="miss-caption">${state.missStreak === 0 ? "Three misses in a row ends this turn." : `${attemptsLeft} ${attemptsLeft === 1 ? "miss" : "misses"} before this turn ends.`}</p>
          <p class="side-tip"><span aria-hidden="true">✧</span> A successful find resets your miss streak.</p>
        </aside>`}
      <div class="house-stage" data-walk-stage>
        <div class="house-stage__topline">
          <span>${isHiding ? `${playerName(state.hider)} · HIDING` : `${playerName(searcher)} · SEARCHING`}</span>
          <span class="wall-instruction" id="wall-instruction">${wallHint}</span>
        </div>
        <div class="house-scene" data-scene>
          <div class="ceiling"></div>
          <div class="wall-row">
            ${WALL_NAMES.map((name, index) => wallPanel(name, index)).join("")}
          </div>
          <div class="baseboard"></div>
          <div class="floor"><span class="floor-scrape"></span><span class="floor-scrape floor-scrape--two"></span></div>
          <div class="explorer" data-explorer style="left:${state.walkX}%">
            ${characterSVG(avatarFor(isHiding ? state.hider : searcher), { name: playerName(isHiding ? state.hider : searcher), walk: true, holdingSeed: isHiding && state.holdingSeed, showName: true })}
          </div>
          <div class="dust-mote dust-mote--one"></div>
          <div class="dust-mote dust-mote--two"></div>
        </div>
        <div class="scene-caption"><span class="caption-dot"></span><span>${state.lastResult || "The house has been quiet for a long, long time."}</span></div>
      </div>
    </section>`;
}

function wallPanel(name, index) {
  const isHiding = state.phase === "hide";
  const contents = state.seeds
    .map((seed) => {
      if (seed.wall !== index || (!isHiding && !seed.found)) return "";
      const markerClass = seed.found ? "seed-marker seed-marker--found" : "seed-marker";
      return `<span class="${markerClass}" style="left:${seed.x}%;top:${seed.y}%" aria-hidden="true">${seedArt("tamarind-seed--wall")}${seed.found ? '<b class="seed-found-check">✓</b>' : ""}</span>`;
    }).join("");

  const crack = index === 0
    ? '<svg class="wall-crack wall-crack--left" viewBox="0 0 90 140" aria-hidden="true"><path d="M56 0 47 28l16 14-21 17 10 16-23 23 9 15-17 27M47 28 31 34l-8 17M52 75l20 8" /></svg>'
    : index === 1
      ? '<svg class="wall-crack wall-crack--center" viewBox="0 0 90 140" aria-hidden="true"><path d="m22 0 11 19-9 22 17 16-9 21 18 18-7 18 15 26M33 19l21-4 9 13M32 78 14 88" /></svg>'
      : '<svg class="wall-crack wall-crack--right" viewBox="0 0 90 140" aria-hidden="true"><path d="m63 0-8 22 12 16-20 21 8 18-17 15 12 20-16 28M55 22 37 29l-5 16M38 92l-19 6" /></svg>';
  return `
    <button class="wall wall--${index + 1}" type="button" data-wall="${index}" aria-label="${name}. ${isHiding ? state.holdingSeed ? "Place the seed you are holding here." : "Pick up a seed before choosing this wall." : "Search this wall."}">
      <span class="wall__wash" aria-hidden="true"></span>
      <span class="wall__plaster" aria-hidden="true"></span>
      <span class="wall__brickwork wall__brickwork--one" aria-hidden="true"></span>
      <span class="wall__brickwork wall__brickwork--two" aria-hidden="true"></span>
      <span class="wall__stain wall__stain--one" aria-hidden="true"></span>
      <span class="wall__stain wall__stain--two" aria-hidden="true"></span>
      ${crack}
      <span class="wall-label" aria-hidden="true">${name.toUpperCase()}</span>
      ${contents}
      <span class="search-ripple" aria-hidden="true"></span>
    </button>`;
}

function roundResultScreen() {
  const searcher = 1 - state.hider;
  const found = state.seeds.filter((seed) => seed.found).length;
  const next = state.round === 1;
  const headline = found === 10 ? "Every last seed!" : "The house keeps its secrets.";
  const detail = found === 10
    ? `${playerName(searcher)} found all ten seeds. Beautifully done.`
    : `${playerName(searcher)} found ${found} of the 10 seeds before the miss streak ran out.`;
  return `
    <section class="center-card result-card">
      <div class="result-seeds" aria-hidden="true">${state.seeds.map((seed) => `<span class="result-seed ${seed.found ? "is-found" : ""}">${seedArt()}</span>`).join("")}</div>
      <p class="eyebrow">Round ${state.round} complete</p>
      <h1>${headline}</h1>
      <p class="muted-copy">${detail}</p>
      <div class="round-score">
        <span>${playerName(searcher)}’s finds</span>
        <strong>+${found * 10} <small>points</small></strong>
      </div>
      <button class="primary-button" type="button" data-action="${next ? "next-round" : "show-final"}">
        ${next ? "Swap roles for round 2" : "See final scores"} <span aria-hidden="true">↗</span>
      </button>
    </section>`;
}

function finalScreen() {
  const [first, second] = state.scores;
  const winner = first === second ? null : first > second ? 0 : 1;
  return `
    <section class="center-card result-card final-card">
      <div class="trophy" aria-hidden="true">${winner === null ? "✦" : avatarFor(winner).name.charAt(0)}</div>
      <p class="eyebrow">The last seed has been found</p>
      <h1>${winner === null ? "A perfect tie." : `${playerName(winner)} wins!`}</h1>
      <p class="muted-copy">${winner === null ? "The old house couldn't pick a favorite. Rematch?" : "Quick eyes, quiet steps, and a little bit of luck."}</p>
      <div class="final-scores">
        <div><span>${avatarFor(0).name} Player 1</span><strong>${first}<small> pts</small></strong></div>
        <div><span>${avatarFor(1).name} Player 2</span><strong>${second}<small> pts</small></strong></div>
      </div>
      <button class="primary-button" type="button" data-action="restart">Play again <span aria-hidden="true">↗</span></button>
    </section>`;
}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN RENDER — full swap for phase screens, patch update for hunt scene
   ═══════════════════════════════════════════════════════════════════════════ */
function render() {
  const showScore = !["welcome", "entering", "toss", "tossing", "avatars"].includes(state.phase);

  // Apply day-night lighting via CSS custom property
  document.documentElement.style.setProperty("--phase-light", state.dayNight);

  // Screen shake class
  if (state.screenShake) {
    game.classList.add("game-shell--shake");
    setTimeout(() => game.classList.remove("game-shell--shake"), 450);
    state.screenShake = false;
  }

  let content = "";
  switch (state.phase) {
    case "welcome": content = introScreen(); break;
    case "entering": content = enteringScreen(); break;
    case "toss":
    case "tossing": content = tossScreen(); break;
    case "avatars": content = avatarScreen(); break;
    case "hide-ready": content = hideReadyScreen(); break;
    case "handoff": content = handoffScreen(); break;
    case "hide":
    case "find": content = huntPanel(); break;
    case "round-result": content = roundResultScreen(); break;
    case "final": content = finalScreen(); break;
    default: content = introScreen();
  }

  // Fade out before innerHTML swap to prevent glitching/flashing
  const contentArea = game.querySelector(".content-area");
  if (contentArea) {
    contentArea.style.opacity = "0";
    requestAnimationFrame(() => {
      game.innerHTML = `${header()}${showScore ? statusBar() : ""}<div class="content-area" style="opacity:0">${content}</div>
        <footer class="footer-note"><span>✦</span> A little game from the village summers <span>✦</span></footer>`;
      requestAnimationFrame(() => {
        const newArea = game.querySelector(".content-area");
        if (newArea) newArea.style.opacity = "1";
      });
    });
  } else {
    game.innerHTML = `${header()}${showScore ? statusBar() : ""}<div class="content-area">${content}</div>
      <footer class="footer-note"><span>✦</span> A little game from the village summers <span>✦</span></footer>`;
  }

  // After rendering hunt scene, start input listeners
  if (state.phase === "hide" || state.phase === "find") {
    initHuntInput();
  }
}

/* Patch-render only the house scene (keeps explorer animation & CSS transitions alive) */
function renderHouseScene() {
  const scene = game.querySelector("[data-scene]");
  const explorer = game.querySelector("[data-explorer]");
  if (!scene || !explorer) return;

  const isHiding = state.phase === "hide";
  const searcher = 1 - state.hider;
  const activeChar = isHiding ? state.hider : searcher;

  scene.innerHTML = `
    <div class="ceiling"></div>
    <div class="wall-row">
      ${WALL_NAMES.map((name, index) => wallPanel(name, index)).join("")}
    </div>
    <div class="baseboard"></div>
    <div class="floor"><span class="floor-scrape"></span><span class="floor-scrape floor-scrape--two"></span></div>
    <div class="explorer" data-explorer style="left:${state.walkX}%">
      ${characterSVG(avatarFor(activeChar), { name: playerName(activeChar), walk: true, holdingSeed: isHiding && state.holdingSeed })}
    </div>
    <div class="dust-mote dust-mote--one"></div>
    <div class="dust-mote dust-mote--two"></div>`;

  // Re-bind wall clicks after innerHTML swap
  scene.querySelectorAll("[data-wall]").forEach((wall) => {
    wall.addEventListener("click", (e) => onWallClick(e), { once: false });
  });
}

/* Move explorer without full re-render (used by keyboard/gamepad/mouse) */
function moveExplorerTo(x) {
  state.walkX = Math.min(94, Math.max(6, x));
  const explorer = game.querySelector("[data-explorer]");
  if (explorer) explorer.style.left = `${state.walkX}%`;
}

/* ═══════════════════════════════════════════════════════════════════════════
   GAME LOGIC
   ═══════════════════════════════════════════════════════════════════════════ */
function enterHouse() {
  audio.play("creak");
  audio.play("ambientStart");
  state.phase = "entering";
  render();
  setTimeout(() => {
    state.phase = "toss";
    audio.play("coinFlip");
    render();
  }, 1050);
}

function startToss() {
  state.phase = "toss";
  render();
}

function flipCoin() {
  state.phase = "tossing";
  render();
  setTimeout(() => {
    state.tossWinner = Math.random() < 0.5 ? 0 : 1;
    state.hider = state.tossWinner;
    state.avatarOrder = [state.tossWinner, 1 - state.tossWinner];
    state.avatarStep = 0;
    state.phase = "avatars";
    audio.play("coinLand");
    render();
  }, 1250);
}

function chooseAvatar(id) {
  const avatar = findAvatar(id);
  if (!avatar) return;
  const player = state.avatarOrder[state.avatarStep];
  state.playerAvatars[player] = avatar;
  audio.play("click");
  if (state.avatarStep === 0) {
    state.avatarStep = 1;
  } else {
    state.phase = "hide-ready";
  }
  render();
}

function startRound() {
  state.seeds = [];
  state.holdingSeed = false;
  state.missStreak = 0;
  state.lastResult = "";
  state.phase = "hide";
  audio.play("ambientStart");
  render();
}

function pickSeed() {
  if (state.phase !== "hide" || state.holdingSeed || state.seeds.length >= 10) return;
  audio.play("pluck");
  state.holdingSeed = true;
  state.lastResult = "Seed picked up. Choose a wall spot to hide it.";
  render();
}

function onWallClick(event) {
  const wall = event.target.closest("[data-wall]");
  if (!wall) return;
  const wallIndex = Number(wall.dataset.wall);
  const bounds = wall.getBoundingClientRect();
  const clientX = event.detail === 0 ? bounds.left + bounds.width / 2 : event.clientX;
  const clientY = event.detail === 0 ? bounds.top + bounds.height / 2 : event.clientY;
  const x = Math.min(96, Math.max(4, ((clientX - bounds.left) / bounds.width) * 100));
  const y = Math.min(92, Math.max(8, ((clientY - bounds.top) / bounds.height) * 100));

  // haptic feedback on supported devices
  if (navigator.vibrate) navigator.vibrate(10);

  if (state.phase === "hide") {
    if (!state.holdingSeed) {
      state.lastResult = "Pick up a seed from your pouch before choosing a wall.";
      render();
      return;
    }
    const minDistance = 36;
    const tooClose = state.seeds.some((seed) =>
      seed.wall === wallIndex &&
      Math.hypot((seed.x - x) * bounds.width / 100, (seed.y - y) * bounds.height / 100) < minDistance
    );
    if (tooClose) {
      state.lastResult = "That spot is already crowded. Find another little hiding place.";
      render();
      return;
    }
    audio.play("thud");
    state.seeds.push({ wall: wallIndex, x, y, found: false });
    state.holdingSeed = false;
    state.lastResult = state.seeds.length === 10
      ? "All ten seeds are tucked away. Call the other player!"
      : `Seed ${state.seeds.length} tucked into the ${WALL_NAMES[wallIndex].toLowerCase()}.`;
    if (state.seeds.length === 10) state.phase = "handoff";
    render();
    return;
  }

  if (state.phase !== "find") return;

  const hit = state.seeds.find((seed) =>
    !seed.found &&
    seed.wall === wallIndex &&
    Math.hypot((seed.x - x) * bounds.width / 100, (seed.y - y) * bounds.height / 100) <= 46
  );
  if (hit) {
    audio.play("chime");
    hit.found = true;
    state.scores[1 - state.hider] += 10;
    state.missStreak = 0;
    state.lastFind = { wall: wallIndex, x, y };
    const foundCount = state.seeds.filter((seed) => seed.found).length;
    state.lastResult = foundCount === 10
      ? "The last seed! All ten are found."
      : "You found one! A successful find resets your miss streak.";
    if (foundCount === 10) {
      state.screenShake = false;
      state.particles = 60;
      state.phase = "round-result";
    }
    // patch-render the scene so explorer animation isn't interrupted
    renderHouseScene();
    return;
  }

  audio.play("miss");
  state.missStreak += 1;
  state.lastFind = { wall: wallIndex, x, y, miss: true };
  state.lastResult = state.missStreak === 3
    ? "Three misses in a row. The old house wins this turn."
    : "Just dust and old paint. Take another careful look.";
  if (state.missStreak === 3) {
    state.screenShake = true;
    state.phase = "round-result";
  }
  renderHouseScene();
}

function handleAction(event) {
  const control = event.target.closest("[data-action]");
  if (!control) return;
  switch (control.dataset.action) {
    case "pick-seed":
      pickSeed();
      break;
    case "enter-house":
      enterHouse();
      break;
    case "toss":
      startToss();
      break;
    case "flip":
      flipCoin();
      break;
    case "choose-avatar":
      chooseAvatar(control.dataset.avatar);
      break;
    case "begin-hide":
      startRound();
      break;
    case "begin-find":
      state.phase = "find";
      state.lastResult = "The search is on. Keep an eye out for something small and brown.";
      audio.play("ambientStart");
      render();
      break;
    case "next-round":
      state.round = 2;
      state.hider = 1 - state.hider;
      state.phase = "hide-ready";
      state.lastResult = "";
      render();
      break;
    case "show-final":
      state.phase = "final";
      audio.play("fanfare");
      render();
      break;
    case "restart":
      audio.play("click");
      resetGame();
      break;
    case "toggle-audio":
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      saveState();
      if (!state.muted) audio.init();
      render();
      break;
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   INPUT HANDLING — mouse, keyboard, gamepad, touch magnifier
   ═══════════════════════════════════════════════════════════════════════════ */

// --- Mouse move (desktop explorer tracking) ---
function updateExplorer(event) {
  const scene = event.target.closest("[data-scene]");
  if (!scene) return;
  const bounds = scene.getBoundingClientRect();
  const x = ((event.clientX - bounds.left) / bounds.width) * 100;
  moveExplorerTo(x);
}

// --- Keyboard: arrow keys move explorer, Enter/Space search ---
function handleKeydown(event) {
  if (state.phase !== "hide" && state.phase !== "find") return;

  let moved = false;
  switch (event.key) {
    case "ArrowLeft":  moveExplorerTo(state.walkX - 3); moved = true; break;
    case "ArrowRight": moveExplorerTo(state.walkX + 3); moved = true; break;
    case "Enter":
    case " ":
      event.preventDefault();
      if (state.phase === "hide") {
        pickSeed();
      } else {
        // search at current explorer position on center wall
        const centerWall = game.querySelector('[data-wall="1"]');
        if (centerWall) {
          const bounds = centerWall.getBoundingClientRect();
          const fakeEvent = {
            clientX: bounds.left + bounds.width / 2,
            clientY: bounds.top + bounds.height / 2,
            detail: 0
          };
          onWallClick(fakeEvent);
        }
      }
      break;
  }
  if (moved) {
    // patch-render to update seed visibility relative to explorer (optional visual)
    const scene = game.querySelector("[data-scene]");
    if (scene) scene.dispatchEvent(new CustomEvent("explorermove"));
  }
}

// --- Gamepad API polling ---
let gamepadRaf = null;
function pollGamepad() {
  if (!gamepadRaf) return;
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const pad = pads[0];
  if (!pad) { gamepadRaf = requestAnimationFrame(pollGamepad); return; }

  const threshold = 0.25;
  let moved = false;
  if (pad.axes[0] < -threshold) { moveExplorerTo(state.walkX - 2); moved = true; }
  else if (pad.axes[0] > threshold) { moveExplorerTo(state.walkX + 2); moved = true; }

  // A / X / Enter button to search / pick
  if ((pad.buttons[0] && pad.buttons[0].pressed) || (pad.buttons[1] && pad.buttons[1].pressed)) {
    if (state.phase === "hide") pickSeed();
    else {
      const centerWall = game.querySelector('[data-wall="1"]');
      if (centerWall) {
        const bounds = centerWall.getBoundingClientRect();
        const fakeEvent = { clientX: bounds.left + bounds.width / 2, clientY: bounds.top + bounds.height / 2, detail: 0 };
        onWallClick(fakeEvent);
      }
    }
  }

  gamepadRaf = requestAnimationFrame(pollGamepad);
}

function startGamepadPoll() {
  if (gamepadRaf) return;
  gamepadRaf = requestAnimationFrame(pollGamepad);
}

function stopGamepadPoll() {
  if (gamepadRaf) { cancelAnimationFrame(gamepadRaf); gamepadRaf = null; }
}

// --- Touch magnifier lens (mobile) ---
let magnifier = null;
let magnifierRaf = null;

function showMagnifier(event) {
  if (!magnifier) {
    magnifier = document.createElement("div");
    magnifier.className = "magnifier-lens";
    magnifier.style.position = "fixed";
    magnifier.style.width = "140px";
    magnifier.style.height = "140px";
    magnifier.style.border = "3px solid rgba(229, 174, 97, 0.6)";
    magnifier.style.borderRadius = "50%";
    magnifier.style.pointerEvents = "none";
    magnifier.style.zIndex = "9999";
    magnifier.style.display = "none";
    document.body.appendChild(magnifier);
  }
  magnifier.style.display = "block";
  magnifier.style.left = (event.clientX - 70) + "px";
  magnifier.style.top = (event.clientY - 70) + "px";
}

function moveMagnifier(event) {
  if (!magnifier || magnifier.style.display === "none") return;
  magnifier.style.left = (event.clientX - 70) + "px";
  magnifier.style.top = (event.clientY - 70) + "px";
}

function hideMagnifier() {
  if (magnifier) magnifier.style.display = "none";
}

function initHuntInput() {
  const scene = game.querySelector("[data-scene]");
  if (!scene) return;

  // Mouse move tracking
  scene.addEventListener("pointermove", updateExplorer, { passive: true });

  // Touch magnifier: show on press, hide on release
  scene.addEventListener("touchstart", (e) => {
    showMagnifier(e.touches[0]);
  }, { passive: true });
  scene.addEventListener("touchmove", (e) => {
    moveMagnifier(e.touches[0]);
  }, { passive: true });
  scene.addEventListener("touchend", hideMagnifier, { passive: true });

  // Start gamepad polling
  startGamepadPoll();
}

/* ═══════════════════════════════════════════════════════════════════════════
   PARTICLE SYSTEM — confetti burst on win
   ═══════════════════════════════════════════════════════════════════════════ */
const confettiCanvas = document.createElement("canvas");
confettiCanvas.id = "confetti";
confettiCanvas.style.position = "fixed";
confettiCanvas.style.inset = "0";
confettiCanvas.style.pointerEvents = "none";
confettiCanvas.style.zIndex = "100";
document.body.appendChild(confettiCanvas);
const cctx = confettiCanvas.getContext("2d");
let particles = [];
let confettiAnim = null;

function resizeConfetti() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeConfetti);
resizeConfetti();

function spawnConfetti(count = 60) {
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 3;
  const colors = ["#e5ae61", "#d4dfae", "#f3ead7", "#b66545", "#91a894"];
  for (let i = 0; i < count; i++) {
    particles.push({
      x: cx, y: cy,
      vx: (Math.random() - 0.5) * 14,
      vy: (Math.random() - 0.5) * 14 - 2,
      size: Math.random() * 6 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1.0,
      decay: Math.random() * 0.015 + 0.01
    });
  }
  if (!confettiAnim) {
    confettiCanvas.classList.add("active");
    runConfetti();
  }
}

function runConfetti() {
  cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  let active = 0;
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy;
    p.vy += 0.25; // gravity
    p.life -= p.decay;
    if (p.life > 0) {
      cctx.fillStyle = p.color;
      cctx.globalAlpha = p.life;
      cctx.fillRect(p.x, p.y, p.size, p.size);
      active++;
    } else {
      particles.splice(i, 1);
    }
  }
  cctx.globalAlpha = 1;
  if (active > 0) {
    confettiAnim = requestAnimationFrame(runConfetti);
  } else {
    confettiAnim = null;
    confettiCanvas.classList.remove("active");
    particles = [];
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   INITIALIZATION
   ═══════════════════════════════════════════════════════════════════════════ */
async function init() {
  loadState();
  await audio.init();
  audio.setMuted(state.muted);
  audio.setVolume(state.volume);

  // Audio must start on first user gesture
  const startAudio = async () => {
    await audio.init();
    if (!state.muted) {
      audio.play("ambientStart");
      audio.play("musicStart");
    }
    document.removeEventListener("pointerdown", startAudio, { once: true });
    document.removeEventListener("keydown", startAudio, { once: true });
  };
  document.addEventListener("pointerdown", startAudio, { once: true });
  document.addEventListener("keydown", startAudio, { once: true });

  // Global click delegation
  game.addEventListener("click", (event) => {
    if (event.target.closest("[data-action]")) {
      handleAction(event);
      return;
    }
    onWallClick(event);
  });

  // Keyboard input
  window.addEventListener("keydown", handleKeydown);

  // Gamepad connect/disconnect
  window.addEventListener("gamepadconnected", startGamepadPoll);
  window.addEventListener("gamepaddisconnected", stopGamepadPoll);

  render();
}

init();

