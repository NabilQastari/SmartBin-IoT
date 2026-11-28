import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DEFAULT_CONFIG } from './dimensions.js';
import { buildSmartBin } from './binBuilder.js';
import { renderBlueprint2D } from './blueprint2d.js';

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const state = {
  cfg: { ...DEFAULT_CONFIG },
  theme: localStorage.getItem('swb-theme') === 'light' ? 'light' : 'dark',
  mode: 'maket',
  explode: 0,
  fillA: 25,
  fillB: 85,
  lidAngle: 0,
  showDual: false,
  showDims: true,
  showBeams: true,
  showLabels: true,
  showZones: false,
  animPaused: reducedMotionQuery.matches,
  handAnim: null,
};

const container = document.getElementById('viewport-container');
const canvas = document.getElementById('three-canvas');
const labelsLayer = document.getElementById('labels-layer');
const loadingEl = document.getElementById('viewport-loading');
const errorEl = document.getElementById('viewport-error');
const errorMsgEl = document.getElementById('viewport-error-msg');

let scene;
let camera;
let renderer;
let controls;
let gridDark;
let gridLight;
let gridBlueprint;
let binA = null;
let binB = null;
let activeLabelElems = [];

function applyThemeToDOM(theme) {
  document.documentElement.dataset.theme = theme;
  const isLight = theme === 'light';
  const btnTheme = document.getElementById('btn-theme');
  btnTheme.setAttribute('aria-pressed', String(isLight));
  document.getElementById('theme-label').textContent = isLight ? 'Mode gelap' : 'Mode terang';
  document.getElementById('icon-theme-sun').classList.toggle('hidden', isLight);
  document.getElementById('icon-theme-moon').classList.toggle('hidden', !isLight);
}

function updatePauseButtonUI() {
  const btnPause = document.getElementById('btn-pause-anim');
  const label = document.getElementById('pause-anim-label');
  btnPause.setAttribute('aria-pressed', String(state.animPaused));
  label.textContent = state.animPaused ? 'Lanjut animasi' : 'Jeda animasi';
}

function rebuildSceneBins() {
  if (!scene) return;
  if (binA) scene.remove(binA.root);
  if (binB) scene.remove(binB.root);

  binA = buildSmartBin(state.cfg, 'TEMPAT SAMPAH A');
  scene.add(binA.root);

  if (state.showDual) {
    binB = buildSmartBin(state.cfg, 'TEMPAT SAMPAH B');
    const spacing = state.cfg.width + 10;
    binA.root.position.x = -spacing / 2;
    binB.root.position.x = spacing / 2;
    scene.add(binB.root);
  } else {
    binB = null;
    binA.root.position.x = 0;
  }

  applyAllStates();
  rebuildLabelDOM();
  updateHUD();
}

function applyAllStates() {
  if (!scene || !binA) return;
  const bins = binB ? [binA, binB] : [binA];
  bins.forEach((b, idx) => {
    b.setVisualState(state.mode, state.theme);
    b.setExplode(state.explode);
    b.setLidAngle(state.lidAngle);
    b.setFillPercent(idx === 0 ? state.fillA : state.fillB);
    b.dimsGroup.visible = state.showDims && idx === 0;
    b.beamsGroup.visible = state.showBeams;
    b.zonesGroup.visible = state.showZones;
  });

  if (state.mode === 'blueprint') {
    scene.background.setHex(0x0a192f);
    gridDark.visible = false;
    gridLight.visible = false;
    gridBlueprint.visible = true;
  } else if (state.theme === 'light') {
    scene.background.setHex(0xece7de);
    gridDark.visible = false;
    gridLight.visible = true;
    gridBlueprint.visible = false;
  } else {
    scene.background.setHex(0x161513);
    gridDark.visible = true;
    gridLight.visible = false;
    gridBlueprint.visible = false;
  }
}

function rebuildLabelDOM() {
  labelsLayer.innerHTML = '';
  activeLabelElems = [];
  if (!binA) return;

  for (const anchor of binA.labelAnchors) {
    const el = document.createElement('div');
    el.className = `label-tag ${anchor.type === 'dim' ? 'dim-tag' : 'part-tag'}`;
    el.textContent = anchor.text;
    labelsLayer.appendChild(el);
    activeLabelElems.push({ el, anchor });
  }
}

