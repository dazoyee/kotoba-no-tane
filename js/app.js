import { CATEGORIES, ALL_WORDS } from './words.js';

const VERSION = '1.4.0';
const STORE_KEY = 'kotoba-no-tane:v1';
const ROUND = 5; // おはなが 1つ さくまでの もんだい数
const REST = 30; // いちど でた ことばを 休ませる もんだい数（なかまの 半分まで）
const RETRY_REST = 3; // まちがえた ことばを もういちど 出すまでの もんだい数
const HOLD_MS = 1200; // せってい を ひらく ながおし時間

const CAT_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
const WORD_BY_ID = Object.fromEntries(ALL_WORDS.map((w) => [w.id, w]));

const RATES = { slow: 0.7, normal: 0.85, fast: 1.0 };
const PRAISES = ['せいかい！', 'すごい！', 'やったね！', 'じょうず！', 'ぴんぽーん！'];
const FLOWERS = ['ui/flower-tulip', 'ui/flower-sakura', 'ui/flower-himawari', 'ui/flower-daisy', 'ui/flower-hibiscus'];

// 絵（img/ にある SVG のイラスト）。絵文字は使わない
const art = (path) => `<img class="art" src="img/${path}.svg" alt="" draggable="false">`;

// カードの絵の うごき（なかまごと）
const MOTION = {
  animals: 'hop',
  creatures: 'swim',
  food: 'munch',
  produce: 'roll',
  vehicles: 'drive',
  body: 'pulse',
  things: 'swing',
  nature: 'float',
  colors: 'pulse',
};

// ことばごとの うごき（なかまの うごきより こちらを つかう）
const WORD_MOTION = {
  lion: 'ring', saru: 'swing', kuma: 'roll', panda: 'roll',
  tori: 'fly', chou: 'fly', kaeru: 'bounce', hiyoko: 'hop', niwatori: 'hop', penguin: 'roll',
  kame: 'crawl', tentou: 'crawl', katatsumuri: 'crawl', tako: 'swing',
  tamago: 'roll', ice: 'pulse',
  hikouki: 'fly', fune: 'rock',
  me: 'blink', te: 'wave', ashi: 'hop', kuchi: 'munch', kao: 'roll',
  kutsu: 'hop', boushi: 'float', tokei: 'ring', denwa: 'ring', kasa: 'spin', ball: 'bounce', fusen: 'float', ofuro: 'rock', hon: 'pulse',
  ohisama: 'spin', tsuki: 'rock', hoshi: 'twinkle', kumo: 'swim', ame: 'rain', yukidaruma: 'hop', niji: 'pulse',
  ohana: 'wave', ki: 'wave', happa: 'flutter', yama: 'pulse', umi: 'rock',
};

const motionOf = (cat, word) => WORD_MOTION[word.id] || MOTION[cat.id] || 'pulse';

// ロゴ（はっぱが ゆれる）
const LOGO = `<svg class="brand-logo" viewBox="0 0 512 512" width="44" height="44" aria-hidden="true">
  <rect width="512" height="512" fill="#FFD97A"/>
  <path d="M256 84c-106 0-186 66-186 154 0 52 28 96 72 124l-13 54c-2 10 8 17 16 12l66-39c14 2 29 4 45 4 106 0 186-67 186-155S362 84 256 84z" fill="#FFFDF6"/>
  <g class="sprout">
    <path d="M256 322V214" fill="none" stroke="#43A047" stroke-width="18" stroke-linecap="round"/>
    <path class="leaf-l" d="M256 246c-44 2-82-28-88-76 48-4 86 28 88 76z" fill="#66BB6A"/>
    <path class="leaf-r" d="M256 230c46 0 86-34 88-86-50 0-88 38-88 86z" fill="#8BCF7A"/>
  </g>
  <ellipse cx="256" cy="326" rx="50" ry="32" fill="#A47148"/>
  <ellipse cx="240" cy="317" rx="14" ry="7" fill="#C08F62"/>
</svg>`;

const app = document.getElementById('app');
const fx = document.getElementById('fx');
const toastEl = document.getElementById('toast');

/* ---------- ほぞん（localStorage） ---------- */

const DEFAULTS = {
  settings: { voiceURI: '', rate: 'normal', choices: 2, hint: true, sfx: true },
  flowers: 0,
  sprouts: 0, // つぎの おはなまでに こたえた もんだい数（0〜ROUND-1）
  words: {}, // ことばごとの きろく { id: { s: きいた回数, c: クイズで1回で当てた回数, m: まちがえたまま } }
};

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    return {
      settings: { ...DEFAULTS.settings, ...(raw.settings || {}) },
      flowers: Number.isFinite(raw.flowers) ? raw.flowers : 0,
      sprouts: Number.isInteger(raw.sprouts) && raw.sprouts > 0 && raw.sprouts < ROUND ? raw.sprouts : 0,
      words: raw.words && typeof raw.words === 'object' ? raw.words : {},
    };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    /* プライベートブラウズなどで保存できなくても動作は続ける */
  }
}

