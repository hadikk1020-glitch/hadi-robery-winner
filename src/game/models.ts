import * as THREE from 'three';
import {
  createAlertSpriteTexture,
  createContactShadowTexture,
  createCrateTexture,
  createStripedShirtTexture,
} from './textures';

export interface ThiefRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  lootSack: THREE.Mesh;
  ring: THREE.Mesh;
  disguiseGroup: THREE.Group;
}

export interface OfficerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  visionCone: THREE.Mesh;
  visionMat: THREE.MeshBasicMaterial;
  questionSprite: THREE.Sprite;
  alertSprite: THREE.Sprite;
  flashlightBulb: THREE.Mesh;
  stunRing: THREE.Group;
}

export interface NoiseDecoyRig {
  root: THREE.Group;
  body: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  ledMat: THREE.MeshStandardMaterial;
}

export interface TrickStationRig {
  root: THREE.Group;
  beacon: THREE.Mesh;
  beaconMat: THREE.MeshStandardMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  topSpinner: THREE.Group;
}

export interface HoloCloneRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
}

export interface FakeCallBeaconRig {
  root: THREE.Group;
  spinner: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
}

export interface InsiderNpcRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  coinBadge: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  badgeMat: THREE.MeshStandardMaterial;
}

export interface RoomBulkheadRig {
  root: THREE.Group;
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  lightMat: THREE.MeshStandardMaterial;
  doorGlowMat: THREE.MeshStandardMaterial;
  signMat: THREE.MeshStandardMaterial;
  lockMesh: THREE.Group;
}

export interface SecurityCameraRig {
  root: THREE.Group;
  headPivot: THREE.Group;
  visionCone: THREE.Mesh;
  visionMat: THREE.MeshBasicMaterial;
  statusLed: THREE.Mesh;
}

export interface LootRig {
  root: THREE.Group;
  spinner: THREE.Group;
  ring: THREE.Mesh;
  beam?: THREE.Mesh;
}

export interface TerminalRig {
  root: THREE.Group;
  screenMat: THREE.MeshStandardMaterial;
  beacon: THREE.Mesh;
  ring: THREE.Mesh;
}

export interface LaserRig {
  root: THREE.Group;
  beams: THREE.Mesh[];
  beamMat: THREE.MeshBasicMaterial;
  ledMat: THREE.MeshStandardMaterial;
}

export interface GetawayVanRig {
  root: THREE.Group;
  padRing: THREE.Mesh;
  padMat: THREE.MeshBasicMaterial;
  beaconBeam: THREE.Mesh;
  beaconMat: THREE.MeshBasicMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  cornerLampMat: THREE.MeshStandardMaterial;
}

export interface KeyRig {
  root: THREE.Group;
  spinner: THREE.Group;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
}

export interface EscapeGateRig {
  root: THREE.Group;
  signMat: THREE.MeshStandardMaterial;
  lightMat: THREE.MeshStandardMaterial;
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  lockGroup: THREE.Group;
  lockMat: THREE.MeshStandardMaterial;
  doorGlowMat: THREE.MeshStandardMaterial;
}

export interface PoliceCruiserRig {
  root: THREE.Group;
  redMat: THREE.MeshStandardMaterial;
  blueMat: THREE.MeshStandardMaterial;
}

// Shared shadow plane geometry
const sharedShadowGeo = new THREE.PlaneGeometry(1.55, 1.55);

export function createThiefModel(maxAnisotropy: number): ThiefRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Contact shadow grounded at y = 0.02
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const shadow = new THREE.Mesh(sharedShadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Subtle player stealth ring around feet
  const ringGeo = new THREE.RingGeometry(0.56, 0.72, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf5b82e,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  root.add(ring);

  const darkPantsMat = new THREE.MeshStandardMaterial({ color: 0x1e2433, roughness: 0.8, metalness: 0.05 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4, metalness: 0.1 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7, metalness: 0.0 });
  const shirtMat = new THREE.MeshStandardMaterial({
    map: createStripedShirtTexture(maxAnisotropy),
    roughness: 0.75,
    metalness: 0.05,
  });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x151922, roughness: 0.35, metalness: 0.15 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6c39d, roughness: 0.65, metalness: 0.0 });
  const maskMat = new THREE.MeshStandardMaterial({ color: 0x11151f, roughness: 0.35, metalness: 0.12 });
  const beanieMat = new THREE.MeshStandardMaterial({ color: 0x181f2e, roughness: 0.9, metalness: 0.0 });
  const sackMat = new THREE.MeshStandardMaterial({ color: 0xc29356, roughness: 0.85, metalness: 0.05 });
  const goldBuckleMat = new THREE.MeshStandardMaterial({ color: 0xf5b82e, roughness: 0.25, metalness: 0.85 });

  // Legs (articulated at hip y = 0.65)
  const makeLeg = (xOff: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOff, 0.64, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.34, 6, 12), darkPantsMat);
    thigh.position.y = -0.26;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.38), shoeMat);
    shoe.position.set(0, -0.54, 0.06);
    shoe.castShadow = true;
    legGroup.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 0.4), soleMat);
    sole.position.set(0, -0.61, 0.06);
    legGroup.add(sole);

    return legGroup;
  };

  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso (striped burglar sweater)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.68, 16), shirtMat);
  torso.position.y = 1.0;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Belt with brass buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.365, 0.1, 16), maskMat);
  belt.position.y = 0.72;
  bodyGroup.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), goldBuckleMat);
  buckle.position.set(0, 0.72, 0.35);
  bodyGroup.add(buckle);

  // Loot Sack strapped to back
  const lootSack = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), sackMat);
  lootSack.scale.set(0.95, 1.18, 0.82);
  lootSack.position.set(0, 1.02, -0.38);
  lootSack.castShadow = true;
  bodyGroup.add(lootSack);

  const sackKnot = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 8), sackMat);
  sackKnot.position.set(0, 1.4, -0.34);
  sackKnot.rotation.x = -0.3;
  bodyGroup.add(sackKnot);

  // Arms
  const makeArm = (xOff: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xOff, 1.26, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.36, 6, 10), shirtMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    armGroup.add(sleeve);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), gloveMat);
    glove.position.y = -0.46;
    glove.castShadow = true;
    armGroup.add(glove);
    return armGroup;
  };

  const leftArm = makeArm(-0.42);
  const rightArm = makeArm(0.42);
  bodyGroup.add(leftArm, rightArm);

  // Cartoon Head
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0);
  bodyGroup.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 16), skinMat);
  skull.castShadow = true;
  head.add(skull);

  // Cheeky cartoon nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), skinMat);
  nose.position.set(0, -0.02, 0.31);
  head.add(nose);

  // Domino bandit mask
  const maskBand = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.15, 18), maskMat);
  maskBand.position.set(0, 0.04, 0.01);
  head.add(maskBand);

  // Expressive eyes
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  [-0.11, 0.11].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), eyeWhiteMat);
    eye.position.set(ex, 0.04, 0.285);
    eye.scale.set(1, 0.85, 0.55);
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), pupilMat);
    pupil.position.set(ex, 0.04, 0.31);
    head.add(pupil);
  });

  // Ribbed black beanie + cuff + pom-pom
  const beanieDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.335, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    beanieMat
  );
  beanieDome.position.y = 0.07;
  beanieDome.castShadow = true;
  head.add(beanieDome);

  const beanieCuff = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 10, 20), beanieMat);
  beanieCuff.rotation.x = Math.PI / 2;
  beanieCuff.position.y = 0.14;
  head.add(beanieCuff);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), beanieMat);
  pom.position.set(0, 0.42, -0.04);
  head.add(pom);

  // Toggleable 3D "Cover Job Disguise" Kit (Safety Hard-Hat + Hi-Vis Vest + Inspector Clipboard)
  const disguiseGroup = new THREE.Group();
  disguiseGroup.visible = false;
  bodyGroup.add(disguiseGroup);

  const hardHatMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.25,
    roughness: 0.28,
    metalness: 0.15,
  });
  const hiVisMat = new THREE.MeshStandardMaterial({
    color: 0xa3e635,
    emissive: 0x65a30d,
    emissiveIntensity: 0.35,
    roughness: 0.55,
  });
  const stripeSilverMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.75,
  });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });

  // Yellow Inspector Hard-Hat perched cleanly over the head
  const hatDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.39, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hardHatMat
  );
  hatDome.position.set(0, 1.76, 0);
  hatDome.castShadow = true;
  disguiseGroup.add(hatDome);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.48, 0.055, 18), hardHatMat);
  hatBrim.position.set(0, 1.77, 0.05);
  disguiseGroup.add(hatBrim);

  const hatRidge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.62), hardHatMat);
  hatRidge.position.set(0, 2.08, 0);
  disguiseGroup.add(hatRidge);

  // High-visibility safety vest shell + reflective bands
  const vestShell = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.39, 0.58, 16), hiVisMat);
  vestShell.position.set(0, 1.03, 0);
  disguiseGroup.add(vestShell);

  const vestStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.382, 0.395, 0.11, 16),
    stripeSilverMat
  );
  vestStripe.position.set(0, 0.94, 0);
  disguiseGroup.add(vestStripe);

  // Fake Inspector Clipboard held out in front
  const clipboard = new THREE.Group();
  clipboard.position.set(0.34, 1.08, 0.42);
  clipboard.rotation.set(-0.35, -0.22, 0);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.04), boardMat);
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.048), paperMat);
  clipboard.add(board, paper);
  disguiseGroup.add(clipboard);

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    lootSack,
    ring,
    disguiseGroup,
  };
}

