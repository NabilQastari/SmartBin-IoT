import * as THREE from 'three';
import { computeSpecs, evaluateFillLevel } from './dimensions.js';

/**
 * Membuat material karton maket / X-Ray / Blueprint CAD
 */
function createMaterialSet() {
  return {
    maket: {
      body: new THREE.MeshStandardMaterial({ color: 0xc9a97e, roughness: 0.88, metalness: 0.04 }),
      bay: new THREE.MeshStandardMaterial({ color: 0xb08d60, roughness: 0.84, metalness: 0.05 }),
      flap: new THREE.MeshStandardMaterial({ color: 0xd8be98, roughness: 0.85, metalness: 0.04 }),
      edge: new THREE.LineBasicMaterial({ color: 0x5c4428, transparent: true, opacity: 0.55 }),
    },
    xray: {
      body: new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.2,
        roughness: 0.2,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      bay: new THREE.MeshPhysicalMaterial({
        color: 0x818cf8,
        transparent: true,
        opacity: 0.25,
        roughness: 0.25,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      flap: new THREE.MeshPhysicalMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.28,
        roughness: 0.2,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      edge: new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.75 }),
    },
    blueprint: {
      body: new THREE.MeshBasicMaterial({
        color: 0x0c2d57,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      }),
      bay: new THREE.MeshBasicMaterial({
        color: 0x103b73,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      }),
      flap: new THREE.MeshBasicMaterial({
        color: 0x0e4668,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
      }),
      edge: new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 }),
    },
  };
}

function makePanel(w, h, d, matType, materials, name) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, materials.maket[matType]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = name;
  mesh.userData.matType = matType;

  const edges = new THREE.EdgesGeometry(geo);
  const line = new THREE.LineSegments(edges, materials.maket.edge);
  line.userData.isPanelEdge = true;
  mesh.add(line);

  return mesh;
}

function createUltrasonicSensor(label) {
  const group = new THREE.Group();
  group.name = label;

  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45, metalness: 0.2 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.85 });
  const darkMeshMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.6, metalness: 0.5 });

  const pcb = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.0, 0.25), pcbMat);
  group.add(pcb);

  const cylGeo = new THREE.CylinderGeometry(0.8, 0.8, 1.2, 20);
  cylGeo.rotateX(Math.PI / 2);

  const leftEye = new THREE.Mesh(cylGeo, metalMat);
  leftEye.position.set(-1.3, 0, 0.7);
  group.add(leftEye);

  const rightEye = new THREE.Mesh(cylGeo, metalMat);
  rightEye.position.set(1.3, 0, 0.7);
  group.add(rightEye);

  const discGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.08, 16);
  discGeo.rotateX(Math.PI / 2);
  const d1 = new THREE.Mesh(discGeo, darkMeshMat);
  d1.position.set(-1.3, 0, 1.3);
  const d2 = new THREE.Mesh(discGeo, darkMeshMat);
  d2.position.set(1.3, 0, 1.3);
  group.add(d1, d2);

  const crystal = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 0.3), metalMat);
  crystal.position.set(0, 0.65, 0.25);
  group.add(crystal);

  return group;
}

function createESP32() {
  const group = new THREE.Group();
  group.name = 'ESP32_DevKit';

  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 0.2, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5, metalness: 0.2 })
  );
  group.add(pcb);

  const shield = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.35, 1.8),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.8 })
  );
  shield.position.set(-1.4, 0.27, 0);
  group.add(shield);

  const usb = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.3, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.85 })
  );
  usb.position.set(2.6, 0.24, 0);
  group.add(usb);

  const pinMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 });
  const row1 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.45, 0.25), pinMat);
  row1.position.set(0.1, 0.3, 1.15);
  const row2 = row1.clone();
  row2.position.z = -1.15;
  group.add(row1, row2);

  return group;
}

function createBreadboard() {
  const group = new THREE.Group();
  group.name = 'Mini_Breadboard';
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(4.5, 0.85, 3.5),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 })
  );
  group.add(body);

  const groove = new THREE.Mesh(
    new THREE.BoxGeometry(4.52, 0.12, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1 })
  );
  groove.position.y = 0.42;
  group.add(groove);
  return group;
}

