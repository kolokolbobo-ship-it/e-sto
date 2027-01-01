// The car door. Everything is modelled in code: no textures or model files to download.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TRAVEL = 0.84;
const RAIL_A = -0.5;
const RAIL_B = 0.45;
const DRUM = [-0.02, -0.62];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

// A door-shaped sheet with real curvature: rows follow the left and right edges, z comes from a function.
function sheet({ left, right, bottom, top, radius, z, thick, nx = 64, ny = 56 }) {
  const pos = [];
  const idx = [];
  const at = (i, j, back) => {
    const y = bottom + (top - bottom) * Math.pow(j / ny, 1.7);
    const d = Math.max(0, radius - (y - bottom));
    const inset = radius - Math.sqrt(Math.max(0, radius * radius - d * d));
    const x = mix(left(y) + inset, right(y) - inset, i / nx);
    return [x, y, z(x, y) + (back ? -thick : 0)];
  };
  const w = nx + 1;
  for (const back of [false, true]) {
    const o = pos.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pos.push(...at(i, j, back));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = o + j * w + i, b = a + 1, c = a + w, d = c + 1;
      if (back) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
  }
  const rim = [];
  for (let i = 0; i <= nx; i++) rim.push([i, 0]);
  for (let j = 1; j <= ny; j++) rim.push([nx, j]);
  for (let i = nx - 1; i >= 0; i--) rim.push([i, ny]);
  for (let j = ny - 1; j >= 0; j--) rim.push([0, j]);
  const o = pos.length / 3;
  rim.forEach(([i, j]) => pos.push(...at(i, j, false), ...at(i, j, true)));
  for (let k = 0; k < rim.length - 1; k++) {
    const a = o + k * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function windowPath(p, grow = 0, drop = 0) {
  p.moveTo(-1.02 - grow * 1.5, -drop);
  p.lineTo(-1.0 - grow * 1.5, 0);
  p.bezierCurveTo(-0.72 - grow, 0.34 + grow, -0.46 - grow, 0.66 + grow, -0.2, 0.76 + grow);
  p.bezierCurveTo(0.06, 0.84 + grow, 0.5, 0.84 + grow, 0.8 + grow * 0.4, 0.79 + grow);
  p.bezierCurveTo(0.9 + grow, 0.77 + grow, 0.93 + grow, 0.7 + grow, 0.95 + grow, 0.6);
  p.lineTo(1.05 + grow, 0);
  p.lineTo(1.05 + grow, -drop);
  p.closePath();
  return p;
}

function roundedHole(x0, y0, x1, y1, r) {
  const p = new THREE.Path();
  p.moveTo(x0 + r, y0);
  p.lineTo(x1 - r, y0); p.quadraticCurveTo(x1, y0, x1, y0 + r);
  p.lineTo(x1, y1 - r); p.quadraticCurveTo(x1, y1, x1 - r, y1);
  p.lineTo(x0 + r, y1); p.quadraticCurveTo(x0, y1, x0, y1 - r);
  p.lineTo(x0, y0 + r); p.quadraticCurveTo(x0, y0, x0 + r, y0);
  return p;
}

const tube = (pts, r, seg = 48, tension = 0.5) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension), seg, r, 10);

export const PAINTS = { yellow: '#f2a900', blue: '#1f3c9c', grey: '#62676b', black: '#0c0e12', white: '#eef0ef', red: '#a5121b' };

// Scroll stages: door as driven, mechanism revealed, diagnosis close-up, painted outside.
const WIDE = [
  { ry: -0.5, rx: 0.07, x: 1.16, y: 0.12, s: 1.1, trim: 0, gap: 0 },
  { ry: 0.42, rx: 0.1, x: 1.26, y: 0.14, s: 1.06, trim: 1, gap: 1 },
  { ry: 0.1, rx: 0.03, x: 1.2, y: 0.17, s: 1.17, trim: 1, gap: 0.35 },
  { ry: Math.PI + 0.48, rx: 0.06, x: 1.12, y: 0.12, s: 1.14, trim: 0, gap: 0 },
];
const TALL = [
  { ry: -0.42, rx: 0.06, x: 0.02, y: 0.93, s: 0.41, trim: 0, gap: 0 },
  { ry: 0.35, rx: 0.1, x: 0.02, y: 0.78, s: 0.52, trim: 1, gap: 1 },
  { ry: 0.08, rx: 0.03, x: 0, y: 0.8, s: 0.55, trim: 1, gap: 0.3 },
  { ry: Math.PI + 0.42, rx: 0.06, x: 0, y: 0.76, s: 0.54, trim: 0, gap: 0 },
];

