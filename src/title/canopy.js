import * as T from 'three';
export function canopy(parent) {
  const g = new T.Group();
  parent.add(g);
  const add = (geo, c, x, y, z) => {
    const m = new T.Mesh(geo, new T.MeshToonMaterial({
      color: c,
      side: T.DoubleSide
    }));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  const stick = (a, b, r, c) => {
    const d = b.clone().sub(a),
      p = b.clone().lerp(a, .5);
    add(new T.CylinderGeometry(r, r, d.length(), 8), c, ...p.toArray()).quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  };
  const V = (...a) => new T.Vector3(...a);
  stick(V(.47, 0, .94), V(.053, 1.038, 1.14), .014, '#804831');
  const cap = new T.Group();
  g.add(cap);
  const edge = new T.TorusGeometry(.62, .009, 6, 48);
  add(edge, '#923b38', .053, .808, 1.14).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const geo = new T.SphereGeometry(.65, 5, 8, angle, Math.PI / 6, 0, 1.27);
    const m = add(geo, i % 2 ? '#df5940' : '#f38a50', .053, .702, 1.14);
    m.scale.y = .55;
    const a = V(.053, .806, 1.14),
      b = V(.053 - .62 * Math.cos(angle), .806, 1.14 + .62 * Math.sin(angle));
    stick(a, b, .004, '#f2b779');
    add(new T.SphereGeometry(.014, 8, 6), '#803a30', ...b.toArray());
  }
  add(new T.SphereGeometry(.034, 12, 8), '#b7783a', .053, 1.063, 1.14);
  return g;
}