function createServoSG90() {
  const group = new THREE.Group();
  group.name = 'Servo_SG90';

  const blueMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0.88,
    roughness: 0.3,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.3, 2.3), blueMat);
  group.add(body);

  const ears = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.25, 3.2), blueMat);
  ears.position.y = 0.6;
  group.add(ears);

  const hornPivot = new THREE.Group();
  hornPivot.position.set(0.75, 0.45, 0.55);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.45, 16), whiteMat);
  shaft.rotation.z = Math.PI / 2;
  hornPivot.add(shaft);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.4, 2.8), whiteMat);
  arm.position.set(0.22, 0, 1.2);
  hornPivot.add(arm);

  group.add(hornPivot);
  return { group, hornPivot };
}

function createIndicators() {
  const group = new THREE.Group();
  group.name = 'Indicators_LED_Buzzer';

  const makeLed = (colorHex, xPos, name) => {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), mat);
    dome.position.set(xPos, 0.35, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.45, 16), mat);
    stem.position.set(xPos, 0.12, 0);

    const holder = new THREE.Group();
    holder.name = name;
    holder.add(dome, stem);
    return { holder, mat };
  };

  const green = makeLed(0x4cc38a, -3.2, 'LED_Green');
  const yellow = makeLed(0xe5b84b, -1.6, 'LED_Yellow');
  const red = makeLed(0xf27474, 0.0, 'LED_Red');

  const buzzerMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const buzzer = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.95, 20), buzzerMat);
  buzzer.position.set(2.4, 0.45, 0);
  const buzzerHole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.98, 12),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 })
  );
  buzzerHole.position.set(2.4, 0.45, 0);

  const waveRing = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 1.05, 28),
    new THREE.MeshBasicMaterial({
      color: 0xf27474,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
    })
  );
  waveRing.rotation.x = -Math.PI / 2;
  waveRing.position.set(2.4, 1.1, 0);

  group.add(green.holder, yellow.holder, red.holder, buzzer, buzzerHole, waveRing);
  return { group, green, yellow, red, waveRing };
}

function createDimensionLine(p1, p2, mat) {
  const group = new THREE.Group();
  const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
  group.add(new THREE.Line(geo, mat));

  const dir = new THREE.Vector3().subVectors(p2, p1).normalize();
  const perp = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(0.6, 0, 0) : new THREE.Vector3(0, 0.6, 0);
  const t1 = new THREE.BufferGeometry().setFromPoints([
    p1.clone().sub(perp),
    p1.clone().add(perp),
  ]);
  const t2 = new THREE.BufferGeometry().setFromPoints([
    p2.clone().sub(perp),
    p2.clone().add(perp),
  ]);
  group.add(new THREE.Line(t1, mat), new THREE.Line(t2, mat));
  return group;
}

