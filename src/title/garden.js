import * as T from 'three';
// Each painted dab is a little piece of geometry. Batch by shape.
export function garden(scene, random, flat) {
  const leaves = [],
    petals = [],
    dummy = new T.Object3D();
  function dab(list, x, y, z, rx, ry, rz, tilt, c) {
    dummy.position.set(x, y, z);
    dummy.scale.set(rx, ry, rz);
    dummy.rotation.set(rx === .0035 ? 0 : -.35, 0, tilt);
    dummy.updateMatrix();
    list.push([dummy.matrix.clone(), new T.Color(c)]);
  }
  function flower(x, y, z, r) {
    dab(leaves, x, y * .5, z, .0035, y * .54, .0035, 0, "#75912f");
    const c = ['#fff8df', '#ff978d', '#ffdb52', '#ffb4bd'][Math.floor(4 * random())];
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * .4;
      dab(petals, x + Math.sin(a) * r, y + Math.cos(a) * r * .82, z - Math.cos(a) * r * .53, r * .63, r * .84, r * .4, -a, c);
    }
    dab(petals, x, y + .004, z + .006, r * .61, r * .6, r * .55, 0, '#f29821');
  }
  for (let i = 0; i < 1150; i++) {
    const a = random() * 6.28,
      r = 1.7 + random() * .104,
      x = r * Math.sin(a),
      z = .25 + r * Math.cos(a),
      y = -.23 + random() * .27 + .046 * Math.sin(17 * a);
    dab(leaves, x, y, z, .032, .078, .023, random() * 3, ['#4d8739', '#79a438', '#a2c744', '#aacc56'][i % 4]);
    if (i % 14 === 0 && Math.abs(x) > .55) flower(x * .982, .117 + random() * .044, z * .987, .018 + random() * .012);
  }
  for (let i = 0; i < 18; i++) {
    let a = i * 2.4,
      x = 1.811 * Math.sin(a),
      z = .25 + 1.81 * Math.cos(a),
      length = .33 + .37 * random();
    for (let j = 0; j < 14; j++) {
      let f = j / 14,
        k = j % 2 ? 1 : -1;
      dab(leaves, x + .04 * k + .045 * Math.sin(6 * f), -.12 - length * f, z + .026 * Math.sin(f * 3), .038, .068, .02, .61 * k, j % 3 ? '#779939' : '#b0c444');
    }
  }
  for (let i = 0; i < 480; i++) {
    const a = random() * 6.28,
      r = .85 + random() * .78,
      x = r * Math.sin(a),
      z = .25 + r * Math.cos(a);
    if (Math.abs(x) < .42 || Math.hypot(x, z) < .8) continue;
    for (let j = -1; j <= 1; j++) dab(leaves, x + j * .012, .016, z, .005, .015 + random() * .022, .004, -j * .56, i % 2 ? '#689c33' : '#cae063');
    if (i % 4 === 0) flower(x, .049, z, .011 + random() * .009);
  }
  for (const list of [leaves, petals]) {
    const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), flat ? new T.MeshBasicMaterial() : new T.MeshStandardMaterial(), list.length);
    list.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    mesh.receiveShadow = !flat;
    scene.add(mesh);
    if (list === petals) scene.userData.flowers = mesh;
  }
}
