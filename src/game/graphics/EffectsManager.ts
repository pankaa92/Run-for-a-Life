import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BiomeType, GraphicsSettings } from '../../types/game';
import { ProceduralTextures } from '../textures';

const CinematicPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uMotionBlur: { value: 0.0 },
    uColorGrade: { value: 0.0 },
    uNightTint: { value: 0.0 },
    uWetContrast: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uMotionBlur;
    uniform float uColorGrade;
    uniform float uNightTint;
    uniform float uWetContrast;
    varying vec2 vUv;

    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;

      // Speed-linked radial motion blur
      if (uMotionBlur > 0.001) {
        vec2 dir = vUv - vec2(0.5, 0.46);
        float dist = length(dir);
        float strength = uMotionBlur * smoothstep(0.08, 0.65, dist) * 0.022;
        vec3 acc = col;
        acc += texture2D(tDiffuse, vUv - dir * strength * 0.35).rgb;
        acc += texture2D(tDiffuse, vUv - dir * strength * 0.7).rgb;
        acc += texture2D(tDiffuse, vUv - dir * strength).rgb;
        acc += texture2D(tDiffuse, vUv + dir * strength * 0.35).rgb;
        col = acc / 5.0;
      }

      // Cinematic color grading (teal shadows, warm golden highlights, S-curve)
      if (uColorGrade > 0.001) {
        float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
        vec3 shadowTint = mix(vec3(0.84, 0.96, 1.06), vec3(0.76, 0.88, 1.12), uNightTint);
        vec3 highTint = mix(vec3(1.08, 1.01, 0.91), vec3(0.96, 1.02, 1.08), uNightTint * 0.6);
        vec3 graded = col * mix(shadowTint, highTint, smoothstep(0.18, 0.78, luma));

        // Gentle saturation & contrast boost
        float satBoost = 1.0 + (0.14 + uWetContrast * 0.08) * uColorGrade;
        graded = mix(vec3(luma), graded, satBoost);
        graded = mix(graded, graded * graded * (3.0 - 2.0 * graded), 0.16 * uColorGrade);

        // Subtle atmospheric vignette
        vec2 vc = vUv - 0.5;
        float vig = 1.0 - dot(vc, vc) * (0.48 + uNightTint * 0.18) * uColorGrade;
        col = max(mix(col, graded * clamp(vig, 0.65, 1.0), uColorGrade), vec3(0.0));
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

const MAX_EMBERS = 160;
const MAX_RAIN = 360;
const STEAM_COUNT = 16;
const SHAFT_COUNT = 4;

interface SteamPuff {
  mesh: THREE.Mesh;
  localZ: number;
  baseX: number;
  phase: number;
  speedY: number;
  scaleBase: number;
}

export class EffectsManager {
  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textures: ProceduralTextures;
  private readonly isSoftwareGl: boolean;

  private roomEnvRT: THREE.WebGLRenderTarget | null = null;
  private nightEnvRT: THREE.WebGLRenderTarget | null = null;

  private practicalLights: THREE.PointLight[] = [];
  private practicalGroup = new THREE.Group();

  private reflector: Reflector | null = null;
  private wetMirrorFallback: THREE.Mesh;

  private highPolyGroup = new THREE.Group();
  private highPolyAnchors: THREE.Group[] = [];

  private embers: THREE.Points;
  private emberPositions: Float32Array;
  private emberSpeeds: Float32Array;

  private rain: THREE.LineSegments;
  private rainPositions: Float32Array;
  private rainSpeeds: Float32Array;

  private shaftsGroup = new THREE.Group();
  private steamGroup = new THREE.Group();
  private steamPuffs: SteamPuff[] = [];

  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private postPass: ShaderPass | null = null;

  private settings: GraphicsSettings;
  private shaftTex: THREE.CanvasTexture;

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    camera: THREE.PerspectiveCamera,
    textures: ProceduralTextures,
    initialSettings: GraphicsSettings,
    isSoftwareGl: boolean
  ) {
    this.scene = scene;
    this.renderer = renderer;
    this.camera = camera;
    this.textures = textures;
    this.settings = { ...initialSettings };
    this.isSoftwareGl = isSoftwareGl;

    // 1. Pre-build both Room HDRI & Night HDRI PMREM textures
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.roomEnvRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.nightEnvRT = pmrem.fromEquirectangular(textures.nightSkyEnv);
    pmrem.dispose();

    // 2. Practical Lights pool (3 warm flickering point lights following ahead)
    const practicalColors = [0xffa94d, 0x38bdf8, 0xff922b];
    for (let i = 0; i < 3; i++) {
      const pl = new THREE.PointLight(practicalColors[i], 14, 22, 2);
      pl.position.set(i % 2 === 0 ? -4.3 : 4.3, 3.2, -10 - i * 16);
      this.practicalGroup.add(pl);
      this.practicalLights.push(pl);
    }
    this.scene.add(this.practicalGroup);

    // 3. Planar Reflection Strip (real Reflector on GPU, glossy wet fallback on software GL)
    const mirrorGeo = new THREE.PlaneGeometry(5.6, 54);
    const mirrorFallbackMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.06,
      metalness: 0.92,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.wetMirrorFallback = new THREE.Mesh(mirrorGeo, mirrorFallbackMat);
    this.wetMirrorFallback.rotation.x = -Math.PI / 2;
    this.wetMirrorFallback.position.set(0, 0.025, -20);
    this.wetMirrorFallback.renderOrder = 1;
    this.scene.add(this.wetMirrorFallback);

    if (!this.isSoftwareGl) {
      try {
        this.reflector = new Reflector(mirrorGeo.clone(), {
          clipBias: 0.004,
          textureWidth: 256,
          textureHeight: 256,
          color: 0x607488,
        });
        this.reflector.rotation.x = -Math.PI / 2;
        this.reflector.position.set(0, 0.018, -20);
        const rMat = this.reflector.material as THREE.ShaderMaterial;
        rMat.transparent = true;
        rMat.depthWrite = false;
        this.scene.add(this.reflector);
      } catch {
        this.reflector = null;
      }
    }

    // 4. High-Poly Ornamental Geometry Anchors (sculpted lantern finials flanking track)
    const ringGeo = new THREE.TorusKnotGeometry(0.24, 0.06, 48, 8);
    const baseGeo = new THREE.CylinderGeometry(0.22, 0.34, 1.4, 12);
    const coreGeo = new THREE.SphereGeometry(0.16, 16, 12);
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      roughness: 0.35,
      metalness: 0.55,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.22,
      metalness: 0.9,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.2,
      roughness: 0.12,
    });

    for (let i = 0; i < 6; i++) {
      const anchor = new THREE.Group();
      const side = i % 2 === 0 ? -4.35 : 4.35;
      anchor.position.set(side, 0, -i * 11 - 4);

      const pillar = new THREE.Mesh(baseGeo, stoneMat);
      pillar.position.y = 0.7;
      anchor.add(pillar);

      const ornament = new THREE.Mesh(ringGeo, brassMat);
      ornament.position.y = 1.95;
      ornament.name = 'ornament';
      anchor.add(ornament);

      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 1.95;
      anchor.add(core);

      this.highPolyGroup.add(anchor);
      this.highPolyAnchors.push(anchor);
    }
    this.scene.add(this.highPolyGroup);

    // 5. Ambient Particles (floating spores & embers)
    const emberGeo = new THREE.BufferGeometry();
    this.emberPositions = new Float32Array(MAX_EMBERS * 3);
    this.emberSpeeds = new Float32Array(MAX_EMBERS);
    for (let i = 0; i < MAX_EMBERS; i++) {
      this.emberPositions[i * 3] = (Math.random() - 0.5) * 18;
      this.emberPositions[i * 3 + 1] = 0.4 + Math.random() * 8.5;
      this.emberPositions[i * 3 + 2] = -Math.random() * 58 + 6;
      this.emberSpeeds[i] = 0.5 + Math.random() * 1.4;
    }
    emberGeo.setAttribute('position', new THREE.BufferAttribute(this.emberPositions, 3));
    const emberMat = new THREE.PointsMaterial({
      map: textures.glowSprite,
      color: 0xfde68a,
      size: 0.28,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.embers = new THREE.Points(emberGeo, emberMat);
    this.embers.frustumCulled = false;
    this.scene.add(this.embers);

    // 6. Rain Particles (crisp diagonal falling streaks)
    const rainGeo = new THREE.BufferGeometry();
    this.rainPositions = new Float32Array(MAX_RAIN * 6);
    this.rainSpeeds = new Float32Array(MAX_RAIN);
    for (let i = 0; i < MAX_RAIN; i++) {
      const rx = (Math.random() - 0.5) * 20;
      const ry = Math.random() * 14;
      const rz = -Math.random() * 54 + 6;
      this.rainSpeeds[i] = 18 + Math.random() * 10;
      const idx = i * 6;
      this.rainPositions[idx] = rx;
      this.rainPositions[idx + 1] = ry;
      this.rainPositions[idx + 2] = rz;
      this.rainPositions[idx + 3] = rx - 0.14;
      this.rainPositions[idx + 4] = ry - 0.85;
      this.rainPositions[idx + 5] = rz;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.rain = new THREE.LineSegments(rainGeo, rainMat);
    this.rain.frustumCulled = false;
    this.scene.add(this.rain);

    // 7. Volumetric Light Shafts (soft additive diagonal god rays)
    const shCanvas = document.createElement('canvas');
    shCanvas.width = 64;
    shCanvas.height = 128;
    const sCtx = shCanvas.getContext('2d')!;
    const sGrad = sCtx.createLinearGradient(0, 0, 0, 128);
    sGrad.addColorStop(0.0, 'rgba(255, 244, 214, 0.0)');
    sGrad.addColorStop(0.28, 'rgba(255, 238, 195, 0.24)');
    sGrad.addColorStop(0.75, 'rgba(186, 230, 253, 0.12)');
    sGrad.addColorStop(1.0, 'rgba(186, 230, 253, 0.0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 64, 128);
    const hGrad = sCtx.createLinearGradient(0, 0, 64, 0);
    hGrad.addColorStop(0.0, 'rgba(0,0,0,0)');
    hGrad.addColorStop(0.5, 'rgba(255,255,255,1)');
    hGrad.addColorStop(1.0, 'rgba(0,0,0,0)');
    sCtx.globalCompositeOperation = 'destination-in';
    sCtx.fillStyle = hGrad;
    sCtx.fillRect(0, 0, 64, 128);
    this.shaftTex = new THREE.CanvasTexture(shCanvas);
    this.shaftTex.colorSpace = THREE.SRGBColorSpace;

    const shaftGeo = new THREE.PlaneGeometry(4.2, 19);
    const shaftMat = new THREE.MeshBasicMaterial({
      map: this.shaftTex,
      color: 0xfde68a,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < SHAFT_COUNT; i++) {
      const m = new THREE.Mesh(shaftGeo, shaftMat);
      m.position.set(i % 2 === 0 ? -2.1 : 2.1, 7.6, -12 - i * 11);
      m.rotation.z = i % 2 === 0 ? -0.34 : 0.34;
      this.shaftsGroup.add(m);
    }
    this.scene.add(this.shaftsGroup);

    // 8. Volumetric Steam Plumes (soft billowing rising mist cards)
    const steamGeo = new THREE.PlaneGeometry(4.6, 3.6);
    for (let i = 0; i < STEAM_COUNT; i++) {
      const sm = new THREE.MeshBasicMaterial({
        map: textures.steamSprite,
        color: 0xcbd5e1,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(steamGeo, sm);
      const baseX = (i % 2 === 0 ? -1 : 1) * (2.5 + Math.random() * 2.2);
      const localZ = -Math.random() * 52 + 2;
      mesh.position.set(baseX, 0.8 + Math.random() * 2.2, localZ);
      this.steamGroup.add(mesh);
      this.steamPuffs.push({
        mesh,
        localZ,
        baseX,
        phase: Math.random() * Math.PI * 2,
        speedY: 0.65 + Math.random() * 0.6,
        scaleBase: 0.85 + Math.random() * 0.75,
      });
    }
    this.scene.add(this.steamGroup);
  }

  private ensureComposer(): void {
    if (this.isSoftwareGl || this.composer) return;
    const size = new THREE.Vector2();
    this.renderer.getSize(size);
    const w = Math.max(1, size.x);
    const h = Math.max(1, size.y);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2))),
      0.45,
      0.55,
      0.72
    );
    this.composer.addPass(this.bloomPass);

    this.postPass = new ShaderPass(CinematicPostShader);
    this.composer.addPass(this.postPass);

    this.composer.addPass(new OutputPass());
  }

  public getFogMultiplier(): number {
    if (this.settings.volumetricFog) {
      return this.settings.nightHdri ? 1.52 : 1.32;
    }
    return this.settings.nightHdri ? 1.18 : 1.0;
  }

  public applySettings(
    settings: GraphicsSettings,
    dirLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    rimLight: THREE.DirectionalLight
  ): void {
    this.settings = { ...settings };

    // HDRI / Night HDRI environment switching
    if (settings.nightHdri && this.nightEnvRT) {
      this.scene.environment = this.nightEnvRT.texture;
      dirLight.color.setHex(0xa5c8ff);
      dirLight.intensity = 1.65;
      hemiLight.color.setHex(0x3b6fa0);
      hemiLight.groundColor.setHex(0x111722);
      hemiLight.intensity = 0.72;
      rimLight.color.setHex(0x38bdf8);
      rimLight.intensity = 1.35;
      this.renderer.toneMappingExposure = 1.24;
    } else if (settings.hdri && this.roomEnvRT) {
      this.scene.environment = this.roomEnvRT.texture;
      dirLight.color.setHex(0xffdfb3);
      dirLight.intensity = settings.wetReflections ? 2.05 : 2.15;
      hemiLight.color.setHex(0x8be9d0);
      hemiLight.groundColor.setHex(0x1a2618);
      hemiLight.intensity = settings.wetReflections ? 0.92 : 0.85;
      rimLight.color.setHex(0x38bdf8);
      rimLight.intensity = settings.wetReflections ? 1.05 : 0.72;
      this.renderer.toneMappingExposure = settings.wetReflections ? 1.18 : 1.15;
    } else {
      this.scene.environment = null;
      dirLight.color.setHex(0xffdfb3);
      dirLight.intensity = 2.0;
      hemiLight.intensity = 0.8;
      rimLight.intensity = 0.6;
      this.renderer.toneMappingExposure = 1.08;
    }

    // Soft Shadows
    if (!this.isSoftwareGl) {
      this.renderer.shadowMap.enabled = settings.softShadows;
      dirLight.castShadow = settings.softShadows;
    }

    // Practical Lights
    this.practicalGroup.visible = settings.practicalLights;

    // Planar Reflections / Wet Reflections
    const showMirror = settings.planarReflection || settings.wetReflections;
    if (this.reflector) {
      this.reflector.visible = settings.planarReflection;
      this.wetMirrorFallback.visible = !settings.planarReflection && settings.wetReflections;
    } else {
      this.wetMirrorFallback.visible = showMirror;
    }
    const mirrorMat = this.wetMirrorFallback.material as THREE.MeshStandardMaterial;
    mirrorMat.opacity = settings.wetReflections ? 0.36 : 0.22;

    // High-Poly Geometry anchors
    this.highPolyGroup.visible = settings.highPolyGeometry;

    // Particles / Rain / Volumetric Light / Volumetric Steam
    this.embers.visible = settings.particles;
    this.rain.visible = settings.rainParticles;
    const rainMat = this.rain.material as THREE.LineBasicMaterial;
    rainMat.opacity = 0.25 + settings.rainIntensity * 0.55;

    this.shaftsGroup.visible = settings.volumetricLight;
    this.steamGroup.visible = settings.volumetricSteam;

    // Shaft color matches night moonlight vs golden temple sunbeams
    const shaftColor = settings.nightHdri ? 0x7dd3fc : 0xfde68a;
    for (const child of this.shaftsGroup.children) {
      const m = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      m.color.setHex(shaftColor);
      m.opacity = settings.nightHdri ? 0.38 : 0.34;
    }

    // Post-processing composer (lazy-allocated only when needed on real GPU)
    const needsPost = settings.bloom || settings.colorGrade || settings.motionBlur;
    if (needsPost && !this.isSoftwareGl) {
      this.ensureComposer();
      if (this.bloomPass) {
        this.bloomPass.enabled = settings.bloom;
        this.bloomPass.strength = 0.18 + settings.bloomStrength * 0.72;
        this.bloomPass.threshold = settings.nightHdri ? 0.58 : 0.68;
      }
      if (this.postPass) {
        this.postPass.uniforms.uColorGrade.value = settings.colorGrade
          ? 0.25 + settings.colorGradeStrength * 0.75
          : 0.0;
        this.postPass.uniforms.uNightTint.value = settings.nightHdri ? 1.0 : 0.0;
        this.postPass.uniforms.uWetContrast.value = settings.wetReflections ? 1.0 : 0.0;
      }
    }
  }

  public update(
    dt: number,
    elapsed: number,
    playerZ: number,
    speed: number,
    biome: BiomeType
  ): void {
    // Keep planar mirror strip centered ahead of the runner
    if (this.reflector?.visible) {
      this.reflector.position.z = playerZ - 18;
    }
    if (this.wetMirrorFallback.visible) {
      this.wetMirrorFallback.position.z = playerZ - 18;
    }

    // Practical lights track ahead and softly flicker
    if (this.practicalGroup.visible) {
      this.practicalGroup.position.z = playerZ;
      for (let i = 0; i < this.practicalLights.length; i++) {
        const pl = this.practicalLights[i];
        const flicker = 0.88 + Math.sin(elapsed * 9.5 + i * 2.1) * 0.14;
        pl.intensity = (this.settings.nightHdri ? 24 : 16) * flicker;
      }
    }

    // High-Poly ornamental beacons leapfrog ahead of runner
    if (this.highPolyGroup.visible) {
      for (let i = 0; i < this.highPolyAnchors.length; i++) {
        const a = this.highPolyAnchors[i];
        if (a.position.z > playerZ + 12) {
          a.position.z -= 66;
        }
        const orn = a.getObjectByName('ornament');
        if (orn) {
          orn.rotation.y = elapsed * 1.4 + i;
          orn.rotation.x = Math.sin(elapsed * 1.1 + i) * 0.25;
        }
      }
    }

    // Ambient Embers / Spores
    if (this.embers.visible) {
      const eMat = this.embers.material as THREE.PointsMaterial;
      if (biome === 'LAVA_KINGDOM') eMat.color.setHex(0xfb923c);
      else if (this.settings.nightHdri) eMat.color.setHex(0x7dd3fc);
      else if (biome === 'WATERFALL_CLIFFS') eMat.color.setHex(0xbae6fd);
      else eMat.color.setHex(0xfde68a);

      const pos = this.emberPositions;
      for (let i = 0; i < MAX_EMBERS; i++) {
        const idx = i * 3;
        pos[idx + 1] += this.emberSpeeds[i] * dt * 0.85;
        pos[idx] += Math.sin(elapsed * 1.3 + i) * dt * 0.45;
        if (pos[idx + 1] > 9.0) pos[idx + 1] = 0.3;
        if (pos[idx + 2] > playerZ + 8) pos[idx + 2] -= 64;
        if (pos[idx + 2] < playerZ - 58) pos[idx + 2] += 64;
      }
      (this.embers.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Rain Streaks
    if (this.rain.visible) {
      const pos = this.rainPositions;
      const fallMult = 0.75 + this.settings.rainIntensity * 0.85;
      for (let i = 0; i < MAX_RAIN; i++) {
        const idx = i * 6;
        const dy = this.rainSpeeds[i] * dt * fallMult;
        pos[idx + 1] -= dy;
        pos[idx + 4] -= dy;
        if (pos[idx + 1] < 0) {
          const rx = (Math.random() - 0.5) * 20;
          const ry = 12 + Math.random() * 4;
          const rz = playerZ - Math.random() * 52 + 6;
          pos[idx] = rx;
          pos[idx + 1] = ry;
          pos[idx + 2] = rz;
          pos[idx + 3] = rx - 0.14;
          pos[idx + 4] = ry - 0.9;
          pos[idx + 5] = rz;
        } else if (pos[idx + 2] > playerZ + 8) {
          pos[idx + 2] -= 56;
          pos[idx + 5] -= 56;
        } else if (pos[idx + 2] < playerZ - 52) {
          pos[idx + 2] += 56;
          pos[idx + 5] += 56;
        }
      }
      (this.rain.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Volumetric Light Shafts track runner corridor
    if (this.shaftsGroup.visible) {
      this.shaftsGroup.position.z = playerZ;
    }

    // Volumetric Steam plumes rise and wrap
    if (this.steamGroup.visible) {
      this.steamGroup.position.z = playerZ;
      for (const puff of this.steamPuffs) {
        puff.mesh.position.y += puff.speedY * dt;
        puff.mesh.position.x = puff.baseX + Math.sin(elapsed * 0.7 + puff.phase) * 0.65;
        if (puff.mesh.position.y > 4.8) {
          puff.mesh.position.y = 0.25;
        }
        const lifeT = (puff.mesh.position.y - 0.25) / 4.55;
        const sc = puff.scaleBase * (0.75 + lifeT * 0.9);
        puff.mesh.scale.setScalar(sc);
        const sm = puff.mesh.material as THREE.MeshBasicMaterial;
        sm.opacity = Math.sin(lifeT * Math.PI) * 0.28;
      }
    }

    // Speed-linked Motion Blur uniform
    if (this.postPass) {
      const speedNorm = Math.max(0, Math.min(1, (speed - 13) / 26));
      this.postPass.uniforms.uMotionBlur.value = this.settings.motionBlur
        ? 0.22 + speedNorm * 0.78
        : 0.0;
    }
  }

  public render(): void {
    const needsPost =
      !this.isSoftwareGl &&
      this.composer &&
      (this.settings.bloom || this.settings.colorGrade || this.settings.motionBlur);

    if (needsPost && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public resize(width: number, height: number): void {
    if (this.composer) {
      this.composer.setSize(width, height);
      if (this.bloomPass) {
        this.bloomPass.setSize(
          Math.max(1, Math.floor(width / 2)),
          Math.max(1, Math.floor(height / 2))
        );
      }
    }
  }

  public dispose(): void {
    this.roomEnvRT?.dispose();
    this.nightEnvRT?.dispose();
    this.shaftTex.dispose();

    this.scene.remove(this.practicalGroup);
    this.scene.remove(this.wetMirrorFallback);
    this.wetMirrorFallback.geometry.dispose();
    (this.wetMirrorFallback.material as THREE.Material).dispose();

    if (this.reflector) {
      this.scene.remove(this.reflector);
      this.reflector.geometry.dispose();
      this.reflector.getRenderTarget().dispose();
      (this.reflector.material as THREE.Material).dispose();
    }

    this.scene.remove(this.highPolyGroup);
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    this.highPolyGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (!disposedGeos.has(mesh.geometry)) {
          disposedGeos.add(mesh.geometry);
          mesh.geometry.dispose();
        }
        const m = mesh.material as THREE.Material;
        if (!disposedMats.has(m)) {
          disposedMats.add(m);
          m.dispose();
        }
      }
    });

    this.scene.remove(this.embers);
    this.embers.geometry.dispose();
    (this.embers.material as THREE.Material).dispose();

    this.scene.remove(this.rain);
    this.rain.geometry.dispose();
    (this.rain.material as THREE.Material).dispose();

    this.scene.remove(this.shaftsGroup);
    this.shaftsGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (!disposedGeos.has(m.geometry)) {
          disposedGeos.add(m.geometry);
          m.geometry.dispose();
        }
        const mat = m.material as THREE.Material;
        if (!disposedMats.has(mat)) {
          disposedMats.add(mat);
          mat.dispose();
        }
      }
    });

    this.scene.remove(this.steamGroup);
    for (const puff of this.steamPuffs) {
      if (!disposedGeos.has(puff.mesh.geometry)) {
        disposedGeos.add(puff.mesh.geometry);
        puff.mesh.geometry.dispose();
      }
      (puff.mesh.material as THREE.Material).dispose();
    }

    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
  }
}
