const avatars = [
  { id: "boy-sun", emoji: "👦🏻", name: "Sunny" },
  { id: "boy-river", emoji: "👦🏽", name: "River" },
  { id: "boy-forest", emoji: "👦🏿", name: "Forest" },
  { id: "girl-meadow", emoji: "👧🏻", name: "Meadow" },
  { id: "girl-moon", emoji: "👧🏽", name: "Moon" },
  { id: "girl-star", emoji: "👧🏿", name: "Star" }
];

const wallNames = ["Left wall", "Center wall", "Right wall"];
const game = document.querySelector("#game");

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
  walkX: 50
};

function playerName(player) {
  return `Player ${player + 1}`;
}

function avatarFor(player) {
  return state.playerAvatars[player] || { emoji: "🧑", name: "Player" };
}

function seedArt(extraClass = "") {
  return `<span class="tamarind-seed ${extraClass}" aria-hidden="true"></span>`;
}

function header() {
  return `
    <header class="topbar">
      <a class="wordmark" href="../index.html" aria-label="Projects home">
        <span class="wordmark__icon" aria-hidden="true">✦</span>
        <span>OLD HOUSE <b>GAMES</b></span>
      </a>
      <button class="text-button" type="button" data-action="restart">Start over</button>
    </header>`;
}

function sceneDecor() {
  return `
    <div class="scene-sky" aria-hidden="true">
      <span class="moon"></span><span class="dust dust--one"></span>
      <span class="dust dust--two"></span><span class="dust dust--three"></span>
    </div>`;
}

function statusBar() {
  const searcher = state.hider === null ? null : 1 - state.hider;
  return `
    <section class="scoreboard" aria-label="Game status">
      <div class="scoreboard__player ${searcher === 0 ? "is-active" : ""}">
        <span class="scoreboard__avatar" aria-hidden="true">${avatarFor(0).emoji}</span>
        <span class="scoreboard__details"><b>PLAYER 1</b><strong>${state.scores[0]} <small>pts</small></strong></span>
      </div>
      <div class="round-chip"><span>ROUND</span><strong>${state.round} <i>/ 2</i></strong></div>
      <div class="scoreboard__player scoreboard__player--right ${searcher === 1 ? "is-active" : ""}">
        <span class="scoreboard__details"><b>PLAYER 2</b><strong>${state.scores[1]} <small>pts</small></strong></span>
        <span class="scoreboard__avatar" aria-hidden="true">${avatarFor(1).emoji}</span>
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
        ${playerSprite("🧑🏻", "A curious explorer", "character--outside")}
        <span class="facade-caption">The house is waiting</span>
        <span class="facade-action">ENTER THE HOUSE <b aria-hidden="true">↗</b></span>
      </button>
    </section>
    <p class="welcome-note">Two players · One screen · No peeking</p>`;
}

function playerSprite(emoji, name, extraClass = "", holdingSeed = false) {
  return `
    <div class="character character--walking ${extraClass} ${holdingSeed ? "character--holding" : ""}" aria-label="${name}">
      <span class="character__shadow"></span>
      <span class="character__head" aria-hidden="true">${emoji}</span>
      <span class="character__torso" aria-hidden="true"></span>
      <span class="character__arm character__arm--left" aria-hidden="true"></span>
      <span class="character__arm character__arm--right" aria-hidden="true"></span>
      ${holdingSeed ? `<span class="character__held-seed">${seedArt()}</span>` : ""}
      <span class="character__leg character__leg--left" aria-hidden="true"></span>
      <span class="character__leg character__leg--right" aria-hidden="true"></span>
      <span class="character__shoe character__shoe--left" aria-hidden="true"></span>
      <span class="character__shoe character__shoe--right" aria-hidden="true"></span>
      <span class="character__name">${name}</span>
    </div>`;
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
          ${playerSprite("🧑🏻", "Walking inside", "character--entering")}
        </div>
      </div>
      <div class="entry-copy"><p class="eyebrow">One careful step at a time</p><h1>Walking into<br /><em>the old house…</em></h1><p class="welcome-card__description">The floor creaks. Dust floats in the late-afternoon light.</p></div>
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
        ${avatars.slice(0, 3).map((avatar) => avatarCard(avatar)).join("")}
        <p class="avatar-options__label avatar-options__label--girls">GIRLS</p>
        ${avatars.slice(3).map((avatar) => avatarCard(avatar)).join("")}
      </div>
    </section>`;
}

function avatarCard(avatar) {
  return `
    <button class="avatar-choice" type="button" data-action="choose-avatar" data-avatar="${avatar.id}">
      <span class="avatar-choice__face" aria-hidden="true">${avatar.emoji}</span>
      <span>${avatar.name}</span>
    </button>`;
}

function hideReadyScreen() {
  return `
    <section class="center-card handoff-card">
      <div class="handoff-icon" aria-hidden="true">${avatarFor(state.hider).emoji}<span>✦</span></div>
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
      <div class="handoff-icon handoff-icon--search" aria-hidden="true">${avatarFor(searcher).emoji}<span>⌕</span></div>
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
            ${wallNames.map((name, index) => wallPanel(name, index)).join("")}
          </div>
          <div class="baseboard"></div>
          <div class="floor"><span class="floor-scrape"></span><span class="floor-scrape floor-scrape--two"></span></div>
          <div class="explorer" data-explorer style="left:${state.walkX}%">
            ${playerSprite(avatarFor(isHiding ? state.hider : searcher).emoji, playerName(isHiding ? state.hider : searcher), "character--explorer", isHiding && state.holdingSeed)}
          </div>
          <div class="dust-mote dust-mote--one"></div><div class="dust-mote dust-mote--two"></div>
        </div>
        <div class="scene-caption"><span class="caption-dot"></span><span>${state.lastResult || "The house has been quiet for a long, long time."}</span></div>
      </div>
    </section>`;
}

function wallPanel(name, index) {
  const isHiding = state.phase === "hide";
  const contents = state.seeds
    .map((seed, seedIndex) => {
      if (seed.wall !== index || (!isHiding && !seed.found)) return "";
      const markerClass = seed.found ? "seed-marker seed-marker--found" : "seed-marker";
      return `<span class="${markerClass}" style="left:${seed.x}%;top:${seed.y}%" aria-hidden="true">${seedArt("tamarind-seed--wall")}${seed.found ? '<b class="seed-found-check">✓</b>' : ""}</span>`;
    })
    .join("");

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
      <div class="trophy" aria-hidden="true">${winner === null ? "✦" : avatarFor(winner).emoji}</div>
      <p class="eyebrow">The last seed has been found</p>
      <h1>${winner === null ? "A perfect tie." : `${playerName(winner)} wins!`}</h1>
      <p class="muted-copy">${winner === null ? "The old house couldn't pick a favorite. Rematch?" : "Quick eyes, quiet steps, and a little bit of luck."}</p>
      <div class="final-scores">
        <div><span>${avatarFor(0).emoji} Player 1</span><strong>${first}<small> pts</small></strong></div>
        <div><span>${avatarFor(1).emoji} Player 2</span><strong>${second}<small> pts</small></strong></div>
      </div>
      <button class="primary-button" type="button" data-action="restart">Play again <span aria-hidden="true">↗</span></button>
    </section>`;
}

