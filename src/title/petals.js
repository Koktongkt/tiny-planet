import * as T from 'three';
const {
  sin,
  cos,
  abs,
  min,
  max,
  PI
} = Math;
// Fold each petal over its centre vein so turning it into the light changes its colour.
function blade(leaf) {
  const g = new T.BufferGeometry(),
    p = [],
    idx = [],
    col = [];
  for (let j = 0; j <= 10; j++) {
    const t = j / 10,
      half = (leaf ? .37 : .49) * Math.pow(sin(PI * t), .73) * (leaf ? 1 : .65 + t * .7);
    for (let k = -1; k <= 1; k++) {
      p.push(k * half, t - .5, .3 * t * t + .13 * abs(k) * sin(t * PI));
      const v = .73 + .25 * t - .07 * k;
      col.push(v, v, v);
    }
    if (j) for (let k = 0; k < 2; k++) {
      const a = j * 3 + k;
      idx.push(a - 3, a - 2, a, a, a - 2, a + 1);
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function petals(world, flowers) {
  const geo = [blade(false), blade(true)];
  const materials = ['#ffe9b6', '#ff9283', '#fff3eb', '#aac455', '#85b044'].map(color => new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    color
  }));
  const pieces = Array.from({
    length: 16
  }, () => {
    const o = new T.Mesh(geo[0], materials[0]);
    world.add(o);
    return o;
  });
  const origin = flowers.instanceMatrix.array.slice(),
    out = flowers.instanceMatrix.array;
  let chosen = [],
    key = -1,
    source;
  return (k, age, side, wind, tap, seq) => {
    const breeze = k === 'wind',
      shake = k === 'tree',
      touch = k === 'flowers';
    if (key !== seq) {
      key = seq;
      out.set(origin);
      flowers.instanceMatrix.needsUpdate = true;
      chosen = [];
      if (touch) {
        let best = Infinity,
          at;
        for (let i = 12; i < origin.length; i += 16) {
          let d = (origin[i] - tap.x) ** 2 + (origin[i + 2] - tap.z) ** 2;
          if (d < best) {
            at = i;
            best = d;
          }
        }
        if (at !== undefined) source = [origin[at], origin[at + 1], origin[at + 2]];
        if (at !== undefined) for (let i = 12; i < origin.length; i += 16) if ((origin[i] - origin[at]) ** 2 + (origin[i + 2] - origin[at + 2]) ** 2 < .24 ** 2) chosen.push(i);
      }
    }
    if (chosen.length) {
      const a = touch ? sin(age * 9) * Math.exp(-age * 2.85) * min(1, (1.4 - age) * 6) : 0;
      for (const i of chosen) {
        out[i] = origin[i] + side * .048 * a;
        out[i + 1] = origin[i + 1] + .064 * a;
      }
      flowers.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < pieces.length; i++) {
      const o = pieces[i],
        u = (age - i % 4 * .18 - i % 3 * .23) / (breeze ? 3.95 : 1.64);
      if (touch && source) {
        const t = (age - i * .046) / 1.12;
        o.visible = i < 5 && t > 0 && t < 1;
        if (!o.visible) continue;
        const lift = 4 * t * (1 - t),
          spread = (i - 2) * .135;
        o.geometry = geo[0];
        o.material = materials[i % 3];
        o.position.set(source[0] + spread * t + .038 * sin(6 * t + i) * lift, source[1] + (.32 + .067 * (i % 3)) * lift, source[2] + .06 + .16 * t);
        o.rotation.set(.46 * cos(9 * t + i), .72 * sin(8 * t + i), i * 2.4 + 4 * t);
        o.scale.setScalar(.104 * min(1, t * 8, (1 - t) * 4));
        continue;
      }
      o.visible = (breeze || shake) && u > 0 && u < 1 && i < (shake ? 5 : 15);
      if (!o.visible) continue;
      const leaf = shake || i % 4 === 1;
      o.geometry = geo[+leaf];
      o.material = materials[leaf ? 3 + i % 2 : i % 3];
      const a = 2 * PI * u + i * 2.4,
        r = sin(i * 89);
      if (breeze) o.position.set(-2.28 + 4.63 * u + .086 * cos(a), .85 + .41 * r + .16 * sin(PI * 2 * u + i * .41) - .34 * u, .94 + .74 * cos(i * 32) + .23 * sin(a));else o.position.set(side * .9 + .19 * r + .23 * u + .11 * sin(a), 1.23 + .14 * r - 1.14 * u ** 1.45, .13 + .53 * u);
      o.rotation.set(.76 * sin(a * 2), a * 1.43, .91 * sin(a) + 1.25 * u);
      o.scale.setScalar((leaf ? .094 : .079) * (1 + .24 * r) * min(1, u * 8, (1 - u) * 8));
    }
    const f = wind * sin(age * 2.15);
    flowers.rotation.z = .00072 * sin(age * 1.8) + f * .0025;
  };
}
