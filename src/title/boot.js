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
poster.src = './loader/isle' + Object.keys(skies).indexOf(initialSky) + '.webp';
poster.style.filter = {
  Morning: 'sepia(.1) saturate(1.12)',
  Day: 'none',
  'Golden hour': 'sepia(.22) saturate(1.32)',
  Evening: 'brightness(.93) saturate(.95)',
  Night: 'brightness(.95) saturate(.87)',
  'Light rain': 'saturate(.79)'
}[initialSky];
const astro = Array.from({
  length: 92
}, (_, i) => [i * .618034 % 1, i * .432974 % 1, .4 + i * 139 % 151 / 100]);
// The still preview and the live scene share identical weather and projected effects.
const paintGarden = function (k, age, v, t, theme, time, viewW, viewH, ctx, ctxSize, px) {
  const {
      min,
      max,
      sin,
      cos,
      PI: pi
    } = Math,
    clamp = x => min(1, max(0, x));
  const w = viewW,
    h = viewH,
    s = ctxSize(),
    c = ctx,
    night = theme === 'Night',
    rain = theme === 'Light rain',
    evening = theme === 'Evening',
    gold = theme === 'Golden hour',
    morning = theme === 'Morning';
  c.resetTransform();
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, w, h);
  function dot(x, y, r, col, ry = r) {
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, pi * 2);
    c.fillStyle = col;
    c.fill();
  }
  function glow(x, y, r, col) {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, '#ffee9100');
    dot(x, y, r, g);
  }
  function line(x, y, X, Y, col, r) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.strokeStyle = col;
    c.lineWidth = r;
    c.stroke();
  }
  if (night || evening) {
    for (const [x, y, r] of astro.slice(0, night ? 92 : 18)) {
      if (y > .6 || x > .46 && y > .14 && x < .97) continue;
      c.globalAlpha = (.6 + .34 * sin(time * 1.8 + x * 60)) * (1 - t);
      dot(w * x, h * y, r * .85, '#fffad2');
    }
    c.globalAlpha = 1 - t;
    if (night) {
      const x = w * .092,
        y = h * .127,
        r = min(w, h) * .046;
      glow(x, y, 3 * r, '#ffeea568');
      dot(x, y, r, '#fff4c6');
      dot(x - r * .35, y - r * .24, r * .13, '#f4e4b7');
      dot(x + r * .16, y + r * .4, r * .19, '#f4e4b7');
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 17; i++) {
      const [x, y] = px(1.58 * sin(i * 2.4 + time * .08), .34 + .37 * sin(i * 23 + time * .4), 1.51);
      c.globalAlpha = .52 + .48 * sin(time * 1.62 + i);
      glow(x, y, 9, '#ffef72');
      dot(x, y, 1.6, '#fffbc3');
    }
    c.globalAlpha = 1;
  }
  if (morning) {
    for (let i = 0; i < 16; i++) {
      const [x, y] = px(1.55 * cos(i * 6.93), .07, 1.31 + sin(i * 2.4) * .39);
      let a = Math.pow(max(0, sin(time * 1.8 + i * 77)), 16);
      c.globalAlpha = a;
      line(x - 4, y, x + 4, y, '#fffde3', 1);
      line(x, y - 5, x, y + 5, '#fffde3', 1);
    }
    c.globalAlpha = 1;
  }
  if (morning || gold) {
    glow(w * .4, h * .025, h * .64, gold ? '#ffbc6475' : '#ffffd88c');
    if (morning) {
      const g = c.createLinearGradient(0, h * .4, 0, h);
      g.addColorStop(0, '#fff9e900');
      g.addColorStop(1, '#fff9e9a9');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }
  }
  if (night || evening || rain || k === 'window' || gold) {
    c.globalCompositeOperation = 'screen';
    for (const [a, b, d, r] of [[0, .453, .69, .122], [-.542, .35, .397, .108], [.542, .35, .397, .108], [-.42, .216, .675, .07], [.42, .216, .675, .07]]) {
      if (a === 0) continue;
      const [x, y] = px(a, b, d);
      c.globalAlpha = min(1, (night ? .94 : evening ? .72 : .28) + .05 * sin(time * 3) + .46 * v('window'));
      glow(x, y, s * r * (1.61 + v('window')), '#ffad3a');
      glow(x, y, s * r * .83, '#ffdc68');
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }
  if (k === 'sleep' || k === 'dream') {
    for (let i = 0; i < 3; i++) {
      let q = clamp((age - i * .68) / 2.3),
        [x, y] = px(.26 + .105 * q + .04 * sin(q * 7), .26 + q * .27, 1.16);
      c.save();
      c.globalAlpha = sin(q * pi);
      dot(x, y, s * .044, '#f2fbff9c');
      dot(x - s * .014, y - s * .016, s * .011, 'white');
      c.fillStyle = '#516c89';
      c.font = max(11, s * .057) + 'px tp';
      c.fillText('z', x - s * .013, y + s * .012);
      c.restore();
    }
  }
  if (k === 'star') {
    const x = w * (.87 - .41 * age),
      y = h * (.03 + .14 * age);
    c.globalAlpha = v('star');
    const g = c.createLinearGradient(x, y, x + w * .21, y - h * .071);
    g.addColorStop(0, '#fffdd4');
    g.addColorStop(1, '#ffe5a000');
    line(x, y, x + w * .21, y - h * .071, g, 3);
    glow(x, y, 21, '#ffea94');
    dot(x, y, 3, 'white');
    c.globalAlpha = 1;
  }
};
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
  if (!ld.isConnected || ld.classList.contains('live') || initialSky === 'Day') return;
  const w = innerWidth,
    h = innerHeight,
    portrait = h >= w;
  if (pre.width !== w || pre.height !== h) {
    pre.width = w;
    pre.height = h;
  }
  const scale = portrait ? Math.min(h / 6.94, w / 4.13) : Math.min(h / 4.55, w / 7.68);
  const px = (x, y, z) => [w * (portrait ? .5 : .706) + (x - .02) * scale, h * (portrait ? .302 : .46) - ((y - .03) * Math.cos(.328) - (z - .25) * Math.sin(.328)) * scale];
  paintGarden('', 0, () => 0, 0, initialSky, skyTime(), w, h, pen, () => scale, px);
}
atmosphere();
const resizePoster = () => {
  resizeRain?.();
  atmosphere();
};
addEventListener('resize', resizePoster);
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
    js: 20,
    fonts: 1,
    world: 31,
    bake: 7,
    shaders: 4,
    frame: 27,
    ready: 10
  },
  L = {
    js: "Gathering the scripts",
    fonts: "Setting the type",
    world: "Shaping the planet",
    bake: "Waking the traveller",
    shaders: "Mixing the paints",
    frame: "Painting the first light",
    ready: "Getting everything ready"
  },
  O = ["js", "fonts", "world", "bake", "shaders", "frame", "ready"],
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
          if ((S.js || 0) < 1) stage("js", Math.min(.99, s / tot));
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
  connect(api) {
    if (leaving) return;
    scene = api;
    scene.start();
    ld.classList.add('live');
    if (done) pauseCoveredGame();
  },
  fallback() {
    if (leaving) return;
    scene = null;
    ld.classList.remove('live');
    atmosphere();
  }
};
stage('js', 0);
addEventListener('keydown', key, true);
button.addEventListener('click', enter);
// Load in parallel. The still island covers first paint and WebGL failures.
if (!auto) frame.src = './garden.html?nosave';