function render() {
  const showScore = !["welcome", "entering", "toss", "tossing", "avatars"].includes(state.phase);
  let content = "";
  switch (state.phase) {
    case "welcome":
      content = introScreen();
      break;
    case "entering":
      content = enteringScreen();
      break;
    case "toss":
    case "tossing":
      content = tossScreen();
      break;
    case "avatars":
      content = avatarScreen();
      break;
    case "hide-ready":
      content = hideReadyScreen();
      break;
    case "handoff":
      content = handoffScreen();
      break;
    case "hide":
    case "find":
      content = huntPanel();
      break;
    case "round-result":
      content = roundResultScreen();
      break;
    case "final":
      content = finalScreen();
      break;
    default:
      content = introScreen();
  }

  game.innerHTML = `${header()}${showScore ? statusBar() : ""}<div class="content-area">${content}</div>
    <footer class="footer-note"><span>✦</span> A little game from the village summers <span>✦</span></footer>`;
}

function startToss() {
  state.phase = "toss";
  render();
}

function enterHouse() {
  state.phase = "entering";
  render();
  window.setTimeout(() => {
    state.phase = "toss";
    render();
  }, 1050);
}

function flipCoin() {
  state.phase = "tossing";
  render();
  window.setTimeout(() => {
    state.tossWinner = Math.random() < 0.5 ? 0 : 1;
    state.hider = state.tossWinner;
    state.avatarOrder = [state.tossWinner, 1 - state.tossWinner];
    state.avatarStep = 0;
    state.phase = "avatars";
    render();
  }, 1250);
}

function chooseAvatar(id) {
  const avatar = avatars.find((item) => item.id === id);
  if (!avatar) return;
  const player = state.avatarOrder[state.avatarStep];
  state.playerAvatars[player] = avatar;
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
  render();
}

function updateExplorer(event) {
  const scene = event.target.closest("[data-scene]");
  if (!scene) return;
  const bounds = scene.getBoundingClientRect();
  state.walkX = Math.min(94, Math.max(6, ((event.clientX - bounds.left) / bounds.width) * 100));
  const explorer = scene.querySelector("[data-explorer]");
  if (explorer) explorer.style.left = `${state.walkX}%`;
}

function pickSeed() {
  if (state.phase !== "hide" || state.holdingSeed || state.seeds.length >= 10) return;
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

    state.seeds.push({ wall: wallIndex, x, y, found: false });
    state.holdingSeed = false;
    state.lastResult = state.seeds.length === 10
      ? "All ten seeds are tucked away. Call the other player!"
      : `Seed ${state.seeds.length} tucked into the ${wallNames[wallIndex].toLowerCase()}.`;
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
    hit.found = true;
    state.scores[1 - state.hider] += 10;
    state.missStreak = 0;
    state.lastFind = { wall: wallIndex, x, y };
    const foundCount = state.seeds.filter((seed) => seed.found).length;
    state.lastResult = foundCount === 10
      ? "The last seed! All ten are found."
      : "You found one! A successful find resets your miss streak.";
    if (foundCount === 10) state.phase = "round-result";
    render();
    return;
  }

  state.missStreak += 1;
  state.lastFind = { wall: wallIndex, x, y, miss: true };
  state.lastResult = state.missStreak === 3
    ? "Three misses in a row. The old house wins this turn."
    : "Just dust and old paint. Take another careful look.";
  if (state.missStreak === 3) state.phase = "round-result";
  render();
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
      render();
      break;
    case "restart":
      window.location.reload();
      break;
  }
}

game.addEventListener("click", (event) => {
  if (event.target.closest("[data-action]")) {
    handleAction(event);
    return;
  }
  onWallClick(event);
});
game.addEventListener("pointermove", updateExplorer);

render();
