import { gardenLayout } from './layout.js'
import { paintGarden } from './paint.js'
import { dayPos, weatherAt } from '../systems/weather.js';
import { START_PHASE, PRESET } from '../time/presets.js';
const ld = document.getElementById('ld'),
  q = new URLSearchParams(location.search);
function skyAt(a) {
  const {
    day,
    u
  } = dayPos(a);
  const hours = u * 24;
  if (weatherAt(day, u).kind === 'rain') return 'Light rain';
  return hours < 4 ? 'Morning' : hours < 10 ? 'Day' : hours < 12 ? 'Golden hour' : hours < 13.5 ? 'Evening' : hours < 23 ? 'Night' : 'Morning';
}
let phase = START_PHASE,
  returning = false;
try {
  if (!q.has('nosave') && !q.has('reset') && q.get('world') !== 'old') {
    const save = JSON.parse(localStorage.getItem('tinyplanet.save.v1'));
    if (Number.isFinite(save?.clock?.a)) {
      phase = save.clock.a;
      returning = true;
    }
  }
} catch {}
const skies = {
  Morning: ['#88b8df', '#ffd5b4', '#fff6c6', 1.52, 1.13, '#ffdfa6', .65],
  Day: ['#459de9', '#83c9fc', '#cdecff', 1.96, 1.12, '#fff0d1', 1],
  'Golden hour': ['#858aca', '#ffaf8b', '#ffe795', 1.07, 1.73, '#ffbb68', .65],
  Evening: ['#605390', '#b38bc2', '#ffbd9a', .68, .84, '#ffbed1', .46],
  Night: ['#102044', '#263f78', '#7275ab', .61, .74, '#99c1ff', .21],
  'Light rain': ['#677e9d', '#98b5c9', '#d1d7da', 1.27, .63, '#dbf5ff', .73]
};
const layer = document.createElement('div');
layer.id = 'sky';
layer.setAttribute('aria-hidden', 'true');
ld.prepend(layer);
const applySky = q => {
  ld.dataset.light = q;
  for (const [i, k] of ['--a', '--b', '--c'].entries()) ld.style.setProperty(k, skies[q][i]);
};
const fixed = q.has('phase') ? Number(q.get('phase')) : PRESET[q.get('t')];
const initialSky = skyAt(Number.isFinite(fixed) ? fixed : phase);
applySky(initialSky);
const poster = document.querySelector('#poster');
poster.style.filter = {
  Morning: 'sepia(.1) saturate(1.12)',
  Day: 'none',
  'Golden hour': 'sepia(.22) saturate(1.32)',
  Evening: 'brightness(.93) saturate(.95)',
  Night: 'brightness(.95) saturate(.87)',
  'Light rain': 'saturate(.79)'
}[initialSky];
const pre = document.querySelector('#early'),
  pen = pre.getContext('2d');
const frozen = location.search.includes('capture') || matchMedia('(prefers-reduced-motion:reduce)').matches;
const startTime = performance.now();
const skyTime = () => frozen ? 0 : (performance.now() - startTime) / 1000;
// Paint one non-repeating field across the viewport. Two copies scroll as one
// compositor layer, so a long task in the world builder cannot stall the rain.
function mountRain() {
  const rain = document.createElement('div');
  rain.id = 'title-rain';
  rain.setAttribute('aria-hidden', 'true');
  ld.insertBefore(rain, ld.querySelector('#tx'));
  const drops = document.createElement('canvas');
  rain.append(drops);
  function resize() {
    const width = innerWidth, height = Math.max(480, innerHeight);
    if (drops.width === width && drops.height === height * 2) return;
    drops.width = width;
    drops.height = height * 2;
    const ctx = drops.getContext('2d');
    let seed = 157;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    ctx.strokeStyle = 'rgba(224,245,255,.54)';
    ctx.beginPath();
    for (let i = 0; i < width * height / 5200; i++) {
      const x = Math.floor(random() * width) + .5, y = random() * height;
      const length = 7 + random() * 5;
      for (const offset of [-height, 0, height]) {
        ctx.moveTo(x, y + offset);
        ctx.lineTo(x, y + offset + length);
      }
    }
    ctx.stroke();
    drops.style.animationDuration = height / 545 + 's';
  }
  resize();
  return resize;
}
const resizeRain = initialSky === 'Light rain' ? mountRain() : null;

