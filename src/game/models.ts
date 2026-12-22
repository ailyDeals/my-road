import * as THREE from 'three';
import {
  type AutoColorSkin,
  type DistrictConfig,
  type TrafficKind,
} from './types';
import {
  createBdFlagTexture,
  createFireSidePanelTexture,
  createGoldCrownPanelTexture,
  createLicensePlateTexture,
  createSignboardTexture,
} from './textures';

export interface SharedAssets {
  shadowTex: THREE.CanvasTexture;
  warningRingTex: THREE.CanvasTexture;
  chargePadTex: THREE.CanvasTexture;
  truckArtTex: THREE.CanvasTexture;
  maxAnisotropy: number;
  wheelGeo: THREE.CylinderGeometry;
  tireMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  darkMetalMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  warningRingMat: THREE.MeshBasicMaterial;
}

export function createSharedAssets(
  shadowTex: THREE.CanvasTexture,
  warningRingTex: THREE.CanvasTexture,
  chargePadTex: THREE.CanvasTexture,
  truckArtTex: THREE.CanvasTexture,
  maxAnisotropy: number,
): SharedAssets {
  return {
    shadowTex,
    warningRingTex,
    chargePadTex,
    truckArtTex,
    maxAnisotropy,
    wheelGeo: new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12),
    tireMat: new THREE.MeshStandardMaterial({
      color: 0x1e242c,
      roughness: 0.9,
      metalness: 0.05,
    }),
    rimMat: new THREE.MeshStandardMaterial({
      color: 0xd9e1e8,
      roughness: 0.28,
      metalness: 0.82,
    }),
    glassMat: new THREE.MeshStandardMaterial({
      color: 0x99d6f5,
      roughness: 0.1,
      metalness: 0.15,
      transparent: true,
      opacity: 0.62,
    }),
    chromeMat: new THREE.MeshStandardMaterial({
      color: 0xe6ecf2,
      roughness: 0.2,
      metalness: 0.9,
    }),
    darkMetalMat: new THREE.MeshStandardMaterial({
      color: 0x262f3b,
      roughness: 0.55,
      metalness: 0.65,
    }),
    headlightMat: new THREE.MeshStandardMaterial({
      color: 0xfff8d6,
      emissive: 0xffe48a,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    }),
    taillightMat: new THREE.MeshStandardMaterial({
      color: 0xff2e3b,
      emissive: 0xef233c,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    }),
    woodMat: new THREE.MeshStandardMaterial({
      color: 0x8d5a32,
      roughness: 0.88,
      metalness: 0.02,
    }),
    skinMat: new THREE.MeshStandardMaterial({
      color: 0x9c6744,
      roughness: 0.78,
      metalness: 0.02,
    }),
    shadowMat: new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
    warningRingMat: new THREE.MeshBasicMaterial({
      map: warningRingTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  };
}

function addContactShadow(
  group: THREE.Group,
  assets: SharedAssets,
  w: number,
  d: number,
  y = 0.025,
): void {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    assets.shadowMat,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = y;
  group.add(shadow);
}

function makeWheel(
  assets: SharedAssets,
  radius = 0.32,
  width = 0.22,
): THREE.Group {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(assets.wheelGeo, assets.tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.scale.set(radius / 0.32, width / 0.22, radius / 0.32);
  tire.castShadow = true;
  wg.add(tire);
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 8),
    assets.rimMat,
  );
  rim.rotation.z = Math.PI / 2;
  wg.add(rim);
  return wg;
}

export interface AutoRig {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  canopyMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  wheelRimMat: THREE.MeshStandardMaterial;
  underglowMat: THREE.MeshBasicMaterial;
  sideDecalMat: THREE.MeshStandardMaterial;
  sideDecalMeshes: THREE.Mesh[];
  goldExtraGroup: THREE.Group;
  fireExtraGroup: THREE.Group;
  flameGroup: THREE.Group;
  flagMesh: THREE.Mesh;
  flagPoleGroup: THREE.Group;
  plateMat: THREE.MeshBasicMaterial;
  tiltGroup: THREE.Group;
  driverPivot: THREE.Group;
  driverHeadGroup: THREE.Group;
  driverLeftArm: THREE.Group;
  driverRightArm: THREE.Group;
  wheels: THREE.Group[];
  chargeAnchor: THREE.Vector3;
  batteryGlowMat: THREE.MeshStandardMaterial;
  goldDecalTex: THREE.CanvasTexture;
  fireDecalTex: THREE.CanvasTexture;
  goldPlateTex: THREE.CanvasTexture;
  firePlateTex: THREE.CanvasTexture;
}

function makeSpokedWheel(
  assets: SharedAssets,
  rimMat: THREE.Material,
  radius = 0.34,
  width = 0.22,
): THREE.Group {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(assets.wheelGeo, assets.tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.scale.set(radius / 0.32, width / 0.22, radius / 0.32);
  tire.castShadow = true;
  wg.add(tire);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, width + 0.04, 8),
    rimMat,
  );
  hub.rotation.z = Math.PI / 2;
  wg.add(hub);

  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.56, 0.032, 6, 12),
    rimMat,
  );
  rimRing.rotation.y = Math.PI / 2;
  rimRing.position.x = 0.095;
  wg.add(rimRing);

  const rimRing2 = rimRing.clone();
  rimRing2.position.x = -0.095;
  wg.add(rimRing2);

  // 6 crisp alloy spokes
  const spokeGeo = new THREE.BoxGeometry(width + 0.025, radius * 1.05, 0.032);
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.rotation.x = (i * Math.PI) / 3;
    wg.add(spoke);
  }
  return wg;
}

