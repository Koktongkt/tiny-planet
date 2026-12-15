const astro = Array.from({
  length: 92
}, (_, i) => [i * .618034 % 1, i * .432974 % 1, .4 + i * 139 % 151 / 100]);
// The still preview and the live scene share identical weather and projected effects.
export const paintGarden = function (k, age, v, t, theme, time, viewW, viewH, ctx, ctxSize, px) {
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