export function createDoor(canvas, { onWindow, onPart } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.9;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  camera.position.set(0, 0, 6.2);

  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(-2.4, 3.2, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.4, bottom: -2.4, near: 1, far: 12 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);

  const std = (color, roughness, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const M = {
    zinc: std('#b9c2c6', 0.42, 0.85),
    rail: std('#20242a', 0.45, 0.5),
    steel: std('#d5dadd', 0.25, 0.95),
    white: std('#eceae2', 0.55),
    rubber: std('#0d0f12', 0.85),
    trim: std('#2c3546', 0.72),
    insert: std('#5d6778', 0.95),
    plastic: std('#10131a', 0.5),
    chrome: std('#dfe3e6', 0.16, 1),
    clip: std('#1e62d0', 0.5),
    paint: new THREE.MeshPhysicalMaterial({ color: PAINTS.yellow, roughness: 0.4, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#7fa9a6', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.8, specularIntensity: 1 }),
  };

  const door = new THREE.Group();
  const spin = new THREE.Group();
  spin.add(door);
  scene.add(spin);
  const add = (parent, geo, mat, x = 0, y = 0, z = 0, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  /* Outer skin */
  const left = (y) => -1.13 + 0.03 * clamp(-y / 1.25);
  const right = (y) => 1.15 + 0.03 * Math.sin(-y * 2.5) - 0.14 * Math.pow(clamp(-y / 1.25), 3);
  const skin = new THREE.Group();
  door.add(skin);
  const skinZ = (x, y) => {
    const bulge = 1 - Math.pow((y + 0.45) / 1.0, 2);
    const line = Math.max(0, 1 - Math.abs(y + 0.2) / 0.2);
    const scoop = Math.exp(-Math.pow((y + 0.96 - x * 0.06) / 0.14, 2));
    return -0.13 - 0.1 * bulge - 0.022 * line * line + 0.026 * scoop;
  };
  add(skin, sheet({ left, right, bottom: -1.26, top: 0, radius: 0.16, thick: 0.015, z: skinZ }), M.paint);
  const handle = add(skin, new THREE.CapsuleGeometry(0.035, 0.3, 8, 20), M.paint, 0.84, -0.17, skinZ(0.84, -0.17) - 0.055);
  handle.rotation.z = Math.PI / 2;
  const cup = add(skin, new THREE.SphereGeometry(0.1, 28, 16), M.plastic, 0.82, -0.17, skinZ(0.82, -0.17) + 0.005);
  cup.scale.set(1.25, 0.62, 0.2);
  add(skin, new RoundedBoxGeometry(2.16, 0.035, 0.03, 3, 0.012), M.rubber, 0.01, 0.005, -0.145);

  /* Window frame */
  const frameShape = windowPath(new THREE.Shape(), 0.085, 0.06);
  frameShape.holes.push(windowPath(new THREE.Path(), 0, 0.04));
  add(door, new THREE.ExtrudeGeometry(frameShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 40 }), M.plastic, 0, 0, -0.1);

  /* Galvanised inner panel */
  const ps = new THREE.Shape();
  ps.moveTo(-1.08, 0);
  ps.lineTo(1.1, 0);
  ps.bezierCurveTo(1.15, -0.5, 1.14, -0.8, 1.0, -1.08);
  ps.quadraticCurveTo(0.95, -1.2, 0.84, -1.2);
  ps.lineTo(-0.96, -1.2);
  ps.quadraticCurveTo(-1.08, -1.2, -1.08, -1.06);
  ps.closePath();
  const speaker = new THREE.Path();
  speaker.absarc(-0.79, -0.9, 0.19, 0, Math.PI * 2, true);
  ps.holes.push(
    roundedHole(-0.39, -0.4, 0.34, -0.15, 0.07),
    roundedHole(-0.37, -1.09, 0.32, -0.86, 0.07),
    roundedHole(0.58, -0.92, 0.96, -0.2, 0.1),
    roundedHole(-0.97, -0.58, -0.62, -0.18, 0.09),
    speaker,
  );
  const panel = new THREE.Group();
  door.add(panel);
  add(panel, new THREE.ExtrudeGeometry(ps, { depth: 0.012, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 3, curveSegments: 24 }), M.zinc, 0, 0, -0.02);
  // pressed ribs and plugs
  [[[-0.34, -0.47, 0.0], [-0.1, -0.455, 0.0], [0.3, -0.47, 0.0]], [[-0.34, -0.79, 0.0], [0, -0.8, 0.0], [0.3, -0.79, 0.0]],
    [[-1.0, -0.66, 0.0], [-0.8, -0.645, 0.0], [-0.6, -0.66, 0.0]], [[0.6, -1.02, 0.0], [0.75, -1.03, 0.0], [0.9, -1.0, 0.0]]]
    .forEach((p) => add(panel, tube(p, 0.014, 24), M.zinc, 0, 0, 0, false));
  const plugs = [[-1.01, -0.1], [-0.3, -0.07], [0.25, -0.07], [1.02, -0.12], [1.03, -0.98], [0.45, -1.145], [-0.45, -1.145], [-1.0, -1.1], [-0.58, -0.09]];
  plugs.forEach(([x, y]) => {
    const c = add(panel, new THREE.CylinderGeometry(0.02, 0.02, 0.012, 16), M.rubber, x, y, 0.006, false);
    c.rotation.x = Math.PI / 2;
  });
  const ring = add(panel, new THREE.TorusGeometry(0.19, 0.016, 12, 48), M.rail, -0.79, -0.9, 0.008);
  const cone = add(panel, new THREE.SphereGeometry(0.18, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.rubber, -0.79, -0.9, -0.05);
  cone.rotation.x = -Math.PI / 2;
  cone.scale.y = 0.4;
  add(panel, new THREE.SphereGeometry(0.06, 24, 12), M.rail, -0.79, -0.9, -0.05).scale.z = 0.5;
  ring.castShadow = false;

  /* Regulator. Parts that can be singled out get their own materials. */
  const reg = new THREE.Group();
  door.add(reg);
  const hot = {
    rails: M.rail.clone(), cable: M.steel.clone(), rollers: M.white.clone(), carriage: M.zinc.clone(), motor: std('#aab1b4', 0.5, 0.7),
  };
  Object.values(hot).forEach((m) => { m.emissive = new THREE.Color('#ff4a00'); m.emissiveIntensity = 0; m.userData.base = m.color.clone(); });
  hot.carriage.color.set('#8e989d');
  hot.carriage.userData.base.set('#8e989d');
  const alarm = new THREE.Color('#ff5a00');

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
  const gear = add(motor, new RoundedBoxGeometry(0.17, 0.12, 0.08, 4, 0.02), hot.motor, 0.17, 0, -0.005);
  const can = add(motor, new THREE.CapsuleGeometry(0.056, 0.17, 8, 28), hot.motor, 0.37, 0, 0.002);
  can.rotation.z = Math.PI / 2;
  add(motor, new RoundedBoxGeometry(0.1, 0.07, 0.075, 3, 0.012), std('#d9b64a', 0.55), 0.17, 0.085, 0.01);
  gear.receiveShadow = true;
  reg.add(motor);
  add(reg, tube([[dx + 0.19, dy + 0.0, 0.13], [0.3, -0.5, 0.17], [0.56, -0.42, 0.06], [0.74, -0.12, 0.05], [0.98, -0.14, 0.03]], 0.011), M.rubber);

  /* Glass and its carriages */
  const glass = new THREE.Group();
  door.add(glass);
  const pane = add(glass, new THREE.ExtrudeGeometry(windowPath(new THREE.Shape(), 0.012, 0.13), { depth: 0.014, bevelEnabled: false, curveSegments: 40 }), M.glass, 0, 0, -0.077, false);
  pane.renderOrder = 5;
  // sky reflection: two soft diagonal streaks
  const gc = document.createElement('canvas');
  gc.width = gc.height = 256;
  const g2 = gc.getContext('2d');
  const gg = g2.createLinearGradient(40, 0, 216, 176);
  [[0, 0], [0.3, 0.05], [0.31, 0.5], [0.5, 0.28], [0.51, 0.04], [0.57, 0.04], [0.58, 0.34], [0.64, 0.26], [0.65, 0], [1, 0]].forEach(([o, a]) => gg.addColorStop(o, `rgba(255,255,255,${a})`));
  g2.fillStyle = gg;
  g2.fillRect(0, 0, 256, 256);
  const streaks = new THREE.CanvasTexture(gc);
  streaks.repeat.set(0.45, 0.9);
  streaks.offset.set(0.48, 0.12);
  const shine = new THREE.Mesh(new THREE.ShapeGeometry(windowPath(new THREE.Shape(), 0.01, 0.1), 40), new THREE.MeshBasicMaterial({ map: streaks, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  shine.position.z = -0.06;
  shine.renderOrder = 7;
  glass.add(shine);
  const tint = add(glass, new RoundedBoxGeometry(2.06, 0.02, 0.018, 2, 0.006), std('#6ea9a2', 0.2, 0, { transparent: true, opacity: 0.8 }), 0.01, -0.125, -0.07, false);
  tint.renderOrder = 6;
  const carriages = [RAIL_A, RAIL_B].map((x) => {
    const c = new THREE.Group();
    c.position.x = x;
    add(c, new RoundedBoxGeometry(0.17, 0.13, 0.026, 3, 0.01), hot.carriage, 0, -0.16, 0.082);
    add(c, new RoundedBoxGeometry(0.15, 0.08, 0.12, 3, 0.012), hot.carriage, 0, -0.105, 0.0);
    for (const s of [-1, 1]) {
      const b = add(c, new THREE.CylinderGeometry(0.02, 0.02, 0.022, 6), M.chrome, s * 0.05, -0.16, 0.1, false);
      b.rotation.x = Math.PI / 2;
    }
    door.add(c);
    return c;
  });

  /* Interior trim with the switch you can press */
  const trim = new THREE.Group();
  door.add(trim);
  const trimZ = (x, y) => 0.19 + 0.035 * Math.sin(clamp(-y / 1.2) * Math.PI) + 0.06 * Math.exp(-Math.pow((y + 0.97) / 0.17, 2)) * clamp((x + 0.95) * 3) - 0.05 * Math.exp(-Math.pow((y + 0.3) / 0.11, 2));
  add(trim, sheet({ left: (y) => left(y) + 0.03, right: (y) => right(y) - 0.04, bottom: -1.22, top: 0.035, radius: 0.17, thick: 0.05, z: trimZ }), M.trim);
  add(trim, sheet({ left: () => -0.72, right: () => 0.98, bottom: -0.4, top: -0.14, radius: 0.1, thick: 0.01, z: (x, y) => trimZ(x, y) + 0.012, nx: 40, ny: 16 }), M.insert);
  add(trim, new RoundedBoxGeometry(2.1, 0.05, 0.09, 4, 0.02), M.plastic, 0.01, 0.025, 0.15);
  add(trim, new RoundedBoxGeometry(1.3, 0.24, 0.1, 5, 0.045), M.trim, 0.2, -0.98, 0.285);
  add(trim, new RoundedBoxGeometry(1.18, 0.02, 0.06, 3, 0.008), M.rubber, 0.2, -0.858, 0.285, false);
  const stitch = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0035, 0.018, 3, 6), std('#ffc20e', 0.6), 64);
  const sm = new THREE.Matrix4();
  for (let k = 0; k < 64; k++) {
    const x = -0.66 + k * 0.0252;
    stitch.setMatrixAt(k, sm.makeRotationZ(Math.PI / 2).setPosition(x, -0.115, trimZ(x, -0.115) + 0.003));
  }
  trim.add(stitch);
  const arm = new THREE.Group();
  arm.position.set(0.12, -0.5, 0.31);
  arm.rotation.z = -0.05;
  add(arm, new RoundedBoxGeometry(1.45, 0.15, 0.24, 6, 0.06), M.trim);
  const bank = add(arm, new RoundedBoxGeometry(0.52, 0.03, 0.17, 4, 0.014), M.plastic, -0.36, 0.08, 0.015);
  bank.rotation.x = 0.3;
  const switches = [];
  for (const i of [0, 1]) {
    const k = new THREE.Group();
    k.position.set(-0.46 + i * 0.2, 0.105, 0.03);
    k.rotation.x = 0.3;
    const cap = add(k, new RoundedBoxGeometry(0.15, 0.035, 0.1, 4, 0.013), std('#2b323e', 0.4));
    const led = add(k, new THREE.BoxGeometry(0.05, 0.004, 0.012), std('#ffffff', 0.4, 0, { emissive: '#ffb400', emissiveIntensity: 1.5 }), 0, 0.019, -0.02, false);
    cap.userData.switch = true;
    led.userData.switch = true;
    arm.add(k);
    switches.push(k);
  }
  trim.add(arm);
  const pull = add(trim, tube([[0.5, -0.29, 0.2], [0.55, -0.285, 0.25], [0.72, -0.28, 0.25], [0.77, -0.28, 0.2]], 0.018, 32), M.chrome);
  pull.castShadow = true;
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0085, 8, 6), M.rubber, 260);
  const m4 = new THREE.Matrix4();
  let n = 0;
  for (let i = 0; n < 260; i++) {
    const r = 0.0112 * Math.sqrt(i), a = i * 2.39996;
    const x = -0.79 + Math.cos(a) * r, y = -0.9 + Math.sin(a) * r;
    dots.setMatrixAt(n++, m4.makeTranslation(x, y, trimZ(x, y) + 0.003));
  }
  trim.add(dots);
  add(trim, new THREE.TorusGeometry(0.19, 0.008, 10, 56), M.chrome, -0.79, -0.9, trimZ(-0.79, -0.9) + 0.006, false);

  /* Soft contact shadow */
  const sc = document.createElement('canvas');
  sc.width = 256; sc.height = 64;
  const ctx = sc.getContext('2d');
  ctx.scale(1, 0.25);
  const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(16,24,43,.55)');
  grad.addColorStop(1, 'rgba(16,24,43,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.34), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  ground.position.set(0, -1.38, 0);
  const groundHolder = new THREE.Group();
  groundHolder.add(ground);
  scene.add(groundHolder);

  /* State */
  const S = { open: 0.0, cmd: 0, goal: null, fault: null, tilt: 0, vel: 0, clock: 0, highlight: null, progress: 0, dragX: 0, dragV: 0, auto: null };
  const paint = new THREE.Color(PAINTS.yellow);
  let wide = true;
  let running = false;
  let last = 0;
  let raf = 0;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    wide = w >= 900;
  }

  function pose(p) {
    const T = wide ? WIDE : TALL;
    const i = Math.min(T.length - 2, Math.floor(p));
    const raw = clamp(p - i);
    const t = smooth(clamp((raw - 0.12) / 0.76));
    const a = T[i], b = T[i + 1];
    const q = {};
    for (const k in a) q[k] = mix(a[k], b[k], t);
    // keep the door inside narrow landscape windows
    if (wide) { const f = clamp(camera.aspect / 1.7, 0.7, 1); q.s *= f; q.x *= f; }
    return q;
  }

  function mechanics(dt) {
    let cmd = S.cmd;
    if (S.auto) {
      S.auto.t += dt;
      const step = S.auto.steps.find((s) => S.auto.t < s[0]);
      if (step) cmd = cmd || step[1]; else S.auto = null;
    }
    if (!cmd && S.goal !== null) {
      cmd = S.open > S.goal + 0.004 ? 1 : S.open < S.goal - 0.004 ? -1 : 0;
      if (!cmd) S.goal = null;
    }
    // cmd: 1 raises the glass, -1 lowers it
    let v = -cmd * 0.42;
    let turn = cmd;
    let shake = 0;
    if (S.fault === 'dead') { v = 0; turn = 0; }
    if (S.fault === 'hum') { v = 0; }
    if (S.fault === 'jerk') {
      const gate = Math.sin(S.clock * 9) > 0.1 ? 1.5 : 0.05;
      v *= gate;
      if (cmd) shake = Math.sin(S.clock * 60) * 0.006;
      turn *= gate;
    }
    if (S.fault === 'drop') {
      if (S.open < 1 || Math.abs(S.vel) > 0.05) {
        S.vel += 5.5 * dt;
        S.open += S.vel * dt;
        if (S.open >= 1) { S.open = 1; S.vel = Math.abs(S.vel) > 0.3 ? -S.vel * 0.28 : 0; }
      }
      v = 0;
    } else S.vel = 0;
    const before = S.open;
    S.open = clamp(S.open + v * dt);
    const moved = S.open !== before;
    const wantTilt = S.fault === 'tilt' ? 0.13 * clamp(S.open * 4) : S.fault === 'drop' ? 0.05 : 0;
    S.tilt += (wantTilt - S.tilt) * Math.min(1, dt * 4);
    if (moved || S.fault === 'hum') {
      drum.rotation.z += turn * dt * 7;
      const dir = S.fault === 'hum' ? 0 : turn;
      rollers.forEach((r, i) => { r.rotation.z += dir * dt * 9 * (i % 2 ? -1 : 1); });
    }
    const y = -S.open * TRAVEL;
    glass.position.set(shake * 0.5, y, 0);
    // tilt about the healthy carriage
    glass.rotation.z = -S.tilt + shake;
    glass.position.y += Math.sin(S.tilt) * RAIL_A;
    carriages[0].position.y = y;
    carriages[1].position.y = Math.max(-TRAVEL - 0.04, y - Math.sin(S.tilt) * (RAIL_B - RAIL_A));
    carriages[1].rotation.z = S.fault === 'tilt' ? -0.25 : 0;
    const press = cmd * 0.22;
    switches.forEach((k, i) => { k.rotation.x += ((0.3 + (i === 0 ? press : 0)) - k.rotation.x) * Math.min(1, dt * 18); });
    onWindow?.(S.open, cmd, moved);
  }

  const anchors = {
    cable: new THREE.Vector3(RAIL_A, -0.4, 0.1), rollers: new THREE.Vector3(RAIL_B, -1.085, 0.11), rails: new THREE.Vector3(RAIL_B, -0.47, 0.07),
    carriage: new THREE.Vector3(RAIL_A, -0.16, 0.1), motor: new THREE.Vector3(0.31, -0.8, 0.14),
  };
  const v3 = new THREE.Vector3();

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    S.clock += dt;
    mechanics(dt);

    const q = pose(S.progress);
    if (!S.dragging) { S.dragX += S.dragV * dt; S.dragV *= Math.exp(-4 * dt); S.dragX *= Math.exp(-0.9 * dt); }
    const idle = reduce ? 0 : Math.sin(S.clock * 0.5) * 0.035;
    spin.position.set(q.x, q.y, 0);
    spin.scale.setScalar(q.s);
    spin.rotation.set(q.rx, q.ry + S.dragX + idle, 0);
    groundHolder.position.set(q.x, q.y, 0);
    groundHolder.scale.setScalar(q.s);
    ground.scale.x = 0.45 + 0.55 * Math.abs(Math.cos(spin.rotation.y));
    skin.position.z = -0.42 * q.gap;
    trim.position.set(1.9 * q.trim * q.trim, -0.5 * q.trim * q.trim, 0.9 * q.trim);
    trim.rotation.set(0, -0.9 * q.trim, -0.35 * q.trim);
    const fade = 1 - clamp((q.trim - 0.45) / 0.45);
    trim.visible = fade > 0.01;
    trim.scale.setScalar(0.25 + 0.75 * smooth(fade));
    M.paint.color.lerp(paint, Math.min(1, dt * 6));
    for (const k in hot) {
      const on = S.highlight === k ? 0.32 + 0.22 * Math.sin(S.clock * 5) : 0;
      hot[k].color.lerp(S.highlight === k ? alarm : hot[k].userData.base, Math.min(1, dt * 8));
      hot[k].emissiveIntensity += (on - hot[k].emissiveIntensity) * Math.min(1, dt * 8);
    }
    renderer.render(scene, camera);
    if (onPart) {
      door.updateWorldMatrix(true, false);
      for (const k in anchors) {
        v3.copy(anchors[k]);
        if (k === 'carriage') v3.y += carriages[0].position.y;
        door.localToWorld(v3).project(camera);
        onPart(k, (v3.x * 0.5 + 0.5) * canvas.clientWidth, (-v3.y * 0.5 + 0.5) * canvas.clientHeight);
      }
    }
  }

  /* Pointer: press the switch in the armrest, or turn the door */
  const ray = new THREE.Raycaster();
  const nd = new THREE.Vector2();
  const hitSwitch = (e) => {
    const r = canvas.getBoundingClientRect();
    nd.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(nd, camera);
    if (!trim.visible) return 0;
    const hit = ray.intersectObject(door, true)[0];
    if (!hit?.object.userData.switch) return 0;
    return hit.object.parent.worldToLocal(hit.point.clone()).z < 0 ? 1 : -1;
  };
  let px = 0, pt = 0;
  canvas.addEventListener('pointerdown', (e) => {
    const s = hitSwitch(e);
    canvas.setPointerCapture(e.pointerId);
    if (s) { S.cmd = s; S.auto = null; S.goal = null; return; }
    S.dragging = true; S.dragV = 0; px = e.clientX; pt = e.timeStamp;
    canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (S.dragging) {
      const d = (e.clientX - px) * 0.007;
      S.dragX += d;
      S.dragV = d / Math.max(0.008, (e.timeStamp - pt) / 1000);
      px = e.clientX; pt = e.timeStamp;
    } else if (!S.cmd && e.pointerType === 'mouse') canvas.classList.toggle('on-switch', !!hitSwitch(e));
  });
  const release = () => { S.dragging = false; S.cmd = 0; S.dragV = clamp(S.dragV, -3, 3); canvas.classList.remove('is-dragging'); };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  new ResizeObserver(resize).observe(canvas);
  resize();

  const demos = {
    dead: { open: 0.35, part: 'motor', steps: [] },
    hum: { open: 0.5, part: 'cable', steps: [[3.2, 1]] },
    jerk: { open: 0.1, part: 'rollers', steps: [[2.6, -1], [5.4, 1]] },
    tilt: { open: 0.15, part: 'carriage', steps: [[1.4, -1], [2.6, 1]] },
    drop: { open: 0.1, part: 'carriage', steps: [] },
  };
  return {
    press(dir) { S.cmd = dir; if (dir) { S.auto = null; S.goal = null; } },
    setProgress(p) { S.progress = p; },
    setFault(name) {
      S.fault = name; S.goal = null;
      const d = demos[name];
      S.open = d.open; S.highlight = d.part;
      S.auto = { t: 0, steps: d.steps };
      straightA.visible = name !== 'hum';
      torn.visible = name === 'hum';
    },
    repair() { S.fault = null; S.highlight = null; S.auto = null; S.goal = 0; torn.visible = false; straightA.visible = true; },
    highlight(part) { S.highlight = part; },
    setPaint(hex) { paint.set(hex); },
    start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    intro() { if (!reduce) { S.open = 0.75; S.goal = 0; } },
  };
}