export function applyAutoSkin(rig: AutoRig, skin: AutoColorSkin): void {
  const variant = skin.variant || 'classic';
  rig.bodyMat.color.setHex(skin.bodyHex);
  rig.canopyMat.color.setHex(skin.canopyHex);
  rig.accentMat.color.setHex(skin.accentHex);

  if (variant === 'gold') {
    rig.bodyMat.metalness = 0.72;
    rig.bodyMat.roughness = 0.24;
    rig.bodyMat.emissive.setHex(0x8a5200);
    rig.bodyMat.emissiveIntensity = 0.2;
    rig.canopyMat.metalness = 0.65;
    rig.canopyMat.roughness = 0.26;
    rig.canopyMat.emissive.setHex(0x6b4200);
    rig.canopyMat.emissiveIntensity = 0.14;
    rig.wheelRimMat.color.setHex(0xfacc15);
    rig.wheelRimMat.metalness = 0.85;
    rig.wheelRimMat.roughness = 0.22;
    rig.underglowMat.color.setHex(0xfde047);
    rig.sideDecalMat.map = rig.goldDecalTex;
    rig.sideDecalMat.color.setHex(0xffffff);
    rig.sideDecalMat.needsUpdate = true;
    rig.sideDecalMeshes.forEach((m) => (m.visible = true));
    rig.goldExtraGroup.visible = true;
    rig.fireExtraGroup.visible = false;
    rig.flagPoleGroup.visible = true;
    rig.plateMat.map = rig.goldPlateTex;
    rig.plateMat.needsUpdate = true;
  } else if (variant === 'fire') {
    rig.bodyMat.metalness = 0.32;
    rig.bodyMat.roughness = 0.5;
    rig.bodyMat.emissive.setHex(0x280800);
    rig.bodyMat.emissiveIntensity = 0.12;
    rig.canopyMat.metalness = 0.25;
    rig.canopyMat.roughness = 0.62;
    rig.canopyMat.emissive.setHex(0x000000);
    rig.canopyMat.emissiveIntensity = 0;
    rig.wheelRimMat.color.setHex(0xd6d3d1);
    rig.wheelRimMat.metalness = 0.72;
    rig.wheelRimMat.roughness = 0.3;
    rig.underglowMat.color.setHex(0xf97316);
    rig.sideDecalMat.map = rig.fireDecalTex;
    rig.sideDecalMat.color.setHex(0xffffff);
    rig.sideDecalMat.needsUpdate = true;
    rig.sideDecalMeshes.forEach((m) => (m.visible = true));
    rig.goldExtraGroup.visible = false;
    rig.fireExtraGroup.visible = true;
    rig.flagPoleGroup.visible = false;
    rig.plateMat.map = rig.firePlateTex;
    rig.plateMat.needsUpdate = true;
  } else {
    rig.bodyMat.metalness = 0.26;
    rig.bodyMat.roughness = 0.35;
    rig.bodyMat.emissive.setHex(0x000000);
    rig.bodyMat.emissiveIntensity = 0;
    rig.canopyMat.metalness = 0.08;
    rig.canopyMat.roughness = 0.65;
    rig.canopyMat.emissive.setHex(0x000000);
    rig.canopyMat.emissiveIntensity = 0;
    rig.wheelRimMat.color.setHex(0xe2e8f0);
    rig.wheelRimMat.metalness = 0.78;
    rig.wheelRimMat.roughness = 0.28;
    rig.underglowMat.color.setHex(skin.bodyHex);
    rig.sideDecalMeshes.forEach((m) => (m.visible = false));
    rig.goldExtraGroup.visible = false;
    rig.fireExtraGroup.visible = false;
    rig.flagPoleGroup.visible = true;
    rig.plateMat.map = rig.goldPlateTex;
    rig.plateMat.needsUpdate = true;
  }
}

/**
 * Faceted Bangladeshi Easy Bike ("বাংলার সোনার অটো" / "আগুন Fire Edition" / Classic)
 * Forward faces -Z. Bottom-center pivot at y = 0.
 */
