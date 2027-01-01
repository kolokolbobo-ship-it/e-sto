// One car, five stops. Scroll walks the camera round it; the door, glass, wheel and paint all work.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createRegulator } from './regulator.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a, b, t) => a + (b - a) * t;
const DROP = 0.2; // how far the door glass travels, metres

// angle, distance and height of the camera round the car; what it looks at; where that sits on screen
const SHOTS = ['hero', 'glass', 'door', 'paint', 'wheel', 'hub', 'tyre', 'body', 'engine'];
const WIDE = [
  { a: 40, r: 7.3, h: 1.2, x: 0, y: 0.6, z: 0.05, fov: 27, sx: 0.02, sy: 0.19, door: 0, trim: 0, wheel: 0 },
  { a: 72, r: 4.9, h: 1.3, x: 0.9, y: 0.83, z: 0.1, fov: 26, sx: 0.16, sy: 0.13, door: 0, trim: 0, wheel: 0 },
  { a: 146, r: 3.6, h: 1.15, x: 1.72, y: 0.7, z: 0.66, fov: 27, sx: 0.21, sy: 0, door: 1, trim: 1, wheel: 0 },
  { a: 216, r: 9.6, h: 1.9, x: 0, y: 0.55, z: -0.1, fov: 27, sx: 0.2, sy: 0.02, door: 0, trim: 0, wheel: 0 },
  { a: 82, r: 5.5, h: 0.95, x: 1.1, y: 0.56, z: 0.75, fov: 26, sx: 0.25, sy: 0.02, door: 0, trim: 0, wheel: 1 },
  { a: 82, r: 5.5, h: 0.95, x: 1.1, y: 0.56, z: 0.75, fov: 26, sx: 0.25, sy: 0.02, door: 0, trim: 0, wheel: 0 },
  { a: 150, r: 5, h: 0.95, x: 0.95, y: 0.5, z: 0.1, fov: 26, sx: 0.22, sy: 0.03, door: 0, trim: 0, wheel: 1 },
  { a: 122, r: 10.2, h: 1.5, x: 0, y: 0.55, z: -0.1, fov: 27, sx: 0.22, sy: 0.03, door: 0, trim: 0, wheel: 0 },
  { a: 24, r: 6, h: 1.7, x: 0.1, y: 0.6, z: 1.3, fov: 27, sx: 0.22, sy: 0.02, door: 0, trim: 0, wheel: 0 },
];
const TALL = [
  { a: 27, r: 14.6, h: 2.4, x: 0, y: 0.55, z: 0, fov: 27, sx: 0, sy: -0.05, door: 0, trim: 0, wheel: 0 },
  { a: 74, r: 9.6, h: 2.1, x: 0.9, y: 0.7, z: 0.1, fov: 27, sx: 0, sy: -0.1, door: 0, trim: 0, wheel: 0 },
  { a: 146, r: 5.9, h: 1.35, x: 1.8, y: 0.7, z: 0.66, fov: 27, sx: 0, sy: -0.2, door: 1, trim: 1, wheel: 0 },
  { a: 214, r: 17.6, h: 2.8, x: 0, y: 0.5, z: 0, fov: 27, sx: 0, sy: -0.2, door: 0, trim: 0, wheel: 0 },
  { a: 78, r: 9.6, h: 1.4, x: 1.1, y: 0.5, z: 1.0, fov: 27, sx: 0, sy: -0.17, door: 0, trim: 0, wheel: 1 },
  { a: 78, r: 9.6, h: 1.4, x: 1.1, y: 0.5, z: 1.0, fov: 27, sx: 0, sy: -0.17, door: 0, trim: 0, wheel: 0 },
  { a: 146, r: 8, h: 1.3, x: 1.0, y: 0.5, z: 0.1, fov: 27, sx: 0, sy: -0.17, door: 0, trim: 0, wheel: 1 },
  { a: 126, r: 19.5, h: 2.6, x: 0, y: 0.5, z: 0, fov: 27, sx: 0, sy: -0.17, door: 0, trim: 0, wheel: 0 },
  { a: 22, r: 9.6, h: 2.3, x: 0.1, y: 0.6, z: 1.3, fov: 27, sx: 0, sy: -0.17, door: 0, trim: 0, wheel: 0 },
];

