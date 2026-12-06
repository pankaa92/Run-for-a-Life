import * as THREE from 'three';
import { MaterialLibrary } from '../materials';

export class TempleMonster {
  public readonly group: THREE.Group;
  private readonly bodyGroup: THREE.Group;
  private readonly headGroup: THREE.Group;
  private readonly jawGroup: THREE.Group;
  private readonly leftArm: THREE.Group;
  private readonly rightArm: THREE.Group;
  private readonly leftLeg: THREE.Group;
  private readonly rightLeg: THREE.Group;
  private readonly contactShadow: THREE.Mesh;

  private phase = 0;
  private roarTimer = 0;
  private ownGeometries: THREE.BufferGeometry[] = [];
  private ownMaterials: THREE.Material[] = [];

  constructor(materials: MaterialLibrary) {
    this.group = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.group.add(this.bodyGroup);

    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x1a1720,
      roughness: 0.76,
      metalness: 0.26,
    });
    const vineMat = new THREE.MeshStandardMaterial({
      color: 0x264b2c,
      roughness: 0.88,
      metalness: 0.02,
    });
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xd6cbb8,
      roughness: 0.5,
      metalness: 0.1,
    });
    const bronzeArmorMat = new THREE.MeshStandardMaterial({
      color: 0x785028,
      roughness: 0.36,
      metalness: 0.8,
    });
    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xff2a00,
      emissiveIntensity: 2.3,
      roughness: 0.22,
      metalness: 0.0,
    });

    this.ownMaterials.push(obsidianMat, vineMat, hornMat, bronzeArmorMat, emberMat);

    const track = <T extends THREE.BufferGeometry>(g: T): T => {
      this.ownGeometries.push(g);
      return g;
    };

    // Sculpted Hulking Torso & Spine Ridges
    const torsoGeo = track(new THREE.DodecahedronGeometry(0.95, 1));
    torsoGeo.scale(1.22, 1.08, 0.94);
    const torso = new THREE.Mesh(torsoGeo, obsidianMat);
    torso.position.set(0, 1.48, 0);
    torso.castShadow = true;
    this.bodyGroup.add(torso);

    // Glowing magma chest core
    const core = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.42, 0)), emberMat);
    core.position.set(0, 1.48, -0.62);
    this.bodyGroup.add(core);

    // Back spine plates (visible from camera!)
    for (let s = 0; s < 3; s++) {
      const spine = new THREE.Mesh(track(new THREE.ConeGeometry(0.18, 0.52, 5)), hornMat);
      spine.position.set(0, 1.88 - s * 0.32, 0.72 + s * 0.05);
      spine.rotation.x = 0.75;
      this.bodyGroup.add(spine);
    }

    // Bronze & Bone Shoulder Armor + Vines
    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.48, 10, 8)),
        bronzeArmorMat
      );
      pauldron.scale.set(1, 0.8, 1);
      pauldron.position.set(side * 1.02, 1.98, 0);
      this.bodyGroup.add(pauldron);

      const spike = new THREE.Mesh(track(new THREE.ConeGeometry(0.24, 0.75, 6)), hornMat);
      spike.position.set(side * 1.15, 2.32, 0);
      spike.rotation.z = -side * 0.55;
      this.bodyGroup.add(spike);

      const vine = new THREE.Mesh(track(new THREE.TorusGeometry(0.45, 0.07, 6, 14)), vineMat);
      vine.position.set(side * 0.65, 1.75, 0);
      vine.rotation.y = Math.PI / 2;
      this.bodyGroup.add(vine);
    });

    // Horned Skull Head + Articulated Roaring Jaw
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 2.3, -0.45);
    this.bodyGroup.add(this.headGroup);

    const skull = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.66, 0.84)), obsidianMat);
    skull.position.set(0, 0.08, 0);
    skull.castShadow = true;
    this.headGroup.add(skull);

    this.jawGroup = new THREE.Group();
    this.jawGroup.position.set(0, -0.22, 0.1);
    this.headGroup.add(this.jawGroup);

    const jawMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 0.24, 0.7)), obsidianMat);
    jawMesh.position.set(0, -0.1, -0.15);
    this.jawGroup.add(jawMesh);

    [-1, 1].forEach((side) => {
      const fang = new THREE.Mesh(track(new THREE.ConeGeometry(0.08, 0.28, 5)), hornMat);
      fang.position.set(side * 0.22, 0.08, -0.44);
      this.jawGroup.add(fang);

      const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 8, 8)), emberMat);
      eye.position.set(side * 0.22, 0.14, -0.42);
      this.headGroup.add(eye);

      const horn = new THREE.Mesh(track(new THREE.ConeGeometry(0.15, 0.78, 7)), hornMat);
      horn.position.set(side * 0.44, 0.52, 0.05);
      horn.rotation.z = -side * 0.45;
      horn.rotation.x = -0.3;
      this.headGroup.add(horn);
    });

    // Articulated Clawed Arms
    const buildArm = (side: -1 | 1) => {
      const arm = new THREE.Group();
      arm.position.set(side * 1.18, 1.82, -0.1);
      this.bodyGroup.add(arm);

      const upper = new THREE.Mesh(
        track(new THREE.CapsuleGeometry(0.22, 0.62, 6, 10)),
        obsidianMat
      );
      upper.position.set(0, -0.42, -0.12);
      upper.castShadow = true;
      arm.add(upper);

      const gauntlet = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.36, 0.34, 0.38)),
        bronzeArmorMat
      );
      gauntlet.position.set(0, -0.82, -0.18);
      arm.add(gauntlet);

      [-0.1, 0.1].forEach((cx) => {
        const claw = new THREE.Mesh(track(new THREE.ConeGeometry(0.09, 0.46, 5)), hornMat);
        claw.position.set(cx, -1.06, -0.28);
        claw.rotation.x = Math.PI * 0.82;
        arm.add(claw);
      });

      return arm;
    };

    this.leftArm = buildArm(-1);
    this.rightArm = buildArm(1);

    // Heavy Legs
    const buildLeg = (side: -1 | 1) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.48, 0.92, 0);
      this.bodyGroup.add(leg);

      const limb = new THREE.Mesh(
        track(new THREE.CapsuleGeometry(0.23, 0.55, 6, 10)),
        obsidianMat
      );
      limb.position.set(0, -0.45, 0);
      limb.castShadow = true;
      leg.add(limb);

      return leg;
    };

    this.leftLeg = buildLeg(-1);
    this.rightLeg = buildLeg(1);

    // Contact shadow
    const sGeo = track(new THREE.PlaneGeometry(3.0, 3.0));
    sGeo.rotateX(-Math.PI / 2);
    this.contactShadow = new THREE.Mesh(sGeo, materials.contactShadow);
    this.contactShadow.position.y = 0.03;
    this.group.add(this.contactShadow);
  }

  public triggerRoar(): void {
    this.roarTimer = 0.75;
  }

  public update(
    dt: number,
    speed: number,
    targetX: number,
    targetZ: number,
    isAttacking: boolean
  ): void {
    this.phase += dt * Math.max(8, speed) * 0.52;
    if (this.roarTimer > 0) this.roarTimer = Math.max(0, this.roarTimer - dt);

    this.group.position.x = THREE.MathUtils.damp(this.group.position.x, targetX, 8, dt);
    this.group.position.z = THREE.MathUtils.damp(this.group.position.z, targetZ, 6.5, dt);

    const s = Math.sin(this.phase);
    const c = Math.cos(this.phase);

    this.bodyGroup.position.y = Math.abs(c) * 0.18;
    this.bodyGroup.rotation.z = s * 0.06;
    this.bodyGroup.rotation.x = isAttacking ? 0.38 : 0.14;

    const isRoaring = this.roarTimer > 0 || isAttacking;
    this.headGroup.rotation.y = s * 0.12;
    this.headGroup.rotation.x = isRoaring ? -0.32 : 0.08;
    this.jawGroup.rotation.x = isRoaring ? 0.55 : 0.08 + Math.abs(s) * 0.08;

    this.leftArm.rotation.x = isAttacking ? -1.55 : -s * 0.9 - 0.35;
    this.rightArm.rotation.x = isAttacking ? -1.55 : s * 0.9 - 0.35;
    this.leftLeg.rotation.x = s * 0.85;
    this.rightLeg.rotation.x = -s * 0.85;
  }

  public dispose(): void {
    this.ownGeometries.forEach((g) => g.dispose());
    this.ownMaterials.forEach((m) => m.dispose());
  }
}