export function buildAutoRickshaw(
  assets: SharedAssets,
  skin: AutoColorSkin,
): AutoRig {
  const group = new THREE.Group();
  addContactShadow(group, assets, 2.75, 4.1, 0.028);

  const tiltGroup = new THREE.Group();
  group.add(tiltGroup);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: skin.bodyHex,
    roughness: 0.28,
    metalness: 0.6,
    flatShading: true,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: skin.canopyHex,
    roughness: 0.34,
    metalness: 0.45,
    flatShading: true,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: skin.accentHex,
    roughness: 0.38,
    metalness: 0.35,
    flatShading: true,
  });
  const wheelRimMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.24,
    metalness: 0.85,
  });
  const underglowMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.85,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x1e1f24,
    roughness: 0.78,
    metalness: 0.06,
    flatShading: true,
  });
  const batteryGlowMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.35,
    roughness: 0.32,
    metalness: 0.25,
  });

  const bdFlagTex = createBdFlagTexture();
  const goldDecalTex = createGoldCrownPanelTexture();
  const fireDecalTex = createFireSidePanelTexture();
  const goldPlateTex = createLicensePlateTexture('ঢাকা মেট্রো-থ\n১২-৩৪৫৬');
  const firePlateTex = createLicensePlateTexture('ঢাকা-মেট্রো-থ\n১১-৪৫৬৭');

  const sideDecalMat = new THREE.MeshStandardMaterial({
    map: goldDecalTex,
    roughness: 0.32,
    metalness: 0.35,
  });
  const plateMat = new THREE.MeshBasicMaterial({ map: goldPlateTex });
  const flagMat = new THREE.MeshStandardMaterial({
    map: bdFlagTex,
    side: THREE.DoubleSide,
    roughness: 0.65,
  });

  // 1. Lower steel chassis floorboard + subtle side glow trim
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.16, 3.12),
    assets.darkMetalMat,
  );
  chassis.position.set(0, 0.42, 0.05);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  tiltGroup.add(chassis);

  [-0.82, 0.82].forEach((sx) => {
    const glowBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.055, 2.35),
      underglowMat,
    );
    glowBar.position.set(sx, 0.36, 0.1);
    tiltGroup.add(glowBar);
  });

  // 2. Sculpted sloped Easy Bike front nose cowl (facing -Z)
  const noseLower = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.62, 0.72),
    bodyMat,
  );
  noseLower.position.set(0, 0.74, -1.16);
  noseLower.castShadow = true;
  tiltGroup.add(noseLower);

  const noseUpper = new THREE.Mesh(
    new THREE.BoxGeometry(1.28, 0.56, 0.56),
    bodyMat,
  );
  noseUpper.position.set(0, 1.15, -1.04);
  noseUpper.rotation.x = 0.24;
  noseUpper.castShadow = true;
  tiltGroup.add(noseUpper);

  // Tapered front wheel mudguard/fender
  const fender = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.18, 0.72),
    bodyMat,
  );
  fender.position.set(0, 0.58, -1.48);
  fender.rotation.x = 0.22;
  fender.castShadow = true;
  tiltGroup.add(fender);

  // Front & back Dhaka Metro license plates
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.2), plateMat);
  frontPlate.position.set(0, 0.56, -1.85);
  frontPlate.rotation.y = Math.PI;
  frontPlate.rotation.x = -0.18;
  tiltGroup.add(frontPlate);

  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.22), plateMat);
  rearPlate.position.set(0, 0.62, 1.66);
  tiltGroup.add(rearPlate);

  // Round BD flag stickers on nose flanks
  const roundFlagMat = new THREE.MeshBasicMaterial({ map: bdFlagTex });
  [-0.63, 0.63].forEach((fx) => {
    const sticker = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 14),
      roundFlagMat,
    );
    sticker.position.set(fx, 0.92, -1.12);
    sticker.rotation.y = fx > 0 ? Math.PI / 2 : -Math.PI / 2;
    tiltGroup.add(sticker);
  });

  // 3. Sculpted passenger rear cabin (enclosed upper sides just like the user's images!)
  const leftSideLower = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.72, 1.4),
    bodyMat,
  );
  leftSideLower.position.set(-0.76, 0.82, 0.88);
  leftSideLower.castShadow = true;
  tiltGroup.add(leftSideLower);

  const rightSideLower = leftSideLower.clone();
  rightSideLower.position.x = 0.76;
  tiltGroup.add(rightSideLower);

  // Rear upper angled enclosure pillars/quarters
  const leftQuarter = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.04, 0.88),
    bodyMat,
  );
  leftQuarter.position.set(-0.76, 1.62, 1.12);
  leftQuarter.castShadow = true;
  tiltGroup.add(leftQuarter);

  const rightQuarter = leftQuarter.clone();
  rightQuarter.position.x = 0.76;
  tiltGroup.add(rightQuarter);

  // Decorative custom decal panels on left & right rear sides
  const sideDecalMeshes: THREE.Mesh[] = [];
  const leftDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 0.66),
    sideDecalMat,
  );
  leftDecal.position.set(-0.84, 0.94, 0.82);
  leftDecal.rotation.y = -Math.PI / 2;
  tiltGroup.add(leftDecal);
  sideDecalMeshes.push(leftDecal);

  const rightDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 0.66),
    sideDecalMat,
  );
  rightDecal.position.set(0.84, 0.94, 0.82);
  rightDecal.rotation.y = Math.PI / 2;
  tiltGroup.add(rightDecal);
  sideDecalMeshes.push(rightDecal);

  // Upper side crest decal (visible in 3/4 lobby spin!)
  const leftUpperDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.56),
    sideDecalMat,
  );
  leftUpperDecal.position.set(-0.84, 1.62, 1.12);
  leftUpperDecal.rotation.y = -Math.PI / 2;
  tiltGroup.add(leftUpperDecal);
  sideDecalMeshes.push(leftUpperDecal);

  const rightUpperDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.56),
    sideDecalMat,
  );
  rightUpperDecal.position.set(0.84, 1.62, 1.12);
  rightUpperDecal.rotation.y = Math.PI / 2;
  tiltGroup.add(rightUpperDecal);
  sideDecalMeshes.push(rightUpperDecal);

  // Full sculpted rear back panel
  const backLower = new THREE.Mesh(
    new THREE.BoxGeometry(1.66, 0.78, 0.18),
    bodyMat,
  );
  backLower.position.set(0, 0.82, 1.54);
  backLower.castShadow = true;
  tiltGroup.add(backLower);

  const backUpper = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.0, 0.16),
    bodyMat,
  );
  backUpper.position.set(0, 1.64, 1.5);
  backUpper.castShadow = true;
  tiltGroup.add(backUpper);

  // Rear window cutout effect
  const backWin = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.5, 0.19),
    assets.glassMat,
  );
  backWin.position.set(0, 1.68, 1.51);
  tiltGroup.add(backWin);

  // Rear mudguards / fenders over rear wheels
  [-0.78, 0.78].forEach((rx) => {
    const rwFender = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.24, 0.9),
      bodyMat,
    );
    rwFender.position.set(rx, 0.68, 1.02);
    tiltGroup.add(rwFender);
  });

  // Heavy dark bumper bar
  const rearBumper = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.16, 0.18),
    accentMat,
  );
  rearBumper.position.set(0, 0.44, 1.62);
  tiltGroup.add(rearBumper);

  // 4. Quilted dark passenger & driver seats + backrests
  const rearSeat = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.24, 0.56),
    seatMat,
  );
  rearSeat.position.set(0, 0.74, 1.05);
  tiltGroup.add(rearSeat);

  const rearBackrest = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.52, 0.16),
    seatMat,
  );
  rearBackrest.position.set(0, 1.08, 1.32);
  tiltGroup.add(rearBackrest);

  // Mid seat / driver base box + backrest
  const driverBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.42, 0.5),
    bodyMat,
  );
  driverBase.position.set(0, 0.62, -0.22);
  tiltGroup.add(driverBase);

  const driverSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.18, 0.5),
    seatMat,
  );
  driverSeat.position.set(0, 0.88, -0.22);
  tiltGroup.add(driverSeat);

  const driverBackrest = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.42, 0.14),
    seatMat,
  );
  driverBackrest.position.set(0, 1.24, -0.02);
  tiltGroup.add(driverBackrest);

  // 5. Roof support pillars (front A-pillars + slim mid pillars)
  const frontPillarGeo = new THREE.CylinderGeometry(0.048, 0.056, 1.06, 8);
  [-0.64, 0.64].forEach((px) => {
    const fp = new THREE.Mesh(frontPillarGeo, bodyMat);
    fp.position.set(px, 1.66, -0.82);
    fp.rotation.x = 0.22;
    fp.castShadow = true;
    tiltGroup.add(fp);

    const mp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 1.66, 8),
      assets.darkMetalMat,
    );
    mp.position.set(px * 1.12, 1.32, 0.12);
    tiltGroup.add(mp);
  });

  // 6. Faceted sloping roof canopy
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.18, 2.75),
    canopyMat,
  );
  roof.position.set(0, 2.2, 0.24);
  roof.castShadow = true;
  tiltGroup.add(roof);

  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.14, 2.42),
    canopyMat,
  );
  roofCap.position.set(0, 2.34, 0.26);
  tiltGroup.add(roofCap);

  const roofVisor = new THREE.Mesh(
    new THREE.BoxGeometry(1.66, 0.12, 0.34),
    bodyMat,
  );
  roofVisor.position.set(0, 2.16, -1.16);
  roofVisor.rotation.x = 0.24;
  tiltGroup.add(roofVisor);

  // 7. Sleek low-profile roof battery pack pod (illegal charging cable target)
  const battBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.1, 0.56),
    batteryGlowMat,
  );
  battBox.position.set(0, 2.43, 0.35);
  battBox.castShadow = true;
  tiltGroup.add(battBox);

  // 8. Windshield glass + side rearview mirrors + steering handlebar
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.78, 0.06),
    assets.glassMat,
  );
  windshield.position.set(0, 1.68, -0.84);
  windshield.rotation.x = 0.22;
  tiltGroup.add(windshield);

  [-0.86, 0.86].forEach((mx) => {
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.035, 0.035),
      assets.darkMetalMat,
    );
    arm.position.set(mx * 0.85, 1.62, -0.78);
    tiltGroup.add(arm);
    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.24, 0.08),
      assets.darkMetalMat,
    );
    mirror.position.set(mx, 1.66, -0.76);
    tiltGroup.add(mirror);
  });

  const handleBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.68, 8),
    assets.darkMetalMat,
  );
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 1.24, -0.68);
  tiltGroup.add(handleBar);

  // 9. Twin bright headlights + wide rear taillights
  [-0.4, 0.4].forEach((lx) => {
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.2, 0.1),
      assets.headlightMat,
    );
    lamp.position.set(lx, 1.06, -1.39);
    tiltGroup.add(lamp);

    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.28, 0.08),
      assets.taillightMat,
    );
    tail.position.set(lx * 1.5, 0.84, 1.64);
    tiltGroup.add(tail);
  });

  // 10. Waving Bangladesh Flag attached cleanly to vertical brass pole at rear-right corner
  const flagPoleGroup = new THREE.Group();
  flagPoleGroup.position.set(0.7, 2.28, 1.46);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.03, 1.02, 6),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.85,
      roughness: 0.25,
    }),
  );
  pole.position.y = 0.5;
  flagPoleGroup.add(pole);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      metalness: 0.9,
      roughness: 0.2,
    }),
  );
  finial.position.y = 1.02;
  flagPoleGroup.add(finial);

  const flagGeo = new THREE.PlaneGeometry(0.74, 0.46, 4, 1);
  // Shift geometry so left edge pivots directly on the brass pole (zero gap!)
  flagGeo.translate(0.37, 0, 0);
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0, 0.76, 0);
  flagMesh.rotation.y = -Math.PI / 2;
  flagPoleGroup.add(flagMesh);
  tiltGroup.add(flagPoleGroup);

  // 11. Golden Edition Extra Details ("বাংলার সোনার অটো")
  const goldExtraGroup = new THREE.Group();
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    metalness: 0.9,
    roughness: 0.18,
  });
  const crownBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.18, 0.12, 6),
    crownMat,
  );
  crownBase.position.set(0, 2.48, -0.78);
  goldExtraGroup.add(crownBase);
  for (let i = 0; i < 4; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 4), crownMat);
    const a = (i / 4) * Math.PI * 2;
    spike.position.set(Math.cos(a) * 0.16, 2.6, -0.78 + Math.sin(a) * 0.16);
    goldExtraGroup.add(spike);
  }
  tiltGroup.add(goldExtraGroup);

  // 12. Fire Edition Extra Details ("আগুন Fire Edition": garland + rear flame shards!)
  const fireExtraGroup = new THREE.Group();
  const garlandMatRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.8 });
  const garlandMatOra = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.8 });
  for (let i = 0; i < 5; i++) {
    const flower = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.065, 0),
      i % 2 === 0 ? garlandMatRed : garlandMatOra,
    );
    flower.position.set(0.56, 1.38 - i * 0.1, -0.74);
    fireExtraGroup.add(flower);
  }

  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, 0.36, 1.66);
  const fYellow = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const fOrange = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const fRed = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  const flameSpecs: [number, number, number, number, THREE.Material][] = [
    [-0.52, 0.02, 0.13, 0.9, fOrange],
    [-0.36, 0.08, 0.1, 1.15, fYellow],
    [0.36, 0.08, 0.1, 1.15, fYellow],
    [0.52, 0.02, 0.13, 0.9, fOrange],
    [0, -0.02, 0.14, 1.05, fRed],
  ];
  for (const [fx, fy, rad, len, mat] of flameSpecs) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 5), mat);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(fx, fy, len * 0.48);
    flameGroup.add(cone);
  }
  fireExtraGroup.add(flameGroup);
  tiltGroup.add(fireExtraGroup);

  // 13. Articulated Driver silhouette (leans on steer, waves arm on horn, bounces with road!)
  const driverPivot = new THREE.Group();
  driverPivot.position.set(0, 0.92, -0.22);
  tiltGroup.add(driverPivot);

  const driverBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.52, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }),
  );
  driverBody.position.set(0, 0.26, 0);
  driverBody.castShadow = true;
  driverPivot.add(driverBody);

  const driverHeadGroup = new THREE.Group();
  driverHeadGroup.position.set(0, 0.68, 0);
  driverPivot.add(driverHeadGroup);

  const driverHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 10),
    assets.skinMat,
  );
  driverHead.castShadow = true;
  driverHeadGroup.add(driverHead);

  const gamcha = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.19, 0.08, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.85 }),
  );
  gamcha.position.set(0, 0.1, 0);
  driverHeadGroup.add(gamcha);

  // Articulated arms reaching forward toward the handlebar
  const armGeo = new THREE.BoxGeometry(0.12, 0.44, 0.12);
  const driverLeftArm = new THREE.Group();
  driverLeftArm.position.set(-0.27, 0.45, -0.02);
  const leftArmMesh = new THREE.Mesh(armGeo, assets.skinMat);
  leftArmMesh.position.set(0, -0.18, -0.04);
  driverLeftArm.add(leftArmMesh);
  driverLeftArm.rotation.x = -1.08;
  driverPivot.add(driverLeftArm);

  const driverRightArm = new THREE.Group();
  driverRightArm.position.set(0.27, 0.45, -0.02);
  const rightArmMesh = new THREE.Mesh(armGeo, assets.skinMat);
  rightArmMesh.position.set(0, -0.18, -0.04);
  driverRightArm.add(rightArmMesh);
  driverRightArm.rotation.x = -1.08;
  driverPivot.add(driverRightArm);

  // 14. 3 grounded alloy spoked wheels
  const frontWheel = makeSpokedWheel(assets, wheelRimMat, 0.34, 0.22);
  frontWheel.position.set(0, 0.34, -1.44);
  tiltGroup.add(frontWheel);

  const rearLeft = makeSpokedWheel(assets, wheelRimMat, 0.36, 0.24);
  rearLeft.position.set(-0.78, 0.36, 1.02);
  tiltGroup.add(rearLeft);

  const rearRight = makeSpokedWheel(assets, wheelRimMat, 0.36, 0.24);
  rearRight.position.set(0.78, 0.36, 1.02);
  tiltGroup.add(rearRight);

  const rig: AutoRig = {
    group,
    bodyMat,
    canopyMat,
    accentMat,
    wheelRimMat,
    underglowMat,
    sideDecalMat,
    sideDecalMeshes,
    goldExtraGroup,
    fireExtraGroup,
    flameGroup,
    flagMesh,
    flagPoleGroup,
    plateMat,
    tiltGroup,
    driverPivot,
    driverHeadGroup,
    driverLeftArm,
    driverRightArm,
    wheels: [frontWheel, rearLeft, rearRight],
    chargeAnchor: new THREE.Vector3(0, 2.52, 0.42),
    batteryGlowMat,
    goldDecalTex,
    fireDecalTex,
    goldPlateTex,
    firePlateTex,
  };

  applyAutoSkin(rig, skin);
  return rig;
}