function updateLabels2D() {
  if (!camera || !renderer) return;
  const w = container.clientWidth;
  const h = container.clientHeight;
  const proj = new THREE.Vector3();

  for (const { el, anchor } of activeLabelElems) {
    const isDim = anchor.type === 'dim';
    let visible = state.showLabels;
    if (isDim) visible = state.showDims;
    if (!isDim && anchor.explodeOnly && state.explode < 0.25) visible = false;

    if (!visible) {
      el.style.display = 'none';
      continue;
    }

    anchor.obj.getWorldPosition(proj);
    proj.project(camera);

    if (proj.z > 1) {
      el.style.display = 'none';
      continue;
    }

    const x = (proj.x * 0.5 + 0.5) * w;
    const y = (-proj.y * 0.5 + 0.5) * h;
    el.style.display = 'block';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }
}

function updateHUD() {
  if (!binA) return;
  const s = binA.specs;
  document.getElementById('hud-dims').textContent = `${s.W} × ${s.D} × ${s.H} cm`;
  document.getElementById('hud-bay').textContent = `${s.W} × ${s.bayDepth} × ${s.bayH} cm`;
  document.getElementById('hud-flap').textContent = `${s.W} × ${s.flapDepth} cm`;
  document.getElementById('hud-vol').textContent = `${s.volumeLiters} L`;
  document.getElementById('brand-meta').textContent = `Maket karton ${s.W} × ${s.D} × ${s.H} cm`;

  const evA = binA.getEval();
  document.getElementById('hud-dot-a').className = `dot ${evA.color}`;
  document.getElementById('hud-text-a').textContent =
    `Bin A: ${evA.percent}% · d=${evA.distanceCm} cm · ${evA.status}`;

  const statusBEl = document.getElementById('hud-status-b');
  if (binB) {
    statusBEl.classList.remove('hidden');
    const evB = binB.getEval();
    document.getElementById('hud-dot-b').className = `dot ${evB.color}`;
    document.getElementById('hud-text-b').textContent =
      `Bin B: ${evB.percent}% · d=${evB.distanceCm} cm · ${evB.status}`;
  } else {
    statusBEl.classList.add('hidden');
  }
}

// Camera Presets
const camPresets = {
  iso: [36, 36, 48],
  front: [0, 18, 56],
  side: [56, 18, 0],
  top: [0, 68, 8],
  back: [0, 22, -54],
};

function setCameraPreset(presetName) {
  const pos = camPresets[presetName];
  if (!pos || !camera || !controls) return;
  camera.position.set(pos[0], pos[1], pos[2]);
  controls.target.set(0, state.cfg.height * 0.55, 0);
  controls.update();
}

// Drawer (Mobile/Tablet)
const sidebarEl = document.getElementById('control-sidebar');
const backdropEl = document.getElementById('drawer-backdrop');
const btnDrawerToggle = document.getElementById('btn-drawer-toggle');
const btnDrawerClose = document.getElementById('btn-drawer-close');

function setDrawerOpen(isOpen, restoreFocus = false) {
  sidebarEl.classList.toggle('open', isOpen);
  backdropEl.classList.toggle('hidden', !isOpen);
  btnDrawerToggle.setAttribute('aria-expanded', String(isOpen));
  if (isOpen) {
    btnDrawerClose.focus();
  } else if (restoreFocus) {
    btnDrawerToggle.focus();
  }
}

btnDrawerToggle.addEventListener('click', () => {
  setDrawerOpen(!sidebarEl.classList.contains('open'));
});
btnDrawerClose.addEventListener('click', () => setDrawerOpen(false, true));
backdropEl.addEventListener('click', () => setDrawerOpen(false, true));

// Modal Blueprint 2D
const modal2d = document.getElementById('modal-2d');
const btnOpen2d = document.getElementById('btn-open-2d');
const btnClose2d = document.getElementById('btn-close-2d');

function openModal2D() {
  renderBlueprint2D(
    state.cfg,
    document.getElementById('blueprint-svg-container'),
    document.getElementById('cut-table-body'),
    document.getElementById('cut-summary'),
    document.getElementById('modal-2d-subtitle')
  );
  modal2d.classList.remove('hidden');
  btnClose2d.focus();
}

function closeModal2D() {
  modal2d.classList.add('hidden');
  btnOpen2d.focus();
}

btnOpen2d.addEventListener('click', openModal2D);
document.getElementById('btn-error-open-2d').addEventListener('click', openModal2D);
btnClose2d.addEventListener('click', closeModal2D);
document.getElementById('btn-print-2d').addEventListener('click', () => window.print());
modal2d.addEventListener('click', (e) => {
  if (e.target === modal2d) closeModal2D();
});