export function createVisionConeGeometry(range: number, angleDeg: number): THREE.BufferGeometry {
  const angleRad = THREE.MathUtils.degToRad(angleDeg);
  const segments = 24;
  const positions: number[] = [];
  const uvs: number[] = [];

  for (let i = 0; i < segments; i++) {
    const a0 = -angleRad / 2 + (angleRad * i) / segments;
    const a1 = -angleRad / 2 + (angleRad * (i + 1)) / segments;

    // Origin
    positions.push(0, 0, 0);
    uvs.push(0.5, 0);

    // Point 1 (+Z is forward)
    positions.push(Math.sin(a0) * range, 0, Math.cos(a0) * range);
    uvs.push(0, 1);

    // Point 2
    positions.push(Math.sin(a1) * range, 0, Math.cos(a1) * range);
    uvs.push(1, 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function createOfficerModel(viewRange: number, viewAngleDeg: number): OfficerRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const shadow = new THREE.Mesh(sharedShadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Ground-projected Vision Cone
  const coneGeo = createVisionConeGeometry(viewRange, viewAngleDeg);
  const visionMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const visionCone = new THREE.Mesh(coneGeo, visionMat);
  visionCone.position.y = 0.04;
  visionCone.renderOrder = 2;
  root.add(visionCone);

  const uniformMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.62, metalness: 0.08 });
  const darkNavyMat = new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.72, metalness: 0.1 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.2 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2bf97, roughness: 0.65, metalness: 0.0 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5b82e, roughness: 0.2, metalness: 0.9 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.2 });

  const makeLeg = (xOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.66, 0);
    const pant = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.34, 6, 12), darkNavyMat);
    pant.position.y = -0.26;
    pant.castShadow = true;
    leg.add(pant);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.4), bootMat);
    boot.position.set(0, -0.55, 0.06);
    boot.castShadow = true;
    leg.add(boot);
    return leg;
  };

  const leftLeg = makeLeg(-0.19);
  const rightLeg = makeLeg(0.19);
  bodyGroup.add(leftLeg, rightLeg);

  // Broad cartoon police torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.35, 0.74, 16), uniformMat);
  torso.position.y = 1.04;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Gold police star badge
  const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), goldMat);
  badge.scale.set(1, 1, 0.4);
  badge.position.set(0.16, 1.18, 0.35);
  bodyGroup.add(badge);

  // Tie & utility belt
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.06), darkNavyMat);
  tie.position.set(0, 1.14, 0.35);
  bodyGroup.add(tie);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.365, 0.11, 16), beltMat);
  belt.position.y = 0.72;
  bodyGroup.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.08), goldMat);
  buckle.position.set(0, 0.72, 0.35);
  bodyGroup.add(buckle);

  // Arms + Flashlight in right hand
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.46, 1.32, 0);
  const lSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 6, 10), uniformMat);
  lSleeve.position.y = -0.22;
  lSleeve.castShadow = true;
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), skinMat);
  lHand.position.y = -0.46;
  leftArm.add(lSleeve, lHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.46, 1.32, 0);
  const rSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 6, 10), uniformMat);
  rSleeve.position.y = -0.22;
  rSleeve.castShadow = true;
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), skinMat);
  rHand.position.y = -0.46;
  // Brass flashlight held forward
  const torchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.34, 10), beltMat);
  torchBody.rotation.x = Math.PI / 2;
  torchBody.position.set(0, -0.44, 0.16);
  const flashlightBulb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.05, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );
  flashlightBulb.rotation.x = Math.PI / 2;
  flashlightBulb.position.set(0, -0.44, 0.34);
  rightArm.add(rSleeve, rHand, torchBody, flashlightBulb);
  rightArm.rotation.x = -0.55;
  bodyGroup.add(leftArm, rightArm);

  // Head + Mustache + Peaked Police Cap
  const head = new THREE.Group();
  head.position.set(0, 1.68, 0);
  bodyGroup.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), skinMat);
  skull.castShadow = true;
  head.add(skull);

  // Cartoon mustache
  const stacheMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.85 });
  const stache = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.08), stacheMat);
  stache.position.set(0, -0.09, 0.29);
  head.add(stache);

  // Eyes & stern brows
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
    eye.position.set(ex, 0.03, 0.29);
    head.add(eye);
  });

  // Peaked police cap
  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.31, 0.2, 16), darkNavyMat);
  capCrown.position.y = 0.25;
  capCrown.castShadow = true;
  head.add(capCrown);

  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 16), beltMat);
  capBand.position.y = 0.15;
  head.add(capBand);

  const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.26), bootMat);
  capVisor.position.set(0, 0.13, 0.26);
  capVisor.rotation.x = 0.15;
  head.add(capVisor);

  const capBadge = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), goldMat);
  capBadge.scale.set(1, 1, 0.4);
  capBadge.position.set(0, 0.24, 0.33);
  head.add(capBadge);

  // Floating 3D Alert Sprites above officer head
  const questionSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: createAlertSpriteTexture('?', '#F59E0B'), transparent: true })
  );
  questionSprite.position.set(0, 2.65, 0);
  questionSprite.scale.set(0.85, 0.85, 1);
  questionSprite.visible = false;
  root.add(questionSprite);

  const alertSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: createAlertSpriteTexture('!', '#EF4444'), transparent: true })
  );
  alertSprite.position.set(0, 2.75, 0);
  alertSprite.scale.set(0.95, 0.95, 1);
  alertSprite.visible = false;
  root.add(alertSprite);

  // Spinning Electric Stun Halo (shown when EMP Jammer stuns an officer)
  const stunRing = new THREE.Group();
  stunRing.position.set(0, 2.38, 0);
  stunRing.visible = false;
  const stunHaloMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const stunStarMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const stunTorus = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 8, 20), stunHaloMat);
  stunTorus.rotation.x = Math.PI / 2;
  stunRing.add(stunTorus);
  for (let s = 0; s < 3; s++) {
    const a = (s / 3) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), stunStarMat);
    star.position.set(Math.cos(a) * 0.48, 0.04, Math.sin(a) * 0.48);
    stunRing.add(star);
  }
  root.add(stunRing);

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    visionCone,
    visionMat,
    questionSprite,
    alertSprite,
    flashlightBulb,
    stunRing,
  };
}