export interface TrafficBlueprint {
  group: THREE.Group;
  halfW: number;
  halfD: number;
  wheels: THREE.Group[];
  warningRing?: THREE.Mesh;
}

export function buildTrafficVehicle(
  kind: TrafficKind,
  assets: SharedAssets,
): TrafficBlueprint {
  const group = new THREE.Group();
  const wheels: THREE.Group[] = [];

  if (kind === 'bus') {
    const busColors = [0xdc2626, 0x1d4ed8, 0x15803d, 0xc2410c];
    const color = busColors[Math.floor(Math.random() * busColors.length)];
    const bodyMat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.42,
      metalness: 0.22,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.5,
    });

    // Grounded contact shadow beneath bus + red warning ring
    addContactShadow(group, assets, 3.6, 8.8, 0.022);
    const ring = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 9.6),
      assets.warningRingMat,
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.032;
    group.add(ring);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.5, 7.6), bodyMat);
    lower.position.y = 1.25;
    lower.castShadow = true;
    lower.receiveShadow = true;
    group.add(lower);

    const upper = new THREE.Mesh(
      new THREE.BoxGeometry(2.44, 1.15, 7.5),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }),
    );
    upper.position.y = 2.55;
    upper.castShadow = true;
    group.add(upper);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.56, 0.24, 7.65),
      stripeMat,
    );
    stripe.position.y = 1.85;
    group.add(stripe);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(2.26, 0.9, 0.12),
      assets.glassMat,
    );
    windshield.position.set(0, 2.48, 3.74);
    group.add(windshield);

    const backGlass = windshield.clone();
    backGlass.position.z = -3.74;
    group.add(backGlass);

    // Side windows strip
    const sideWin = new THREE.Mesh(
      new THREE.BoxGeometry(2.48, 0.68, 6.4),
      assets.darkMetalMat,
    );
    sideWin.position.y = 2.52;
    group.add(sideWin);

    [-1.12, 1.12].forEach((wx) => {
      [-2.35, 2.35].forEach((wz) => {
        const w = makeWheel(assets, 0.52, 0.34);
        w.position.set(wx, 0.52, wz);
        group.add(w);
        wheels.push(w);
      });
    });

    // Headlights (facing +Z oncoming toward player)
    [-0.85, 0.85].forEach((lx) => {
      const h = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.24, 0.1),
        assets.headlightMat,
      );
      h.position.set(lx, 0.92, 3.82);
      group.add(h);
    });

    return { group, halfW: 1.28, halfD: 3.85, wheels, warningRing: ring };
  }

  if (kind === 'truck') {
    addContactShadow(group, assets, 3.4, 8.4, 0.022);
    const ring = new THREE.Mesh(
      new THREE.PlaneGeometry(5.0, 9.2),
      assets.warningRingMat,
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.032;
    group.add(ring);

    const cabMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.38,
      metalness: 0.28,
    });
    const cargoMat = new THREE.MeshStandardMaterial({
      map: assets.truckArtTex,
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.12,
    });

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.35, 7.0),
      assets.darkMetalMat,
    );
    chassis.position.y = 0.65;
    group.add(chassis);

    // Colorful Bangladeshi truck-art cargo box
    const cargo = new THREE.Mesh(
      new THREE.BoxGeometry(2.42, 2.1, 4.9),
      cargoMat,
    );
    cargo.position.set(0, 1.9, -0.95);
    cargo.castShadow = true;
    group.add(cargo);

    const tarpRoof = new THREE.Mesh(
      new THREE.BoxGeometry(2.46, 0.28, 4.95),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.85 }),
    );
    tarpRoof.position.set(0, 3.05, -0.95);
    group.add(tarpRoof);

    // Cab facing +Z
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.65, 1.75), cabMat);
    cab.position.set(0, 1.62, 2.45);
    cab.castShadow = true;
    group.add(cab);

    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(2.24, 0.52, 0.85),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }),
    );
    crown.position.set(0, 2.66, 2.38);
    group.add(crown);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(1.94, 0.68, 0.1),
      assets.glassMat,
    );
    glass.position.set(0, 1.95, 3.33);
    group.add(glass);

    [-1.08, 1.08].forEach((wx) => {
      [-2.1, 2.2].forEach((wz) => {
        const w = makeWheel(assets, 0.5, 0.34);
        w.position.set(wx, 0.5, wz);
        group.add(w);
        wheels.push(w);
      });
    });

    return { group, halfW: 1.24, halfD: 3.55, wheels, warningRing: ring };
  }

  if (kind === 'cng') {
    addContactShadow(group, assets, 2.1, 3.1, 0.025);
    const cngMat = new THREE.MeshStandardMaterial({
      color: 0x0f9d58,
      roughness: 0.42,
      metalness: 0.25,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.72, 2.15), cngMat);
    body.position.y = 0.68;
    body.castShadow = true;
    group.add(body);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.18, 1.85),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.8 }),
    );
    roof.position.set(0, 1.72, -0.08);
    roof.castShadow = true;
    group.add(roof);

    const cage = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 0.78, 1.55),
      assets.darkMetalMat,
    );
    cage.position.set(0, 1.32, -0.15);
    group.add(cage);

    const wind = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.52, 0.08),
      assets.glassMat,
    );
    wind.position.set(0, 1.34, 0.72);
    group.add(wind);

    const fw = makeWheel(assets, 0.27, 0.18);
    fw.position.set(0, 0.27, 0.95);
    group.add(fw);
    wheels.push(fw);

    [-0.64, 0.64].forEach((wx) => {
      const rw = makeWheel(assets, 0.28, 0.2);
      rw.position.set(wx, 0.28, -0.78);
      group.add(rw);
      wheels.push(rw);
    });

    return { group, halfW: 0.76, halfD: 1.25, wheels };
  }

  if (kind === 'car') {
    addContactShadow(group, assets, 2.5, 4.4, 0.025);
    const carPalette = [0xe2e8f0, 0x3b82f6, 0xef4444, 0xfbbf24, 0x64748b];
    const paint = new THREE.MeshStandardMaterial({
      color: carPalette[Math.floor(Math.random() * carPalette.length)],
      roughness: 0.28,
      metalness: 0.52,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.66, 3.65), paint);
    base.position.y = 0.62;
    base.castShadow = true;
    group.add(base);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.58, 1.9), paint);
    cabin.position.set(0, 1.2, -0.15);
    cabin.castShadow = true;
    group.add(cabin);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.44, 1.65),
      assets.glassMat,
    );
    glass.position.set(0, 1.2, -0.15);
    group.add(glass);

    [-0.86, 0.86].forEach((wx) => {
      [-1.12, 1.12].forEach((wz) => {
        const w = makeWheel(assets, 0.34, 0.22);
        w.position.set(wx, 0.34, wz);
        group.add(w);
        wheels.push(w);
      });
    });

    return { group, halfW: 0.94, halfD: 1.88, wheels };
  }

  if (kind === 'bike') {
    addContactShadow(group, assets, 1.2, 2.3, 0.025);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.45, 1.6),
      new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        roughness: 0.32,
        metalness: 0.4,
      }),
    );
    body.position.y = 0.64;
    body.castShadow = true;
    group.add(body);

    const rider = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.66, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 }),
    );
    rider.position.set(0, 1.12, -0.1);
    rider.castShadow = true;
    group.add(rider);

    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        roughness: 0.22,
        metalness: 0.3,
      }),
    );
    helmet.position.set(0, 1.62, -0.08);
    group.add(helmet);

    [-0.64, 0.64].forEach((wz) => {
      const w = makeWheel(assets, 0.3, 0.14);
      w.position.set(0, 0.3, wz);
      group.add(w);
      wheels.push(w);
    });

    return { group, halfW: 0.45, halfD: 0.95, wheels };
  }

  // Cycle Rickshaw (colorful Bangladeshi hood!)
  addContactShadow(group, assets, 1.9, 2.9, 0.025);
  const hoodColors = [0xe11d48, 0x2563eb, 0x9333ea, 0xea580c];
  const hoodMat = new THREE.MeshStandardMaterial({
    color: hoodColors[Math.floor(Math.random() * hoodColors.length)],
    roughness: 0.82,
  });
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.48, 0.82),
    assets.woodMat,
  );
  bench.position.set(0, 0.62, -0.35);
  bench.castShadow = true;
  group.add(bench);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.92, 0.9), hoodMat);
  hood.position.set(0, 1.32, -0.42);
  hood.castShadow = true;
  group.add(hood);

  const puller = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.6, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.88 }),
  );
  puller.position.set(0, 1.05, 0.55);
  group.add(puller);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 8),
    assets.skinMat,
  );
  head.position.set(0, 1.5, 0.55);
  group.add(head);

  const fw = makeWheel(assets, 0.34, 0.12);
  fw.position.set(0, 0.34, 0.92);
  group.add(fw);
  wheels.push(fw);

  [-0.64, 0.64].forEach((wx) => {
    const rw = makeWheel(assets, 0.36, 0.12);
    rw.position.set(wx, 0.36, -0.45);
    group.add(rw);
    wheels.push(rw);
  });

  return { group, halfW: 0.72, halfD: 1.2, wheels };
}