// Theme Toggle
document.getElementById('btn-theme').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('swb-theme', state.theme);
  applyThemeToDOM(state.theme);
  applyAllStates();
});

// Mode Switcher
document.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn[data-mode]').forEach((b) => {
      b.classList.remove('active');
      b.setAttribute('aria-pressed', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');
    state.mode = btn.dataset.mode;
    applyAllStates();
  });
});

// Exploded View
const sliderExplode = document.getElementById('slider-explode');
const valExplode = document.getElementById('val-explode');
function setExplodeUI(pct) {
  state.explode = pct / 100;
  sliderExplode.value = pct;
  valExplode.textContent = `${pct}%`;
  applyAllStates();
}
sliderExplode.addEventListener('input', (e) => setExplodeUI(Number(e.target.value)));
document.getElementById('btn-assemble').addEventListener('click', () => setExplodeUI(0));
document.getElementById('btn-half-explode').addEventListener('click', () => setExplodeUI(50));
document.getElementById('btn-full-explode').addEventListener('click', () => setExplodeUI(100));

// Fill Sliders
document.getElementById('slider-fill-a').addEventListener('input', (e) => {
  state.fillA = Number(e.target.value);
  document.getElementById('val-fill-a').textContent = `${state.fillA}%`;
  if (binA) binA.setFillPercent(state.fillA);
  updateHUD();
});

document.getElementById('slider-fill-b').addEventListener('input', (e) => {
  state.fillB = Number(e.target.value);
  document.getElementById('val-fill-b').textContent = `${state.fillB}%`;
  if (binB) binB.setFillPercent(state.fillB);
  updateHUD();
});

// Lid Angle Slider
const sliderLid = document.getElementById('slider-lid');
sliderLid.addEventListener('input', (e) => {
  state.handAnim = null;
  if (binA) binA.handMock.visible = false;
  state.lidAngle = Number(e.target.value);
  document.getElementById('val-lid').textContent = `${state.lidAngle}°`;
  if (binA) binA.setLidAngle(state.lidAngle);
  if (binB) binB.setLidAngle(state.lidAngle);
});

// Hand Sensor Simulation
document.getElementById('btn-sim-hand').addEventListener('click', () => {
  state.handAnim = { startTime: performance.now() };
});

// Layer Toggles
document.getElementById('chk-dual').addEventListener('change', (e) => {
  state.showDual = e.target.checked;
  document.getElementById('group-fill-b').classList.toggle('hidden', !state.showDual);
  rebuildSceneBins();
});
document.getElementById('chk-dims').addEventListener('change', (e) => {
  state.showDims = e.target.checked;
  applyAllStates();
});
document.getElementById('chk-beams').addEventListener('change', (e) => {
  state.showBeams = e.target.checked;
  applyAllStates();
});
document.getElementById('chk-labels').addEventListener('change', (e) => {
  state.showLabels = e.target.checked;
});
document.getElementById('chk-zones').addEventListener('change', (e) => {
  state.showZones = e.target.checked;
  applyAllStates();
});

// Dimensions Validation & Update
const inpW = document.getElementById('inp-w');
const inpD = document.getElementById('inp-d');
const inpH = document.getElementById('inp-h');
const inpT = document.getElementById('inp-t');
const dimErrorEl = document.getElementById('dim-error');

function onDimChange() {
  const w = Number(inpW.value);
  const d = Number(inpD.value);
  const h = Number(inpH.value);
  const tMm = Number(inpT.value);

  if (
    Number.isNaN(w) || w < 14 || w > 35 ||
    Number.isNaN(d) || d < 14 || d > 35 ||
    Number.isNaN(h) || h < 20 || h > 50 ||
    Number.isNaN(tMm) || tMm < 1.5 || tMm > 6
  ) {
    dimErrorEl.textContent = 'Rentang valid: Lebar/Dalam 14–35 cm, Tinggi 20–50 cm, Tebal 1.5–6 mm.';
    dimErrorEl.classList.remove('hidden');
    return;
  }

  dimErrorEl.classList.add('hidden');
  state.cfg.width = w;
  state.cfg.depth = d;
  state.cfg.height = h;
  state.cfg.thickness = tMm / 10;
  rebuildSceneBins();
}

[inpW, inpD, inpH, inpT].forEach((el) => el.addEventListener('change', onDimChange));

document.getElementById('btn-reset-dims').addEventListener('click', () => {
  state.cfg = { ...DEFAULT_CONFIG };
  inpW.value = 20;
  inpD.value = 20;
  inpH.value = 30;
  inpT.value = 3;
  dimErrorEl.classList.add('hidden');
  rebuildSceneBins();
});