export function createSecurityCameraModel(range: number, fovDeg: number): SecurityCameraRig {
  const root = new THREE.Group();

  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.75 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.2 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });

  // Vertical mount pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.2, 10), metalMat);
  pole.position.y = 1.6;
  pole.castShadow = true;
  root.add(pole);

  const headPivot = new THREE.Group();
  headPivot.position.y = 3.1;
  root.add(headPivot);

  const camHousing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.62), bodyMat);
  camHousing.position.set(0, 0, 0.25);
  camHousing.rotation.x = 0.35;
  camHousing.castShadow = true;
  headPivot.add(camHousing);

  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.14, 12), lensMat);
  lens.rotation.x = Math.PI / 2 + 0.35;
  lens.position.set(0, -0.1, 0.56);
  headPivot.add(lens);

  const statusLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.6,
    })
  );
  statusLed.position.set(0.12, 0.08, 0.54);
  headPivot.add(statusLed);

  // Projected floor cone attached to headPivot so it rotates with the camera
  const coneGeo = createVisionConeGeometry(range, fovDeg);
  const visionMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const visionCone = new THREE.Mesh(coneGeo, visionMat);
  visionCone.position.y = -3.05; // sits on floor y = 0.05
  visionCone.renderOrder = 2;
  headPivot.add(visionCone);

  return { root, headPivot, visionCone, visionMat, statusLed };
}

export function createLootModel(kind: 'coin' | 'goldbar' | 'gem' | 'target'): LootRig {
  const root = new THREE.Group();
  const spinner = new THREE.Group();
  root.add(spinner);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5b82e,
    roughness: 0.18,
    metalness: 0.92,
    emissive: 0x784800,
    emissiveIntensity: 0.22,
  });

  const ringColor = kind === 'target' ? 0xf5b82e : kind === 'gem' ? 0x34d399 : 0xfbbf24;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(kind === 'target' ? 0.95 : 0.48, kind === 'target' ? 1.15 : 0.62, 28),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  root.add(ring);

  let beam: THREE.Mesh | undefined;

  if (kind === 'coin') {
    // Lush 3D Stacked Green Cash Bundles with Gold Money Straps
    const billMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x15803d,
      emissiveIntensity: 0.28,
      roughness: 0.42,
      metalness: 0.08,
    });
    const billEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xbbf7d0,
      roughness: 0.55,
      metalness: 0.05,
    });
    const strapMat = new THREE.MeshStandardMaterial({
      color: 0xf5b82e,
      emissive: 0xb45309,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.78,
    });
    const stacks: Array<[number, number, number, number]> = [
      [0, 0.42, 0, 0.08],
      [0.14, 0.58, -0.06, -0.22],
      [-0.1, 0.74, 0.08, 0.3],
    ];
    stacks.forEach(([sx, sy, sz, rot]) => {
      const bundle = new THREE.Group();
      bundle.position.set(sx, sy, sz);
      bundle.rotation.y = rot;

      const noteBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.34), billMat);
      noteBody.castShadow = true;
      const sideEdge = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.11, 0.36), billEdgeMat);
      const goldBand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.155, 0.36), strapMat);
      bundle.add(noteBody, sideEdge, goldBand);
      spinner.add(bundle);
    });
  } else if (kind === 'goldbar') {
    const barGeo = new THREE.BoxGeometry(0.54, 0.2, 0.28);
    const positions = [
      [-0.16, 0.46, 0.12],
      [0.16, 0.46, -0.12],
      [0, 0.68, 0],
    ];
    positions.forEach(([x, y, z]) => {
      const bar = new THREE.Mesh(barGeo, goldMat);
      bar.position.set(x, y, z);
      bar.castShadow = true;
      spinner.add(bar);
    });
  } else if (kind === 'gem') {
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.35,
      roughness: 0.1,
      metalness: 0.15,
      clearcoat: 1.0,
    });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), gemMat);
    gem.scale.set(0.85, 1.25, 0.85);
    gem.position.y = 0.82;
    gem.castShadow = true;
    spinner.add(gem);
  } else {
    // Grand Target Pedestal + Centerpiece Crown/Diamond Artifact + Light Beam
    const pedBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.82, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.3 })
    );
    pedBase.position.y = 0.41;
    pedBase.castShadow = true;
    pedBase.receiveShadow = true;
    root.add(pedBase);

    const pedTrim = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 1.4), goldMat);
    pedTrim.position.y = 0.82;
    root.add(pedTrim);

    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.16, 0.95),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 })
    );
    cushion.position.y = 0.92;
    root.add(cushion);

    // Sparkling Crown + Diamond centerpiece
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 10, 20), goldMat);
    crownBand.rotation.x = Math.PI / 2;
    crownBand.position.y = 1.38;
    spinner.add(crownBand);

    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.44, 0),
      new THREE.MeshPhysicalMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55,
        roughness: 0.08,
        metalness: 0.25,
        clearcoat: 1.0,
      })
    );
    diamond.position.y = 1.72;
    diamond.scale.set(1, 1.35, 1);
    diamond.castShadow = true;
    spinner.add(diamond);

    // Tall golden spotlight beam so player always spots the target!
    beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.95, 5.2, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 2.65;
    beam.renderOrder = 3;
    root.add(beam);
  }

  return { root, spinner, ring, beam };
}

