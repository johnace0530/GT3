import * as THREE from 'three';

const CARS = [
  { name: 'GT3', m: 1285, wb: 2.68, cgF: 0.45, Iz: 2150, cdA: 0.88, clA: 2.35, tq: 540, red: 8400, cyl: 6, r: [3.12, 2.24, 1.72, 1.38, 1.15, 0.96], fin: 3.44, B: 10.6, C: 1.62, D: 1.48, E: -0.25, col: 0xd9483b, wingH: 0.96 },
  { name: 'TCR', m: 1265, wb: 2.66, cgF: 0.60, Iz: 1920, cdA: 0.78, clA: 1.15, tq: 410, red: 7000, cyl: 4, r: [3.35, 2.18, 1.56, 1.22, 1.00, 0.84], fin: 3.76, B: 9.8, C: 1.58, D: 1.26, E: -0.20, col: 0x2b7de9, wingH: 1.24 }
];
let ci = 0;

const xy = [0, -90, 0, -260, 40, -410, 170, -420, 220, -270, 130, -170, 240, -20, 290, 130, 150, 230, 20, 150];
const pts = [];
for (let i = 0; i < xy.length; i += 2) pts.push(new THREE.Vector3(xy[i], 0, xy[i + 1]));
const curve = new THREE.CatmullRomCurve3(pts, true);
const TW = 14, N = 260, tp = curve.getSpacedPoints(N), tt = tp.map((_, i) => curve.getTangentAt(i / N));

const ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
ren.setSize(window.innerWidth, window.innerHeight);
document.body.prepend(ren.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x88a9c8);
scene.fog = new THREE.FogExp2(0x88a9c8, 0.0022);
const cam = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 650);
scene.add(new THREE.HemisphereLight(0xeef6ff, 0x3b4636, 1.3));
const sun = new THREE.DirectionalLight(0xfff1dc, 1.1);
sun.position.set(60, 120, 40);
scene.add(sun);

const gnd = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.MeshBasicMaterial({ color: 0x2e422b, side: THREE.DoubleSide }));
gnd.rotation.x = -Math.PI / 2;
gnd.position.y = -0.06;
scene.add(gnd);

function strip(hw, y, col) {
  const pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const p = tp[i % N], t = tt[i % N], nx = -t.z, nz = t.x;
    pos.push(p.x - nx * hw, y, p.z - nz * hw, p.x + nx * hw, y, p.z + nz * hw);
  }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })));
}
strip(TW * 0.5 + 1.2, -0.02, 0xb83838);
strip(TW * 0.5, 0, 0x252b33);
strip(0.18, 0.015, 0xe8edf2);

const postGeo = new THREE.BoxGeometry(0.45, 2.2, 0.45);
const postMatW = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
const postMatR = new THREE.MeshBasicMaterial({ color: 0xef4444 });
for (let i = 0; i < N; i += 4) {
  const p = tp[i], t = tt[i], nx = -t.z, nz = t.x;
  const mat = (i % 8 === 0) ? postMatR : postMatW;
  for (const side of [-1, 1]) {
    const m = new THREE.Mesh(postGeo, mat);
    m.position.set(p.x + nx * side * (TW * 0.5 + 2.2), 1.1, p.z + nz * side * (TW * 0.5 + 2.2));
    scene.add(m);
  }
}

const car = new THREE.Group();
const bodyMat = new THREE.MeshLambertMaterial({ color: CARS[0].col });
const darkMat = new THREE.MeshLambertMaterial({ color: 0x161b22 });
const glassMat = new THREE.MeshLambertMaterial({ color: 0x1f3347 });
const tailMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });

const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.48, 4.35), bodyMat);
chassis.position.y = 0.5;
car.add(chassis);
const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.08, 0.45), darkMat);
splitter.position.set(0, 0.24, -2.18);
car.add(splitter);
const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.46, 1.95), glassMat);
cabin.position.set(0, 0.94, 0.15);
car.add(cabin);
const wing = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.06, 0.34), darkMat);
wing.position.set(0, CARS[0].wingH, 2.02);
car.add(wing);
for (const sx of [-0.62, 0.62]) {
  const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.18), darkMat);
  strut.position.set(sx, 0.85, 2.0);
  car.add(strut);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.08), tailMat);
  tail.position.set(sx, 0.56, 2.18);
  car.add(tail);
}

const wGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.28, 16);
wGeo.rotateZ(Math.PI / 2);
const pivots = [], wheels = [];
for (const [wx, wz] of [[-0.96, -1.34], [0.96, -1.34], [-0.96, 1.34], [0.96, 1.34]]) {
  const pv = new THREE.Group();
  pv.position.set(wx, 0.33, wz);
  const wm = new THREE.Mesh(wGeo, darkMat);
  pv.add(wm);
  car.add(pv);
  pivots.push(pv);
  wheels.push(wm);
}
scene.add(car);

const $ = (id) => document.getElementById(id);
let ac = null, osc = null, flt = null, gn = null, mute = false;
function initAud() {
  if (!ac && (window.AudioContext || window.webkitAudioContext)) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    osc = ac.createOscillator();
    flt = ac.createBiquadFilter();
    gn = ac.createGain();
    osc.type = 'sawtooth';
    flt.type = 'lowpass';
    gn.gain.value = 0.0001;
    osc.connect(flt);
    flt.connect(gn);
    gn.connect(ac.destination);
    osc.start();
    $('audBtn').textContent = 'AUDIO: ON';
  }
  if (ac && ac.state === 'suspended') ac.resume();
}
$('audBtn').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (!ac) initAud();
  else { mute = !mute; $('audBtn').textContent = mute ? 'AUDIO: OFF' : 'AUDIO: ON'; }
});

const startYaw = Math.atan2(-tt[0].x, -tt[0].z);
const s = { x: tp[0].x, z: tp[0].z, yaw: startYaw, vx: 0, vz: 0, r: 0, g: 0, rpm: 1200, st: 0, lap: 0, spin: 0 };
const resetCar = () => Object.assign(s, { x: tp[0].x, z: tp[0].z, yaw: startYaw, vx: 0, vz: 0, r: 0, g: 0, rpm: 1200, st: 0, lap: 0, spin: 0 });

const inp = { left: false, right: false, gas: false, brake: false };
for (const k of ['left', 'right', 'gas', 'brake']) {
  const el = $(k);
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); initAud(); inp[k] = true; el.classList.add('on'); });
  el.addEventListener('pointerup', (e) => { e.preventDefault(); inp[k] = false; el.classList.remove('on'); });
  el.addEventListener('pointercancel', (e) => { e.preventDefault(); inp[k] = false; el.classList.remove('on'); });
}
$('up').addEventListener('pointerdown', (e) => { e.preventDefault(); initAud(); s.g = Math.min(5, s.g + 1); });
$('dn').addEventListener('pointerdown', (e) => { e.preventDefault(); initAud(); s.g = Math.max(0, s.g - 1); });
$('carBtn').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  ci = (ci + 1) % CARS.length;
  bodyMat.color.setHex(CARS[ci].col);
  wing.position.y = CARS[ci].wingH;
  e.target.textContent = 'CAR: ' + CARS[ci].name + ' (TAP)';
  resetCar();
});

const pj = (a, fz, c, mu) => { const x = c.B * a; return c.D * mu * Math.sin(c.C * Math.atan(x - c.E * (x - Math.atan(x)))) * fz; };
const DT = 1 / 500;
let acc = 0, last = performance.now(), off = false;