// Keep the still lighting cached until the viewport changes. Only the live
// garden needs per-frame projection of window lights and character effects.
function atmosphere() {
  if (!ld.isConnected || ld.classList.contains('live')) return;
  const w = ld.clientWidth, h = ld.clientHeight;
  const { x: cx, y: cy, scale } = gardenLayout(w, h);
  // Reserve the complete 858 × 796 crop before decoding. No percentage
  // translation depends on the intrinsic height of an unloaded image.
  const width = 4.4 * scale, height = width * 796 / 858;
  Object.assign(poster.style, {
    width: width + 'px', height: height + 'px',
    left: (cx - width / 2) + 'px', top: (cy - height / 2) + 'px'
  });
  if (initialSky === 'Day') return;
  if (pre.width !== w || pre.height !== h) {
    pre.width = w;
    pre.height = h;
  }
  const px = (x, y, z) => [cx + (x - .02) * scale, cy - ((y - .03) * Math.cos(.328) - (z - .25) * Math.sin(.328)) * scale];
  paintGarden('', 0, () => 0, 0, initialSky, skyTime(), w, h, pen, () => scale, px);
}
atmosphere();
poster.src = './loader/isle' + Object.keys(skies).indexOf(initialSky) + '.webp';
const resizePoster = () => {
  resizeRain?.();
  atmosphere();
};
addEventListener('resize', resizePoster);
const layoutObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(atmosphere) : null;
layoutObserver?.observe(ld);
const layout = [[0, .002, .837, .36, .78], [1, .284, 1.016, .28, 1.032], [2, .986, .848, .34, .812], [0, .401, .124, .125, .054], [1, .907, .126, .17, .134], [1, .048, .25, .18, .21], [0, .424, .708, .092, .487]];
const clouds = layout.map(([kind, x, y, r, m], i) => {
  const box = document.createElement('div'),
    pic = new Image();
  box.style.cssText = '--x:' + 100 * x + '%;--y:' + 100 * y + '%;--m:' + 100 * m + '%;--r:' + 100 * r / .9 + 'vw;animation-delay:-' + (20.4 + i * 3.5 / .077) + 's';
  pic.src = './loader/cloud' + kind + '.webp';
  pic.alt = '';
  box.append(pic);
  layer.append(box);
  return pic;
});
let lastMotion = '';
const driftClouds = (_, time, w, h, theme, zoom, push, hitX) => {
  const key = [zoom, push, hitX].join();
  if (key === lastMotion) return;
  lastMotion = key;
  clouds.forEach((img, i) => {
    const dx = push * 2.6 * Math.max(0, 1 - 3 * Math.abs(hitX / w - layout[i][1]));
    img.style.transform = 'translate(-50%,-50%) translateX(' + dx + 'vw) scale(' + (1 - zoom * .65) + ')';
  });
};
const button = document.querySelector('#go'),
  slot = ld.querySelector('.slot');
if (returning) button.textContent = 'Continue';
document.querySelector('#fill').innerHTML = document.querySelector('.bud').outerHTML;
button.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#ce792e"/><circle cx="20" cy="21" r="17" fill="#ec9136"/><path d="M15 12Q15 10 18 11L30 19Q32 21 29 23L18 30Q15 31 15 28Z" fill="#fffbe5"/></svg><i></i>');
button.addEventListener('click', () => {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  for (let i = 0; i < 8; i++) {
    const el = document.createElement('span'),
      a = i * 2.4;
    el.className = 'puff';
    el.style.cssText = '--x:' + Math.cos(a) * button.offsetWidth * .72 + 'px;--y:' + Math.sin(a) * 88 + 'px';
    slot.append(el);
    setTimeout(() => el.remove(), 650);
  }
});
// Keep the game as the only source of readiness, even if WebGL cannot start in the garden.
var W = {
    garden: 3,
    js: 17,
    fonts: 1,
    world: 31,
    bake: 7,
    shaders: 4,
    frame: 27,
    ready: 10
  },
  L = {
    garden: "Waking the cottage",
    js: "Gathering the scripts",
    fonts: "Setting the type",
    world: "Shaping the planet",
    bake: "Waking the traveller",
    shaders: "Mixing the paints",
    frame: "Painting the first light",
    ready: "Getting everything ready"
  },
  O = ["garden", "js", "fonts", "world", "bake", "shaders", "frame", "ready"],
  S = {};
var observerBytes;
var CH = window.__titleChunks,
  tot = 0,
  got = {};
if (CH) {
  for (var f in CH) tot += CH[f];
  try {
    observerBytes = new PerformanceObserver(function (l) {
      l.getEntries().forEach(function (en) {
        var n = en.name.split("/").pop().split("?")[0];
        if (CH[n] && !got[n]) {
          got[n] = 1;
          var s = 0;
          for (var k in got) s += CH[k];
          if (worldStarted && (S.js || 0) < 1) stage("js", Math.min(.99, s / tot));
        }
      });
    });
    observerBytes.observe({
      type: "resource",
      buffered: true
    });
  } catch (x) {}
}
const mounted = new Set();
const frame = ld.querySelector('iframe'),
  auto = q.has('enter');