export function createEscapeKeyModel(): KeyRig {
  const root = new THREE.Group();
  const spinner = new THREE.Group();
  root.add(spinner);

  // Polished golden key + glowing cyan gem accent (composite 7-part model)
  const keyGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    roughness: 0.15,
    metalness: 0.92,
  });
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.85,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
  });

  // Ground halo ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.12, 32),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  // Ornate pedestal base so the key stands out cleanly
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.72, 0.42, 16),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.55 })
  );
  ped.position.y = 0.21;
  ped.castShadow = true;
  root.add(ped);

  const pedBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.055, 8, 24),
    gemMat
  );
  pedBand.rotation.x = Math.PI / 2;
  pedBand.position.y = 0.42;
  root.add(pedBand);

  // Key assembly angled jauntily inside spinner
  const keyGroup = new THREE.Group();
  keyGroup.position.y = 1.42;
  keyGroup.rotation.z = -0.35;
  spinner.add(keyGroup);

  // Bow ring
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 12, 24), keyGoldMat);
  bow.position.y = 0.42;
  bow.castShadow = true;
  keyGroup.add(bow);

  // Glowing cyan jewel inset inside bow
  const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), gemMat);
  jewel.position.y = 0.42;
  keyGroup.add(jewel);

  // Collar ring
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 12), keyGoldMat);
  collar.position.y = 0.05;
  keyGroup.add(collar);

  // Shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.96, 12), keyGoldMat);
  shaft.position.y = -0.45;
  shaft.castShadow = true;
  keyGroup.add(shaft);

  // Key teeth (double bit)
  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.12), keyGoldMat);
  tooth1.position.set(0.18, -0.68, 0);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.12), keyGoldMat);
  tooth2.position.set(0.14, -0.88, 0);
  keyGroup.add(tooth1, tooth2);

  // Tall cyan-gold beacon beam so player can spot the Golden Key from afar
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.85, 5.4, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beam.position.y = 2.75;
  beam.renderOrder = 3;
  root.add(beam);

  return { root, spinner, ring, beam };
}

export function createHidingSpotModel(
  style: 'bush' | 'crate' | 'alcove',
  radius: number,
  maxAnisotropy: number
): THREE.Group {
  const root = new THREE.Group();

  // Subtle dashed-feel emerald hide ring on floor
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.14, radius, 28),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  root.add(ring);

  if (style === 'bush') {
    const potMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65, metalness: 0.05 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 });

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.48, 0.65, 14), potMat);
    pot.position.y = 0.325;
    pot.castShadow = true;
    root.add(pot);

    const puffs: Array<[number, number, number, number, boolean]> = [
      [0, 1.15, 0, 0.72, false],
      [-0.45, 0.95, 0.25, 0.5, true],
      [0.45, 0.98, -0.22, 0.52, true],
      [0.15, 1.48, 0.12, 0.48, false],
    ];
    puffs.forEach(([x, y, z, r, bright]) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), bright ? leafMat2 : leafMat1);
      puff.position.set(x, y, z);
      puff.castShadow = true;
      root.add(puff);
    });
  } else if (style === 'crate') {
    const crateMat = new THREE.MeshStandardMaterial({
      map: createCrateTexture(maxAnisotropy),
      roughness: 0.8,
      metalness: 0.05,
    });
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.35, 1.45), crateMat);
    crate.position.y = 0.675;
    crate.castShadow = true;
    crate.receiveShadow = true;
    root.add(crate);

    const topCrate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.75), crateMat);
    topCrate.position.set(0.28, 1.65, -0.22);
    topCrate.rotation.y = 0.35;
    topCrate.castShadow = true;
    root.add(topCrate);
  } else {
    // Velvet museum / penthouse privacy booth
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.55, metalness: 0.1 });
    const velvetMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.88 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xf5b82e, roughness: 0.25, metalness: 0.85 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.92, 0.16, 16), woodMat);
    base.position.y = 0.08;
    root.add(base);

    const curtain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.78, 0.84, 1.95, 16, 1, true, 0, Math.PI * 1.45),
      velvetMat
    );
    curtain.position.y = 1.05;
    curtain.castShadow = true;
    root.add(curtain);

    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.06, 8, 20), brassMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 2.02;
    root.add(crown);
  }

  return root;
}

export function createSecurityTerminalModel(): TerminalRig {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.8 });

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.3, 0.65), bodyMat);
  stand.position.y = 0.65;
  stand.castShadow = true;
  root.add(stand);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.55, 0.72), trimMat);
  hood.position.set(0, 1.48, 0.04);
  hood.rotation.x = -0.22;
  hood.castShadow = true;
  root.add(hood);

  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.42), screenMat);
  screen.position.set(0, 1.5, 0.41);
  screen.rotation.x = -0.22;
  root.add(screen);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    screenMat
  );
  beacon.position.y = 1.96;
  root.add(beacon);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.32, 24),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  root.add(ring);

  return { root, screenMat, beacon, ring };
}