// Camera Buttons & Pause Animation
document.querySelectorAll('.cam-btn[data-cam]').forEach((btn) => {
  btn.addEventListener('click', () => setCameraPreset(btn.dataset.cam));
});

document.getElementById('btn-pause-anim').addEventListener('click', () => {
  state.animPaused = !state.animPaused;
  updatePauseButtonUI();
});

reducedMotionQuery.addEventListener('change', (e) => {
  state.animPaused = e.matches;
  updatePauseButtonUI();
});

// Keyboard Shortcuts (R-32)
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!modal2d.classList.contains('hidden')) {
      closeModal2D();
      return;
    }
    if (sidebarEl.classList.contains('open')) {
      setDrawerOpen(false, true);
      return;
    }
  }

  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  const keyToCam = { '1': 'iso', '2': 'front', '3': 'side', '4': 'top', '5': 'back' };
  if (keyToCam[e.key]) {
    setCameraPreset(keyToCam[e.key]);
  }
});

window.addEventListener('resize', () => {
  if (!camera || !renderer) return;
  const w = container.clientWidth;
  const h = container.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

// =========================================================================
// INISIALISASI WEBGL & LOOP RENDER (DENGAN LOADING & ERROR STATE)
// =========================================================================
applyThemeToDOM(state.theme);
updatePauseButtonUI();

try {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(state.theme === 'light' ? 0xece7de : 0x161513);

  camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.5, 500);
  camera.position.set(36, 36, 48);

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.set(0, 16, 0);

  const ambient = new THREE.AmbientLight(0xffffff, 0.78);
  scene.add(ambient);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.15);
  dirLight.position.set(35, 65, 40);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.left = -50;
  dirLight.shadow.camera.right = 50;
  dirLight.shadow.camera.top = 50;
  dirLight.shadow.camera.bottom = -50;
  scene.add(dirLight);

  const fillLight = new THREE.DirectionalLight(0xfde68a, 0.35);
  fillLight.position.set(-35, 25, -30);
  scene.add(fillLight);

  gridDark = new THREE.GridHelper(120, 60, 0x575046, 0x262421);
  gridLight = new THREE.GridHelper(120, 60, 0xa39787, 0xd8d0c3);
  gridBlueprint = new THREE.GridHelper(120, 60, 0x38bdf8, 0x172b4d);
  scene.add(gridDark, gridLight, gridBlueprint);

  const floorPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.ShadowMaterial({ opacity: 0.24 })
  );
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.receiveShadow = true;
  scene.add(floorPlane);

  rebuildSceneBins();

  const clock = new THREE.Clock();
  let firstFrameDone = false;

  const animate = () => {
    requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();

    if (state.handAnim && binA) {
      const dt = (performance.now() - state.handAnim.startTime) / 1000;
      const baseZ = state.cfg.depth / 2;
      binA.handMock.visible = true;

      let angle = 0;
      if (dt < 0.7) {
        const p = dt / 0.7;
        binA.handMock.position.z = baseZ + 26 - p * 17;
        angle = p > 0.65 ? ((p - 0.65) / 0.35) * 85 : 0;
      } else if (dt < 3.7) {
        binA.handMock.position.z = baseZ + 9 + Math.min(1, (dt - 0.7) / 0.8) * 18;
        if (dt > 1.6) binA.handMock.visible = false;
        angle = 85;
      } else if (dt < 4.4) {
        binA.handMock.visible = false;
        const p = (dt - 3.7) / 0.7;
        angle = 85 * (1 - p);
      } else {
        binA.handMock.visible = false;
        angle = 0;
        state.handAnim = null;
      }

      state.lidAngle = Math.round(angle);
      sliderLid.value = state.lidAngle;
      document.getElementById('val-lid').textContent = `${state.lidAngle}°`;
      binA.setLidAngle(angle);
    }

    if (binA) binA.updateAlarmAnimation(elapsed, state.animPaused);
    if (binB) binB.updateAlarmAnimation(elapsed, state.animPaused);

    controls.update();
    renderer.render(scene, camera);
    updateLabels2D();

    if (!firstFrameDone) {
      firstFrameDone = true;
      loadingEl.classList.add('hidden');
    }
  };

  animate();
} catch (err) {
  loadingEl.classList.add('hidden');
  errorMsgEl.textContent = `Gagal menjalankan WebGL/Three.js: ${err?.message || 'Error tidak diketahui'}`;
  errorEl.classList.remove('hidden');
}