const state = loadState();
const settings = state.settings;

const recordOf = (id) => state.words[id] || (state.words[id] = { s: 0, c: 0 });

function record(id, key) {
  const rec = recordOf(id);
  rec[key] = (rec[key] || 0) + 1;
  saveState();
}

// まちがえた しるし。つぎに 1回で当てるまで のこす
function markMissed(id, missed) {
  const rec = recordOf(id);
  if (missed) rec.m = 1;
  else delete rec.m;
  saveState();
}

const isKnown = (word) => (state.words[word.id]?.c || 0) > 0;
const isMissed = (word) => Boolean(state.words[word.id]?.m);
const isHeard = (word) => isKnown(word) || (state.words[word.id]?.s || 0) > 0;

// なかまの そだちぐあい（クイズで当てた ことばの わりあい）
function growth(cat) {
  const known = cat.words.filter(isKnown).length;
  if (!known) return '';
  if (known >= cat.words.length) return 'ui/flower-sakura';
  return known * 2 >= cat.words.length ? 'ui/leaves' : 'ui/sprout';
}

/* ---------- おんせい（Web Speech API） ---------- */

const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
let jaVoices = [];
let speakToken = 0;
let liveUtterances = []; // iOS で GC されて onend が来なくなるのを防ぐ

function voiceScore(v) {
  const n = v.name || '';
  let s = 0;
  if (/premium|プレミアム/i.test(n)) s += 30;
  if (/enhanced|拡張/i.test(n)) s += 20;
  if (/kyoko|o-?ren/i.test(n)) s += 10;
  if (/google|nanami/i.test(n)) s += 8;
  if (/hattori|otoya/i.test(n)) s += 6;
  if (v.localService) s += 2;
  return s;
}

function refreshVoices() {
  if (!synth) return;
  const all = synth.getVoices() || [];
  jaVoices = all
    .filter((v) => /^ja\b/i.test((v.lang || '').replace('_', '-')))
    .sort((a, b) => voiceScore(b) - voiceScore(a));
}

function pickVoice() {
  if (!jaVoices.length) refreshVoices();
  return jaVoices.find((v) => v.voiceURI === settings.voiceURI) || jaVoices[0] || null;
}

if (synth) {
  refreshVoices();
  if (typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', () => {
      refreshVoices();
      if (view === 'settings') renderSettings();
    });
  }
}

/**
 * テキスト（または配列）を じゅんばんに よみあげる。
 * onDone は よみおわり（またはタイムアウト）で 1回だけ よばれる。
 * onStart は こえが ではじめる ころに 1回だけ よばれる（絵や文字を うごかす合図）。
 */
function setSpeaking(on) {
  document.body.classList.toggle('speaking', on);
}

function speak(parts, onDone, onStart) {
  const token = ++speakToken;
  const texts = (Array.isArray(parts) ? parts : [parts]).filter(Boolean);
  const rate = RATES[settings.rate] || RATES.normal;

  let finished = false;
  let started = false;
  let fallback = 0;
  let startTimer = 0;
  const start = () => {
    if (started || finished || token !== speakToken) return;
    started = true;
    clearTimeout(startTimer);
    if (onStart) onStart();
  };
  const done = () => {
    if (finished) return;
    finished = true;
    clearTimeout(fallback);
    clearTimeout(startTimer);
    if (token !== speakToken) return;
    setSpeaking(false);
    if (onDone) onDone();
  };

  // onend が来ない端末のための保険
  const estimate = texts.reduce((ms, t) => ms + 700 + t.length * 230, 0) / rate;
  fallback = setTimeout(done, synth && texts.length ? estimate + 1500 : 500);

  if (!synth || !texts.length) {
    start();
    return;
  }

  const run = () => {
    if (token !== speakToken) return;
    setSpeaking(true);
    startTimer = setTimeout(start, 350); // onstart が来ない端末のための保険
    const voice = pickVoice();
    liveUtterances = texts.map((text, i) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP';
      if (voice) u.voice = voice;
      u.rate = rate;
      u.pitch = 1.05;
      if (i === 0) u.onstart = start;
      if (i === texts.length - 1) {
        u.onend = done;
        u.onerror = done;
      }
      return u;
    });
    try {
      synth.resume();
      liveUtterances.forEach((u) => synth.speak(u));
    } catch {
      done();
    }
  };

  if (synth.speaking || synth.pending) {
    // 直前の読み上げを止めてすぐ speak すると無視される端末があるので少し待つ
    synth.cancel();
    setTimeout(run, 80);
  } else {
    run();
  }
}

function stopSpeech() {
  speakToken++;
  setSpeaking(false);
  if (synth) synth.cancel();
}

function wordParts(word) {
  return settings.hint ? [word.say, word.hint] : [word.say];
}