// Long soft boxes, as in a car studio: they draw the highlights along the body
function studio(renderer) {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(18, 10, 18), new THREE.MeshBasicMaterial({ color: '#5a5a5a', side: THREE.BackSide }));
  room.position.y = 4;
  s.add(room);
  const box = (w, h, x, y, z, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0.4, 0);
    s.add(m);
  };
  box(2.4, 12, 0, 8, 0, 8);
  box(0.8, 11, 5.2, 6.4, 0, 10);
  box(0.8, 11, -5.2, 6.4, 0, 10);
  box(11, 1.2, 0, 3, 8.6, 5);
  box(11, 1.2, 0, 3, -8.6, 5);
  box(1.4, 5, 8.6, 2, 3.5, 3);
  box(1.4, 5, -8.6, 2, -3.5, 3);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(s, 0.012).texture;
  pmrem.dispose();
  return tex;
}

function blob(w, d, power) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, `rgba(0,0,0,${power})`);
  g.addColorStop(0.55, `rgba(0,0,0,${power * 0.72})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

export async function createCar(canvas, { url, shots = SHOTS, paint, onGlass, onSpots, onProgress } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: car } = await loader.loadAsync(url, (e) => e.total && onProgress?.(e.loaded / e.total));

  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 60);
  const sun = new THREE.DirectionalLight('#ffffff', 1.1);
  sun.position.set(3, 6, 2);
  scene.add(car, sun);
  const ground = blob(3.3, 6.2, 0.75);
  ground.position.set(0, 0.004, -0.02);
  scene.add(ground);
  for (const [x, zz] of [[0.98, 1.49], [-0.98, 1.49], [0.98, -1.31], [-0.98, -1.31]]) {
    const b = blob(0.55, 0.95, 0.85);
    b.position.set(x, 0.006, zz);
    scene.add(b);
  }

  /* Finishes */
  const body = new THREE.MeshPhysicalMaterial({ color: paint, roughness: 0.42, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide });
  const set = {
    Trim: ['#0c0d0f', 0.5, 0.1], 'Interior 1': ['#17181b', 0.8, 0], 'Interior 2': ['#1f2125', 0.75, 0], 'Interior 3 Carmine': ['#33363c', 0.7, 0],
    'Panel Sides': ['#141518', 0.85, 0], Floormat: ['#0e0f11', 0.95, 0], Dashboard: ['#08090a', 0.3, 0], Hardware: ['#c9cdd0', 0.25, 1], Mechanical: ['#8b9297', 0.45, 0.85],
    'Paint 2 Carmine': ['#08090a', 0.22, 0.2], Rim1: ['#8f969b', 0.25, 0.95], Rim2: ['#3c4145', 0.35, 0.9], Brake: ['#d9dcde', 0.3, 0.5], Disc: ['#c9ced1', 0.45, 0.55],
    Tireside: ['#0d0d0e', 0.85, 0], Tiretread: ['#0a0a0b', 0.95, 0], Mirror: ['#cfd6da', 0.04, 1],
  };
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#0e1719', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.25 });
  const doorGlass = new THREE.MeshPhysicalMaterial({ color: '#1f3a3c', roughness: 0.02, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.5 });
  car.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.material.name;
    if (n === 'Paint 1 Carmine') o.material = body;
    else if (n === 'Glass') { o.material = glassMat; o.renderOrder = 4; }
    else if (set[n]) { const [c, r, m] = set[n]; o.material.color.set(c); o.material.roughness = r; o.material.metalness = m; o.material.emissive?.set('#000000'); }
    o.frustumCulled = false;
  });

  /* Moving parts. The model is z-up inside, so local axes are: x across, y to the rear, z up */
  const get = (n) => car.getObjectByName(n);
  const door = get('BodyDoorLColor1');
  const glass = get('BodyDoorLWindow');
  glass.traverse((o) => { if (o.isMesh) o.material = doorGlass; });
  const glassHome = glass.position.clone();
  const inner = get('InteriorDoorL01');
  const covers = ['InteriorDoorL02', 'InteriorDoorL03', 'InteriorDoorL04', 'InteriorDoorL05', 'InteriorDoorL06'].map(get);
  inner.traverse((o) => { if (o.isMesh && o.material.name === 'Interior 1') covers.push(o); });
  const coverHome = covers.map((o) => o.position.clone());
  const doorHome = door.quaternion.clone();
  const up = new THREE.Vector3(0, 0, 1);
  const turn = new THREE.Quaternion();
  const wheel = get('WheelFrontL');
  const wheelHome = wheel.position.clone();
  const wheelTurn = wheel.quaternion.clone();
  const across = new THREE.Vector3(1, 0, 0);
  const brakes = ['WheelFrontLBrakePad', 'WheelFrontLBrakeDisc'].map(get);
  const hubHolder = new THREE.Group(); // the brake stays on the car when the wheel comes off
  wheel.parent.add(hubHolder);
  hubHolder.position.copy(wheel.position);
  hubHolder.quaternion.copy(wheel.quaternion);
  brakes.forEach((b) => hubHolder.add(b));

  const reg = createRegulator();
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry((() => {
    const s = new THREE.Shape();
    s.moveTo(-0.95, 0.02); s.lineTo(0.98, 0.02); s.lineTo(0.86, -0.7); s.quadraticCurveTo(0.8, -1.14, 0.6, -1.14); s.lineTo(-0.62, -1.14); s.quadraticCurveTo(-0.86, -1.1, -0.9, -0.8); s.closePath();
    for (const [x0, y0, x1, y1] of [[-0.38, -0.4, 0.33, -0.16], [-0.36, -1.05, 0.31, -0.86], [0.57, -0.62, 0.78, -0.18], [-0.8, -0.72, -0.6, -0.18]]) {
      const r = 0.06, p = new THREE.Path();
      p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0); p.quadraticCurveTo(x1, y0, x1, y0 + r); p.lineTo(x1, y1 - r); p.quadraticCurveTo(x1, y1, x1 - r, y1); p.lineTo(x0 + r, y1); p.quadraticCurveTo(x0, y1, x0, y1 - r); p.lineTo(x0, y0 + r); p.quadraticCurveTo(x0, y0, x0 + r, y0);
      s.holes.push(p);
    }
    return s;
  })(), { depth: 0.012, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 3 }), new THREE.MeshStandardMaterial({ color: '#c3c9cc', roughness: 0.36, metalness: 0.9 }));
  plate.position.z = -0.03;
  reg.group.add(plate);
  // face the cabin: regulator x runs to the front of the car, y up, z inwards
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0));
  reg.group.quaternion.setFromRotationMatrix(basis);
  reg.group.scale.setScalar(0.6);
  reg.group.position.set(0.835 - 1.09, -0.16 + 0.99, 0.905 - 0.64);
  door.add(reg.group);
  const regHome = reg.group.position.clone();

  /* State */
  const S = { open: 0, cmd: 0, goal: null, fault: null, tilt: 0, vel: 0, clock: 0, part: null, progress: 0, eased: null, drag: 0, dragV: 0, auto: null };
  const target = new THREE.Color(paint);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let wide = true, w = 1, h = 1, raf = 0, last = 0, running = false;

  function resize() {
    w = canvas.clientWidth; h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    wide = w >= 900;
    camera.aspect = w / h;
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  function pose(p) {
    const T = shots.map((n) => (wide ? WIDE : TALL)[SHOTS.indexOf(n)]);
    if (T.length === 1) T.push(T[0]);
    const i = Math.min(T.length - 2, Math.floor(p));
    const t = smooth(clamp((clamp(p - i) - 0.1) / 0.8));
    const q = {};
    for (const k in T[i]) q[k] = mix(T[i][k], T[i + 1][k], t);
    // step back when the window is narrower than the shot was framed for
    q.r *= wide ? clamp(1.6 / camera.aspect, 1, 1.6) : clamp(0.47 / camera.aspect, 0.72, 1.15);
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
      cmd = S.open > S.goal + 0.01 ? 1 : S.open < S.goal - 0.01 ? -1 : 0;
      if (!cmd) { S.open = S.goal; S.goal = null; }
    }
    let v = -cmd * 0.5, wind = cmd, shake = 0; // cmd 1 raises the glass
    if (S.fault === 'dead') { v = 0; wind = 0; }
    if (S.fault === 'hum') v = 0;
    if (S.fault === 'jerk') {
      const gate = Math.sin(S.clock * 9) > 0.1 ? 1.5 : 0.05;
      v *= gate; wind *= gate;
      if (cmd) shake = Math.sin(S.clock * 60) * 0.006;
    }
    if (S.fault === 'drop') {
      if (S.open < 1 || Math.abs(S.vel) > 0.05) {
        S.vel += 5.5 * dt;
        S.open += S.vel * dt;
        if (S.open >= 1) { S.open = 1; S.vel = Math.abs(S.vel) > 0.3 ? -S.vel * 0.28 : 0; }
      }
      v = 0;
    } else S.vel = 0;
    const was = S.open;
    S.open = clamp(S.open + v * dt);
    const wantTilt = S.fault === 'tilt' ? 0.12 * clamp(S.open * 4) : S.fault === 'drop' ? 0.05 : 0;
    S.tilt += (wantTilt - S.tilt) * Math.min(1, dt * 4);
    if (S.open !== was || S.fault === 'hum') {
      reg.drum.rotation.z += wind * dt * 7;
      if (S.fault !== 'hum') reg.rollers.forEach((r, i) => { r.rotation.z += wind * dt * 9 * (i % 2 ? -1 : 1); });
    }
    const sink = S.open * DROP;
    glass.position.set(glassHome.x + sink * 0.18, glassHome.y, glassHome.z - sink);
    glass.rotation.x = S.tilt + shake;
    // the pane turns about its pivot near the hinge, so bring it back to the healthy carriage
    glass.position.z -= Math.sin(S.tilt) * 0.55;
    glass.position.y += Math.sin(S.tilt) * 0.3;
    const y = -(sink / DROP) * 0.62;
    reg.carriages[0].position.y = y;
    reg.carriages[1].position.y = Math.max(-0.84, y - Math.sin(S.tilt) * 1.6);
    reg.carriages[1].rotation.z = S.fault === 'tilt' ? -0.25 : 0;
    onGlass?.(S.open);
  }

  const v3 = new THREE.Vector3();
  const SPOTS = { glass: [0.93, 1.0, 0.1], wheel: [1.14, 0.42, 1.5], paint: [0.25, 0.83, 1.9] };
  const PARTS = { cable: [-0.5, -0.5], rollers: [0.45, -1.085], rails: [0.45, -0.3], carriage: [-0.5, -0.16], motor: [0.3, -0.8] };

  function draw(dt) {
    S.clock += dt;
    mechanics(dt);
    S.eased = S.eased === null || reduce ? S.progress : S.eased + (S.progress - S.eased) * (1 - Math.exp(-9 * dt));
    const q = pose(S.eased);
    if (!S.dragging) { S.drag += S.dragV * dt; S.dragV *= Math.exp(-4 * dt); S.drag *= Math.exp(-1.1 * dt); }
    const ang = ((q.a + S.drag + (reduce ? 0 : Math.sin(S.clock * 0.35) * 1.1)) * Math.PI) / 180;
    camera.position.set(Math.sin(ang) * q.r, q.h, Math.cos(ang) * q.r);
    camera.fov = q.fov;
    camera.lookAt(q.x, q.y, q.z);
    camera.setViewOffset(w, h, -q.sx * w, -q.sy * h, w, h);

    turn.setFromAxisAngle(up, -q.door * 1.18);
    door.quaternion.copy(doorHome).multiply(turn);
    const off = smooth(clamp(q.trim * 1.25 - 0.25));
    covers.forEach((o, i) => {
      o.visible = off < 0.98;
      o.position.copy(coverHome[i]);
      o.position.x -= off * 0.7;
      o.position.z -= off * off * 0.55;
    });
    reg.group.visible = q.trim > 0.02;
    reg.group.position.copy(regHome);
    wheel.position.copy(wheelHome);
    // off the hub first, then it rolls back along the sill
    const roll = smooth(clamp(q.wheel * 1.7 - 0.7)) * 1.25;
    wheel.position.x += smooth(clamp(q.wheel * 1.8)) * 0.42;
    wheel.position.y += roll;
    wheel.quaternion.copy(wheelTurn).premultiply(turn.setFromAxisAngle(across, roll / 0.36));
    body.color.lerp(target, 1 - Math.exp(-5 * dt));
    reg.glow(S.part, S.clock, dt);
    renderer.render(scene, camera);

    if (onSpots) {
      const out = {};
      for (const k in SPOTS) { v3.set(...SPOTS[k]).project(camera); out[k] = [(v3.x * 0.5 + 0.5) * w, (-v3.y * 0.5 + 0.5) * h]; }
      for (const k in PARTS) {
        v3.set(PARTS[k][0], PARTS[k][1] + (k === 'carriage' ? reg.carriages[0].position.y : 0), 0.1);
        reg.group.localToWorld(v3).project(camera);
        out[k] = [(v3.x * 0.5 + 0.5) * w, (-v3.y * 0.5 + 0.5) * h];
      }
      onSpots(out);
    }
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    draw(dt);
  };

  let px = 0, pt = 0;
  canvas.addEventListener('pointerdown', (e) => { S.dragging = true; S.dragV = 0; px = e.clientX; pt = e.timeStamp; canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-dragging'); });
  canvas.addEventListener('pointermove', (e) => {
    if (!S.dragging) return;
    const d = (px - e.clientX) * 0.22;
    S.drag = clamp(S.drag + d, -70, 70);
    S.dragV = clamp(d / Math.max(0.008, (e.timeStamp - pt) / 1000), -140, 140);
    px = e.clientX; pt = e.timeStamp;
  });
  const release = () => { S.dragging = false; canvas.classList.remove('is-dragging'); };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  const demos = {
    dead: { open: 0.35, part: 'motor', steps: [] },
    hum: { open: 0.5, part: 'cable', steps: [[3.2, 1]] },
    jerk: { open: 0.1, part: 'rollers', steps: [[2.4, -1], [5, 1]] },
    tilt: { open: 0.15, part: 'carriage', steps: [[1.4, -1], [2.4, 1]] },
    drop: { open: 0.05, part: 'carriage', steps: [] },
  };
  draw(0.016);
  return {
    press(dir) { S.cmd = dir; if (dir) { S.auto = null; S.goal = null; } },
    setProgress(p) { S.progress = p; },
    setFault(name) { const d = demos[name]; Object.assign(S, { fault: name, goal: null, open: d.open, part: d.part, auto: { t: 0, steps: d.steps } }); reg.snap(name === 'hum'); },
    repair() { Object.assign(S, { fault: null, part: null, auto: null, goal: 0 }); reg.snap(false); },
    setPaint(hex) { target.set(hex); },
    start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    still(p) { S.eased = S.progress = p; draw(0.05); },
  };
}
