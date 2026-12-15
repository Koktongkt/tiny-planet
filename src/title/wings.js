import * as T from 'three';
export function wings(yard) {
  yard.userData.wings = [];
  const pair = [0, 1].map(i => {
    const group = new T.Group();
    yard.add(group);
    yard.userData.wings.push(group);
    const shape = new T.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(.04, .15, .19, .11, .073, -.001);
    shape.bezierCurveTo(.151, -.075, .016, -.133, 0, 0);
    const geo = new T.ShapeGeometry(shape);
    const wing = [-1, 1].map(sign => {
      const side = new T.Group();
      side.scale.x = sign;
      group.add(side);
      for (const [s, c] of [[1.14, 0x8d5026], [1, i ? 0xffba40 : 0xffda4e]]) {
        let m = new T.Mesh(geo, new T.MeshBasicMaterial({
          color: c,
          side: T.DoubleSide
        }));
        m.scale.setScalar(s);
        m.position.z = s === 1 ? .003 : 0;
        side.add(m);
      }
      return side;
    });
    group.scale.setScalar(.88);
    return (u, t) => {
      group.position.set((i ? 1.45 : -1.45) + .085 * Math.sin(7 * u + i), .81 + .19 * i + .09 * Math.sin(10 * u + i) + t * .31, .29 + .22 * Math.sin(3 * u));
      group.rotation.z = (i ? -.45 : .37) + .31 * Math.sin(9 * u);
      wing.forEach((g, j) => g.rotation.y = (j ? -1 : 1) * (.58 + .52 * Math.sin(49 * u + i)));
    };
  });
  return (u, t) => pair.forEach(f => f(u, t));
}