/* ---------- こうかおん（Web Audio） ---------- */

let audioCtx = null;

function chime(kind) {
  if (!settings.sfx) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = audioCtx || new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const notes =
      kind === 'fanfare'
        ? [[523.25, 0], [659.25, 0.13], [783.99, 0.26], [1046.5, 0.39]]
        : [[880, 0], [1318.5, 0.13]];
    const now = audioCtx.currentTime;
    for (const [freq, at] of notes) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + at);
      gain.gain.exponentialRampToValueAtTime(0.22, now + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.5);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now + at);
      osc.stop(now + at + 0.55);
    }
  } catch {
    /* 効果音は鳴らなくてもよい */
  }
}

/* ---------- こまかい どうぐ ---------- */

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

let timers = [];
function later(fn, ms) {
  const id = setTimeout(fn, ms);
  timers.push(id);
  return id;
}
function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

let toastTimer = 0;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

function replayAnimation(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth; // アニメーションを最初からやり直す
  el.classList.add(cls);
}

function burst(fromEl, symbols = ['ui/star', 'ui/sparkle']) {
  const rect = fromEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  for (let i = 0; i < 12; i++) {
    const s = document.createElement('span');
    s.className = 'spark';
    s.innerHTML = art(symbols[i % symbols.length]);
    const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
    const dist = 90 + Math.random() * 90;
    s.style.left = `${cx}px`;
    s.style.top = `${cy}px`;
    s.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    s.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
    fx.appendChild(s);
    setTimeout(() => s.remove(), 1000);
  }
}

const CONFETTI_COLORS = ['#EF5350', '#FFB300', '#66BB6A', '#42A5F5', '#AB47BC', '#FF8A65'];

function confetti() {
  for (let i = 0; i < 36; i++) {
    const s = document.createElement('span');
    s.className = 'confetti';
    s.style.left = `${Math.random() * 100}%`;
    s.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    s.style.setProperty('--dx', `${(Math.random() - 0.5) * 120}px`);
    s.style.setProperty('--spin', `${(Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 540)}deg`);
    s.style.animationDuration = `${1.5 + Math.random() * 0.9}s`;
    s.style.animationDelay = `${Math.random() * 0.35}s`;
    if (i % 3 === 0) s.style.borderRadius = '50%';
    fx.appendChild(s);
    setTimeout(() => s.remove(), 3000);
  }
}

// はなまる（うずまき + はなびら）を 1本の線で かく
const HANAMARU = (() => {
  const pt = (r, deg) => {
    const a = (deg * Math.PI) / 180;
    return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
  };
  const turns = 810;
  let d = `M${pt(2, -90)}`;
  for (let a = 15; a <= turns; a += 15) d += `L${pt(2 + (24 * a) / turns, a - 90)}`;
  const petals = 8;
  d += `L${pt(33, 0)}`;
  for (let i = 1; i <= petals; i++) d += `A12.8 12.8 0 0 1 ${pt(33, (360 / petals) * i)}`;
  return `<svg class="hanamaru" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="${d}"/></svg>`;
})();

// ことばを 1拍ずつに わける（「きゅ」「しゃ」などは ひとまとめ）
function moras(kana) {
  const out = [];
  for (const ch of kana) {
    if (out.length && /[ゃゅょぁぃぅぇぉャュョァィゥェォ]/.test(ch)) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
}

// 読み上げに あわせて 1拍ずつ はねる ことば
function singWord(tag, cls, kana) {
  const beat = Math.round(165 / (RATES[settings.rate] || RATES.normal));
  return `<${tag} class="${cls} moras" style="--n:${Math.max(kana.length, 4)};--beat:${beat}ms">${moras(kana)
    .map((m, k) => `<i style="--k:${k}">${m}</i>`)
    .join('')}</${tag}>`;
}

function gardenPatch(max) {
  const shown = Math.min(state.flowers, max);
  const flowers = Array.from({ length: shown }, (_, n) => FLOWERS[(state.flowers - shown + n) % FLOWERS.length]);
  return `
    <div class="patch${shown ? '' : ' empty'}" aria-label="あつめた おはな ${state.flowers}こ">
      <div class="patch-flowers">
        ${
          shown
            ? flowers.map((f, n) => `<span style="--i:${n}"${n === shown - 1 ? ' class="newest"' : ''}>${art(f)}</span>`).join('')
            : `<span class="sprout">${art('ui/sprout')}</span><em>クイズで おはなが さくよ</em>`
        }
      </div>
    </div>`;
}

const ICON = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  speaker:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 010 7M18 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10 4.8 7 4.3 3.5 4.5V18c3.5-.2 6.5.3 8.5 2 2-1.7 5-2.2 8.5-2V4.5C17 4.3 14 4.8 12 6.5zM12 6.5V20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.500L12 4l8.5 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10.500V20h4.500v-5.500h3V20H18v-9.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="12" cy="12" r="6.2" stroke-width="2.4"/><circle cx="12" cy="12" r="2.2" stroke-width="2"/><path stroke-width="3.2" d="M12 2.6v2.2M12 19.200v2.200M2.600 12h2.200M19.200 12h2.200M5.350 5.350l1.560 1.560M17.090 17.090l1.560 1.560M5.350 18.650l1.560-1.560M17.090 6.910l1.560-1.560"/></g></svg>',
};

