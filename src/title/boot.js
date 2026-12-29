import { loadingMeter } from './meter.js'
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

if (resizeRain) addEventListener('resize', resizeRain);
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
    frame: 10,
    finishing: 26,
    ready: 1
  },
  L = {
    garden: "Waking the cottage",
    js: "Gathering the scripts",
    fonts: "Setting the type",
    world: "Shaping the planet",
    bake: "Waking the traveller",
    shaders: "Mixing the paints",
    frame: "Painting the first light",
    finishing: "Getting everything ready",
    ready: "Getting everything ready"
  },
  O = Object.keys(W),
  S = Object.create(null);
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
const updateMeter = loadingMeter(ld, frozen || q.has('enter'))
const mounted = new Set()
let tasks = [], castSize = 0
const frame = ld.querySelector('iframe'),
  auto = q.has('enter');
let done = false,
  leaving = false,
  scene;
// Let the garden accept input before the game module evaluates. A blocked
// iframe, disabled WebGL or failed worker must never prevent game startup.
let worldStarted = false, release, watchdog, allowance, deadline
// A failed navigation should not cost the player the full WebGL startup
// budget. Only real renderer milestones extend the deadline. A suspended
// tab gets a fresh opportunity to finish its current step on resume.
function armWatchdog() {
  clearTimeout(watchdog)
  if (document.hidden) {
    deadline = undefined
    return
  }
  const now = performance.now()
  deadline ??= now + 25000
  watchdog = setTimeout(() => host.fallback(), Math.min(allowance, deadline - now))
}
function watchGarden(step) {
  if (scene || worldStarted || !frame.isConnected) return
  performance.mark('tp:garden-' + step)
  allowance = { driver: 8000, worker: 8000, importing: 16000, building: 20000 }[step]
  armWatchdog()
}
function stopWatching() {
  clearTimeout(watchdog)
  document.removeEventListener('visibilitychange', armWatchdog)
}
const gardenReady = new Promise(resolve => { release = resolve })
function startWorld() {
  if (worldStarted) return
  worldStarted = true
  stage("garden", 1)
  stopWatching()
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
  // Several tasks finish before the first world frame tells us which gates
  // this start uses. Keep their real marks and count each at most once.
  S[k] = Math.max(S[k] || 0, value)
  if (tasks.length) {
    const castWeight = castSize ? 9 : 0
    const completed = tasks.filter(key => S[key] >= 1).length
    const cast = castSize ? (S.villagers || Math.min(1, mounted.size / castSize)) : 0
    S.finishing = ((W.finishing - castWeight) * completed / tasks.length + castWeight * cast) / W.finishing
  } else if (!Object.prototype.hasOwnProperty.call(W, k)) return
  const ready = k === 'ready' && value >= 1;
  const percent = ready ? 100 : Math.min(99, O.reduce((n, key) => n + W[key] * (S[key] || 0), 0))
  const message = ready ? 'Ready' : S.frame && castSize && !S.villagers && mounted.size ? 'Gathering villagers' :
    L[O.find(key => !(S[key] >= 1))] || 'Getting ready'
  const status = ld.querySelector('#status');
  if (status.textContent !== message) status.textContent = message;
  if (host.p === percent / 100 && !ready) return;
  host.p = percent / 100;
  updateMeter(percent)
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
function releaseGarden() {
  if (!frame.isConnected) return
  const garden = scene
  scene = null
  try {
    garden?.dispose()
  } catch { /* A lost context must never block entry. */ }
  frame.remove()
  // The local renderer uses this parent canvas, which outlives the iframe.
  host.fx.width = host.fx.height = 0
  if (garden) performance.mark('tp:garden-released')
}
function enter() {
  if (!done || leaving) return;
  leaving = true;
  const quick = frozen || auto || !scene;
  if (!quick) scene.enter();
  const touch = q.get('touch') === '1' || (q.get('touch') !== '0' &&
    (matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches)))
  const releaseFirst = touch && !!scene
  let resumed = false
  function resume() {
    if (resumed) return
    resumed = true
    ld.removeEventListener('transitionstart', covered)
    ld.removeEventListener('animationend', covered)
    if (releaseFirst) releaseGarden()
    dispatchEvent(new Event('tp:title-exit'))
  }
  // At the start of the fade the homeLight iris normally covers all four
  // corners. A centred CSS circle reaches the corners at 100/sqrt(2)%.
  // Trust actual CSS progress, not a timer that can outrun a delayed paint.
  function covered(e) {
    if (e.target !== ld) return
    if (e.type === 'animationend' && e.animationName === 'homeLight') return resume()
    if (e.propertyName !== 'opacity' || e.pseudoElement) return
    const circle = getComputedStyle(ld, '::after').clipPath.match(/^circle\(([\d.]+)%/)
    if (circle && Number(circle[1]) >= 100 * Math.SQRT1_2) resume()
  }
  if (releaseFirst) {
    // Reduced motion crossfades the actual garden. Keep it until teardown.
    if (!quick) {
      ld.addEventListener('transitionstart', covered)
      ld.addEventListener('animationend', covered)
    }
  } else if (quick) resume()
  else setTimeout(resume, 2300)
  button.disabled = true;
  ld.classList.toggle('quick', quick);
  ld.classList.add('out');
  setTimeout(() => {
    removeEventListener('keydown', key, true);
    if (resizeRain) removeEventListener('resize', resizeRain);
    // Also covers missing/cancelled transition events and reduced motion.
    releaseGarden()
    resume()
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
  watchGarden,
  // iOS can discard the worker's surface after it has presented. Allow one
  // local replacement in the same iframe. Keep the world's existing gate.
  retryGarden() {
    if (leaving || !frame.isConnected || !scene) return false
    scene = null
    performance.mark('tp:garden-retry')
    if (!worldStarted) document.addEventListener('visibilitychange', armWatchdog)
    return true
  },
  standalone: navigator.standalone === true || matchMedia('(display-mode: standalone)').matches,
  preloadWorld,
  stage,
  remaining(stages, count) {
    tasks = stages.filter(key => key !== 'villagers')
    castSize = stages.includes('villagers') ? count : 0
    stage('frame', 1)
  },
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
    if (leaving || !frame.isConnected || scene) {
      try { api.dispose() } catch { /* Ignore a late or duplicate renderer. */ }
      return
    }
    stopWatching()
    scene = api;
    scene.start();
    // The garden composites behind the same sky and title the player sees.
    frame.contentDocument?.documentElement.classList.add('painted')
    // The worker can report its draw before the iframe has composited it.
    // Keep the opaque cover through that paint, then present the complete title.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (leaving || scene !== api) return
      if (ld.classList.contains('live')) {
        performance.mark('tp:garden-restored')
        if (done) pauseCoveredGame()
        return
      }
      ld.classList.remove('preview')
      ld.classList.add('live')
      stage("garden", 1)
      performance.mark('tp:garden-interactive')
      requestAnimationFrame(startWorld)
      if (done) pauseCoveredGame()
    }))
  },
  fallback() {
    if (leaving || !frame.isConnected) return
    performance.mark('tp:garden-fallback')
    // Removing the frame also cancels an unfinished navigation or worker.
    // A late callback must never start a second renderer behind the world.
    releaseGarden()
    ld.classList.remove('preview', 'live', 'garden-float')
    ld.classList.add('fallback')
    startWorld()
  }
};
stage('js', 0);
addEventListener('keydown', key, true);
// Touch browsers can suppress a synthetic click when the title changes under
// a finger. Activate on release inside the button. Keep click for mouse and AT.
let startPointer = null
button.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch' || !e.isPrimary || !done || leaving) return
  startPointer = e.pointerId
  button.setPointerCapture(e.pointerId)
})
button.addEventListener('pointercancel', () => { startPointer = null })
button.addEventListener('pointerup', e => {
  if (e.pointerId !== startPointer) return
  startPointer = null
  const box = button.getBoundingClientRect()
  if (e.clientX >= box.left && e.clientX <= box.right &&
      e.clientY >= box.top && e.clientY <= box.bottom) button.click()
})
button.addEventListener('click', enter);
if (auto) startWorld()
else {
  ld.classList.add('preview')
  // Give the static title a render opportunity before any renderer work.
  requestAnimationFrame(() => {
    if (worldStarted || !frame.isConnected) return
    performance.mark('tp:title-visible')
    document.addEventListener('visibilitychange', armWatchdog)
    watchGarden('driver')
    frame.src = './garden.html?nosave'
  })
}