export function createLaserGateModel(x1: number, z1: number, x2: number, z2: number): LaserRig {
  const root = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.75 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.5,
  });

  const makePost = (px: number, pz: number) => {
    const g = new THREE.Group();
    g.position.set(px, 0, pz);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.0, 10), postMat);
    cyl.position.y = 1.0;
    cyl.castShadow = true;
    g.add(cyl);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), ledMat);
    cap.position.y = 2.05;
    g.add(cap);
    return g;
  };

  root.add(makePost(x1, z1), makePost(x2, z2));

  const dx = x2 - x1;
  const dz = z2 - z1;
  const length = Math.hypot(dx, dz);
  const midX = (x1 + x2) / 2;
  const midZ = (z1 + z2) / 2;
  const yaw = Math.atan2(dx, dz);

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xff2a4b,
    transparent: true,
    opacity: 0.88,
  });

  const beams: THREE.Mesh[] = [];
  const heights = [0.55, 1.05, 1.55];
  heights.forEach((h) => {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, length, 8), beamMat);
    beam.rotation.x = Math.PI / 2;
    const holder = new THREE.Group();
    holder.position.set(midX, h, midZ);
    holder.rotation.y = yaw;
    holder.add(beam);
    root.add(holder);
    beams.push(beam);
  });

  return { root, beams, beamMat, ledMat };
}

function createEscapePadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Dark asphalt pad base
  ctx.fillStyle = '#0d1b2a';
  ctx.fillRect(0, 0, 512, 512);

  // Diagonal hazard border stripes
  ctx.save();
  ctx.beginPath();
  ctx.rect(12, 12, 488, 488);
  ctx.clip();
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 22;
  for (let i = -512; i < 1024; i += 44) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();
  }
  ctx.restore();

  // Inner clear pad
  ctx.fillStyle = '#0a1624';
  ctx.fillRect(42, 42, 428, 428);

  // Glowing inner rectangle outline
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 8;
  ctx.strokeRect(52, 52, 408, 408);

  // Bold ESCAPE AREA lettering
  ctx.fillStyle = '#34d399';
  ctx.font = '900 66px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ESCAPE', 256, 200);
  ctx.fillStyle = '#fde047';
  ctx.font = '900 62px system-ui, -apple-system, sans-serif';
  ctx.fillText('AREA', 256, 275);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('GETAWAY EXTRACTION ZONE', 256, 355);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEscapeSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#06281e';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = '#ecfdf5';
  ctx.font = '900 50px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ESCAPE DOOR', 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEscapeGateArchModel(openingWidth: number): EscapeGateRig {
  const root = new THREE.Group();
  const span = Math.max(7.2, Math.min(12.8, openingWidth));
  const halfSpan = span / 2;

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.32,
    metalness: 0.72,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf5b82e,
    roughness: 0.3,
    metalness: 0.4,
  });
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });

  // Left and Right Gantry Pillars
  [-halfSpan + 0.45, halfSpan - 0.45].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.7, 0.72), steelMat);
    pillar.position.set(px, 2.35, 0);
    pillar.castShadow = true;
    root.add(pillar);

    const band = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.48, 0.78), stripeMat);
    band.position.set(px, 1.0, 0);
    root.add(band);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), lightMat);
    lamp.position.set(px, 4.88, 0);
    root.add(lamp);
  });

  // Overhead Crossbeam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(span, 0.6, 0.76), steelMat);
  beam.position.set(0, 4.58, 0);
  beam.castShadow = true;
  root.add(beam);

  // Double-sided Illuminated "ESCAPE DOOR" Signboard
  const signTex = createEscapeSignTexture();
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissiveMap: signTex,
    emissive: 0x34d399,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.72, 1.18), signMat);
  signFront.position.set(0, 4.6, -0.4);
  signFront.rotation.y = Math.PI;
  root.add(signFront);

  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.72, 1.18), signMat);
  signBack.position.set(0, 4.6, 0.4);
  root.add(signBack);

  // Animated 3D Double-Leaf Vault Escape Door (physically locked until Cash + Key collected!)
  const innerClearWidth = span - 1.5;
  const leafWidth = innerClearWidth / 2;
  const doorHeight = 4.15;

  const doorPanelMat = new THREE.MeshStandardMaterial({
    color: 0x2a3b68,
    roughness: 0.34,
    metalness: 0.58,
  });
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.05,
    roughness: 0.2,
  });
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    roughness: 0.2,
    metalness: 0.88,
  });

  const buildDoorLeaf = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (halfSpan - 0.78), 0, 0);

    const offsetX = -side * (leafWidth / 2);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(leafWidth - 0.08, doorHeight, 0.34),
      doorPanelMat
    );
    panel.position.set(offsetX, doorHeight / 2, 0);
    panel.castShadow = true;
    panel.receiveShadow = true;
    pivot.add(panel);

    // Colorful horizontal glowing door bars
    [1.15, 2.95].forEach((barY) => {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(leafWidth - 0.24, 0.2, 0.4),
        doorGlowMat
      );
      bar.position.set(offsetX, barY, 0);
      pivot.add(bar);
    });

    // Gold recessed frame trim
    const frameTop = new THREE.Mesh(
      new THREE.BoxGeometry(leafWidth - 0.08, 0.16, 0.4),
      stripeMat
    );
    frameTop.position.set(offsetX, doorHeight - 0.12, 0);
    pivot.add(frameTop);

    // Brass vertical pull handle near center seam
    const handleX = -side * (leafWidth - 0.45);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.95, 10), handleMat);
    handle.position.set(handleX, 2.05, -0.26);
    const handleBack = handle.clone();
    handleBack.position.z = 0.26;
    pivot.add(handle, handleBack);

    return pivot;
  };

  const leftDoorPivot = buildDoorLeaf(-1);
  const rightDoorPivot = buildDoorLeaf(1);
  root.add(leftDoorPivot, rightDoorPivot);

  // Center Glowing Padlock Emblem (disappears when unlocked with the Golden Key!)
  const lockGroup = new THREE.Group();
  lockGroup.position.set(0, 2.15, 0);
  const lockMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.2,
    roughness: 0.22,
    metalness: 0.78,
  });
  const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.62), lockMat);
  const lockShackle = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.09, 10, 20, Math.PI),
    handleMat
  );
  lockShackle.position.y = 0.42;
  const keyhole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.08, 0.66, 10),
    new THREE.MeshBasicMaterial({ color: 0x0f172a })
  );
  keyhole.rotation.x = Math.PI / 2;
  keyhole.position.y = -0.04;
  lockGroup.add(lockBody, lockShackle, keyhole);
  root.add(lockGroup);

  return {
    root,
    signMat,
    lightMat,
    leftDoorPivot,
    rightDoorPivot,
    lockGroup,
    lockMat,
    doorGlowMat,
  };
}

export function createEscapeCompassArrow(): THREE.Group {
  const g = new THREE.Group();
  const arrowMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.75), arrowMat);
  shaft.position.set(0, 0.25, 1.35);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.75, 4), arrowMat);
  head.rotation.x = Math.PI / 2;
  head.position.set(0, 0.25, 1.95);
  g.add(shaft, head);
  g.userData.arrowMat = arrowMat;
  g.visible = false;
  return g;
}