function pic(item) {
  return item.color
    ? `<span class="pic pic-color" style="--c:${item.color}"></span>`
    : `<span class="pic">${art(`words/${item.id}`)}</span>`;
}

function label(text) {
  return `<span class="label" style="--n:${Math.max(text.length, 4)}">${text}</span>`;
}

/* ---------- がめん ---------- */

let view = '';
let current = {}; // いまの がめんの じょうたい

function setView(name, html) {
  clearTimers();
  toastEl.classList.remove('show');
  fx.querySelectorAll('.spark, .confetti').forEach((el) => el.remove());
  view = name;
  document.body.dataset.view = name;
  app.innerHTML = html;
  const scroller = app.querySelector('.scroll');
  if (scroller) scroller.scrollTop = 0;
}

function flowerCount() {
  return `<span class="flower-count" aria-label="あつめた おはな ${state.flowers}こ">${art('ui/flower-sakura')}<b>${state.flowers}</b></span>`;
}

// つぎの おはなまでの すすみぐあい。now は いま こたえている もんだい
function sproutDots(now = -1) {
  return `<span class="dots" role="img" aria-label="おはなまで ${ROUND}もん中 ${state.sprouts}もん できた">${Array.from(
    { length: ROUND },
    (_, n) => (n < state.sprouts ? `<i class="done">${art('ui/sprout')}</i>` : `<i${n === now ? ' class="now"' : ''}></i>`)
  ).join('')}</span>`;
}

// なかまの タイル。act は おしたときの うごき（quiz か cat）
function catGrid(act) {
  return `
    <div class="grid cat-grid">
      ${CATEGORIES.map((cat, n) => {
        const stage = growth(cat);
        return `
        <button class="tile" data-act="${act}" data-id="${cat.id}" style="--bg:${cat.color};--i:${n}">
          <span class="pic bob">${art(cat.icon)}</span>
          ${label(cat.name)}
          ${stage ? `<span class="badge">${art(stage)}</span>` : ''}
        </button>`;
      }).join('')}
    </div>`;
}

/* ホーム（クイズの いりぐち） */
function renderHome() {
  setView(
    'home',
    `
    <header class="bar">
      <div class="brand">
        ${LOGO}
        <h1>ことばのたね</h1>
      </div>
      <div class="bar-right">
        ${flowerCount()}
        <button class="round-btn hold" data-hold="settings" aria-label="せってい（おとなのひとが ながおし）">${ICON.gear}</button>
      </div>
    </header>
    <main class="scroll">
      <button class="hero" data-act="quiz" data-id="all">
        <span class="hero-pics">${shuffle(ALL_WORDS)
          .slice(0, 3)
          .map((word, n) => `<span class="hero-pic" style="--i:${n}">${pic(word)}</span>`)
          .join('')}</span>
        <span class="hero-title">どれかな？ クイズ</span>
        ${sproutDots()}
        <span class="hero-go">${ICON.play}<span>${state.sprouts ? 'つづきから あそぶ' : 'あそぶ'}</span></span>
      </button>
      <div class="section-head">
        <h2>なかまを えらんで クイズ</h2>
        <button class="pill-btn" data-act="zukan">${ICON.book}<span>ずかん</span></button>
      </div>
      ${catGrid('quiz')}
      ${gardenPatch(8)}
    </main>`
  );
  applyUpdate();
}

/* ずかん（なかまを えらぶ） */
function renderZukan() {
  setView(
    'zukan',
    `
    <header class="bar">
      <button class="round-btn" data-act="home" aria-label="もどる">${ICON.back}</button>
      <h1>ずかん</h1>
      <span class="bar-spacer"></span>
    </header>
    <main class="scroll">${catGrid('cat')}</main>`
  );
}

/* カテゴリ（ずかん） */
function renderCategory(catId) {
  const cat = CAT_BY_ID[catId];
  current = { cat };
  setView(
    'category',
    `
    <header class="bar">
      <button class="round-btn" data-act="zukan" data-quiet="1" aria-label="もどる">${ICON.back}</button>
      <h1><span class="bar-pic">${art(cat.icon)}</span>${cat.name}</h1>
      <span class="bar-spacer"></span>
    </header>
    <main class="scroll">
      <div class="grid word-grid">
        ${cat.words
          .map(
            (word, i) => `
          <button class="tile" data-act="card" data-index="${i}" style="--bg:${cat.color};--i:${i}">
            ${pic(word)}
            ${label(word.kana)}
            ${isKnown(word) ? `<span class="badge">${art('ui/star')}</span>` : ''}
          </button>`
          )
          .join('')}
      </div>
    </main>
    <footer class="foot">
      <button class="wide-btn" data-act="quiz" data-id="${cat.id}" data-back="cat">
        <span class="wide-pic">${art('ui/target')}</span><span>どれかな？ クイズ</span>
      </button>
    </footer>`
  );
  peekLoop();
}

