let scene, camera, renderer, clock;
let doorGroup, doorPanel, doorFrame;
let lantern, lanternLight, ambientLight, fireLight;
let gameRunning = false;
let gameOver = false;
let survived = false;
const STATE = { resistance: 100, doorAngle: 0, pressure: 0, time: 0, phase: 1, shakeIntensity: 0, lightFlicker: 1, lastClickTime: 0, clickHeat: 0, impactQueue: [], eventCooldown: 0, chantTimer: 0, handTimer: 0, windowShadows: [], faceFlash: 0, winTime: 90 };
let hands = [];
let scratchMarks = [];
let windowObjects = { left: null, right: null };
let shadowSprites = [];
let eyeSprites = [];
let ritualSymbols = [];
let cracks = [];
let audioCtx = null;
function initThree() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050302);
  scene.fog = new THREE.FogExp2(0x0a0502, 0.18);
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.01, 60);
  camera.position.set(0, 1.65, 2.2);
  camera.lookAt(0, 1.4, 0);
  renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gameCanvas'), antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.6;
  clock = new THREE.Clock();
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}
function woodMat(color = 0x3d2010, rough = .9, metal = 0) { return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); }
function buildCabin() {
  const floorGeo = new THREE.PlaneGeometry(8, 12);
  const floorMat = woodMat(0x1a0d06, .95);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 2);
  floor.receiveShadow = true;
  scene.add(floor);
  for (let i = -3; i <= 3; i++) {
    const plankGeo = new THREE.BoxGeometry(.02, .01, 12);
    const plank = new THREE.Mesh(plankGeo, woodMat(0x0f0804, 1));
    plank.position.set(i * 1.15, .001, 2);
    scene.add(plank);
  }
  const wallMat = woodMat(0x221208, .95);
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), wallMat);
  backWall.position.set(0, 2.5, 8);
  backWall.rotation.y = Math.PI;
  backWall.receiveShadow = true;
  scene.add(backWall);
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), wallMat);
  leftWall.position.set(-4, 2.5, 2);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.receiveShadow = true;
  scene.add(leftWall);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), wallMat);
  rightWall.position.set(4, 2.5, 2);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.receiveShadow = true;
  scene.add(rightWall);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(8, 12), woodMat(0x120903, 1));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 5, 2);
  ceiling.receiveShadow = true;
  scene.add(ceiling);
  for (let i = -2; i <= 2; i++) {
    const beamGeo = new THREE.BoxGeometry(.18, .18, 8);
    const beam = new THREE.Mesh(beamGeo, woodMat(0x1e0e07, .92));
    beam.position.set(i * 1.8, 4.85, 2);
    beam.castShadow = true;
    scene.add(beam);
  }
  buildFrontWall();
  buildRitualSymbols();
  buildFurniture();
}
function buildFrontWall() {
  const wallMat = woodMat(0x1e0f07, .96);
  const leftPanel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5, .18), wallMat);
  leftPanel.position.set(-2.8, 2.5, 0);
  leftPanel.castShadow = true;
  leftPanel.receiveShadow = true;
  scene.add(leftPanel);
  const rightPanel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5, .18), wallMat);
  rightPanel.position.set(2.8, 2.5, 0);
  rightPanel.castShadow = true;
  rightPanel.receiveShadow = true;
  scene.add(rightPanel);
  const topPanel = new THREE.Mesh(new THREE.BoxGeometry(8, 1.4, .18), wallMat);
  topPanel.position.set(0, 4.3, 0);
  topPanel.castShadow = true;
  topPanel.receiveShadow = true;
  scene.add(topPanel);
  for (let s of [-1, 1]) {
    const low = new THREE.Mesh(new THREE.BoxGeometry(1.4, .9, .18), wallMat);
    low.position.set(s * 2.8, .45, 0);
    scene.add(low);
    buildWindow(s * 2.8);
  }
  const doorBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, .1, .18), wallMat);
  doorBase.position.set(0, .05, 0);
  scene.add(doorBase);
  buildDoor();
}
function buildWindow(x) {
  const frameMat = woodMat(0x2a1408, .88);
  const windowH = 1.4;
  const windowW = 1.4;
  for (let [w, h, px, py] of [[windowW + .1, .08, 0, windowH / 2], [windowW + .1, .08, 0, -windowH / 2], [.08, windowH, -windowW / 2, 0], [.08, windowH, windowW / 2, 0]]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .12), frameMat);
    f.position.set(x + px, 1.9 + py, 0);
    scene.add(f);
  }
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a1520, transparent: true, opacity: .55, roughness: .05, metalness: .1 });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(windowW - .05, windowH - .05), glassMat);
  glass.position.set(x, 1.9, .01);
  scene.add(glass);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(windowW - .1, .06, .08), frameMat);
  crossH.position.set(x, 1.9, .02);
  scene.add(crossH);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(.06, windowH - .1, .08), frameMat);
  crossV.position.set(x, 1.9, .02);
  scene.add(crossV);
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(windowW - .1, windowH - .1), new THREE.MeshStandardMaterial({ color: 0x000000, transparent: true, opacity: 0 }));
  shadowPlane.position.set(x, 1.9, .015);
  scene.add(shadowPlane);
  if (x < 0) windowObjects.left = shadowPlane;
  else windowObjects.right = shadowPlane;
}
function buildDoor() {
  doorGroup = new THREE.Group();
  doorGroup.position.set(-.75, 0, 0);
  scene.add(doorGroup);
  doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.2, .1), woodMat(0x2d1509, .88));
  doorPanel.position.set(.75, 1.6, 0);
  doorPanel.castShadow = true;
  doorPanel.receiveShadow = true;
  doorGroup.add(doorPanel);
  for (let [px, py, pw, ph] of [[.75, 2.5, 1.1, .5], [.75, 1.8, 1.1, .5], [.75, 1.0, 1.1, .65]]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, .04), woodMat(0x241006, .9));
    panel.position.set(px, py, .065);
    doorGroup.add(panel);
  }
  const knobGeo = new THREE.SphereGeometry(.06, 12, 12);
  const knobMat = new THREE.MeshStandardMaterial({ color: 0x8b6914, roughness: .4, metalness: .7 });
  const knob = new THREE.Mesh(knobGeo, knobMat);
  knob.position.set(1.35, 1.6, .1);
  doorGroup.add(knob);
  const frameMat = woodMat(0x3a1a08, .85);
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.7, .15, .22), frameMat);
  frameTop.position.set(0, 3.28, 0);
  scene.add(frameTop);
  const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(.12, 3.4, .22), frameMat);
  frameLeft.position.set(-.84, 1.6, 0);
  scene.add(frameLeft);
  const frameRight = new THREE.Mesh(new THREE.BoxGeometry(.12, 3.4, .22), frameMat);
  frameRight.position.set(.84, 1.6, 0);
  scene.add(frameRight);
}
function buildFurniture() {
  const tableMat = woodMat(0x2a1008, .92);
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.4, .08, .8), tableMat);
  tableTop.position.set(-2.5, .85, 4);
  tableTop.castShadow = true;
  scene.add(tableTop);
  for (let [x, z] of [[-3.1, 3.65], [-1.9, 3.65], [-3.1, 4.35], [-1.9, 4.35]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(.08, .85, .08), tableMat);
    leg.position.set(x, .42, z);
    scene.add(leg);
  }
  buildLantern(-2.5, .9, 4);
  const chair = new THREE.Mesh(new THREE.BoxGeometry(.7, .06, .7), tableMat);
  chair.position.set(-2.5, .55, 4.8);
  scene.add(chair);
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(.7, .8, .06), tableMat);
  chairBack.position.set(-2.5, .95, 5.13);
  scene.add(chairBack);
  for (let i = 0; i < 3; i++) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(.5 + Math.random() * .3, .4 + Math.random() * .4, .5 + Math.random() * .2), woodMat(0x1e0c06, .96));
    box.position.set(2.8, box.geometry.parameters.height / 2, 3 + i * .7);
    scene.add(box);
  }
}
function buildLantern(x, y, z) {
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, .12, 8), new THREE.MeshStandardMaterial({ color: 0x4a3010, roughness: .6, metalness: .5 }));
  lanternBase.position.set(x, y, z);
  scene.add(lanternBase);
  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .2, 8), new THREE.MeshStandardMaterial({ color: 0xff8800, transparent: true, opacity: .6, emissive: 0xff6600, emissiveIntensity: 1 }));
  lanternGlass.position.set(x, y + .16, z);
  scene.add(lanternGlass);
  lanternLight = new THREE.PointLight(0xff8822, 2.5, 8, 2);
  lanternLight.position.set(x, y + .2, z);
  lanternLight.castShadow = true;
  scene.add(lanternLight);
  fireLight = new THREE.PointLight(0xff5500, 1.2, 6, 2);
  fireLight.position.set(x + .3, y + .4, z - .5);
  scene.add(fireLight);
  ambientLight = new THREE.AmbientLight(0x0a0502, .3);
  scene.add(ambientLight);
  const moonLight = new THREE.DirectionalLight(0x1a2a3a, .15);
  moonLight.position.set(0, 5, -5);
  scene.add(moonLight);
}
function buildRitualSymbols() {
  const symbolMat = new THREE.MeshStandardMaterial({ color: 0x8b0000, roughness: 1, emissive: 0x3a0000, emissiveIntensity: .3 });
  const positions = [[-1.5, 2.8, 7.96], [1.5, 2.2, 7.96], [0, 3.5, 7.96], [-2.5, 1.8, 7.96], [2.5, 3.0, 7.96]];
  for (let [x, y, z] of positions) {
    const sym = new THREE.Mesh(new THREE.PlaneGeometry(.25 + Math.random() * .3, .25 + Math.random() * .3), symbolMat);
    sym.position.set(x, y, z);
    sym.rotation.z = (Math.random() - .5) * .5;
    scene.add(sym);
    ritualSymbols.push(sym);
  }
  const pentMat = new THREE.LineBasicMaterial({ color: 0x6b0000 });
  const angles = [0, 1, 2, 3, 4].map(i => (i * 4 * Math.PI / 5) - Math.PI / 2);
  const pts = angles.map(a => new THREE.Vector3(Math.cos(a) * .3, Math.sin(a) * .3, 0));
  pts.push(pts[0]);
  const pentGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const pent = new THREE.Line(pentGeo, pentMat);
  pent.position.set(-3.95, 2.2, 3);
  pent.rotation.y = Math.PI / 2;
  scene.add(pent);
}
function createHand(side) {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x1a0a05, roughness: .95 });
  const palm = new THREE.Mesh(new THREE.BoxGeometry(.14, .2, .06), skinMat);
  group.add(palm);
  for (let i = -2; i <= 2; i++) {
    const fingerLen = .18 + Math.random() * .08;
    const finger = new THREE.Mesh(new THREE.BoxGeometry(.035, fingerLen, .04), skinMat);
    finger.position.set(i * .04, .1 + fingerLen / 2, 0);
    finger.rotation.z = (Math.random() - .5) * .3;
    group.add(finger);
    const nail = new THREE.Mesh(new THREE.BoxGeometry(.025, .04, .035), new THREE.MeshStandardMaterial({ color: 0x0d0805, roughness: .7 }));
    nail.position.set(i * .04, .1 + fingerLen + .02, 0);
    group.add(nail);
  }
  group.position.set(side * .35, 1.2 + Math.random() * .8, -.04);
  group.rotation.z = side * (.3 + Math.random() * .4);
  group.visible = false;
  scene.add(group);
  hands.push({ mesh: group, side, timer: 0, active: false });
  return group;
}
function initAudio() { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { console.warn('AudioContext não disponível'); } }
function resumeAudio() { if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume(); }
function playBang(intensity = 1) {
  if (!audioCtx) return;
  const duration = .18 + intensity * .12;
  const bufferSize = audioCtx.sampleRate * duration;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) { data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.5); }
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 200 + intensity * 150;
  const gain = audioCtx.createGain();
  gain.gain.value = 1.5 * intensity;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  src.start();
}
function playCreak() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(80 + Math.random() * 60, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(40 + Math.random() * 30, audioCtx.currentTime + .4);
  gain.gain.setValueAtTime(.06, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + .5);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + .5);
}
function playBreath(anxious = false) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = anxious ? 600 : 400;
  filter.Q.value = 2;
  osc.type = 'sawtooth';
  osc.frequency.value = anxious ? 180 : 140;
  gain.gain.setValueAtTime(0, audioCtx.currentTime);
  gain.gain.linearRampToValueAtTime(anxious ? .04 : .025, audioCtx.currentTime + .3);
  gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 1.2);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 1.3);
}
function playScratch() {
  if (!audioCtx) return;
  const bufferSize = audioCtx.sampleRate * .6;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  let phase = 0;
  for (let i = 0; i < bufferSize; i++) { phase += (.05 + Math.sin(i / bufferSize * Math.PI) * .03); data[i] = Math.sin(phase * 20) * (Math.random() > .98 ? 1 : .2) * Math.sin(i / bufferSize * Math.PI) * .3; }
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 3000;
  const gain = audioCtx.createGain();
  gain.gain.value = .5;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  src.start();
}
let chantNode = null;
let chantGain = null;
function startChant() {
  if (!audioCtx || chantNode) return;
  chantGain = audioCtx.createGain();
  chantGain.gain.value = 0;
  chantGain.connect(audioCtx.destination);
  const oscs = [];
  for (let freq of [55, 82.5, 110, 165, 220]) {
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = audioCtx.createGain();
    g.gain.value = freq < 100 ? .06 : .02;
    osc.connect(g);
    g.connect(chantGain);
    osc.start();
    oscs.push(osc);
  }
  chantNode = oscs;
  chantGain.gain.linearRampToValueAtTime(.4, audioCtx.currentTime + 3);
}
function setChantVolume(vol) { if (chantGain) { chantGain.gain.cancelScheduledValues(audioCtx.currentTime); chantGain.gain.linearRampToValueAtTime(vol * .5, audioCtx.currentTime + 1); } }
function playJumpscare() {
  if (!audioCtx) return;
  const freqs = [440, 466, 523, 554, 622, 659];
  for (let f of freqs) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = f * 2;
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + 2.5);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 2.6);
  }
  const bufferSize = audioCtx.sampleRate * 2;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  const gain = audioCtx.createGain();
  gain.gain.value = 1.2;
  src.connect(gain);
  gain.connect(audioCtx.destination);
  src.start();
}
function playVictoryAmbience() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 220;
  gain.gain.setValueAtTime(.05, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + 4);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 4);
}
const cursorEl = document.getElementById('cursor');
document.addEventListener('mousemove', e => { cursorEl.style.left = e.clientX + 'px'; cursorEl.style.top = e.clientY + 'px'; });
document.addEventListener('mousedown', e => {
  if (!gameRunning || gameOver) return;
  resumeAudio();
  cursorEl.classList.add('pressing');
  const now = performance.now();
  const delta = now - STATE.lastClickTime;
  STATE.lastClickTime = now;
  const clickPower = Math.max(4, 12 - STATE.phase * 2);
  STATE.resistance = Math.min(100, STATE.resistance + clickPower);
  STATE.clickHeat = Math.min(1, STATE.clickHeat + .08);
  STATE.shakeIntensity = Math.max(STATE.shakeIntensity, .005);
  playCreak();
});
document.addEventListener('mouseup', () => { cursorEl.classList.remove('pressing'); });
function update(delta) {
  STATE.time += delta;
  const oldPhase = STATE.phase;
  if (STATE.time < 20) STATE.phase = 1;
  else if (STATE.time < 45) STATE.phase = 2;
  else if (STATE.time < 70) STATE.phase = 3;
  else STATE.phase = 4;
  if (STATE.phase !== oldPhase) { playBang(1.5); updatePhaseLabel(); }
  const basePressure = 4 + STATE.phase * 5;
  const randomSpike = Math.sin(STATE.time * .7) > .8 ? 15 : 0;
  STATE.pressure = basePressure + randomSpike;
  const heatPenalty = STATE.clickHeat * 2;
  STATE.resistance -= (STATE.pressure + heatPenalty) * delta;
  STATE.resistance = Math.max(0, Math.min(100, STATE.resistance));
  STATE.clickHeat = Math.max(0, STATE.clickHeat - delta * .4);
  setChantVolume(Math.min(1, STATE.time / 30 + (1 - STATE.resistance / 100) * .5));
  const targetAngle = ((100 - STATE.resistance) / 100) * .6;
  STATE.doorAngle += (targetAngle - STATE.doorAngle) * delta * 2;
  doorGroup.rotation.y = -STATE.doorAngle;
  updateDoorShake(delta);
  if (STATE.shakeIntensity > 0) { camera.position.x = (Math.random() - .5) * STATE.shakeIntensity; camera.position.y = 1.65 + (Math.random() - .5) * STATE.shakeIntensity; STATE.shakeIntensity *= .85; } else { camera.position.x += (0 - camera.position.x) * delta * 5; camera.position.y += (1.65 - camera.position.y) * delta * 5; }
  const flicker = 1 + Math.sin(STATE.time * 13.7) * .08 + Math.sin(STATE.time * 7.3) * .05;
  const danger = 1 - STATE.resistance / 100;
  lanternLight.intensity = 2.5 * flicker * (1 - danger * .5);
  fireLight.intensity = 1.2 * flicker;
  if (!scene.getObjectByName('dangerLight')) { const dl = new THREE.PointLight(0xff1100, 0, 5, 2); dl.name = 'dangerLight'; dl.position.set(0, 1.6, -.5); scene.add(dl); }
  const dLight = scene.getObjectByName('dangerLight');
  if (dLight) dLight.intensity = danger * STATE.phase * .8 * (1 + Math.sin(STATE.time * 8) * .3);
  document.getElementById('bloodOverlay').style.opacity = danger * .8;
  const fill = document.getElementById('resistFill');
  fill.style.width = STATE.resistance + '%';
  const hue = STATE.resistance > 60 ? '#cc3300' : STATE.resistance > 30 ? '#ff4400' : '#ff0000';
  fill.style.background = `linear-gradient(90deg, #8b0000, ${hue})`;
  const m = Math.floor(STATE.time / 60).toString().padStart(2, '0');
  const s = Math.floor(STATE.time % 60).toString().padStart(2, '0');
  document.getElementById('timer').textContent = m + ':' + s;
  updateHands(delta);
  updateWindowShadows(delta);
  updateRandomEvents(delta);
  STATE.breathTimer = (STATE.breathTimer || 0) + delta;
  if (STATE.breathTimer > (danger > .6 ? 2 : 4)) { playBreath(danger > .5); STATE.breathTimer = 0; }
  for (let sym of ritualSymbols) { sym.material.emissiveIntensity = .2 + Math.sin(STATE.time * 2 + sym.position.x) * .15 + danger * .3; }
  if (STATE.resistance <= 0) { triggerDefeat(); return; }
  if (STATE.time >= STATE.winTime) { triggerVictory(); return; }
}
let doorShakeTimer = 0;
let bangSchedule = 0;
function updateDoorShake(delta) {
  doorShakeTimer += delta;
  const bangInterval = Math.max(.6, 2.5 - STATE.phase * .4);
  if (doorShakeTimer > bangSchedule) {
    const intensity = .5 + STATE.phase * .3;
    doorGroup.position.z = Math.sin(doorShakeTimer * 40) * .015 * intensity;
    STATE.shakeIntensity = Math.max(STATE.shakeIntensity, .01 * intensity);
    playBang(intensity);
    flashImpact(.15 * intensity);
    bangSchedule = doorShakeTimer + bangInterval + (Math.random() - .5) * .4;
    if (Math.random() < .3) setTimeout(playScratch, 300);
  }
  doorPanel.rotation.x = Math.sin(doorShakeTimer * 25) * .005 * STATE.phase;
  doorPanel.rotation.z = Math.sin(doorShakeTimer * 18) * .008 * STATE.phase;
  doorGroup.position.z = Math.sin(doorShakeTimer * 30) * .003 * STATE.phase;
}
function flashImpact(intensity) {
  const el = document.getElementById('impactFlash');
  el.style.background = `rgba(255,80,0,${intensity})`;
  setTimeout(() => { el.style.background = 'rgba(255,80,0,0)'; }, 80);
}
function updateHands(delta) {
  STATE.handTimer += delta;
  if (hands.length < 4) { for (let i = 0; i < 4; i++) createHand(i % 2 === 0 ? -1 : 1); }
  const handChance = .003 * STATE.phase;
  for (let h of hands) {
    if (!h.active && Math.random() < handChance) { h.active = true; h.timer = 0; h.mesh.visible = true; h.mesh.position.y = .8 + Math.random() * 1.4; h.mesh.position.x = h.side * (.3 + Math.random() * .2); h.mesh.position.z = -.05 - STATE.doorAngle * .5; playScratch(); }
    if (h.active) { h.timer += delta; const progress = Math.min(1, h.timer / .8); h.mesh.position.z = -.05 + progress * .15 - STATE.doorAngle * .2; h.mesh.rotation.x = Math.sin(h.timer * 8) * .08; if (h.timer > 2.5 + Math.random()) { h.active = false; h.mesh.visible = false; } }
  }
}
function updateWindowShadows(delta) {
  STATE.chantTimer += delta;
  if (Math.random() < .008 * STATE.phase && windowObjects.left) animateWindowShadow('left');
  if (Math.random() < .008 * STATE.phase && windowObjects.right) animateWindowShadow('right');
  if (Math.random() < .0015 * STATE.phase) showFaceAtWindow(Math.random() < .5 ? 'left' : 'right');
  updateGlowingEyes(delta);
}
function animateWindowShadow(side) {
  const obj = windowObjects[side];
  if (!obj || obj._animating) return;
  obj._animating = true;
  let t = 0;
  const dir = Math.random() < .5 ? 1 : -1;
  const mat = obj.material;
  const anim = () => { t += .05; mat.opacity = Math.sin(t * Math.PI) * (.3 + STATE.phase * .1); mat.color.setHex(0x0a0205); obj.position.x += dir * .03; if (t < 1) requestAnimationFrame(anim); else { mat.opacity = 0; obj.position.x = windowObjects[side === 'left' ? 'left' : 'right'] === obj ? (side === 'left' ? -2.8 : 2.8) : 0; obj._animating = false; } };
  anim();
}
function showFaceAtWindow(side) {
  const x = side === 'left' ? -2.8 : 2.8;
  const faceMat = new THREE.MeshStandardMaterial({ color: 0x1a0a05, transparent: true, opacity: 0, emissive: 0x1a0000, emissiveIntensity: .5 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(.2, 8), faceMat);
  face.position.set(x, 1.9, .009);
  scene.add(face);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xff2200, emissive: 0xff1100, emissiveIntensity: 3 });
  const eyeL = new THREE.Mesh(new THREE.CircleGeometry(.025, 6), eyeMat);
  const eyeR = new THREE.Mesh(new THREE.CircleGeometry(.025, 6), eyeMat);
  eyeL.position.set(x - .07, 2.0, .012);
  eyeR.position.set(x + .07, 2.0, .012);
  scene.add(eyeL, eyeR);
  let t = 0;
  const flash = () => { t += .04; const alpha = Math.sin(t * Math.PI / 1.2); faceMat.opacity = Math.max(0, alpha * .8); eyeMat.opacity = Math.max(0, alpha); if (t < 1.2) requestAnimationFrame(flash); else { scene.remove(face, eyeL, eyeR); face.geometry.dispose(); eyeL.geometry.dispose(); eyeR.geometry.dispose(); } };
  flash();
  if (Math.random() < .5) { setTimeout(() => { playBang(.7); flashImpact(.08); STATE.shakeIntensity = Math.max(STATE.shakeIntensity, .008); }, 400); }
}
function updateGlowingEyes(delta) {
  if (Math.random() < .002 * STATE.phase) {
    const side = Math.random() < .5 ? -1 : 1;
    const eyeGeo = new THREE.CircleGeometry(.018, 6);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xff4400, emissive: 0xff2200, emissiveIntensity: 4, transparent: true, opacity: 0, });
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 2.8 + (Math.random() - .5) * .3, 1.7 + Math.random() * .4, .005);
    scene.add(eye);
    let et = 0;
    const blink = () => { et += .06; eyeMat.opacity = Math.abs(Math.sin(et * 3)) * .9 * Math.sin(et * Math.PI / 2.5); if (et < 2.5) requestAnimationFrame(blink); else { scene.remove(eye); eye.geometry.dispose(); } };
    blink();
  }
}
function updateRandomEvents(delta) {
  STATE.eventCooldown -= delta;
  if (STATE.eventCooldown > 0) return;
  const events = [
    () => { lanternLight.intensity = 0; setTimeout(() => { if (!gameOver) lanternLight.intensity = 2.5; }, 300 + Math.random() * 400); STATE.eventCooldown = 8 + Math.random() * 12; },
    () => { let count = 0; const interval = setInterval(() => { if (count++ > 3 || gameOver) { clearInterval(interval); return; } playBang(1.2 + Math.random() * .8); flashImpact(.1); STATE.shakeIntensity = Math.max(STATE.shakeIntensity, .015); }, 200); STATE.eventCooldown = 10 + Math.random() * 8; },
    () => { setChantVolume(1); const el = document.getElementById('chantText'); const chants = ['IA IA... FTAGHN...', 'SANGUE... SANGUE...', 'ELE VEM...', 'NÃO HÁ ESCAPATÓRIA...']; el.textContent = chants[Math.floor(Math.random() * chants.length)]; el.style.color = 'rgba(180,80,30,.8)'; setTimeout(() => { el.style.color = 'rgba(180,80,30,0)'; }, 3000); STATE.eventCooldown = 15 + Math.random() * 10; },
    () => { playScratch(); setTimeout(playScratch, 350); setTimeout(playScratch, 700); STATE.eventCooldown = 6 + Math.random() * 8; },
  ];
  const available = events.slice(0, Math.min(events.length, STATE.phase + 1));
  const event = available[Math.floor(Math.random() * available.length)];
  event();
}
function updatePhaseLabel() {
  const labels = ['Fase I — Primeiros Sinais', 'Fase II — O Ritual Começa', 'Fase III — Desespero', 'Fase IV — A Porta Cede',];
  const label = document.getElementById('phaseLabel');
  label.textContent = labels[STATE.phase - 1];
  label.style.color = ['#804020', '#903020', '#aa1010', '#cc0000'][STATE.phase - 1];
  label.style.opacity = '0';
  setTimeout(() => { label.style.opacity = '1'; }, 200);
}
function triggerDefeat() {
  if (gameOver) return;
  gameOver = true;
  gameRunning = false;
  playJumpscare();
  let t = 0;
  const defeatAnim = setInterval(() => {
    t += .05;
    doorGroup.rotation.y = -Math.min(1.2, STATE.doorAngle + t * .8);
    STATE.shakeIntensity = .08;
    flashImpact(.3);
    if (t > 1.5) {
      clearInterval(defeatAnim);
      const fade = document.createElement('div');
      fade.style.cssText = 'position:fixed;inset:0;background:#ff0000;opacity:0;z-index:150;transition:opacity .1s;pointer-events:none;';
      document.body.appendChild(fade);
      setTimeout(() => { fade.style.opacity = '1'; }, 50);
      setTimeout(() => {
        fade.style.background = '#000';
        fade.style.transition = 'background 2s, opacity 1s';
        setTimeout(() => { showEndScreen(false); document.body.removeChild(fade); }, 2000);
      }, 300);
    }
  }, 50);
}
function triggerVictory() {
  if (gameOver) return;
  gameOver = true;
  gameRunning = false;
  playVictoryAmbience();
  setChantVolume(0);
  setTimeout(() => showEndScreen(true), 1500);
}
function showEndScreen(won) {
  const screen = document.getElementById('endScreen');
  const title = document.getElementById('endTitle');
  const msg = document.getElementById('endMsg');
  if (won) { title.textContent = 'SOBREVIVEU'; title.style.color = '#c0a040'; title.style.textShadow = '0 0 40px #ffaa00, 0 0 80px #ff6600'; msg.textContent = 'O amanhecer chegou. Os cânticos silenciaram. A floresta recuou. Por essa noite, você está seguro. Mas eles vão voltar.'; }
  else { title.textContent = 'A PORTA CEDEU'; title.style.color = '#cc0000'; title.style.textShadow = '0 0 40px #ff0000, 0 0 80px #aa0000'; msg.textContent = 'Você ouviu a madeira partir. Sentiu o ar gelado da floresta. Depois... nada mais. A tribo encontrou o que buscava.'; }
  screen.style.display = 'flex';
  screen.style.opacity = '0';
  screen.style.transition = 'opacity 2s';
  setTimeout(() => { screen.style.opacity = '1'; }, 100);
}
function animate() {
  if (!gameRunning && !gameOver) return;
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), .05);
  if (gameRunning && !gameOver) update(delta);
  renderer.render(scene, camera);
}
function startGame() {
  resumeAudio();
  initAudio();
  document.getElementById('titleScreen').style.display = 'none';
  initThree();
  buildCabin();
  startChant();
  gameRunning = true;
  gameOver = false;
  clock.start();
  animate();
  setTimeout(() => playBreath(false), 1000);
  setTimeout(() => playCreak(), 2000);
  setTimeout(() => playBang(.5), 3500);
}