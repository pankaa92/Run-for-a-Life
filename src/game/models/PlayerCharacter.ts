import * as THREE from 'three';
import { CharacterId, PowerUpType } from '../../types/game';
import { MaterialLibrary } from '../materials';

export class PlayerCharacter {
  public readonly group: THREE.Group;
  private readonly rig: THREE.Group;
  private readonly torso: THREE.Group;
  private readonly headGroup: THREE.Group;
  private readonly leftArm: THREE.Group;
  private readonly rightArm: THREE.Group;
  private readonly leftForearm: THREE.Group;
  private readonly rightForearm: THREE.Group;
  private readonly leftLeg: THREE.Group;
  private readonly rightLeg: THREE.Group;
  private readonly leftCalf: THREE.Group;
  private readonly rightCalf: THREE.Group;

  private readonly tunicMat: THREE.MeshStandardMaterial;
  private readonly scarfMat: THREE.MeshStandardMaterial;
  private readonly pantsMat: THREE.MeshStandardMaterial;
  private readonly hairMat: THREE.MeshStandardMaterial;
  private readonly skinMat: THREE.MeshStandardMaterial;
  private readonly visorMat: THREE.MeshPhysicalMaterial;

  // Distinct character silhouettes & accessories
  private readonly fedoraGroup: THREE.Group;
  private readonly kasaHatGroup: THREE.Group;
  private readonly ponytailGroup: THREE.Group;
  private readonly twinBladesGroup: THREE.Group;
  private readonly backpackGroup: THREE.Group;
  private readonly zaraCape: THREE.Mesh;
  private readonly zaraCirclet: THREE.Mesh;
  private readonly kaitoMask: THREE.Mesh;

  // Special traversal attachments
  private readonly ziplineHandle: THREE.Group;
  private readonly minecartGroup: THREE.Group;
  private readonly minecartWheels: THREE.Mesh[] = [];

  private readonly contactShadow: THREE.Mesh;
  private readonly shieldBubble: THREE.Mesh;
  private readonly magnetRing: THREE.Mesh;
  private readonly speedAura: THREE.Mesh;
  private readonly jumpBootsGlow: THREE.Mesh;
  private readonly multHalo: THREE.Mesh;

  private runPhase = 0;
  private lastStepHalf = 0;
  private turnTilt = 0;
  private stumbleTime = 0;
  private landSquash = 0;
  private deathTime = 0;
  private isDead = false;
  private deathFallMode: 'COLLISION' | 'PIT' = 'COLLISION';

  private ownGeometries: THREE.BufferGeometry[] = [];
  private ownMaterials: THREE.Material[] = [];