// ずかんの絵が ときどき ぴょこんと はねる
function peekLoop() {
  later(() => {
    const pics = [...app.querySelectorAll('.word-grid .tile > .pic')];
    if (!pics.length) return;
    replayAnimation(pickOne(pics), 'peek');
    peekLoop();
  }, 1300 + Math.random() * 900);
}

/* ことばカード */
function renderCard(catId, index, direction = '') {
  const cat = CAT_BY_ID[catId];
  const total = cat.words.length;
  const i = (index + total) % total;
  const word = cat.words[i];
  current = { cat, index: i, word };
  setView(
    'card',
    `
    <header class="bar">
      <button class="round-btn" data-act="cat" data-id="${cat.id}" data-quiet="1" aria-label="もどる">${ICON.back}</button>
      <h1><span class="bar-pic">${art(cat.icon)}</span>${cat.name}</h1>
      <span class="counter">${i + 1}<small> / ${total}</small></span>
    </header>
    <main class="card-stage">
      <button class="big-card ${direction}" data-act="say" style="--bg:${cat.color}" aria-label="${word.kana}">
        <span class="pic-wrap"><span class="pic-float m-${motionOf(cat, word)}">${pic(word)}</span></span>
        ${singWord('span', 'word', word.kana)}
        ${word.eg?.length ? `<span class="eg">${word.eg.map((e, k) => `<i style="--k:${k}">${art(e)}</i>`).join('')}</span>` : ''}
        <span class="hint">${word.hint}</span>
      </button>
    </main>
    <footer class="foot card-nav">
      <button class="round-btn big" data-act="prev" aria-label="まえ">${ICON.back}</button>
      <button class="round-btn big primary" data-act="say" aria-label="もういちど きく">${ICON.speaker}</button>
      <button class="round-btn big" data-act="next" aria-label="つぎ">${ICON.next}</button>
    </footer>`
  );
  record(word.id, 's');
  sayCard();
}

// カードを よみあげて、絵と 文字を うごかす
function sayCard() {
  speak(wordParts(current.word), null, () => {
    replayAnimation(app.querySelector('.big-card .pic'), 'do');
    replayAnimation(app.querySelector('.big-card .word'), 'sing');
  });
}

/* クイズ（やめるまで つづく。ROUNDもん ごとに おはなが さく） */
let recent = []; // さいきん でた ことばの ID（あたらしい じゅん）

// back は やめたときに もどる がめん（'cat' なら ずかんの そのなかま）
function startQuiz(catId, back) {
  const cat = CAT_BY_ID[catId] || null;
  current = { cat, pool: cat ? cat.words : ALL_WORDS, back: cat && back === 'cat' ? 'cat' : 'home' };
  renderQuestion();
}

// つぎに きく ことばを えらぶ。まちがえた ことばは すこしあとに、まだ 当てていない ことばは おおめに 出す
function nextTarget(pool) {
  const rested = (gap) => pool.filter((w) => !recent.slice(0, gap).includes(w.id));
  const missed = rested(RETRY_REST).filter(isMissed);
  if (missed.length && Math.random() < 0.5) return pickOne(missed);
  const ready = rested(Math.min(REST, Math.floor(pool.length / 2)));
  const unknown = ready.filter((w) => !isKnown(w));
  return pickOne(unknown.length && Math.random() < 0.6 ? unknown : ready);
}

// やめる ボタンの いきさき
const quitAttrs = (q) => (q.back === 'cat' ? `data-act="cat" data-id="${q.cat.id}" data-quiet="1"` : 'data-act="home"');

function renderQuestion() {
  const q = current;
  const target = nextTarget(q.pool);
  recent = [target.id, ...recent].slice(0, REST);
  const others = shuffle(q.pool.filter((w) => w.id !== target.id)).slice(0, settings.choices - 1);
  const options = shuffle([target, ...others]);
  Object.assign(q, { target, locked: false, missed: false, bloomed: false });
  const bg = q.cat ? q.cat.color : '#F1ECE2';
  setView(
    'quiz',
    `
    <header class="bar">
      <button class="round-btn" ${quitAttrs(q)} aria-label="やめる">${ICON.back}</button>
      ${sproutDots(state.sprouts)}
      ${flowerCount()}
    </header>
    <main class="quiz-stage">
      <button class="question" data-act="ask" aria-label="もんだいを もういちど きく">
        <span class="q-speaker">${ICON.speaker}</span>
        <span class="q-text">${singWord('b', 'q-word', target.kana)}<span>は どれかな？</span></span>
      </button>
      <div class="choices n${options.length}">
        ${options
          .map(
            (word, n) => `
          <button class="tile choice" data-act="pick" data-id="${word.id}" style="--bg:${bg};--i:${n}" aria-label="${word.kana}">
            ${pic(word)}
            <span class="name">${word.kana}</span>
          </button>`
          )
          .join('')}
      </div>
    </main>`
  );
  askQuestion();
}