export function createGetawayVanModel(escapeRadius: number): GetawayVanRig {
  const root = new THREE.Group();

  // Painted ESCAPE AREA square extraction pad on the ground
  const padSize = escapeRadius * 1.95;
  const paintedPad = new THREE.Mesh(
    new THREE.PlaneGeometry(padSize, padSize),
    new THREE.MeshStandardMaterial({
      map: createEscapePadTexture(),
      roughness: 0.55,
      metalness: 0.1,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  paintedPad.rotation.x = -Math.PI / 2;
  paintedPad.position.y = 0.03;
  paintedPad.receiveShadow = true;
  root.add(paintedPad);

  // Pulsing outer escape ring
  const padMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const padRing = new THREE.Mesh(
    new THREE.RingGeometry(escapeRadius - 0.35, escapeRadius + 0.15, 40),
    padMat
  );
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.y = 0.05;
  root.add(padRing);

  // 4 Illuminated Extraction Corner Bollards
  const bollardMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.6,
  });
  const cornerLampMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const cornerOff = padSize * 0.48;
  [
    [-cornerOff, -cornerOff],
    [cornerOff, -cornerOff],
    [-cornerOff, cornerOff],
    [cornerOff, cornerOff],
  ].forEach(([cx, cz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.35, 10), bollardMat);
    post.position.set(cx, 0.675, cz);
    post.castShadow = true;
    root.add(post);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), cornerLampMat);
    orb.position.set(cx, 1.48, cz);
    root.add(orb);
  });

  // Tall Translucent Extraction Light Pillar
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(escapeRadius * 0.78, escapeRadius * 0.96, 8.5, 28, 1, true),
    beaconMat
  );
  beaconBeam.position.y = 4.25;
  beaconBeam.renderOrder = 3;
  root.add(beaconBeam);

  // Stylized cartoon getaway van parked right beside the escape pad
  const van = new THREE.Group();
  van.position.set(0, 0, escapeRadius + 1.8);
  root.add(van);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.45 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf5b82e, roughness: 0.35, metalness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.12, metalness: 0.6 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
  });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.1, 4.5), bodyMat);
  lower.position.y = 0.96;
  lower.castShadow = true;
  van.add(lower);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.86, 3.6), bodyMat);
  cabin.position.set(0, 1.84, -0.25);
  cabin.castShadow = true;
  van.add(cabin);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.26, 4.54), stripeMat);
  stripe.position.y = 1.0;
  van.add(stripe);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.64, 0.12), glassMat);
  windshield.position.set(0, 1.8, 1.56);
  windshield.rotation.x = -0.18;
  van.add(windshield);

  // Headlights
  [-0.78, 0.78].forEach((hx) => {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.12), headlightMat);
    lamp.position.set(hx, 0.9, 2.26);
    van.add(lamp);
  });

  // 4 Wheels
  const wheelPositions: Array<[number, number]> = [
    [-1.18, 1.3],
    [1.18, 1.3],
    [-1.18, -1.3],
    [1.18, -1.3],
  ];
  wheelPositions.forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.36, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.46, wz);
    tire.castShadow = true;
    van.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.39, 10), hubMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.46, wz);
    van.add(hub);
  });

  return { root, padRing, padMat, beaconBeam, beaconMat, headlightMat, cornerLampMat };
}

export function createPoliceCruiserModel(): PoliceCruiserRig {
  const root = new THREE.Group();

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.25 });
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.7 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.85 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.78, 4.2), navyMat);
  chassis.position.y = 0.74;
  chassis.castShadow = true;
  root.add(chassis);

  const doors = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.74, 1.9), whiteMat);
  doors.position.y = 0.76;
  root.add(doors);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.66, 2.05), whiteMat);
  roof.position.set(0, 1.44, -0.1);
  roof.castShadow = true;
  root.add(roof);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.52, 2.12), glassMat);
  windshield.position.set(0, 1.4, -0.1);
  root.add(windshield);

  // Siren lightbar
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.8,
  });
  const blueMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x3b82f6,
    emissiveIntensity: 1.8,
  });
  const sirenRed = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.32), redMat);
  sirenRed.position.set(-0.34, 1.86, -0.1);
  const sirenBlue = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.32), blueMat);
  sirenBlue.position.set(0.34, 1.86, -0.1);
  root.add(sirenRed, sirenBlue);

  // Wheels
  [
    [-1.08, 1.25],
    [1.08, 1.25],
    [-1.08, -1.25],
    [1.08, -1.25],
  ].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.4, wz);
    root.add(tire);
  });

  return { root, redMat, blueMat };
}

export function createDecorProp(
  kind: 'column' | 'fountain' | 'desk' | 'lamp' | 'painting' | 'vaultDoor' | 'carpet',
  w = 3,
  d = 3,
  color = 0x991b1b
): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'carpet') {
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.025;
    rug.receiveShadow = true;
    g.add(rug);
    return g;
  }

  if (kind === 'lamp') {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 4.2, 10), poleMat);
    pole.position.y = 2.1;
    pole.castShadow = true;
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfbbf24,
        emissiveIntensity: 1.5,
      })
    );
    globe.position.y = 4.35;
    g.add(pole, globe);
    return g;
  }

  if (kind === 'fountain') {
    const stone = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65 });
    const water = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.2,
    });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.8, 0.65, 20), stone);
    basin.position.y = 0.325;
    basin.castShadow = true;
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.1, 20), water);
    pool.position.y = 0.66;
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.48, 1.5, 14), stone);
    tier.position.y = 1.1;
    const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.45, 0.3, 16), stone);
    topBowl.position.y = 1.85;
    g.add(basin, pool, tier, topBowl);
    return g;
  }

  if (kind === 'desk') {
    const wood = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.65 });
    const lampGreen = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.8,
      roughness: 0.25,
    });
    const brass = new THREE.MeshStandardMaterial({ color: 0xf5b82e, roughness: 0.2, metalness: 0.9 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.18), brass);
    base.position.y = 1.95;
    const shade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.28), lampGreen);
    shade.position.y = 2.18;
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.7), wood);
    deskTop.position.y = 1.78;
    g.add(deskTop, base, shade);
    return g;
  }

  if (kind === 'painting') {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.7, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xd4a02c, roughness: 0.28, metalness: 0.8 })
    );
    frame.position.y = 2.05;
    const canvas = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 })
    );
    canvas.position.set(0, 2.05, 0.1);
    g.add(frame, canvas);
    return g;
  }

  if (kind === 'vaultDoor') {
    const brass = new THREE.MeshStandardMaterial({ color: 0xd4a02c, roughness: 0.25, metalness: 0.88 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.75 });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.26, 10, 24, Math.PI), brass);
    arch.position.y = 1.7;
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.08, 8, 16), brass);
    wheel.position.set(1.65, 1.5, 0.5);
    wheel.rotation.y = Math.PI * 0.35;
    const doorPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.26, 20), steel);
    doorPlate.rotation.z = Math.PI / 2;
    doorPlate.rotation.y = 0.45;
    doorPlate.position.set(1.75, 1.5, 0.8);
    g.add(arch, doorPlate, wheel);
    return g;
  }

  return g;
}