export function buildChaserPerson(assets: SharedAssets): {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
} {
  const group = new THREE.Group();
  addContactShadow(group, assets, 1.1, 1.1, 0.02);

  const shirtPalette = [0xfef08a, 0x38bdf8, 0xfb7185, 0xa3e635, 0xffffff];
  const lungiPalette = [0x1d4ed8, 0x0f766e, 0x7c2d12, 0x4338ca];

  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirtPalette[Math.floor(Math.random() * shirtPalette.length)],
    roughness: 0.88,
  });
  const lungiMat = new THREE.MeshStandardMaterial({
    color: lungiPalette[Math.floor(Math.random() * lungiPalette.length)],
    roughness: 0.9,
  });

  const legGeo = new THREE.BoxGeometry(0.18, 0.58, 0.18);
  const leftLeg = new THREE.Mesh(legGeo, lungiMat);
  leftLeg.position.set(-0.14, 0.3, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, lungiMat);
  rightLeg.position.set(0.14, 0.3, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.3), shirtMat);
  torso.position.y = 0.88;
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    assets.skinMat,
  );
  head.position.y = 1.42;
  head.castShadow = true;
  group.add(head);

  // Raised angry arms
  const armGeo = new THREE.BoxGeometry(0.14, 0.52, 0.14);
  const leftArm = new THREE.Mesh(armGeo, assets.skinMat);
  leftArm.position.set(-0.34, 1.15, -0.15);
  leftArm.rotation.x = -0.9;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, assets.skinMat);
  rightArm.position.set(0.34, 1.15, -0.15);
  rightArm.rotation.x = -0.9;
  group.add(rightArm);

  // Angry red headband + floating red alert marker so chasing public stands out clearly!
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.23, 0.08, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }),
  );
  band.position.y = 1.54;
  group.add(band);

  const alertDiamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshBasicMaterial({ color: 0xff2222 }),
  );
  alertDiamond.position.y = 2.08;
  group.add(alertDiamond);

  // Bamboo stick in right hand for comical Bengali গণধোলাই feel
  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.95, 6),
    assets.woodMat,
  );
  stick.position.set(0.42, 1.48, -0.35);
  stick.rotation.x = -0.6;
  group.add(stick);

  group.scale.setScalar(1.22);

  return { group, leftLeg, rightLeg, leftArm, rightArm };
}