function askQuestion() {
  const { target, locked } = current;
  if (locked) return; // ほめている とちゅうで とめると、つぎへ すすめなくなる
  replayAnimation(app.querySelector('.question'), 'bump');
  speak(`${target.say}、どれかな？`, null, () => replayAnimation(app.querySelector('.q-word'), 'sing'));
}

function pickChoice(btn) {
  const q = current;
  if (q.locked || btn.disabled) return;
  const { target } = q;
  const picked = WORD_BY_ID[btn.dataset.id];

  if (picked.id === target.id) {
    q.locked = true;
    btn.classList.add('correct');
    app.querySelectorAll('.choice').forEach((el) => {
      if (el !== btn) el.classList.add('faded');
    });
    btn.insertAdjacentHTML('beforeend', HANAMARU);
    const dot = app.querySelector('.dots i.now');
    if (dot) {
      dot.className = 'done fresh';
      dot.innerHTML = art('ui/sprout');
    }
    record(target.id, q.missed ? 's' : 'c');
    if (!q.missed) markMissed(target.id, false);
    growSprout();
    chime('ok');
    burst(btn);
    speak([pickOne(PRAISES), target.say], () => later(nextQuestion, 500));
  } else {
    // まちがえても せめない。なまえを おしえて もういちど きく
    q.missed = true;
    markMissed(target.id, true);
    btn.classList.add('wrong');
    btn.disabled = true;
    speak([`これは、${picked.say}`, `${target.say}、どれかな？`]);
  }
}

// めを 1つ のばす。ROUNDもん たまったら おはなに なる
function growSprout() {
  state.sprouts++;
  if (state.sprouts >= ROUND) {
    state.sprouts = 0;
    state.flowers++;
    current.bloomed = true;
  }
  saveState();
}

function nextQuestion() {
  if (view === 'quiz' && current.bloomed) renderResult();
  else if (view === 'quiz' || view === 'result') renderQuestion();
}

/* おはなが さいた（すこし まつと、つぎの もんだいへ すすむ） */
function renderResult() {
  const flower = FLOWERS[(state.flowers - 1) % FLOWERS.length];
  setView(
    'result',
    `
    <main class="result">
      <div class="result-hero"><span class="rays"></span><div class="result-flower">${art(flower)}</div></div>
      <h1>よくできました！</h1>
      <p class="result-sub">おはなが さいたよ</p>
      ${gardenPatch(14)}
    </main>
    <footer class="foot result-foot">
      <button class="wide-btn" data-act="next-question">
        <span class="wide-pic line">${ICON.play}</span><span>つぎの もんだい</span>
      </button>
      <button class="wide-btn ghost" ${quitAttrs(current)}>
        <span class="wide-pic line">${ICON.home}</span><span>おしまい</span>
      </button>
    </footer>`
  );
  chime('fanfare');
  confetti();
  speak(['よくできました！', 'お花が、咲いたよ'], () => later(nextQuestion, 2000));
  later(() => {
    const el = app.querySelector('.result-flower');
    if (el) burst(el, ['ui/flower-sakura', 'ui/sparkle', 'ui/flower-daisy', 'ui/star']);
  }, 250);
}

// アプリに もどってきたら、とまっていた クイズを つづける
function resumeQuiz() {
  if (view === 'result' || (view === 'quiz' && current.locked)) nextQuestion();
  else if (view === 'quiz') askQuestion();
}

/* せってい（おとな向け） */
function seg(name, value, options) {
  return `<div class="seg" role="group">${options
    .map(
      ([v, text]) =>
        `<button data-act="set" data-name="${name}" data-value="${v}" class="${String(value) === String(v) ? 'on' : ''}">${text}</button>`
    )
    .join('')}</div>`;
}