  constructor(materials: MaterialLibrary) {
    this.group = new THREE.Group();
    this.rig = new THREE.Group();
    this.group.add(this.rig);

    this.skinMat = new THREE.MeshStandardMaterial({
      color: 0xd99b72,
      roughness: 0.62,
      metalness: 0.02,
    });
    this.tunicMat = new THREE.MeshStandardMaterial({
      color: 0x1e564b,
      roughness: 0.72,
      metalness: 0.06,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x52311b,
      roughness: 0.48,
      metalness: 0.12,
    });
    this.pantsMat = new THREE.MeshStandardMaterial({
      color: 0x262b33,
      roughness: 0.82,
      metalness: 0.04,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.24,
      metalness: 0.88,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.35,
      metalness: 0.85,
    });
    this.scarfMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.78,
      metalness: 0.04,
    });
    this.hairMat = new THREE.MeshStandardMaterial({
      color: 0x231710,
      roughness: 0.85,
      metalness: 0.02,
    });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.25,
    });
    const eyeIrisMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.15,
    });
    this.visorMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.35,
      clearcoat: 1.0,
    });

    this.ownMaterials.push(
      this.skinMat,
      this.tunicMat,
      leatherMat,
      this.pantsMat,
      brassMat,
      ironMat,
      this.scarfMat,
      this.hairMat,
      eyeWhiteMat,
      eyeIrisMat,
      this.visorMat
    );

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      this.ownGeometries.push(g);
      return g;
    };

    // Sculpted Pelvis & Utility Belt (y = 0.94)
    const pelvis = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.19, 0.14, 6, 12)),
      this.pantsMat
    );
    pelvis.rotation.z = Math.PI / 2;
    pelvis.position.set(0, 0.92, 0);
    pelvis.castShadow = true;
    this.rig.add(pelvis);

    const belt = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.22, 0.23, 0.1, 14)),
      leatherMat
    );
    belt.scale.set(1.08, 1, 0.78);
    belt.position.set(0, 0.98, 0);
    this.rig.add(belt);

    const buckle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.1, 0.09, 0.05)),
      brassMat
    );
    buckle.position.set(0, 0.98, -0.17);
    this.rig.add(buckle);

    // Hip pouches
    [-0.22, 0.22].forEach((px) => {
      const pouch = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 0.12, 0.14)),
        leatherMat
      );
      pouch.position.set(px, 0.92, 0);
      this.rig.add(pouch);
    });

    // Sculpted Upper Torso (human ribcage & jacket taper)
    this.torso = new THREE.Group();
    this.torso.position.set(0, 1.02, 0);
    this.rig.add(this.torso);

    const waist = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.21, 0.18, 0.22, 14)),
      this.tunicMat
    );
    waist.scale.set(1.08, 1, 0.72);
    waist.position.set(0, 0.1, 0);
    waist.castShadow = true;
    this.torso.add(waist);

    const chest = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.25, 0.21, 0.34, 14)),
      this.tunicMat
    );
    chest.scale.set(1.12, 1, 0.74);
    chest.position.set(0, 0.36, 0);
    chest.castShadow = true;
    this.torso.add(chest);

    // Shoulder yoke & leather chest strap
    const shoulders = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.11, 0.36, 6, 12)),
      this.tunicMat
    );
    shoulders.rotation.z = Math.PI / 2;
    shoulders.position.set(0, 0.5, 0);
    shoulders.castShadow = true;
    this.torso.add(shoulders);

    const chestStrap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.46, 0.07, 0.31)),
      leatherMat
    );
    chestStrap.position.set(0, 0.34, 0);
    chestStrap.rotation.z = 0.45;
    this.torso.add(chestStrap);

    // Backpack with bedroll, rope coil & brass compass
    this.backpackGroup = new THREE.Group();
    const pack = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.15, 0.22, 6, 12)),
      leatherMat
    );
    pack.scale.set(1.15, 1, 0.75);
    pack.position.set(0, 0.32, 0.22);
    pack.castShadow = true;
    this.backpackGroup.add(pack);

    const bedrollGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.38, 10));
    bedrollGeo.rotateZ(Math.PI / 2);
    const bedroll = new THREE.Mesh(bedrollGeo, this.scarfMat);
    bedroll.position.set(0, 0.52, 0.22);
    this.backpackGroup.add(bedroll);

    const compassGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12));
    compassGeo.rotateX(Math.PI / 2);
    const compass = new THREE.Mesh(compassGeo, brassMat);
    compass.position.set(0.11, 0.34, 0.33);
    this.backpackGroup.add(compass);
    this.torso.add(this.backpackGroup);

    // Kaito Twin Scabbards
    this.twinBladesGroup = new THREE.Group();
    [-1, 1].forEach((side) => {
      const scabbard = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.028, 0.022, 0.88, 8)),
        ironMat
      );
      scabbard.position.set(side * 0.05, 0.42, 0.21);
      scabbard.rotation.z = side * 0.48;
      this.twinBladesGroup.add(scabbard);

      const hilt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 8)), brassMat);
      hilt.position.set(-side * 0.17, 0.78, 0.21);
      hilt.rotation.z = side * 0.48;
      this.twinBladesGroup.add(hilt);
    });
    this.twinBladesGroup.visible = false;
    this.torso.add(this.twinBladesGroup);

    // Zara Flowing Cloak
    const capeGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.82, 0.04));
    this.zaraCape = new THREE.Mesh(capeGeo, this.scarfMat);
    this.zaraCape.position.set(0, 0.2, 0.19);
    this.zaraCape.rotation.x = 0.18;
    this.zaraCape.visible = false;
    this.torso.add(this.zaraCape);

    // Flowing Trail Scarf Collar
    const collarGeo = trackGeo(new THREE.TorusGeometry(0.14, 0.048, 8, 18));
    collarGeo.rotateX(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, this.scarfMat);
    collar.position.set(0, 0.56, 0);
    this.torso.add(collar);

    // Neck + Sculpted Realistic Human Head
    const neck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.072, 0.082, 0.12, 10)),
      this.skinMat
    );
    neck.position.set(0, 0.61, 0);
    this.torso.add(neck);

    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.66, 0);
    this.torso.add(this.headGroup);

    // Cranium & sculpted jaw/chin
    const cranium = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.155, 16, 14)),
      this.skinMat
    );
    cranium.scale.set(0.92, 1.06, 0.98);
    cranium.position.set(0, 0.16, 0);
    cranium.castShadow = true;
    this.headGroup.add(cranium);

    const jaw = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.12, 0.08, 0.12, 12)),
      this.skinMat
    );
    jaw.scale.set(0.95, 1, 0.95);
    jaw.position.set(0, 0.07, -0.02);
    this.headGroup.add(jaw);

    // Nose bridge & Ears
    const nose = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.028, 0.07, 6)),
      this.skinMat
    );
    nose.rotation.x = -Math.PI / 2.2;
    nose.position.set(0, 0.145, -0.155);
    this.headGroup.add(nose);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.036, 8, 8)),
        this.skinMat
      );
      ear.scale.set(0.55, 1, 0.75);
      ear.position.set(side * 0.14, 0.15, 0.0);
      this.headGroup.add(ear);

      // Eyes (facing -Z)
      const sclera = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.024, 8, 8)),
        eyeWhiteMat
      );
      sclera.position.set(side * 0.052, 0.17, -0.132);
      this.headGroup.add(sclera);

      const iris = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.014, 8, 8)),
        eyeIrisMat
      );
      iris.position.set(side * 0.052, 0.17, -0.148);
      this.headGroup.add(iris);

      // Eyebrow
      const brow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.048, 0.015, 0.02)),
        this.hairMat
      );
      brow.position.set(side * 0.052, 0.2, -0.138);
      this.headGroup.add(brow);
    });

    // Sculpted Hair Cap
    const hair = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.162, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      this.hairMat
    );
    hair.position.set(0, 0.175, 0.01);
    hair.rotation.x = -0.15;
    this.headGroup.add(hair);

    // Goggles on forehead
    const goggle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.065, 0.08)),
      this.visorMat
    );
    goggle.position.set(0, 0.24, -0.125);
    this.headGroup.add(goggle);

    // Character Headwear Variants
    // 1. Jack's Weathered Fedora
    this.fedoraGroup = new THREE.Group();
    const brim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.3, 0.31, 0.025, 18)),
      leatherMat
    );
    brim.position.set(0, 0.29, -0.01);
    const crown = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.145, 0.165, 0.14, 14)),
      leatherMat
    );
    crown.position.set(0, 0.36, 0);
    const hatBand = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.168, 0.168, 0.032, 14)),
      this.scarfMat
    );
    hatBand.position.set(0, 0.31, 0);
    this.fedoraGroup.add(brim, crown, hatBand);
    this.headGroup.add(this.fedoraGroup);

    // 2. Kaito's Woven Kasa Hat + Mask
    this.kasaHatGroup = new THREE.Group();
    const kasa = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.38, 0.19, 16)),
      brassMat
    );
    kasa.position.set(0, 0.35, 0);
    this.kasaHatGroup.add(kasa);
    this.kasaHatGroup.visible = false;
    this.headGroup.add(this.kasaHatGroup);

    this.kaitoMask = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.135, 0.1, 0.11, 12)),
      this.tunicMat
    );
    this.kaitoMask.position.set(0, 0.09, -0.03);
    this.kaitoMask.visible = false;
    this.headGroup.add(this.kaitoMask);

    // 3. Elena's Flowing Ponytail
    this.ponytailGroup = new THREE.Group();
    this.ponytailGroup.position.set(0, 0.22, 0.15);
    const pony = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.05, 0.26, 6, 10)),
      this.hairMat
    );
    pony.position.set(0, -0.14, 0.09);
    pony.rotation.x = 0.65;
    this.ponytailGroup.add(pony);
    this.ponytailGroup.visible = false;
    this.headGroup.add(this.ponytailGroup);

    // 4. Zara's Golden Relic Circlet
    this.zaraCirclet = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.158, 0.018, 6, 20)),
      brassMat
    );
    this.zaraCirclet.rotation.x = Math.PI / 2;
    this.zaraCirclet.position.set(0, 0.24, 0);
    this.zaraCirclet.visible = false;
    this.headGroup.add(this.zaraCirclet);

    // Zipline Pulley Handle
    this.ziplineHandle = new THREE.Group();
    const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.68, 8)), brassMat);
    bar.rotateZ(Math.PI / 2);
    bar.position.set(0, 2.25, -0.05);
    const hook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.2, 0.12)), ironMat);
    hook.position.set(0, 2.38, -0.05);
    this.ziplineHandle.add(bar, hook);
    this.ziplineHandle.visible = false;
    this.rig.add(this.ziplineHandle);

    // Mine Cart Attachment (visible in UNDERGROUND_MINE cart sections!)
    this.minecartGroup = new THREE.Group();
    const cartTub = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.18, 0.68, 1.55)),
      ironMat
    );
    cartTub.position.set(0, 0.56, 0);
    cartTub.castShadow = true;
    this.minecartGroup.add(cartTub);

    const cartRim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.28, 0.1, 1.65)),
      brassMat
    );
    cartRim.position.set(0, 0.9, 0);
    this.minecartGroup.add(cartRim);

    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 12));
    wheelGeo.rotateZ(Math.PI / 2);
    [
      [-0.56, 0.22, -0.52],
      [0.56, 0.22, -0.52],
      [-0.56, 0.22, 0.52],
      [0.56, 0.22, 0.52],
    ].forEach(([wx, wy, wz]) => {
      const wheel = new THREE.Mesh(wheelGeo, brassMat);
      wheel.position.set(wx, wy, wz);
      this.minecartGroup.add(wheel);
      this.minecartWheels.push(wheel);
    });
    this.minecartGroup.visible = false;
    this.rig.add(this.minecartGroup);

    // Sculpted Capsule Arms
    const buildArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.28, 0.5, 0);
      this.torso.add(shoulder);

      const upper = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.062, 0.2, 6, 10)),
        this.tunicMat
      );
      upper.position.set(0, -0.13, 0);
      upper.castShadow = true;
      shoulder.add(upper);

      const forearm = new THREE.Group();
      forearm.position.set(0, -0.27, 0);
      shoulder.add(forearm);

      const lower = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.052, 0.2, 6, 10)),
        this.skinMat
      );
      lower.position.set(0, -0.12, 0);
      lower.castShadow = true;
      forearm.add(lower);

      const glove = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.064, 8, 8)),
        leatherMat
      );
      glove.scale.set(0.9, 1.15, 1.05);
      glove.position.set(0, -0.25, 0);
      forearm.add(glove);

      return { shoulder, forearm };
    };

    const leftA = buildArm(-1);
    const rightA = buildArm(1);
    this.leftArm = leftA.shoulder;
    this.leftForearm = leftA.forearm;
    this.rightArm = rightA.shoulder;
    this.rightForearm = rightA.forearm;

    // Sculpted Capsule Legs + Knee Pads + Laced Boots
    const buildLeg = (side: -1 | 1) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.13, 0.86, 0);
      this.rig.add(hip);

      const thigh = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.082, 0.26, 6, 10)),
        this.pantsMat
      );
      thigh.position.set(0, -0.2, 0);
      thigh.castShadow = true;
      hip.add(thigh);

      const calf = new THREE.Group();
      calf.position.set(0, -0.41, 0);
      hip.add(calf);

      const kneePad = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.072, 8, 8)),
        leatherMat
      );
      kneePad.position.set(0, 0, -0.04);
      calf.add(kneePad);

      const shin = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.068, 0.24, 6, 10)),
        this.pantsMat
      );
      shin.position.set(0, -0.18, 0);
      shin.castShadow = true;
      calf.add(shin);

      const bootAnkle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.075, 0.08, 0.14, 10)),
        leatherMat
      );
      bootAnkle.position.set(0, -0.34, 0);
      calf.add(bootAnkle);

      const bootFoot = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.072, 0.12, 6, 10)),
        leatherMat
      );
      bootFoot.rotation.x = Math.PI / 2;
      bootFoot.position.set(0, -0.4, -0.06);
      bootFoot.castShadow = true;
      calf.add(bootFoot);

      return { hip, calf };
    };

    const leftL = buildLeg(-1);
    const rightL = buildLeg(1);
    this.leftLeg = leftL.hip;
    this.leftCalf = leftL.calf;
    this.rightLeg = rightL.hip;
    this.rightCalf = rightL.calf;

    // Ground Contact Shadow
    const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.35, 1.35));
    shadowGeo.rotateX(-Math.PI / 2);
    this.contactShadow = new THREE.Mesh(shadowGeo, materials.contactShadow);
    this.contactShadow.position.y = 0.03;
    this.group.add(this.contactShadow);

    // Power-up Aura Visuals
    const shieldGeo = trackGeo(new THREE.SphereGeometry(1.18, 20, 16));
    const shieldMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.25,
      roughness: 0.1,
      metalness: 0.3,
      depthWrite: false,
    });
    this.ownMaterials.push(shieldMat);
    this.shieldBubble = new THREE.Mesh(shieldGeo, shieldMat);
    this.shieldBubble.position.set(0, 1.05, 0);
    this.shieldBubble.visible = false;
    this.group.add(this.shieldBubble);

    const ringGeo = trackGeo(new THREE.TorusGeometry(0.95, 0.04, 8, 32));
    ringGeo.rotateX(Math.PI / 2);
    const magnetMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.78,
    });
    this.ownMaterials.push(magnetMat);
    this.magnetRing = new THREE.Mesh(ringGeo, magnetMat);
    this.magnetRing.position.set(0, 0.9, 0);
    this.magnetRing.visible = false;
    this.group.add(this.magnetRing);

    const speedGeo = trackGeo(new THREE.ConeGeometry(0.95, 2.2, 16, 1, true));
    speedGeo.rotateX(-Math.PI / 2);
    const speedMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xe11d48,
      emissiveIntensity: 1.3,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.ownMaterials.push(speedMat);
    this.speedAura = new THREE.Mesh(speedGeo, speedMat);
    this.speedAura.position.set(0, 1.0, 0.3);
    this.speedAura.visible = false;
    this.group.add(this.speedAura);

    const jumpGeo = trackGeo(new THREE.TorusGeometry(0.55, 0.045, 8, 24));
    jumpGeo.rotateX(Math.PI / 2);
    const jumpMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.85,
    });
    this.ownMaterials.push(jumpMat);
    this.jumpBootsGlow = new THREE.Mesh(jumpGeo, jumpMat);
    this.jumpBootsGlow.position.set(0, 0.14, 0);
    this.jumpBootsGlow.visible = false;
    this.group.add(this.jumpBootsGlow);

    const multGeo = trackGeo(new THREE.TorusGeometry(0.45, 0.035, 8, 24));
    multGeo.rotateX(Math.PI / 2);
    const multMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x9333ea,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.9,
    });
    this.ownMaterials.push(multMat);
    this.multHalo = new THREE.Mesh(multGeo, multMat);
    this.multHalo.position.set(0, 2.15, 0);
    this.multHalo.visible = false;
    this.group.add(this.multHalo);
  }

  public setCharacter(id: CharacterId): void {
    this.fedoraGroup.visible = id === 'jack';
    this.kasaHatGroup.visible = id === 'kaito';
    this.kaitoMask.visible = id === 'kaito';
    this.ponytailGroup.visible = id === 'elena';
    this.twinBladesGroup.visible = id === 'kaito';
    this.backpackGroup.visible = id === 'jack' || id === 'elena';
    this.zaraCape.visible = id === 'zara';
    this.zaraCirclet.visible = id === 'zara';

    if (id === 'jack') {
      this.tunicMat.color.setHex(0x1e564b);
      this.scarfMat.color.setHex(0xdc2626);
      this.pantsMat.color.setHex(0x2d323a);
      this.hairMat.color.setHex(0x28190e);
      this.skinMat.color.setHex(0xd99b72);
      this.visorMat.color.setHex(0x38bdf8);
      this.visorMat.emissive.setHex(0x0284c7);
    } else if (id === 'elena') {
      this.tunicMat.color.setHex(0x9f1239);
      this.scarfMat.color.setHex(0xfbbf24);
      this.pantsMat.color.setHex(0x1e293b);
      this.hairMat.color.setHex(0x3b1d12);
      this.skinMat.color.setHex(0xe2ab86);
      this.visorMat.color.setHex(0xfbbf24);
      this.visorMat.emissive.setHex(0xb45309);
    } else if (id === 'kaito') {
      this.tunicMat.color.setHex(0x1e1b4b);
      this.scarfMat.color.setHex(0x0ea5e9);
      this.pantsMat.color.setHex(0x0f172a);
      this.hairMat.color.setHex(0x111827);
      this.skinMat.color.setHex(0xd8a484);
      this.visorMat.color.setHex(0x22d3ee);
      this.visorMat.emissive.setHex(0x06b6d4);
    } else if (id === 'zara') {
      this.tunicMat.color.setHex(0xb45309);
      this.scarfMat.color.setHex(0x10b981);
      this.pantsMat.color.setHex(0xe5e7eb);
      this.hairMat.color.setHex(0x1c1917);
      this.skinMat.color.setHex(0x9c6644);
      this.visorMat.color.setHex(0x34d399);
      this.visorMat.emissive.setHex(0x059669);
    }
  }

  public reset(): void {
    this.runPhase = 0;
    this.lastStepHalf = 0;
    this.turnTilt = 0;
    this.stumbleTime = 0;
    this.landSquash = 0;
    this.deathTime = 0;
    this.isDead = false;
    this.ziplineHandle.visible = false;
    this.minecartGroup.visible = false;
    this.rig.position.set(0, 0, 0);
    this.rig.rotation.set(0, 0, 0);
    this.torso.rotation.set(0, 0, 0);
    this.headGroup.rotation.set(0, 0, 0);
    this.leftArm.rotation.set(0, 0, 0);
    this.rightArm.rotation.set(0, 0, 0);
    this.leftLeg.rotation.set(0, 0, 0);
    this.rightLeg.rotation.set(0, 0, 0);
    this.contactShadow.visible = true;
  }

  public triggerLanding(): void {
    this.landSquash = 0.2;
  }

  public triggerStumble(): void {
    this.stumbleTime = 0.5;
  }

  public triggerDeath(mode: 'COLLISION' | 'PIT'): void {
    this.isDead = true;
    this.deathTime = 0;
    this.deathFallMode = mode;
    this.ziplineHandle.visible = false;
    if (mode === 'PIT') {
      this.contactShadow.visible = false;
    }
  }

  public updatePowerUpVisuals(active: Set<PowerUpType>, elapsed: number): void {
    this.shieldBubble.visible = active.has('SHIELD');
    if (this.shieldBubble.visible) {
      this.shieldBubble.rotation.y = elapsed * 1.4;
      const s = 1 + Math.sin(elapsed * 5) * 0.03;
      this.shieldBubble.scale.setScalar(s);
    }

    this.magnetRing.visible = active.has('MAGNET');
    if (this.magnetRing.visible) {
      this.magnetRing.rotation.z = elapsed * 3.5;
      this.magnetRing.rotation.x = Math.sin(elapsed * 2.5) * 0.35;
    }

    this.speedAura.visible = active.has('SPEED');
    if (this.speedAura.visible) {
      this.speedAura.rotation.z = elapsed * 8;
    }

    this.jumpBootsGlow.visible = active.has('SUPER_JUMP');
    if (this.jumpBootsGlow.visible) {
      this.jumpBootsGlow.position.y = 0.14 + Math.sin(elapsed * 6) * 0.06;
    }

    this.multHalo.visible = active.has('GEM_MULTIPLIER');
    if (this.multHalo.visible) {
      this.multHalo.rotation.z = elapsed * 2.2;
      this.multHalo.position.y = 2.15 + Math.sin(elapsed * 4) * 0.06;
    }
  }

  public update(
    dt: number,
    speed: number,
    isGrounded: boolean,
    isSliding: boolean,
    vy: number,
    laneDeltaX: number,
    playerY: number,
    isOnZipline = false,
    inMinecart = false
  ): boolean {
    let footstepFired = false;

    this.ziplineHandle.visible = isOnZipline && !this.isDead;
    this.minecartGroup.visible = inMinecart && !this.isDead;

    if (inMinecart && !this.isDead) {
      for (const w of this.minecartWheels) {
        w.rotation.x -= speed * dt * 2.4;
      }
    }

    if (!this.isDead) {
      const shadowScale = THREE.MathUtils.clamp(1 - playerY * 0.14, 0.35, 1.0);
      this.contactShadow.scale.setScalar(shadowScale);
      this.contactShadow.position.y = -playerY + 0.03;
      this.contactShadow.visible = !isOnZipline && playerY > -1.5;
    }

    if (this.isDead) {
      this.deathTime += dt;
      if (this.deathFallMode === 'COLLISION') {
        const fallP = Math.min(this.deathTime * 3.4, 1);
        this.rig.rotation.x = THREE.MathUtils.lerp(0, -Math.PI * 0.48, fallP);
        this.rig.position.y = THREE.MathUtils.lerp(0, 0.25, fallP);
        this.leftArm.rotation.x = -1.2 * fallP;
        this.rightArm.rotation.x = -1.4 * fallP;
      } else {
        this.rig.rotation.x += dt * 1.4;
        this.leftArm.rotation.z = -1.2 + Math.sin(this.deathTime * 18) * 0.6;
        this.rightArm.rotation.z = 1.2 + Math.cos(this.deathTime * 18) * 0.6;
        this.leftLeg.rotation.x = Math.sin(this.deathTime * 16) * 0.6;
        this.rightLeg.rotation.x = -Math.sin(this.deathTime * 16) * 0.6;
      }
      return false;
    }

    const targetTilt = THREE.MathUtils.clamp(-laneDeltaX * 0.28, -0.45, 0.45);
    this.turnTilt = THREE.MathUtils.damp(this.turnTilt, targetTilt, 16, dt);
    this.rig.rotation.z = this.turnTilt;
    this.rig.rotation.y = this.turnTilt * 0.55;

    if (inMinecart) {
      // Crouched inside minecart, gripping front rail, ducking deeper when sliding!
      const crouchY = isSliding ? -0.34 : -0.14;
      this.rig.position.y = THREE.MathUtils.damp(this.rig.position.y, crouchY, 18, dt);
      this.rig.rotation.x = THREE.MathUtils.damp(
        this.rig.rotation.x,
        isSliding ? 0.55 : 0.12,
        16,
        dt
      );
      this.torso.rotation.x = isSliding ? 0.65 : 0.2;
      this.headGroup.rotation.x = isSliding ? -0.35 : -0.12;
      this.leftArm.rotation.x = -1.15;
      this.rightArm.rotation.x = -1.15;
      this.leftArm.rotation.z = -0.15;
      this.rightArm.rotation.z = 0.15;
      this.leftLeg.rotation.x = 1.1;
      this.rightLeg.rotation.x = 1.1;
      this.leftCalf.rotation.x = -1.5;
      this.rightCalf.rotation.x = -1.5;
      return false;
    }

    if (isOnZipline) {
      this.runPhase += dt * 9;
      const sway = Math.sin(this.runPhase) * 0.08;
      this.rig.position.y = THREE.MathUtils.damp(this.rig.position.y, 0.1, 14, dt);
      this.rig.rotation.x = THREE.MathUtils.damp(this.rig.rotation.x, 0.24, 12, dt);
      this.torso.rotation.x = 0.08;
      this.headGroup.rotation.x = -0.18;

      this.leftArm.rotation.x = THREE.MathUtils.damp(this.leftArm.rotation.x, -2.95, 18, dt);
      this.rightArm.rotation.x = THREE.MathUtils.damp(this.rightArm.rotation.x, -2.95, 18, dt);
      this.leftArm.rotation.z = 0.22;
      this.rightArm.rotation.z = -0.22;
      this.leftForearm.rotation.x = -0.15;
      this.rightForearm.rotation.x = -0.15;

      this.leftLeg.rotation.x = -0.35 + sway;
      this.rightLeg.rotation.x = -0.55 - sway;
      this.leftCalf.rotation.x = -0.45;
      this.rightCalf.rotation.x = -0.75;
      return false;
    }

    if (this.stumbleTime > 0) this.stumbleTime = Math.max(0, this.stumbleTime - dt);
    if (this.landSquash > 0) this.landSquash = Math.max(0, this.landSquash - dt);

    const stumbleShake = this.stumbleTime > 0 ? Math.sin(this.stumbleTime * 36) * 0.18 : 0;
    const squashOffset = this.landSquash > 0 ? -Math.sin((this.landSquash / 0.2) * Math.PI) * 0.14 : 0;

    if (isSliding) {
      this.rig.position.y = THREE.MathUtils.damp(this.rig.position.y, -0.46, 18, dt);
      this.rig.rotation.x = THREE.MathUtils.damp(this.rig.rotation.x, -0.95, 18, dt);
      this.torso.rotation.x = THREE.MathUtils.damp(this.torso.rotation.x, -0.25, 16, dt);
      this.headGroup.rotation.x = THREE.MathUtils.damp(this.headGroup.rotation.x, 0.72, 16, dt);

      this.leftLeg.rotation.x = THREE.MathUtils.damp(this.leftLeg.rotation.x, 1.35, 18, dt);
      this.leftCalf.rotation.x = THREE.MathUtils.damp(this.leftCalf.rotation.x, -0.12, 18, dt);
      this.rightLeg.rotation.x = THREE.MathUtils.damp(this.rightLeg.rotation.x, 0.55, 18, dt);
      this.rightCalf.rotation.x = THREE.MathUtils.damp(this.rightCalf.rotation.x, -1.35, 18, dt);

      this.leftArm.rotation.x = THREE.MathUtils.damp(this.leftArm.rotation.x, -0.9, 18, dt);
      this.rightArm.rotation.x = THREE.MathUtils.damp(this.rightArm.rotation.x, 0.7, 18, dt);
      return false;
    }

    if (!isGrounded) {
      const ascendFactor = THREE.MathUtils.clamp(vy / 15, -1, 1);
      this.rig.position.y = THREE.MathUtils.damp(this.rig.position.y, 0, 14, dt);
      this.rig.rotation.x = THREE.MathUtils.damp(this.rig.rotation.x, 0.12 - ascendFactor * 0.18, 12, dt);
      this.torso.rotation.x = THREE.MathUtils.damp(this.torso.rotation.x, 0.18, 12, dt);
      this.headGroup.rotation.x = -0.1;

      this.leftLeg.rotation.x = THREE.MathUtils.damp(this.leftLeg.rotation.x, 0.85, 14, dt);
      this.leftCalf.rotation.x = THREE.MathUtils.damp(this.leftCalf.rotation.x, -1.25, 14, dt);
      this.rightLeg.rotation.x = THREE.MathUtils.damp(this.rightLeg.rotation.x, -0.45, 14, dt);
      this.rightCalf.rotation.x = THREE.MathUtils.damp(this.rightCalf.rotation.x, -0.5, 14, dt);

      this.leftArm.rotation.x = THREE.MathUtils.damp(this.leftArm.rotation.x, -1.45, 14, dt);
      this.leftArm.rotation.z = -0.14;
      this.rightArm.rotation.z = 0.14;
      this.leftForearm.rotation.x = -0.5;
      this.rightArm.rotation.x = THREE.MathUtils.damp(this.rightArm.rotation.x, 0.65, 14, dt);
      this.rightForearm.rotation.x = -0.8;
      return false;
    }

    const strideFreq = speed * 0.78;
    this.runPhase += dt * strideFreq;

    const currentHalf = Math.floor(this.runPhase / Math.PI);
    if (currentHalf !== this.lastStepHalf) {
      this.lastStepHalf = currentHalf;
      footstepFired = true;
    }

    const s = Math.sin(this.runPhase);
    const c = Math.cos(this.runPhase);

    this.rig.position.y = Math.abs(c) * 0.09 + squashOffset;
    this.rig.rotation.x = THREE.MathUtils.damp(this.rig.rotation.x, 0.16 + stumbleShake, 18, dt);
    this.torso.rotation.x = THREE.MathUtils.damp(this.torso.rotation.x, 0.14, 18, dt);
    this.torso.rotation.y = s * 0.14;
    this.headGroup.rotation.x = -0.18;
    this.headGroup.rotation.y = -s * 0.08;

    if (this.ponytailGroup.visible) {
      this.ponytailGroup.rotation.x = Math.abs(s) * 0.35;
      this.ponytailGroup.rotation.z = s * 0.16;
    }
    if (this.zaraCape.visible) {
      this.zaraCape.rotation.x = 0.28 + Math.abs(c) * 0.22;
    }

    this.leftLeg.rotation.x = s * 1.05;
    this.rightLeg.rotation.x = -s * 1.05;
    this.leftCalf.rotation.x = s > 0 ? -0.22 : -1.05 * Math.abs(s) - 0.15;
    this.rightCalf.rotation.x = s < 0 ? -0.22 : -1.05 * Math.abs(s) - 0.15;

    this.leftArm.rotation.x = -s * 0.95;
    this.rightArm.rotation.x = s * 0.95;
    this.leftArm.rotation.z = -0.14;
    this.rightArm.rotation.z = 0.14;
    this.leftForearm.rotation.x = -0.95 - c * 0.25;
    this.rightForearm.rotation.x = -0.95 + c * 0.25;

    return footstepFired;
  }

  public dispose(): void {
    this.ownGeometries.forEach((g) => g.dispose());
    this.ownMaterials.forEach((m) => m.dispose());
  }
}