export function createNoiseDecoyModel(isCoin = false): NoiseDecoyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const ringMat = new THREE.MeshBasicMaterial({
    color: isCoin ? 0xfde047 : 0x22d3ee,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.05, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  root.add(ring);

  const ledMat = new THREE.MeshStandardMaterial({
    color: isCoin ? 0xfde047 : 0x22d3ee,
    emissive: isCoin ? 0xf59e0b : 0x06b6d4,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  if (isCoin) {
    // Gleaming spinning distraction coin
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.85,
    });
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 18), coinMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.y = 0.42;
    body.add(coin);
    const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), ledMat);
    glint.position.y = 0.88;
    body.add(glint);
    return { root, body, ring, ringMat, ledMat };
  }

  // Composite 3D Cartoon Boombox Noise Decoy
  const shellMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.55,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xec4899,
    emissive: 0xdb2777,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  const coneMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.6,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.48), shellMat);
  chassis.position.y = 0.36;
  chassis.castShadow = true;
  body.add(chassis);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 16, Math.PI), trimMat);
  handle.position.y = 0.68;
  body.add(handle);

  // Dual glowing speaker cones
  [-0.32, 0.32].forEach((sx) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 16), ledMat);
    rim.position.set(sx, 0.36, 0.25);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.1, 0.06, 14), coneMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(sx, 0.36, 0.23);
    body.add(rim, cone);
  });

  // Top beacon LED
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.52, 8), shellMat);
  antenna.position.set(0.45, 0.88, 0);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), ledMat);
  beacon.position.set(0.45, 1.16, 0);
  body.add(antenna, beacon);

  return { root, body, ring, ringMat, ledMat };
}

export function createTrickStationModel(kind: 'fake_call' | 'cover_job'): TrickStationRig {
  const root = new THREE.Group();
  const topSpinner = new THREE.Group();
  root.add(topSpinner);

  const isCall = kind === 'fake_call';
  const accentHex = isCall ? 0xf43f5e : 0xfacc15;
  const secondaryHex = isCall ? 0xc026d3 : 0x10b981;

  const ringMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.72, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: isCall ? 0x2e1065 : 0x134e4a,
    roughness: 0.36,
    metalness: 0.52,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: secondaryHex,
    emissive: secondaryHex,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.65,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.4,
    roughness: 0.18,
  });

  if (isCall) {
    // Composite 8-part 3D "False Tip Call" Intercom Booth
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 0.92), trimMat);
    base.position.y = 0.12;
    base.receiveShadow = true;
    root.add(base);

    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.75, 0.72), bodyMat);
    kiosk.position.y = 1.1;
    kiosk.castShadow = true;
    root.add(kiosk);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.24, 0.88), trimMat);
    canopy.position.y = 2.08;
    canopy.castShadow = true;
    root.add(canopy);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.5),
      new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        emissive: 0xec4899,
        emissiveIntensity: 1.0,
        roughness: 0.2,
      })
    );
    screen.position.set(0, 1.42, 0.37);
    root.add(screen);

    // Classic police-tip handset mounted on the right side
    const handsetMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.3, metalness: 0.35 });
    const handset = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.42, 6, 10), handsetMat);
    handset.position.set(0.52, 1.38, 0.12);
    handset.rotation.z = 0.22;
    root.add(handset);

    // Rotating megaphone / antenna spinner on top
    topSpinner.position.y = 2.52;
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), beaconMat);
    topSpinner.add(beacon);

    const dish = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 18), beaconMat);
    dish.rotation.x = Math.PI / 2;
    topSpinner.add(dish);

    return { root, beacon, beaconMat, ring, ringMat, topSpinner };
  }

  // Composite 8-part 3D "Cover Job Disguise" Locker Station
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.2, 0.96), trimMat);
  plinth.position.y = 0.1;
  root.add(plinth);

  const locker = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.88, 0.78), bodyMat);
  locker.position.y = 1.12;
  locker.castShadow = true;
  root.add(locker);

  const doorLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 1.66, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
  );
  doorLine.position.set(0, 1.12, 0.4);
  root.add(doorLine);

  const handleMat = new THREE.MeshStandardMaterial({ color: 0xf5b82e, roughness: 0.22, metalness: 0.85 });
  [-0.14, 0.14].forEach((hx) => {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.08), handleMat);
    handle.position.set(hx, 1.18, 0.42);
    root.add(handle);
  });

  // Floating rotating golden hard-hat display emblem above the locker!
  topSpinner.position.y = 2.48;
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    beaconMat
  );
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 16), beaconMat);
  hatBrim.position.y = 0.02;
  topSpinner.add(beacon, hatBrim);

  return { root, beacon, beaconMat, ring, ringMat, topSpinner };
}

export function createHoloCloneModel(): HoloCloneRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const holoMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x6366f1,
    emissiveIntensity: 1.25,
    transparent: true,
    opacity: 0.72,
    roughness: 0.15,
    metalness: 0.3,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.1,
    transparent: true,
    opacity: 0.82,
    roughness: 0.2,
  });

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.95, 28), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  const makeLeg = (xOff: number) => {
    const g = new THREE.Group();
    g.position.set(xOff, 0.64, 0);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.42, 6, 10), holoMat);
    m.position.y = -0.3;
    g.add(m);
    return g;
  };
  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);
  bodyGroup.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.68, 14), holoMat);
  torso.position.y = 1.0;
  bodyGroup.add(torso);

  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), accentMat);
  sack.scale.set(0.95, 1.15, 0.8);
  sack.position.set(0, 1.02, -0.36);
  bodyGroup.add(sack);

  const makeArm = (xOff: number) => {
    const g = new THREE.Group();
    g.position.set(xOff, 1.26, 0);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.38, 6, 8), holoMat);
    m.position.y = -0.24;
    g.add(m);
    return g;
  };
  const leftArm = makeArm(-0.42);
  const rightArm = makeArm(0.42);
  bodyGroup.add(leftArm, rightArm);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), holoMat);
  head.position.y = 1.62;
  bodyGroup.add(head);

  const beanie = new THREE.Mesh(
    new THREE.SphereGeometry(0.33, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    accentMat
  );
  beanie.position.y = 1.7;
  bodyGroup.add(beanie);

  return { root, bodyGroup, leftLeg, rightLeg, leftArm, rightArm, ring, ringMat };
}

