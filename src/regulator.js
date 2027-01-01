// The window regulator: two rails, a cable loop, a drum and its motor. Built in code, one unit wide per door metre.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const RAIL_A = -0.5;
const RAIL_B = 0.45;
const DRUM = [-0.02, -0.62];
const ALARM = new THREE.Color('#ff3b1f');
const tube = (pts, r, seg = 48) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 10);

export function createRegulator() {
  const std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const M = { rail: std('#3a3f45', 0.35, 0.8), steel: std('#e6e9ea', 0.22, 0.95), white: std('#f1efe8', 0.5), rubber: std('#0c0d0f', 0.7), zinc: std('#aeb6ba', 0.35, 0.9), chrome: std('#e9ecee', 0.15, 1), clip: std('#2f6fe0', 0.45) };
  const reg = new THREE.Group();
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const hot = { rails: M.rail.clone(), cable: M.steel.clone(), rollers: M.white.clone(), carriage: M.zinc.clone(), motor: std('#b9c0c3', 0.38, 0.8) };
  for (const m of Object.values(hot)) m.userData.base = m.color.clone();

  for (const x of [RAIL_A, RAIL_B]) {
    add(reg, new RoundedBoxGeometry(0.1, 1.04, 0.022, 3, 0.008), hot.rails, x, -0.57, 0.03);
    for (const s of [-1, 1]) add(reg, new RoundedBoxGeometry(0.014, 1.0, 0.045, 2, 0.005), hot.rails, x + s * 0.043, -0.57, 0.048);
    for (const y of [-0.16, -0.98]) {
      const b = add(reg, new THREE.CylinderGeometry(0.018, 0.018, 0.02, 6), M.chrome, x, y, 0.048, false);
      b.rotation.x = Math.PI / 2;
    }
  }
  const rollers = [];
  const rollerGeo = new THREE.LatheGeometry([[0.0, -0.016], [0.052, -0.016], [0.056, -0.01], [0.044, 0], [0.056, 0.01], [0.052, 0.016], [0, 0.016]].map((p) => new THREE.Vector2(...p)), 36);
  for (const [x, y] of [[RAIL_A, -0.055], [RAIL_A, -1.085], [RAIL_B, -0.055], [RAIL_B, -1.085]]) {
    const g = new THREE.Group();
    g.position.set(x, y, 0.082);
    const wheel = add(g, rollerGeo, hot.rollers);
    wheel.rotation.x = Math.PI / 2;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const h = add(g, new THREE.CylinderGeometry(0.0075, 0.0075, 0.034, 10), M.rail, Math.cos(a) * 0.028, Math.sin(a) * 0.028, 0, false);
      h.rotation.x = Math.PI / 2;
    }
    const pin = add(g, new THREE.CylinderGeometry(0.014, 0.014, 0.045, 16), M.chrome);
    pin.rotation.x = Math.PI / 2;
    reg.add(g);
    rollers.push(g);
  }

  // cable loop: drum, top A, down rail A, bottom A, across, top B, down rail B, bottom B, drum
  const z = 0.084;
  const cable = new THREE.Group();
  reg.add(cable);
  const [dx, dy] = DRUM;
  const runs = [
    tube([[dx - 0.08, dy + 0.06, z + 0.02], [-0.22, -0.3, z + 0.05], [-0.38, -0.06, z + 0.02], [RAIL_A, -0.003, z]], 0.0075),
    tube([[RAIL_A - 0.02, -1.137, z], [-0.34, -1.1, z + 0.01], [0.02, -0.86, z + 0.06], [0.28, -0.3, z + 0.04], [0.37, -0.05, z + 0.01], [RAIL_B, -0.003, z]], 0.0075, 64),
    tube([[RAIL_B, -1.137, z], [0.34, -1.08, z + 0.02], [0.18, -0.84, z + 0.04], [dx + 0.09, dy - 0.05, z + 0.02]], 0.0075),
  ];
  runs.forEach((g) => add(cable, g, hot.cable));
  // outer sleeves over the free runs
  const sleeves = [
    tube([[-0.15, -0.44, z + 0.045], [-0.24, -0.265, z + 0.05], [-0.34, -0.11, z + 0.03]], 0.017, 30),
    tube([[-0.24, -1.05, z + 0.025], [0.02, -0.86, z + 0.06], [0.28, -0.3, z + 0.04], [0.345, -0.11, z + 0.02]], 0.017, 50),
    tube([[0.31, -1.03, z + 0.025], [0.19, -0.85, z + 0.04], [0.12, -0.74, z + 0.035]], 0.017, 24),
  ];
  sleeves.forEach((g) => add(reg, g, M.rubber));
  [[-0.16, -0.43], [0.335, -0.13], [0.3, -1.015], [-0.22, -1.035]].forEach(([x, y]) => add(reg, new RoundedBoxGeometry(0.05, 0.05, 0.05, 2, 0.01), M.clip, x, y, z + 0.03));
  const straightA = add(cable, new THREE.CylinderGeometry(0.0075, 0.0075, 1.03, 8), hot.cable, RAIL_A + 0.018, -0.57, 0.09);
  add(cable, new THREE.CylinderGeometry(0.0075, 0.0075, 1.03, 8), hot.cable, RAIL_B + 0.018, -0.57, 0.09);
  // what a snapped cable looks like on rail A
  const torn = new THREE.Group();
  torn.visible = false;
  add(torn, tube([[RAIL_A + 0.018, -0.06, 0.09], [RAIL_A + 0.02, -0.2, 0.1], [RAIL_A + 0.07, -0.3, 0.17], [RAIL_A - 0.02, -0.36, 0.22], [RAIL_A - 0.05, -0.28, 0.2]], 0.012), hot.cable);
  add(torn, tube([[RAIL_A + 0.018, -1.08, 0.09], [RAIL_A + 0.01, -0.9, 0.11], [RAIL_A - 0.08, -0.78, 0.19], [RAIL_A - 0.02, -0.7, 0.24], [RAIL_A + 0.06, -0.76, 0.2]], 0.012), hot.cable);
  reg.add(torn);

  // drum and motor
  const drumBox = add(reg, new THREE.CylinderGeometry(0.135, 0.145, 0.06, 40), M.rail, dx, dy, 0.06);
  drumBox.rotation.x = Math.PI / 2;
  const drum = new THREE.Group();
  drum.position.set(dx, dy, 0.098);
  const face = add(drum, new THREE.CylinderGeometry(0.1, 0.1, 0.022, 40), hot.rollers.clone());
  face.rotation.x = Math.PI / 2;
  for (let k = 0; k < 6; k++) {
    const rib = add(drum, new THREE.BoxGeometry(0.07, 0.013, 0.012), M.white, 0, 0, 0.014, false);
    rib.rotation.z = (k / 6) * Math.PI * 2;
    rib.translateX(0.055);
  }
  const hub = add(drum, new THREE.CylinderGeometry(0.022, 0.022, 0.04, 20), M.chrome, 0, 0, 0.012);
  hub.rotation.x = Math.PI / 2;
  reg.add(drum);
  const motor = new THREE.Group();
  motor.position.set(dx, dy, 0.1);
  motor.rotation.z = -0.5;
  add(motor, new RoundedBoxGeometry(0.17, 0.12, 0.08, 4, 0.02), hot.motor, 0.17, 0, -0.005);
  const can = add(motor, new THREE.CapsuleGeometry(0.056, 0.17, 8, 28), hot.motor, 0.37, 0, 0.002);
  can.rotation.z = Math.PI / 2;
  add(motor, new RoundedBoxGeometry(0.1, 0.07, 0.075, 3, 0.012), std('#d9b64a', 0.55), 0.17, 0.085, 0.01);
  reg.add(motor);
  add(reg, tube([[dx + 0.19, dy + 0.0, 0.13], [0.3, -0.5, 0.17], [0.56, -0.42, 0.06], [0.74, -0.12, 0.05], [0.98, -0.14, 0.03]], 0.011), M.rubber);

  const carriages = [RAIL_A, RAIL_B].map((x) => {
    const c = new THREE.Group();
    c.position.x = x;
    add(c, new RoundedBoxGeometry(0.19, 0.14, 0.03, 3, 0.01), hot.carriage, 0, -0.16, 0.082);
    for (const s of [-1, 1]) {
      const b = add(c, new THREE.CylinderGeometry(0.02, 0.02, 0.024, 6), M.chrome, s * 0.055, -0.16, 0.1);
      b.rotation.x = Math.PI / 2;
    }
    reg.add(c);
    return c;
  });

  return {
    group: reg, drum, carriages, rollers,
    snap(on) { torn.visible = on; straightA.visible = !on; },
    // colours the part in question, pulsing
    glow(part, clock, dt) {
      for (const k in hot) {
        const on = part === k ? 0.55 + 0.45 * Math.sin(clock * 5) : 0;
        hot[k].color.lerp(part === k ? ALARM : hot[k].userData.base, Math.min(1, dt * 8));
        hot[k].emissive.copy(ALARM);
        hot[k].emissiveIntensity = on * 0.5;
      }
    },
  };
}