let done = false,
  leaving = false,
  scene;
// Let the garden accept input before the game module evaluates. A blocked
// iframe, disabled WebGL or failed worker must never prevent game startup.
let worldStarted = false, release, watchdog
const gardenReady = new Promise(resolve => { release = resolve })
function startWorld() {
  if (worldStarted) return
  worldStarted = true
  stage("garden", 1)
  clearTimeout(watchdog)
  performance.mark('tp:world-start')
  release()
}
// Overlap downloads with cottage construction only after the worker has
// fetched its own code. Modulepreload never evaluates the world entry.
function preloadWorld() {
  if (!CH || worldStarted || navigator.connection?.saveData) return
  for (const file of Object.keys(CH)) {
    const link = document.createElement('link')
    link.rel = 'modulepreload'
    link.fetchPriority = 'low'
    link.href = './assets/' + file
    document.head.append(link)
  }
}
function stage(k, value) {
  if (done) return;
  if (k.startsWith('villager-') && value >= 1) mounted.add(k);
  if (!Object.prototype.hasOwnProperty.call(W, k) && !k.startsWith('villager-')) return;
  S[k] = Math.max(S[k] || 0, value);
  const ready = k === 'ready' && value >= 1;
  const percent = ready ? 100 : Math.min(99, Math.floor(O.reduce((n, key) => n + W[key] * (S[key] || 0), 0)) + Math.min(9, Math.floor(mounted.size * 9 / 24)));
  const message = ready ? 'Ready' : S.frame && mounted.size ? 'Gathering villagers' :
    L[O.find(key => !(S[key] >= 1))] || 'Getting ready';
  const status = ld.querySelector('#status');
  if (status.textContent !== message) status.textContent = message;
  if (host.p === percent / 100 && !ready) return;
  host.p = percent / 100;
  ld.querySelector('#fill').style.width = percent + '%';
  ld.querySelector('.track').setAttribute('aria-valuenow', percent);
  ld.querySelector('#percent').textContent = percent + '%';
  if (!ready) return;
  done = true;
  observerBytes?.disconnect();
  button.disabled = false;
  button.classList.add('on');
  ld.querySelector('#wait').hidden = true;
  ld.classList.remove('loading');
  slot.classList.add('pop');
  scene?.ready?.();
  if (scene) pauseCoveredGame();
  if (auto) enter();
}
// Pausing before ready would prevent the world from finishing its first frame.
function pauseCoveredGame() {
  dispatchEvent(new Event('tp:title-live'));
}
function enter() {
  if (!done || leaving) return;
  leaving = true;
  const quick = frozen || auto || !scene;
  if (!quick) scene.enter();
  // Resume behind the opaque transition, before the room becomes visible.
  const resume = () => dispatchEvent(new Event('tp:title-exit'));
  if (quick) resume();
  else setTimeout(resume, 2300);
  button.disabled = true;
  ld.classList.toggle('quick', quick);
  ld.classList.add('out');
  setTimeout(() => {
    removeEventListener('keydown', key, true);
    removeEventListener('resize', resizePoster);
    layoutObserver?.disconnect();
    try {
      scene?.dispose();
    } catch {/* A lost context must never block entry. */}
    ld.remove();
    document.getElementById('root').inert = false;
    window.__loader = null;
    dispatchEvent(new Event('tp:revealed'));
  }, quick ? 260 : 3390);
}
function key(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  e.stopPropagation();
  if (done && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    button.click();
  }
}
const host = window.__loader = {
  gardenReady,
  preloadWorld,
  stage,
  p: 0,
  P: S,
  skies,
  theme: initialSky,
  clouds,
  skyTime,
  paintGarden,
  driftClouds,
  fx: ld.querySelector('#fx'),
  key,
  get loading() { return !done; },
  get interactive() { return !!scene; },
  float(active) { ld.classList.toggle('garden-float', active); },
  connect(api) {
    if (leaving) return;
    scene = api;
    scene.start();
    ld.classList.add('live');
    stage("garden", 1)
    performance.mark('tp:garden-interactive')
    requestAnimationFrame(() => requestAnimationFrame(startWorld))
    if (done) pauseCoveredGame();
  },
  fallback() {
    if (leaving) return;
    startWorld()
    scene = null;
    ld.classList.remove('live', 'garden-float');
    atmosphere();
  }
};
stage('js', 0);
addEventListener('keydown', key, true);
button.addEventListener('click', enter);
if (auto) startWorld()
else {
  watchdog = setTimeout(startWorld, 30000)
  frame.src = './garden.html?nosave'
}