export function buildRoadsideShop(
  assets: SharedAssets,
  district: DistrictConfig,
  side: -1 | 1,
): THREE.Group {
  const group = new THREE.Group();
  const awningColor =
    district.awningPalette[
      Math.floor(Math.random() * district.awningPalette.length)
    ];
  const signText =
    district.signTexts[Math.floor(Math.random() * district.signTexts.length)];

  // Timber frame + tin roof + counter
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.3, 3.2),
    new THREE.MeshStandardMaterial({
      color: 0xcab89d,
      roughness: 0.9,
    }),
  );
  backWall.position.set(0, 1.15, 0);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.85, 2.9),
    assets.woodMat,
  );
  counter.position.set(-side * 1.4, 0.42, 0);
  counter.castShadow = true;
  group.add(counter);

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.14, 3.45),
    new THREE.MeshStandardMaterial({
      color: awningColor,
      roughness: 0.72,
      metalness: 0.1,
    }),
  );
  awning.position.set(-side * 1.35, 2.15, 0);
  awning.rotation.z = side * 0.22;
  awning.castShadow = true;
  group.add(awning);

  // Bengali shop signboard facing the player camera (+Z)
  const hex = `#${awningColor.toString(16).padStart(6, '0')}`;
  const signTex = createSignboardTexture(
    signText,
    hex,
    '#fffbeb',
    assets.maxAnisotropy,
  );
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 0.78),
    new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  sign.position.set(-side * 0.9, 2.75, 1.65);
  group.add(sign);

  // Kettle / tea snacks prop on counter
  const jar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.2, 0.45, 8),
    assets.chromeMat,
  );
  jar.position.set(-side * 1.4, 1.05, 0.5);
  group.add(jar);

  return group;
}