function step() {
  const c = CARS[ci], wR = 0.33, tot = c.r[s.g] * c.fin;
  s.st += (((inp.left ? 1 : 0) - (inp.right ? 1 : 0)) * 0.35 - s.st) * Math.min(1, DT * 9.5);
  s.rpm = Math.max(1200, Math.min(c.red, (Math.max(0, s.vz) / (2 * Math.PI * wR)) * 60 * tot + (inp.gas ? 420 : 0)));
  const rn = s.rpm / c.red;
  const tq = (inp.gas && s.rpm < c.red - 40) ? c.tq * Math.max(0.35, 1 - 1.3 * (rn - 0.68) ** 2) : -45 * rn;
  const down = 0.5 * 1.225 * c.clA * s.vz * s.vz, drag = 0.5 * 1.225 * c.cdA * s.vz * Math.abs(s.vz);
  const a = c.wb * (1 - c.cgF), b = c.wb * c.cgF, mu = off ? 0.58 : 1;
  const fzF = c.m * 9.81 * (b / c.wb) + down * 0.44, fzR = c.m * 9.81 * (a / c.wb) + down * 0.56;
  const vF = Math.max(0.5, s.vz);
  const FyF = pj(s.st - Math.atan2(s.vx + a * s.r, vF), fzF, c, mu);
  const FyR = pj(-Math.atan2(s.vx - b * s.r, vF), fzR, c, mu);
  const maxFx = (c.name === 'TCR' ? fzF : fzR) * c.D * mu;
  const Fx = Math.max(-maxFx, Math.min(maxFx, (tq * tot * 0.91) / wR)) - (inp.brake ? Math.sign(s.vz || 1) * 15000 : 0) - drag;
  s.vz += ((Fx - FyF * Math.sin(s.st)) / c.m + s.vx * s.r) * DT;
  if (s.vz < 0 && !inp.brake) s.vz = 0;
  s.vx += ((FyR + FyF * Math.cos(s.st)) / c.m - s.vz * s.r) * DT;
  s.r += ((a * FyF * Math.cos(s.st) - b * FyR) / c.Iz) * DT;
  const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw);
  s.x += (-sy * s.vz + cy * s.vx) * DT;
  s.z += (-cy * s.vz - sy * s.vx) * DT;
  s.yaw += s.r * DT;
  s.spin -= (s.vz / wR) * DT;
  s.lap += DT;
}

function loop(now) {
  requestAnimationFrame(loop);
  let best = 1e9;
  for (let i = 0; i < N; i += 4) { const dx = s.x - tp[i].x, dz = s.z - tp[i].z; best = Math.min(best, dx * dx + dz * dz); }
  off = best > (TW * 0.55) ** 2;
  acc += Math.min(0.05, (now - last) / 1000);
  last = now;
  while (acc >= DT) { step(); acc -= DT; }
  car.position.set(s.x, 0, s.z);
  car.rotation.set(0, s.yaw, -s.r * 0.05, 'YXZ');
  pivots[0].rotation.y = pivots[1].rotation.y = s.st;
  for (let i = 0; i < 4; i++) wheels[i].rotation.x = s.spin;
  tailMat.color.setHex(inp.brake ? 0xff2a2a : 0x7f1d1d);
  const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw);
  cam.position.set(s.x + sy * 6.4, 2.35, s.z + cy * 6.4);
  cam.lookAt(s.x - sy * 6, 0.85, s.z - cy * 6);
  ren.render(scene, cam);
  if (ac && !mute && ac.state === 'running') {
    const c = CARS[ci], t = ac.currentTime;
    osc.frequency.setTargetAtTime(Math.max(28, (s.rpm / 60) * (c.cyl * 0.5)), t, 0.02);
    flt.frequency.setTargetAtTime(220 + (s.rpm / c.red) * (inp.gas ? 1400 : 500), t, 0.03);
    gn.gain.setTargetAtTime(inp.gas ? 0.09 : 0.03, t, 0.03);
  } else if (gn && mute && ac) gn.gain.setTargetAtTime(0.0001, ac.currentTime, 0.02);
  $('spd').textContent = Math.round(Math.abs(s.vz) * 3.6) + ' KM/H';
  $('gr').textContent = 'G' + (s.g + 1) + ' · ' + Math.round(s.rpm) + ' RPM';
  $('lap').textContent = 'LAP ' + s.lap.toFixed(2) + 's';
}
requestAnimationFrame(loop);