export function buildSmartBin(cfg, labelName = 'TEMPAT SAMPAH A') {
  const s = computeSpecs(cfg);
  const materials = createMaterialSet();
  const root = new THREE.Group();
  root.name = labelName;

  const explodables = [];
  const panels = [];
  const labelAnchors = [];

  const registerExplodable = (obj, offsetVec, labelText = null, explodeOnly = false) => {
    const basePos = obj.position.clone();
    explodables.push({ obj, basePos, offsetVec: offsetVec.clone() });
    if (labelText) {
      labelAnchors.push({ obj, text: labelText, type: 'part', explodeOnly });
    }
  };

  // 1. Badan Wadah (P1 - P4)
  const panelBase = makePanel(s.W, s.t, s.D, 'body', materials, 'P1_Alas');
  panelBase.position.set(0, s.t / 2, 0);
  root.add(panelBase);
  panels.push(panelBase);
  registerExplodable(panelBase, new THREE.Vector3(0, -8, 0), `P1 Alas (${s.W}×${s.D} cm)`, true);

  const panelFront = makePanel(s.W, s.H, s.t, 'body', materials, 'P2_Dinding_Depan');
  panelFront.position.set(0, s.t + s.H / 2, s.D / 2 - s.t / 2);
  root.add(panelFront);
  panels.push(panelFront);
  registerExplodable(panelFront, new THREE.Vector3(0, 0, 11), `P2 Depan (${s.W}×${s.H} cm)`, true);

  const panelBack = makePanel(s.W, s.H, s.t, 'body', materials, 'P3_Dinding_Belakang');
  panelBack.position.set(0, s.t + s.H / 2, -s.D / 2 + s.t / 2);
  root.add(panelBack);
  panels.push(panelBack);
  registerExplodable(panelBack, new THREE.Vector3(0, 0, -11), `P3 Belakang (${s.W}×${s.H} cm)`, true);

  const panelLeft = makePanel(s.t, s.H, s.sideWidth, 'body', materials, 'P4_Dinding_Kiri');
  panelLeft.position.set(-s.W / 2 + s.t / 2, s.t + s.H / 2, 0);
  root.add(panelLeft);
  panels.push(panelLeft);
  registerExplodable(panelLeft, new THREE.Vector3(-11, 0, 0), `P4 Kiri (${s.sideWidth}×${s.H} cm)`, true);

  const panelRight = makePanel(s.t, s.H, s.sideWidth, 'body', materials, 'P4_Dinding_Kanan');
  panelRight.position.set(s.W / 2 - s.t / 2, s.t + s.H / 2, 0);
  root.add(panelRight);
  panels.push(panelRight);
  registerExplodable(panelRight, new THREE.Vector3(11, 0, 0), `P4 Kanan (${s.sideWidth}×${s.H} cm)`, true);

  // 2. Ruang Alat 1/3 Belakang Tutup (P5 - P8)
  const topY = s.t + s.H;
  const bayCenterZ = -s.D / 2 + s.bayDepth / 2;

  const bayFloor = makePanel(s.W, s.t, s.bayDepth, 'bay', materials, 'P5_Lantai_Alat');
  bayFloor.position.set(0, topY + s.t / 2, bayCenterZ);
  root.add(bayFloor);
  panels.push(bayFloor);
  registerExplodable(bayFloor, new THREE.Vector3(0, 7, -6), `P5 Lantai 1/3 (${s.W}×${s.bayDepth} cm)`, true);

  const bayWallFront = makePanel(s.W, s.bayH, s.t, 'bay', materials, 'P7_Bay_Depan');
  bayWallFront.position.set(0, topY + s.t + s.bayH / 2, -s.D / 2 + s.bayDepth - s.t / 2);
  root.add(bayWallFront);
  panels.push(bayWallFront);
  registerExplodable(bayWallFront, new THREE.Vector3(0, 11, -1.5), `P7 Sekat 1/3 (${s.W}×${s.bayH} cm)`, true);

  const bayWallBack = makePanel(s.W, s.bayH, s.t, 'bay', materials, 'P7_Bay_Belakang');
  bayWallBack.position.set(0, topY + s.t + s.bayH / 2, -s.D / 2 + s.t / 2);
  root.add(bayWallBack);
  panels.push(bayWallBack);
  registerExplodable(bayWallBack, new THREE.Vector3(0, 11, -12), null, true);

  const bayWallLeft = makePanel(s.t, s.bayH, s.baySideW, 'bay', materials, 'P8_Bay_Kiri');
  bayWallLeft.position.set(-s.W / 2 + s.t / 2, topY + s.t + s.bayH / 2, bayCenterZ);
  root.add(bayWallLeft);
  panels.push(bayWallLeft);
  registerExplodable(bayWallLeft, new THREE.Vector3(-9, 11, -6), null, true);

  const bayWallRight = makePanel(s.t, s.bayH, s.baySideW, 'bay', materials, 'P8_Bay_Kanan');
  bayWallRight.position.set(s.W / 2 - s.t / 2, topY + s.t + s.bayH / 2, bayCenterZ);
  root.add(bayWallRight);
  panels.push(bayWallRight);
  registerExplodable(bayWallRight, new THREE.Vector3(9, 11, -6), null, true);

  const bayRoof = makePanel(s.W, s.t, s.bayDepth, 'bay', materials, 'P6_Atap_Alat');
  bayRoof.position.set(0, topY + s.t + s.bayH + s.t / 2, bayCenterZ);
  root.add(bayRoof);
  panels.push(bayRoof);
  registerExplodable(bayRoof, new THREE.Vector3(0, 21, -6), `P6 Atap Alat 1/3 (${s.W}×${s.bayDepth} cm)`, true);

  // 3. Daun Tutup Ayun 2/3 Depan (P9)
  const hingeZ = -s.D / 2 + s.bayDepth + s.gap / 2;
  const flapPivot = new THREE.Group();
  flapPivot.name = 'Flap_Hinge_Pivot';
  flapPivot.position.set(0, topY + s.t, hingeZ);

  const panelFlap = makePanel(s.W, s.t, s.flapDepth, 'flap', materials, 'P9_Tutup_Ayun');
  panelFlap.position.set(0, s.t / 2, s.flapDepth / 2);
  flapPivot.add(panelFlap);

  const hingeStrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, s.W - 2, 12),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 })
  );
  hingeStrip.rotation.z = Math.PI / 2;
  flapPivot.add(hingeStrip);

  root.add(flapPivot);
  panels.push(panelFlap);
  registerExplodable(flapPivot, new THREE.Vector3(0, 9, 8), `P9 Tutup 2/3 (${s.W}×${s.flapDepth} cm)`, false);

  // 4. Komponen Elektronik
  const electronicsY = topY + s.t + 0.35;

  const esp32 = createESP32();
  esp32.position.set(-4.6, electronicsY, bayCenterZ);
  root.add(esp32);
  registerExplodable(esp32, new THREE.Vector3(-4, 15.5, -6), 'ESP32 DevKit', false);

  const breadboard = createBreadboard();
  breadboard.position.set(1.4, electronicsY + 0.35, bayCenterZ);
  root.add(breadboard);
  registerExplodable(breadboard, new THREE.Vector3(1.5, 15.5, -6), 'Mini Breadboard', true);

  const servo = createServoSG90();
  servo.group.position.set(s.W / 2 - 2.0, electronicsY + 1.0, hingeZ - 1.4);
  root.add(servo.group);
  registerExplodable(servo.group, new THREE.Vector3(6.5, 14, -2), 'Servo SG90', false);

  const indicators = createIndicators();
  indicators.group.position.set(0, topY + s.t + s.bayH + s.t, bayCenterZ + 1.2);
  root.add(indicators.group);
  registerExplodable(indicators.group, new THREE.Vector3(0, 25, -5), 'LED M-K-H & Buzzer Pasif', false);

  const usLevel = createUltrasonicSensor('HC-SR04_Level');
  usLevel.rotation.x = Math.PI / 2;
  usLevel.position.set(0, topY - 0.15, bayCenterZ + 0.8);
  root.add(usLevel);
  registerExplodable(usLevel, new THREE.Vector3(0, 3.5, -5), 'HC-SR04 Level (Dalam)', false);

  const usHand = createUltrasonicSensor('HC-SR04_Hand');
  usHand.position.set(0, s.handSensorY, s.D / 2 + 0.1);
  root.add(usHand);
  registerExplodable(usHand, new THREE.Vector3(0, 0, 16.5), 'HC-SR04 Tangan (Depan)', false);

  // 5. Isi Sampah, Zona, Gelombang, Tangan Virtual
  const trashMat = new THREE.MeshStandardMaterial({
    color: 0x4cc38a,
    roughness: 0.9,
    transparent: true,
    opacity: 0.85,
  });
  const trashMesh = new THREE.Mesh(
    new THREE.BoxGeometry(s.innerW - 0.8, 1, s.innerD - 0.8),
    trashMat
  );
  trashMesh.name = 'Trash_Volume';
  trashMesh.position.set(0, s.t + 0.5, 0);
  root.add(trashMesh);

  const zonesGroup = new THREE.Group();
  zonesGroup.name = 'Capacity_Zones';
  const makeZonePlane = (pct, colorHex) => {
    const usable = s.H - cfg.sensorOffset;
    const y = s.t + (pct / 100) * usable;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(s.innerW - 0.4, s.innerD - 0.4),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = y;
    return mesh;
  };
  zonesGroup.add(makeZonePlane(50, 0xe5b84b), makeZonePlane(80, 0xf27474));
  zonesGroup.visible = false;
  root.add(zonesGroup);

  const beamsGroup = new THREE.Group();
  beamsGroup.name = 'Ultrasonic_Beams';

  const levelBeamGeo = new THREE.ConeGeometry(4.2, 1, 24, 1, true);
  levelBeamGeo.translate(0, -0.5, 0);
  const levelBeam = new THREE.Mesh(
    levelBeamGeo,
    new THREE.MeshBasicMaterial({
      color: 0xe08247,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  levelBeam.position.set(0, topY - 1.3, bayCenterZ + 0.8);
  beamsGroup.add(levelBeam);

  const handBeamLen = cfg.handDistance;
  const handBeamGeo = new THREE.ConeGeometry(3.8, handBeamLen, 24, 1, true);
  handBeamGeo.translate(0, -handBeamLen / 2, 0);
  handBeamGeo.rotateX(-Math.PI / 2);
  const handBeam = new THREE.Mesh(
    handBeamGeo,
    new THREE.MeshBasicMaterial({
      color: 0xe08247,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  handBeam.position.set(0, s.handSensorY, s.D / 2 + 1.4);
  beamsGroup.add(handBeam);
  root.add(beamsGroup);

  const handMock = new THREE.Group();
  const palm = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 6.5, 1.4),
    new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.65 })
  );
  handMock.add(palm);
  handMock.position.set(0, s.handSensorY, s.D / 2 + 24);
  handMock.visible = false;
  root.add(handMock);

  // 6. Garis Dimensi & Panduan Bongkar
  const dimsGroup = new THREE.Group();
  dimsGroup.name = 'Dimension_Lines';
  const off = 2.5;
  const dimLineMat = new THREE.LineBasicMaterial({ color: 0xe08247 });
  const dimBayMat = new THREE.LineBasicMaterial({ color: 0xb4ada2 });

  dimsGroup.add(
    createDimensionLine(
      new THREE.Vector3(s.W / 2 + off, s.t, s.D / 2),
      new THREE.Vector3(s.W / 2 + off, topY, s.D / 2),
      dimLineMat
    )
  );
  const dimAnchorH = new THREE.Object3D();
  dimAnchorH.position.set(s.W / 2 + off + 0.8, s.t + s.H / 2, s.D / 2);
  dimsGroup.add(dimAnchorH);
  labelAnchors.push({ obj: dimAnchorH, text: `Tinggi: ${s.H} cm`, type: 'dim' });

  dimsGroup.add(
    createDimensionLine(
      new THREE.Vector3(-s.W / 2, 0.2, s.D / 2 + off),
      new THREE.Vector3(s.W / 2, 0.2, s.D / 2 + off),
      dimLineMat
    )
  );
  const dimAnchorW = new THREE.Object3D();
  dimAnchorW.position.set(0, 0.5, s.D / 2 + off + 0.6);
  dimsGroup.add(dimAnchorW);
  labelAnchors.push({ obj: dimAnchorW, text: `Lebar: ${s.W} cm`, type: 'dim' });

  dimsGroup.add(
    createDimensionLine(
      new THREE.Vector3(-s.W / 2 - off, 0.2, -s.D / 2),
      new THREE.Vector3(-s.W / 2 - off, 0.2, s.D / 2),
      dimLineMat
    )
  );
  const dimAnchorD = new THREE.Object3D();
  dimAnchorD.position.set(-s.W / 2 - off - 0.6, 0.5, 0);
  dimsGroup.add(dimAnchorD);
  labelAnchors.push({ obj: dimAnchorD, text: `Dalam: ${s.D} cm`, type: 'dim' });

  dimsGroup.add(
    createDimensionLine(
      new THREE.Vector3(-s.W / 2 - off, topY + s.bayH + 1.2, -s.D / 2),
      new THREE.Vector3(-s.W / 2 - off, topY + s.bayH + 1.2, -s.D / 2 + s.bayDepth),
      dimBayMat
    )
  );
  const dimAnchorBay = new THREE.Object3D();
  dimAnchorBay.position.set(-s.W / 2 - off, topY + s.bayH + 2.2, bayCenterZ);
  dimsGroup.add(dimAnchorBay);
  labelAnchors.push({ obj: dimAnchorBay, text: `1/3 Alat: ${s.bayDepth} cm`, type: 'dim' });

  root.add(dimsGroup);

  const guideGroup = new THREE.Group();
  const guideMat = new THREE.LineDashedMaterial({
    color: 0xe08247,
    dashSize: 0.8,
    gapSize: 0.5,
    transparent: true,
    opacity: 0.55,
  });
  const guideLines = explodables.map(({ basePos, offsetVec }) => {
    const geo = new THREE.BufferGeometry().setFromPoints([
      basePos.clone(),
      basePos.clone().add(offsetVec),
    ]);
    const line = new THREE.Line(geo, guideMat);
    line.computeLineDistances();
    guideGroup.add(line);
    return { line, basePos, offsetVec };
  });
  guideGroup.visible = false;
  root.add(guideGroup);

  let currentEval = evaluateFillLevel(25, s.H, cfg.sensorOffset);

  function setExplode(factor) {
    for (const item of explodables) {
      item.obj.position.copy(item.basePos).addScaledVector(item.offsetVec, factor);
    }
    guideGroup.visible = factor > 0.02;
    if (factor > 0.02) {
      for (const g of guideLines) {
        const posAttr = g.line.geometry.attributes.position;
        const target = g.basePos.clone().addScaledVector(g.offsetVec, factor);
        posAttr.setXYZ(1, target.x, target.y, target.z);
        posAttr.needsUpdate = true;
        g.line.computeLineDistances();
      }
    }
  }

  function setLidAngle(deg) {
    const rad = THREE.MathUtils.degToRad(deg);
    flapPivot.rotation.x = -rad;
    servo.hornPivot.rotation.x = -rad;
  }

  function setFillPercent(percent) {
    currentEval = evaluateFillLevel(percent, s.H, cfg.sensorOffset);
    const usable = Math.max(1, s.H - cfg.sensorOffset);
    const fillH = Math.max(0.2, (currentEval.percent / 100) * usable);

    trashMesh.visible = currentEval.percent > 0;
    trashMesh.scale.y = fillH;
    trashMesh.position.y = s.t + fillH / 2;
    trashMat.color.setHex(currentEval.hex);

    const beamDist = Math.max(1.0, topY - 1.3 - (s.t + fillH));
    levelBeam.scale.y = beamDist;

    indicators.green.mat.emissiveIntensity = currentEval.color === 'green' ? 1.6 : 0.08;
    indicators.yellow.mat.emissiveIntensity = currentEval.color === 'yellow' ? 1.6 : 0.08;
    indicators.red.mat.emissiveIntensity = currentEval.color === 'red' ? 2.0 : 0.08;

    return currentEval;
  }

  function setVisualState(mode, theme = 'dark') {
    const set = materials[mode] || materials.maket;
    for (const p of panels) {
      p.material = set[p.userData.matType];
      p.children.forEach((child) => {
        if (child.userData.isPanelEdge) child.material = set.edge;
      });
    }

    if (mode === 'blueprint') {
      dimLineMat.color.setHex(0x38bdf8);
      dimBayMat.color.setHex(0x7dd3fc);
      guideMat.color.setHex(0x38bdf8);
      levelBeam.material.color.setHex(0x38bdf8);
      handBeam.material.color.setHex(0x2dd4bf);
    } else if (theme === 'light') {
      dimLineMat.color.setHex(0xa84410);
      dimBayMat.color.setHex(0x544c42);
      guideMat.color.setHex(0xa84410);
      levelBeam.material.color.setHex(0xa84410);
      handBeam.material.color.setHex(0x15803d);
    } else {
      dimLineMat.color.setHex(0xe08247);
      dimBayMat.color.setHex(0xb4ada2);
      guideMat.color.setHex(0xe08247);
      levelBeam.material.color.setHex(0xe08247);
      handBeam.material.color.setHex(0x4cc38a);
    }
  }

  function updateAlarmAnimation(elapsedSec, isPaused = false) {
    if (currentEval.percent >= 80) {
      if (isPaused) {
        indicators.waveRing.material.opacity = 0.55;
        indicators.waveRing.scale.set(1.2, 1.2, 1);
      } else {
        const pulse = (Math.sin(elapsedSec * 9) + 1) / 2;
        indicators.waveRing.material.opacity = pulse * 0.85;
        const sc = 1 + pulse * 1.4;
        indicators.waveRing.scale.set(sc, sc, 1);
      }
    } else {
      indicators.waveRing.material.opacity = 0;
    }
  }

  setFillPercent(25);

  return {
    root,
    specs: s,
    labelAnchors,
    dimsGroup,
    beamsGroup,
    zonesGroup,
    handMock,
    setExplode,
    setLidAngle,
    setFillPercent,
    setVisualState,
    updateAlarmAnimation,
    getEval: () => currentEval,
  };
}
