import * as T from 'three';
import { makeBirdRig } from '../home/RoofVisitor.jsx';
import { yardGate } from '../home/yard.js';
const {
  min,
  max,
  cos,
  sin,
  PI,
  abs
} = Math;
const clamp = x => min(1, max(0, x)),
  smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
const V = (...a) => new T.Vector3(...a);
export function visitors(world, visitor, cat) {
  let bird
  const [x, z] = yardGate({
    cx: 0,
    cz: .25,
    rx: 1.57,
    rz: 1.57,
    gateW: 1.15
  }).a;
  const y = .263 * 1.25,
    post = V(x, y, z);
  const arrive = new T.CubicBezierCurve3(V(-.72, 4.1, -.08), V(-2.22, 1.91, .46), V(-1.52, .57, 1.93), post);
  const leave = new T.CubicBezierCurve3(post, V(-.24, 1.32, 1.94), V(1.15, 2.35, 1.48), V(2.8, 4.3, .3));
  const route = new T.CatmullRomCurve3([[.12, -.97], [-.41, -.948], [-.79, -.84], [-1.054, -.585], [-1.109, -.14], [-1.059, .31], [-.91, .71]].map(([x, z]) => V(x, 0, z)));
  const length = route.getLength();
  function walk(age) {
    visitor.visible = age >= 0 && age < 12;
    if (!visitor.visible) return;
    const u = age < 6 ? age : 12 - age;
    const phase = clamp(u / 4.45),
      f = phase - sin(phase * 2 * PI) * .035;
    const spot = route.getPointAt(f),
      tan = route.getTangentAt(f);
    visitor.position.copy(spot);
    visitor.scale.setScalar(1.45);
    visitor.rotation.y = Math.atan2(tan.x, tan.z) + .5 * smooth((age - 4.15) / .85) + (PI - .5) * smooth((age - 6.64) / 1.04);
    cat.goal.sit = smooth((u - 4.45) / .45);
    cat.goal.eyes = 1;
    cat.goal.headTilt = .19 * sin(3 * age) * cat.goal.sit;
    cat.goal.headYaw = .27 * sin(age * 2) * cat.goal.sit;
    cat.goal.tailWag = .27;
    cat.goal.tailUp = .75;
    cat.speed = length / 4.45 / 1.45 * (1 - .22 * cos(phase * 2 * PI)) * smooth((4.5 - u) / .25);
    cat.phase = (age < 6 ? f : 2 - f) * length / 1.45 / .203 * 2 * PI;
  }
  function hop(age) {
    if (age < 0 || age >= 7.8) {
      if (bird) bird.root.visible = false
      return
    }
    if (!bird) {
      bird = makeBirdRig()
      world.add(bird.root)
      bird.root.scale.setScalar(1.67)
    }
    const { root, flight, perch, wings } = bird
    root.visible = true
    const a = clamp(age / 1.85),
      b = clamp((age - 5.85) / 1.95);
    const flying = a < 1 || b > 0;
    flight.visible = flying;
    perch.visible = !flying;
    const t = a < 1 ? a : b,
      curve = a < 1 ? arrive : leave;
    const dir = curve.getTangent(t);
    root.position.copy(flying ? curve.getPoint(t) : post);
    const land = max(0, 1 - abs(age - 1.94) * 11);
    const chirp = max(0, 1 - abs(age - 3.5) * 1.6);
    root.rotation.set(flying ? -.3 * dir.y : .12 * land - .14 * chirp + .04 * sin(age * 5), flying ? Math.atan2(dir.x, dir.z) : 1.07 - .89 * smooth((age - 2.6) / .42) + .79 * smooth((age - 4.22) / .35), .12 * sin(age * 4.6) * chirp, 'YXZ');
    root.scale.y = 1.67 * (1 - .086 * land + .027 * sin(age * 6));
    wings.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * (.25 + .97 * sin(age * 29)));
  }
  return {
    hop,
    walk
  };
}
