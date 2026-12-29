import { gardenLayout } from './layout.js'
import { visitors } from './visitors.js';
import { petals } from './petals.js';
import { canopy } from './canopy.js';
import * as THREE from 'three';
const {
    sin,
    cos,
    max,
    min,
    abs
  } = Math,
  clamp = x => max(0, min(1, x)),
  ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  arc = (x, d, r = .35) => ease(x / r) * ease((d - x) / r);
// The parent owns real boot progress, keyboard activation and the transition to gameplay.

const duration = {
  bird: 7.8,
  wind: 5.2,
  hand: 5,
  pipfly: 6,
  dream: 4,
  mochi: 12,
  star: 2.1,
  pat: 3.6,
  stretch: 3,
  wave: 2.5,
  look: 4,
  sleep: 4,
  tree: 2.6,
  flowers: 1.4,
  smoke: 2.6,
  window: 3,
  cloud: 3,
  fly: 2.7,
  bounce: 1.25
};
export function animateTitle({
  host,
  world,
  visitor,
  inviteCat,
  cat,
  grove,
  camera,
  advance,
  scene,
  gl,
  st,
  pet,
  yard,
  smoke,
  fly,
  POSE0,
  T,
  watercolor
}) {
  const fx = host.fx,
    ctx = fx.getContext('2d'),
    reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const sky = scene.children.find(o => o.isHemisphereLight),
    sun = scene.children.find(o => o.isDirectionalLight);
  let play = -1,
    ready = false;
  let theme = 'Day',
    time = 0,
    ev = '',
    since = 0,
    next = 6,
    zoom = 0,
    target = 0,
    side = -1,
    hitX = 0,
    hitY = 0,
    last = 0,
    ink,
    oldW = 0,
    oldH = 0,
    viewW,
    viewH,
    auto = !reduced;
  function choose(q) {
    theme = q;
    const [a, b, c, h, l, s, opacity] = host.skies[q];
    sky.intensity = h;
    sun.intensity = l;
    sun.color.set(s);
    gl.domElement.style.filter = {
      Morning: 'sepia(.1) saturate(1.12)',
      Day: 'none',
      'Golden hour': 'sepia(.22) saturate(1.32)',
      Evening: 'brightness(.93) saturate(.95)',
      Night: 'brightness(.95) saturate(.87)',
      'Light rain': 'saturate(.79)'
    }[q];
  }
  let catStart = -99,
    birdStart = -99,
    seq = 0,
    tap = {
      x: .85,
      z: 1.1
    };
  function run(k, age = 0) {
    if (k === 'bird' && time - birdStart >= duration.bird) birdStart = time - age;
    if (k === 'mochi' && time - catStart >= duration.mochi) {
      if (catStart === -99) inviteCat()
      catStart = time - age
    }
    seq++;
    if (k === 'star' && theme !== 'Night') choose('Night');
    if (['mochi', 'bird', 'tree', 'smoke', 'star', 'cloud', 'wind'].includes(k)) target = 0;
    ev = k;
    since = time - age;
    next = time + duration[k] + 5 + Math.random() * 7;
    canvas.dataset.reaction = k;
  }
  choose(host.theme);
  const canvas = gl.domElement;
  const V = THREE.Vector3,
    point = (x, y, z) => new V(x, y, z);
  function px(x, y, z) {
    const p = world.localToWorld(point(x, y, z)).project(camera);
    return [(1 + p.x) * viewW / 2, (1 - p.y) * viewH / 2];
  }
  const ctxSize = () => viewH / (camera.top - camera.bottom) * camera.zoom;
  // Resolve without changing the active animation. A hover and a tap share the same targets.
  function pick(e) {
    // Pointer coordinates are local to the iframe and measured in CSS pixels.
    // Map them into the last rendered view, including during a rotation/resize.
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const hitX = (e.clientX - rect.left) * viewW / rect.width;
    const hitY = (e.clientY - rect.top) * viewH / rect.height;
    const scale = ctxSize();
    const touch = e.pointerType === 'touch';
    const pad = touch ? 8 : 2;
    const side = hitX < px(0, 0, .55)[0] ? -1 : 1;
    const run = k => ({
      key: k + (['tree', 'flowers', 'window'].includes(k) ? side : ''),
      k, side, hitX, hitY
    });

    // Project the visible parts separately. A direct hit always wins over
    // another object's touch margin, even when Pip rests against her shoes.
    let best = Infinity, action;
    function target(k, x, y, z, rx, ry, padding = pad) {
      const [cx, cy] = px(x, y, z);
      const dx = hitX - cx, dy = hitY - cy;
      const distance = Math.hypot(dx, dy);
      const radius = distance ? distance / Math.hypot(dx / rx, dy / ry) * scale : min(rx, ry) * scale;
      const gap = distance - radius;
      if (gap > padding) return;
      const score = gap > 0 ? 1 + gap : distance / radius;
      if (score < best) {
        best = score;
        action = k;
      }
    }
    // Seated traveller: head, coat and boots. Pip: head, body and curled tail.
    target('wave', -.151, .44, 1.12, .18, .20);
    target('wave', -.151, .205, 1.12, .14, .17);
    target('wave', -.14, .077, 1.22, .14, .085);
    target('dream', .095, .15, 1.215, .103, .12);
    target('dream', .205, .105, 1.215, .153, .092);
    target('dream', .323, .167, 1.215, .065, .08);
    for (const wing of yard.userData.wings) {
      if (wing.visible) target('fly', wing.position.x, wing.position.y, wing.position.z, .08, .085, touch ? 11 : 5);
    }
    for (const sign of [-1, 1]) {
      target('window', sign * .542, .35, .397, .108, .16);
      target('window', sign * .42, .216, .675, .075, .09);
    }
    target('smoke', -.287, 1.31, -.24, .10, .18);
    for (const puff of smoke) {
      if (puff.material.opacity > .12) target('smoke', puff.position.x, puff.position.y, puff.position.z, .11, .11);
    }
    grove.forEach(tree => {
      const { x, z } = tree.position;
      target('tree', x, .96, z, .45, .46);
      target('tree', x, .39, z, .11, .37);
    });
    if (action) return run(action);

    const [islandX, islandY] = px(0, .04, .55);
    const dx = (hitX - islandX) / scale, dy = (hitY - islandY) / scale;
    if (abs(dx) < 2 && abs(dx) > .32 && dy > -.53 && dy < .66) {
      // Pick in screen space so the front row is reachable even at the lip of the island.
      const data = yard.userData.flowers.instanceMatrix.array;
      let nearest = Infinity,
        flower;
      // Every bloom is five petals and a centre, each with a 16-float matrix.
      for (let i = 5 * 16 + 12; i < data.length; i += 6 * 16) {
        if (data[i + 2] < .04) continue;
        const [x, y] = px(data[i], data[i + 1], data[i + 2]);
        const dist = (x - hitX) ** 2 + (y - hitY) ** 2;
        if (dist < nearest) {
          nearest = dist;
          flower = {
            x: data[i],
            y: data[i + 1],
            z: data[i + 2]
          };
        }
      }
      if (flower && nearest < (scale * .22 + pad) ** 2) return {
        ...run('flowers'),
        flower
      };
    }
    if (Math.hypot(dx / 1.87, dy / 1.53) < 1) return run('bounce');
    let index = 0;
    for (const img of host.clouds) {
      const r = img.getBoundingClientRect();
      if (Math.hypot((hitX - r.left) / r.width - .5, (hitY - r.top) / r.height - .5) < .48) return {
        ...run('cloud'),
        key: 'cloud' + index
      };
      index++;
    }
  }
  let interactionUntil = 0;
  function react(hit) {
    interactionUntil = performance.now() + duration[hit.k] * 1000;
    if (hit.flower) tap = hit.flower;
    ({
      side,
      hitX,
      hitY
    } = hit);
    // Give the first drawn frame a visible response, even after a long idle.
    run(hit.k, .055);
    wake();
  }
  let pending = '',
    timer,
    until = 0;
  function cancel() {
    clearTimeout(timer);
    pending = '';
  }
  function available() {
    return ready && play < 0 && !document.hidden && zoom === 0;
  }
  canvas.addEventListener('pointerleave', cancel);
  canvas.addEventListener('pointercancel', cancel);
  // Use the contact point before the browser synthesizes a click. Keep the
  // target under the finger at touch-down while the island and butterflies move.
  let contact;
  canvas.addEventListener('pointerdown', e => {
    cancel();
    contact = null;
    if (!available() || !e.isPrimary || e.button !== 0) return;
    contact = { id: e.pointerId, x: e.clientX, y: e.clientY, hit: pick(e) };
  });
  canvas.addEventListener('pointercancel', () => { contact = null; });
  addEventListener('blur', cancel);
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons || reduced || !available()) return cancel();
    const hit = pick(e);
    if (!hit) return cancel();
    if (hit.key === pending) return;
    cancel();
    pending = hit.key;
    timer = setTimeout(() => {
      if (!available() || !canvas.matches(':hover')) return cancel();
      const current = pick(e);
      if (current?.key !== pending) return cancel();
      react(current);
      until = performance.now() + 135;
    }, max(55, until - performance.now()));
  });
  canvas.addEventListener('pointerup', e => {
    const down = contact;
    contact = null;
    if (!available() || !down?.hit || down.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14) return;
    cancel();
    pending = down.hit.key;
    until = performance.now() + 135;
    react(down.hit);
  });
  const umbrella = canopy(world);
  const cast = visitors(world, visitor, cat),
    drift = petals(world, yard.userData.flowers),
    deck = host.driftClouds;
  const wing = yard.userData.wings,
    origin = point();
  let stamp = 0, layout;
  function render(dt) {
    if (viewW !== innerWidth || viewH !== innerHeight) layout = gardenLayout(innerWidth, innerHeight);
    viewW = innerWidth;
    viewH = innerHeight;
    const W = gl.domElement.width,
      H = gl.domElement.height;
    if (W !== oldW || H !== oldH) {
      oldW = W;
      oldH = H;
      ink?.dispose();
      ink = watercolor(gl, true);
      fx.width = viewW;
      fx.height = viewH;
    }
    T.day = 1;
    T.night = 0;
    T.dusk = 0;
    if (play >= 0) zoom = reduced ? 0 : clamp(play / 2.03);
    if (ready && play < 0 && auto && time > next && zoom === target) {
      let choices = target ? ['pat', 'pipfly', 'sleep', 'dream', 'hand', 'stretch', 'look'] : ['look', 'pat', 'bird', 'sleep', 'wind', 'hand', 'pipfly', 'dream', 'stretch', 'bird', 'wind', 'pat', 'mochi', theme === 'Night' ? 'star' : 'look'];
      run(choices[Math.floor(Math.random() * choices.length)]);
    }
    const age = time - since,
      k = age < duration[ev] ? ev : '',
      v = name => k === name ? arc(age, duration[name]) : 0;
    if (play < 0) zoom += Math.sign(target - zoom) * min(abs(target - zoom), reduced ? 1 : dt / 1.85);
    const t = ease(zoom),
      ratio = viewW / viewH;
    const wide = viewH / layout.scale;
    const size = wide * Math.pow(max(1.14, 1.43 / ratio) / wide, t),
      a = .328 - .181 * t,
      y = .03 + .31 * t,
      z = .25 + .9 * t;
    camera.zoom = viewH / size;
    camera.position.set(.02, y + 9 * sin(a), z + 9 * cos(a));
    camera.lookAt(.02, y, z);
    camera.setViewOffset(viewW, viewH, (viewW / 2 - layout.x) * (1 - t), (viewH / 2 - layout.y) * (1 - t) + viewH * .041 * t, viewW, viewH);
    camera.updateProjectionMatrix();
    umbrella.visible = theme === 'Light rain';
    const gust = v('wind'),
      tree = v('tree'),
      flower = v('flowers'),
      burst = v('bounce');
    const impulse = burst * Math.exp(-1.9 * age) * sin(6 * age);
    world.position.y = (reduced ? 0 : .029 * sin(time * 1.14)) * (1 - t * .8) + .036 * impulse;
    world.rotation.y = (reduced ? 0 : .032 * sin(time * .72)) * (1 - .84 * t);
    world.rotation.z = .004 * impulse;
    grove.forEach((o, i) => {
      const wave = age - i * .72;
      o.rotation.z = .022 * sin(time * 1.62 + i) - .041 * gust * sin(1.77 * wave) + ((i ? 1 : -1) === side ? tree * .087 * Math.exp(-age * .96) * sin(age * 10.8) : 0);
    });
    drift(k, age, side, gust, tap, seq);
    camera.updateMatrixWorld();
    deck(camera, time, viewW, viewH, theme, t, v('cloud'), hitX);
    sun.position.x = -4 + sin(time * .54) * .88;
    sun.position.z = 4 + sin(time * .62) * .5;
    fly(time * .36, 0);
    wing.forEach((o, i) => {
      const perch = i ? 0 : v('hand'),
        onPip = i ? v('pipfly') * ease((5 - age) / 1.8) : 0;
      const land = clamp((sin(time * .66 + 3.15 * i) - .61) * 3.3) * (1 - +(k === 'fly' || k === 'pipfly' || k === 'hand'));
      o.position.lerp(point(i ? 1.07 : -1.07, .22, 1.29), land);
      o.position.lerp(point(-.348, .354, 1.33), perch);
      o.position.lerp(point(.125, .278, 1.286), onPip);
      o.position.y += v('fly') * (.47 + .15 * sin(age * 5));
      o.position.x += v('fly') * (i ? -.56 : .56);
      o.scale.setScalar(.74 - .29 * (perch + onPip));
      o.visible = theme !== 'Night' || perch + onPip > 0 || k === 'fly';
    });
    smoke.forEach((m, i) => {
      let q = (i * .25 + time * .19) % 1;
      m.position.set(-.287 - (.17 + gust * .38) * q * q, 1.44 + .46 * q, -.24);
      m.scale.setScalar((.03 + .08 * q) * (1 + v('smoke') * 1.55));
      m.material.opacity = .79 * (1 - q * q);
    });
    cast.hop(time - birdStart);
    cast.walk(time - catStart);
    const dream = v('dream'),
      twitch = dream + v('pipfly') * arc(age - 2.2, 1.1, .2);
    const p = {
      ...POSE0,
      sit: 0,
      lie: 1,
      eyes: 0,
      mouth: 0,
      headPitch: .32 + .024 * sin(time * 2.1),
      earBack: .07 + .35 * twitch * sin(time * 17),
      tailUp: .13,
      tailWag: .45 * twitch,
      tailSpeed: 9,
      pawL: .14 * dream * (1 + sin(age * 14)),
      pawR: .14 * dream * (1 - sin(age * 14))
    };
    Object.assign(pet.goal, p);
    Object.assign(pet.p, p);
    pet.blink = 99;
    Object.assign(st, {
      clock: time,
      t: time,
      actT: time,
      wave: v('wave'),
      look: v('look'),
      stretch: v('stretch'),
      pat: v('pat'),
      hand: v('hand'),
      laugh: v('pipfly') * arc(age - 3, 2),
      move: 0
    });
    advance(stamp += min(.05, dt));
    ink();
    world.updateMatrixWorld();
    host.paintGarden(k, age, v, t, theme, time, viewW, viewH, ctx, ctxSize, px);
  }
  let started = 0;
  // Leave space for world compilation between garden frames. On slow GPUs
  // back off further during idle periods, but respond promptly to interactions.
  let nextIdleFrame = 0, slowFrames = 0, floating = false, resized = false;
  // On severely GPU-bound devices (including software WebGL), drawing the
  // same idle scene can starve world uploads. Float the last live canvas in
  // the compositor until input, resize or readiness requires a new frame.
  const setFloating = value => {
    if (floating === value) return;
    floating = value;
    host.float(value);
  };
  function tick(now) {
    const idleLoading = host.loading && !reduced && now >= interactionUntil;
    if (idleLoading && slowFrames >= 3 && !resized) {
      setFloating(true);
      requestAnimationFrame(tick);
      return;
    }
    setFloating(false);
    if (idleLoading && now < nextIdleFrame && !resized) {
      requestAnimationFrame(tick);
      return;
    }
    if (document.hidden || !innerWidth || !innerHeight || now - last < (host.worker && !host.touch ? 15 : 32)) {
      requestAnimationFrame(tick);
      return;
    }
    const gap = now - last;
    resized = false;
    const dt = min(.25, max(.001, gap / 1000));
    last = now;
    if (started) play = (now - started) / 1000;
    time += dt;
    const before = performance.now();
    render(dt);
    if (idleLoading) {
      const cost = performance.now() - before;
      slowFrames = gap > 120 || cost > 90 ? slowFrames + 1 : 0;
      // Worker and world still share a GPU. When drawing takes longer than
      // a frame, let the GPU drain before submitting another idle frame.
      const delay = host.worker && cost < 32 ? cost * 1.3 : max(64, min(500, cost * 4));
      nextIdleFrame = performance.now() + delay;
    }
    if (!reduced || play >= 0 || time - since < duration[ev]) requestAnimationFrame(tick);else last = 0;
  }
  function wake() {
    if (!last) {
      last = performance.now();
      requestAnimationFrame(tick);
    }
  }
  function redraw() {
    resized = true
    slowFrames = 0
    wake()
  }
  addEventListener('resize', redraw)
  if (!host.worker) {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) redraw() })
    addEventListener('pageshow', e => { if (e.persisted) redraw() })
  }
  addEventListener('keydown', e => host.key(e), true);
  canvas.addEventListener('webglcontextlost', () => host.fallback());
  time = host.skyTime();
  next = time + 6;
  render(.016);
  host.connect({
    start() {
      ready = true;
      time = host.skyTime();
      next = time + 6;
      wake();
    },
    enter() {
      ready = false;
      cancel();
      started = performance.now();
      play = 0;
      run('pat');
      target = 1;
      wake();
    },
    dispose() {
      ink?.dispose();
      gl.dispose();
      gl.forceContextLoss();
    }
  });
}