function renderSettings() {
  const keepScroll = view === 'settings' ? app.querySelector('.scroll')?.scrollTop || 0 : 0;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const voice = pickVoice();
  const heardAll = ALL_WORDS.filter(isHeard).length;
  const knownAll = ALL_WORDS.filter(isKnown).length;
  const voiceBlock = !synth
    ? '<p class="note warn">このブラウザは音声の読み上げに対応していません。</p>'
    : !jaVoices.length
      ? '<p class="note warn">日本語の声が見つかりません。端末の「設定」で日本語の読み上げ音声を追加してください。</p>'
      : `<select class="select" data-name="voiceURI" aria-label="声">
          <option value="">おまかせ（${voice ? voice.name : '標準'}）</option>
          ${jaVoices
            .map((v) => `<option value="${v.voiceURI}" ${v.voiceURI === settings.voiceURI ? 'selected' : ''}>${v.name}</option>`)
            .join('')}
        </select>`;

  setView(
    'settings',
    `
    <header class="bar">
      <button class="round-btn" data-act="home" aria-label="もどる">${ICON.back}</button>
      <h1>設定（保護者の方へ）</h1>
      <span class="bar-spacer"></span>
    </header>
    <main class="scroll settings">
      <section>
        <h2>声</h2>
        ${voiceBlock}
        <button class="small-btn" data-act="test-voice">${ICON.speaker}ためしに聞く</button>
      </section>
      <section>
        <h2>話す速さ</h2>
        ${seg('rate', settings.rate, [['slow', 'ゆっくり'], ['normal', 'ふつう'], ['fast', 'はやめ']])}
      </section>
      <section>
        <h2>クイズの選択肢の数</h2>
        ${seg('choices', settings.choices, [[2, '2つ'], [3, '3つ'], [4, '4つ']])}
        <p class="note">はじめは2つがおすすめです。慣れてきたら増やしてみてください。</p>
      </section>
      <section>
        <h2>ひとこと（例：「わんわん！」）も読む</h2>
        ${seg('hint', settings.hint, [[true, 'オン'], [false, 'オフ']])}
      </section>
      <section>
        <h2>効果音</h2>
        ${seg('sfx', settings.sfx, [[true, 'オン'], [false, 'オフ']])}
      </section>
      <section class="records">
        <h2>ことばのきろく</h2>
        <div class="stats">
          <div class="stat"><b>${heardAll}</b><small> / ${ALL_WORDS.length}語</small><span><i class="sw heard"></i>カードで聞いた</span></div>
          <div class="stat"><b>${knownAll}</b><small> / ${ALL_WORDS.length}語</small><span><i class="sw known"></i>クイズで当てた</span></div>
        </div>
        <div class="rec-list">
          ${CATEGORIES.map((cat) => {
            const total = cat.words.length;
            const heard = cat.words.filter(isHeard).length;
            const known = cat.words.filter(isKnown).length;
            return `
            <div class="rec-row" aria-label="${cat.name}：聞いた ${heard}語、当てた ${known}語（全${total}語）">
              <span class="rec-name"><span class="rec-pic">${art(cat.icon)}</span>${cat.name}</span>
              <span class="meter"><i class="heard" style="width:${(heard / total) * 100}%"></i><i class="known" style="width:${(known / total) * 100}%"></i></span>
              <span class="rec-num"><i class="sw heard"></i>${heard}<i class="sw known"></i>${known}<small>/${total}</small></span>
            </div>`;
          }).join('')}
        </div>
        <p class="note">「当てた」は、クイズで1回目に正しく選べたことばの数です。ホームの絵には ${art('ui/sprout')}→${art('ui/leaves')}→${art('ui/flower-sakura')}、ずかんの絵には ${art('ui/star')} がつきます。</p>
        <button class="small-btn danger" data-act="reset-words">きろくをリセットする</button>
      </section>
      <section>
        <h2>あつめたお花：${state.flowers}こ</h2>
        <button class="small-btn danger" data-act="reset-flowers">お花をリセットする</button>
      </section>
      <section class="help">
        <h2>使い方のヒント</h2>
        <ul>
          ${standalone ? '' : '<li><b>ホーム画面に追加：</b>Safariの共有ボタン（四角から上向きの矢印）→「ホーム画面に追加」で、アプリのように起動できます。一度開けばオフラインでも使えます。</li>'}
          <li><b>音が出ないとき：</b>本体の音量と消音モードを確認し、絵をもう一度タップしてください。</li>
          <li><b>声をきれいにする：</b>iPhoneの「設定」→「アクセシビリティ」→「読み上げコンテンツ」→「声」→「日本語」で高品質な声をダウンロードすると、上の「声」で選べるようになります。</li>
          <li><b>いっしょに遊ぶ：</b>読み上げのあとに、おうちの方もことばをくり返してあげると効果的です。</li>
        </ul>
        <p class="version">ことばのたね v${VERSION}</p>
      </section>
    </main>`
  );
  app.querySelector('.scroll').scrollTop = keepScroll;
}

function applySetting(name, raw) {
  const value = raw === 'true' ? true : raw === 'false' ? false : /^\d+$/.test(raw) ? Number(raw) : raw;
  settings[name] = value;
  saveState();
  renderSettings();
}

/* ---------- そうさ ---------- */