export function buildTree(district: DistrictConfig): THREE.Group {
  const group = new THREE.Group();
  const isPalm = district.landmark === 'river' || district.landmark === 'sundarban';

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x6b4a2f,
    roughness: 0.95,
  });
  const leafColor =
    district.landmark === 'tea'
      ? 0x1e8f3e
      : district.landmark === 'mango'
        ? 0x2f8f34
        : 0x2b7e3c;
  const leafMat = new THREE.MeshStandardMaterial({
    color: leafColor,
    roughness: 0.85,
  });

  if (isPalm) {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.28, 5.2, 7),
      trunkMat,
    );
    trunk.position.y = 2.6;
    trunk.castShadow = true;
    group.add(trunk);

    for (let i = 0; i < 6; i++) {
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 2.4), leafMat);
      frond.position.y = 5.1;
      frond.rotation.y = (i * Math.PI * 2) / 6;
      frond.rotation.x = 0.45;
      frond.translateZ(1.0);
      frond.castShadow = true;
      group.add(frond);
    }
    return group;
  }

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.36, 2.4, 7),
    trunkMat,
  );
  trunk.position.y = 1.2;
  trunk.castShadow = true;
  group.add(trunk);

  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), leafMat);
  c1.position.y = 3.2;
  c1.castShadow = true;
  group.add(c1);

  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), leafMat);
  c2.position.set(0.75, 2.8, 0.4);
  group.add(c2);

  return group;
}

export function buildChargingStation(
  assets: SharedAssets,
  side: -1 | 1,
): { group: THREE.Group; poleTopOffset: THREE.Vector3 } {
  const group = new THREE.Group();

  // Yellow illegal charging pad sitting flush on road shoulder
  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 6.2),
    new THREE.MeshBasicMaterial({
      map: assets.chargePadTex,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.03, 0);
  group.add(pad);

  // Tall concrete utility pole right beside the pad
  const poleX = side * 2.05;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 6.8, 8),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 }),
  );
  pole.position.set(poleX, 3.4, 0);
  pole.castShadow = true;
  group.add(pole);

  // Yellow warning bands on the pole
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.25,
    roughness: 0.5,
  });
  [1.8, 2.8, 3.8].forEach((by) => {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.34, 8),
      bandMat,
    );
    band.position.set(poleX, by, 0);
    group.add(band);
  });

  // Crossbar & dangling illegal hook sign
  const cross = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.16, 0.16),
    assets.darkMetalMat,
  );
  cross.position.set(poleX - side * 0.45, 6.1, 0);
  group.add(cross);

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.85, 0.6),
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.55,
      metalness: 0.5,
    }),
  );
  box.position.set(poleX, 4.9, 0.2);
  group.add(box);

  // Bright bolt beacon sphere so players spot charging zones from far away
  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xfacc15,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  beacon.position.set(poleX - side * 0.8, 6.55, 0);
  group.add(beacon);

  return {
    group,
    poleTopOffset: new THREE.Vector3(poleX - side * 0.9, 5.9, 0),
  };
}