export function createFakeCallBeaconModel(): FakeCallBeaconRig {
  const root = new THREE.Group();
  const spinner = new THREE.Group();
  root.add(spinner);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.45, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  root.add(ring);

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xec4899,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 4.6, 16, 1, true), beamMat);
  beam.position.y = 2.3;
  root.add(beam);

  const sirenMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });

  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), sirenMat);
  diamond.position.y = 1.65;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.07, 8, 20), goldMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 1.65;
  spinner.add(diamond, halo);

  return { root, spinner, ring, ringMat };
}

export function createInsiderNpcModel(): InsiderNpcRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Pulsing gold interaction ring on floor
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.62, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  // Contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.45),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.025;
  root.add(shadowDisc);

  const coatMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.58, metalness: 0.08 });
  const trousersMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5cba7, roughness: 0.6 });
  const tieMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xd97706,
    emissiveIntensity: 0.3,
    roughness: 0.3,
  });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.55 });
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.85 });
  const caseMat = new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.45, metalness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.82,
  });

  // Legs
  [-0.17, 0.17].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.44, 6, 10), trousersMat);
    leg.position.set(lx, 0.34, 0);
    leg.castShadow = true;
    bodyGroup.add(leg);
  });

  // Trench coat torso
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.96, 14), coatMat);
  coat.position.y = 1.02;
  coat.castShadow = true;
  bodyGroup.add(coat);

  // Collar + Golden Tie
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.45, 0.06), tieMat);
  tie.position.set(0, 1.18, 0.34);
  bodyGroup.add(tie);

  // Arms + Briefcase in right hand
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.44, 6, 8), coatMat);
  leftArm.position.set(-0.42, 1.08, 0.04);
  leftArm.rotation.z = 0.14;
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.44, 6, 8), coatMat);
  rightArm.position.set(0.42, 1.04, 0.06);
  rightArm.rotation.z = -0.14;
  rightArm.castShadow = true;
  bodyGroup.add(leftArm, rightArm);

  const briefcase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.48), caseMat);
  briefcase.position.set(0.54, 0.66, 0.08);
  briefcase.castShadow = true;
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.12), goldMat);
  clasp.position.set(0.54, 0.86, 0.08);
  bodyGroup.add(briefcase, clasp);

  // Head + Sunglasses + Fedora Hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), skinMat);
  head.position.y = 1.66;
  head.castShadow = true;
  bodyGroup.add(head);

  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.14), shadeMat);
  shades.position.set(0, 1.68, 0.23);
  bodyGroup.add(shades);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 16), hatMat);
  hatBrim.position.y = 1.88;
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.24, 16), hatMat);
  hatCrown.position.y = 2.02;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.055, 16), goldMat);
  hatBand.position.y = 1.92;
  bodyGroup.add(hatBrim, hatCrown, hatBand);

  // Floating spinning Golden Rupee Coin Emblem above the Insider
  const coinBadge = new THREE.Group();
  coinBadge.position.y = 2.55;
  const badgeMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.85,
  });
  const coinDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 18), badgeMat);
  coinDisc.rotation.x = Math.PI / 2;
  const coinHalo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 20), badgeMat);
  coinBadge.add(coinDisc, coinHalo);
  root.add(coinBadge);

  return { root, bodyGroup, coinBadge, ring, ringMat, badgeMat };
}

function createRoomSignTexture(labelText: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = '#e0f2fe';
  ctx.font = '900 42px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRoomBulkheadModel(openingWidth: number, labelText: string): RoomBulkheadRig {
  const root = new THREE.Group();
  const span = Math.max(7.0, Math.min(11.0, openingWidth));
  const halfSpan = span / 2;

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.34,
    metalness: 0.72,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.3,
    roughness: 0.2,
  });

  // Left & Right Pillars
  [-halfSpan + 0.4, halfSpan - 0.4].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 4.4, 0.7), steelMat);
    pillar.position.set(px, 2.2, 0);
    pillar.castShadow = true;
    root.add(pillar);

    const band = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.38, 0.76), accentMat);
    band.position.set(px, 1.1, 0);
    root.add(band);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), lightMat);
    lamp.position.set(px, 4.56, 0);
    root.add(lamp);
  });

  // Overhead Crossbeam + Double-sided Signboard
  const beam = new THREE.Mesh(new THREE.BoxGeometry(span, 0.54, 0.74), steelMat);
  beam.position.set(0, 4.28, 0);
  beam.castShadow = true;
  root.add(beam);

  const signTex = createRoomSignTexture(labelText);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissiveMap: signTex,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.76, 1.05), signMat);
  signFront.position.set(0, 4.3, -0.39);
  signFront.rotation.y = Math.PI;
  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.76, 1.05), signMat);
  signBack.position.set(0, 4.3, 0.39);
  root.add(signFront, signBack);

  // Double-leaf security bulkhead doors
  const innerWidth = span - 1.4;
  const leafWidth = innerWidth / 2;
  const doorHeight = 3.92;

  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.36,
    metalness: 0.62,
  });
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.05,
    roughness: 0.22,
  });

  const makeLeaf = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (halfSpan - 0.72), 0, 0);
    const offsetX = -side * (leafWidth / 2);

    const panel = new THREE.Mesh(new THREE.BoxGeometry(leafWidth - 0.08, doorHeight, 0.32), panelMat);
    panel.position.set(offsetX, doorHeight / 2, 0);
    panel.castShadow = true;
    panel.receiveShadow = true;
    pivot.add(panel);

    [1.1, 2.75].forEach((barY) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(leafWidth - 0.22, 0.18, 0.38), doorGlowMat);
      bar.position.set(offsetX, barY, 0);
      pivot.add(bar);
    });

    return pivot;
  };

  const leftDoorPivot = makeLeaf(-1);
  const rightDoorPivot = makeLeaf(1);
  root.add(leftDoorPivot, rightDoorPivot);

  // Center holographic lock badge
  const lockMesh = new THREE.Group();
  lockMesh.position.set(0, 2.0, 0);
  const lockBox = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.74, 0.56), lightMat);
  const shackle = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.075, 8, 16, Math.PI),
    accentMat
  );
  shackle.position.y = 0.36;
  lockMesh.add(lockBox, shackle);
  root.add(lockMesh);

  return { root, leftDoorPivot, rightDoorPivot, lightMat, doorGlowMat, signMat, lockMesh };
}