app.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-act]');
  if (!btn || !app.contains(btn)) return;
  const { act, id } = btn.dataset;

  switch (act) {
    case 'home':
      stopSpeech();
      renderHome();
      break;
    case 'zukan':
      if (btn.dataset.quiet) stopSpeech();
      else speak('ずかん');
      renderZukan();
      break;
    case 'cat':
      // さいしょの タップで こえを だして、iOS の おんせいを つかえるように する
      if (btn.dataset.quiet) stopSpeech();
      else speak(CAT_BY_ID[id].name);
      renderCategory(id);
      break;
    case 'card':
      renderCard(current.cat.id, Number(btn.dataset.index), 'pop');
      break;
    case 'prev':
      renderCard(current.cat.id, current.index - 1, 'from-left');
      break;
    case 'next':
      renderCard(current.cat.id, current.index + 1, 'from-right');
      break;
    case 'say':
      sayCard();
      break;
    case 'quiz':
      startQuiz(id, btn.dataset.back);
      break;
    case 'next-question':
      nextQuestion();
      break;
    case 'ask':
      askQuestion();
      break;
    case 'pick':
      pickChoice(btn);
      break;
    case 'set':
      applySetting(btn.dataset.name, btn.dataset.value);
      break;
    case 'test-voice':
      speak(['こんにちは。ことばのたねです。', '犬', 'わんわん！']);
      break;
    case 'reset-words':
      if (window.confirm('ことばのきろくを消しますか？')) {
        state.words = {};
        saveState();
        renderSettings();
      }
      break;
    case 'reset-flowers':
      if (window.confirm('あつめたお花を0こに戻しますか？')) {
        state.flowers = 0;
        state.sprouts = 0;
        saveState();
        renderSettings();
      }
      break;
  }
});

app.addEventListener('change', (event) => {
  const el = event.target.closest('select[data-name]');
  if (el) applySetting(el.dataset.name, el.value);
});

// ながおしで せってい を ひらく（こどもが まちがえて ひらかないように）
let holdTimer = 0;
let holdBtn = null;

function cancelHold(showHelp) {
  if (!holdBtn) return;
  clearTimeout(holdTimer);
  holdBtn.classList.remove('holding');
  holdBtn = null;
  if (showHelp) toast('せっていは おとなのひとが ながおし');
}

app.addEventListener('pointerdown', (event) => {
  const btn = event.target.closest('[data-hold]');
  if (!btn) return;
  holdBtn = btn;
  btn.classList.add('holding');
  holdTimer = setTimeout(() => {
    cancelHold(false);
    stopSpeech();
    renderSettings();
  }, HOLD_MS);
});
app.addEventListener('pointerup', () => cancelHold(true));
app.addEventListener('pointercancel', () => cancelHold(false));
app.addEventListener('pointerleave', () => cancelHold(false));
app.addEventListener('contextmenu', (event) => event.preventDefault());

// カードは スワイプでも めくれる
let swipeStart = null;
app.addEventListener(
  'touchstart',
  (event) => {
    swipeStart = view === 'card' && event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  },
  { passive: true }
);
app.addEventListener(
  'touchend',
  (event) => {
    if (!swipeStart || view !== 'card') return;
    const t = event.changedTouches[0];
    const dx = t.clientX - swipeStart.x;
    const dy = t.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) renderCard(current.cat.id, current.index + 1, 'from-right');
    else renderCard(current.cat.id, current.index - 1, 'from-left');
  },
  { passive: true }
);

// さわった ところに わっかが ひろがる
document.addEventListener(
  'pointerdown',
  (event) => {
    if (view === 'settings') return;
    const ring = document.createElement('span');
    ring.className = 'tap';
    ring.style.left = `${event.clientX}px`;
    ring.style.top = `${event.clientY}px`;
    fx.appendChild(ring);
    setTimeout(() => ring.remove(), 600);
  },
  { passive: true }
);

// ピンチや ダブルタップでの かくだいを ふせぐ
document.addEventListener('gesturestart', (event) => event.preventDefault());
document.addEventListener('dblclick', (event) => event.preventDefault());
// iOS で :active の みためを ゆうこうに する
document.addEventListener('touchstart', () => {}, { passive: true });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopSpeech();
  else resumeQuiz();
});

/* ---------- こうしん ---------- */

let updated = false;

// 新しい版が入っていれば読み込み直す。あそびを とめないよう、ホームに いるときだけ
function applyUpdate() {
  if (updated && view === 'home') location.reload();
}

if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker;
  // はじめて入ったときは、いま見えているものが最新なので読み込み直さない
  let installed = Boolean(sw.controller);
  sw.addEventListener('controllerchange', () => {
    updated = installed;
    installed = true;
    applyUpdate();
  });
  window.addEventListener('load', async () => {
    const registration = await sw.register('./sw.js').catch(() => null);
    // ホーム画面から開いたアプリは、もどってきても読み込みが起きないため、そのたびに更新を確かめる
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) registration?.update().catch(() => {});
    });
  });
}

/* ---------- きどう ---------- */

renderHome();