export function buildMetroRailSpan(assets: SharedAssets): THREE.Group {
  const span = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.88,
    metalness: 0.05,
  });
  const tealMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.45,
    metalness: 0.2,
  });

  // Overhead Metro Rail viaduct beam spanning cleanly along left boulevard edge
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.1, 24), concreteMat);
  deck.position.set(-10.2, 8.2, 0);
  span.add(deck);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.26, 24), tealMat);
  stripe.position.set(-10.2, 8.65, 0);
  span.add(stripe);

  // Tall pier column centered on median strip
  const pier = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.85, 8.2, 10),
    concreteMat,
  );
  pier.position.set(-10.2, 4.1, 0);
  pier.castShadow = true;
  span.add(pier);

  // Occasional sleek metro rail car
  if (Math.random() > 0.55) {
    const train = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.2, 13.5),
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.3,
        metalness: 0.35,
      }),
    );
    train.position.set(-10.5, 9.85, 0);
    span.add(train);
    const tStripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.68, 0.48, 13.6),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 }),
    );
    tStripe.position.set(-10.5, 9.65, 0);
    span.add(tStripe);
    const tWin = new THREE.Mesh(
      new THREE.BoxGeometry(2.64, 0.58, 12.2),
      assets.glassMat,
    );
    tWin.position.set(-10.5, 10.2, 0);
    span.add(tWin);
  }

  return span;
}

export function buildDistrictLandmark(
  district: DistrictConfig,
  assets: SharedAssets,
): THREE.Group | null {
  if (district.landmark === 'metro') {
    return buildMetroRailSpan(assets);
  }
  if (district.landmark === 'tea') {
    const g = new THREE.Group();
    const hill = new THREE.Mesh(
      new THREE.ConeGeometry(8.5, 5.2, 7),
      new THREE.MeshStandardMaterial({ color: 0x1e8f3e, roughness: 0.92 }),
    );
    hill.position.set(-16, 2.2, 0);
    g.add(hill);
    const hill2 = hill.clone();
    hill2.position.set(17, 2.6, -4);
    g.add(hill2);
    return g;
  }
  if (district.landmark === 'port') {
    const g = new THREE.Group();
    const craneMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.5,
      metalness: 0.4,
    });
    const mast = new THREE.Mesh(new THREE.BoxGeometry(1.1, 13, 1.1), craneMat);
    mast.position.set(16, 6.5, 0);
    g.add(mast);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(10, 0.8, 0.8), craneMat);
    arm.position.set(12, 12.2, 0);
    g.add(arm);
    // Green coastal hills
    const hill = new THREE.Mesh(
      new THREE.DodecahedronGeometry(6.5, 0),
      new THREE.MeshStandardMaterial({ color: 0x4d7c4f, roughness: 0.95 }),
    );
    hill.position.set(-17, 2.8, 0);
    g.add(hill);
    return g;
  }
  return null;
}

export interface SkyCloudItem {
  group: THREE.Group;
  speed: number;
  baseY: number;
  phase: number;
}

export interface SkyBackdropRig {
  group: THREE.Group;
  sunHalo: THREE.Mesh;
  clouds: SkyCloudItem[];
}

export function buildSkyBackdrop(): SkyBackdropRig {
  const group = new THREE.Group();

  // Bright warm low-poly sun high in the forward sky
  const sunPos = new THREE.Vector3(24, 34, -118);
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(4.8, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffe875, fog: false }),
  );
  sunCore.position.copy(sunPos);
  group.add(sunCore);

  const sunHalo = new THREE.Mesh(
    new THREE.CircleGeometry(10.5, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      fog: false,
    }),
  );
  sunHalo.position.set(sunPos.x, sunPos.y, sunPos.z - 0.5);
  group.add(sunHalo);

  const sunOuter = new THREE.Mesh(
    new THREE.CircleGeometry(16.5, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      fog: false,
    }),
  );
  sunOuter.position.set(sunPos.x, sunPos.y, sunPos.z - 1.0);
  group.add(sunOuter);

  // Fluffy low-poly drifting clouds across the sky horizon
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.96,
    metalness: 0,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.35,
    flatShading: true,
    fog: false,
  });

  const clouds: SkyCloudItem[] = [];
  const cloudConfigs: [number, number, number, number, number][] = [
    [-46, 26, -98, 1.35, 1.2],
    [-18, 30, -108, 1.15, 0.85],
    [8, 25, -102, 1.0, 1.4],
    [48, 28, -96, 1.25, 1.0],
    [-64, 22, -78, 0.95, 1.6],
    [32, 22, -76, 0.9, 1.1],
    [-8, 36, -122, 1.5, 0.7],
    [-38, 34, -120, 1.2, 0.95],
    [58, 33, -118, 1.3, 1.3],
    [16, 38, -126, 1.05, 0.8],
  ];

  cloudConfigs.forEach(([x, y, z, scale, speed], idx) => {
    const cg = new THREE.Group();
    const puffs: [number, number, number, number][] = [
      [0, 0, 0, 3.2],
      [-2.8, -0.5, 0.4, 2.3],
      [2.9, -0.6, -0.3, 2.4],
      [0.6, 1.2, -0.6, 2.2],
    ];
    for (const [px, py, pz, r] of puffs) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), cloudMat);
      m.position.set(px, py, pz);
      m.scale.set(1.25, 0.72, 0.9);
      cg.add(m);
    }
    cg.position.set(x, y, z);
    cg.scale.setScalar(scale);
    group.add(cg);
    clouds.push({ group: cg, speed, baseY: y, phase: idx * 1.1 });
  });

  return { group, sunHalo, clouds };
}

