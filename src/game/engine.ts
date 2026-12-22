import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AUTO_COLORS,
  DISTRICTS,
  type DistrictConfig,
  type GameOverReason,
  type GamePhase,
  type HudSnapshot,
  type PlayerProgress,
  type SettingsState,
  type TrafficKind,
} from './types';
import {
  MAX_SPEED_MS,
  PLAYER_MAX_X,
  ROAD_HALF_WIDTH,
  calculateCoinsFromScore,
  calculateDifficultyMultiplier,
  calculateImpactDamage,
  checkAabbOverlap,
  checkCrowdGameOver,
  computeChaseCameraTarget,
  getDistrictByDistance,
  getDistrictIndexByDistance,
  getShopDamageValue,
  getSpawnIntervalSec,
  getTrafficDamageValue,
  isFatalTrafficKind,
  pickWeightedTrafficKind,
  speedToKmh,
  stepBattery,
} from './rules';
import {
  createBuildingFacadeTexture,
  createChargePadTexture,
  createContactShadowTexture,
  createGarageFloorTexture,
  createRoadBumpTexture,
  createRoadTexture,
  createTruckArtStripeTexture,
  createWarningRingTexture,
} from './textures';
import {
  type AutoRig,
  type SharedAssets,
  type SkyBackdropRig,
  applyAutoSkin,
  buildAutoRickshaw,
  buildChargingStation,
  buildChaserPerson,
  buildDistrictLandmark,
  buildRoadsideShop,
  buildSkyBackdrop,
  createSharedAssets,
  buildTrafficVehicle,
  buildTree,
} from './models';
import { SoundEngine, type VoiceCategory } from './audio';

interface InputState {
  left: boolean;
  right: boolean;
  gas: boolean;
  brake: boolean;
  hornQueued: boolean;
}

interface TrafficEntity {
  id: number;
  kind: TrafficKind;
  group: THREE.Group;
  wheels: THREE.Group[];
  warningRing?: THREE.Mesh;
  x: number;
  z: number;
  speed: number;
  halfW: number;
  halfD: number;
  hit: boolean;
  tumbleVelY: number;
  tumbleVelX: number;
  tumbleSpin: number;
}

interface ChaserEntity {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  x: number;
  z: number;
  grabbed: boolean;
  grabOffsetX: number;
  runPhase: number;
  speed: number;
}

interface SceneryChunk {
  group: THREE.Group;
  z: number;
  districtIdx: number;
  shops: { group: THREE.Group; x: number; zLocal: number; hit: boolean; tumbleY: number; tumbleSpin: number }[];
  chargeZone?: {
    side: -1 | 1;
    x: number;
    zLocal: number;
    poleTopOffset: THREE.Vector3;
  };
}

interface Particle {
  active: boolean;
  life: number;
  maxLife: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
  scale: number;
}

const CHUNK_LENGTH = 24;
const CHUNK_COUNT = 8;
const PARTICLE_POOL_SIZE = 72;

// Module-scope scratch math objects to prevent GC in animation loop
const _vec3 = new THREE.Vector3();
const _vec3b = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _skyTarget = new THREE.Color();
const _groundTarget = new THREE.Color();

export class RastaAmarEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onRunFinished: (score: number, distance: number, districtIdx: number, coinsEarned: number) => { isNewBest: boolean };
  private sound = new SoundEngine();

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private assets: SharedAssets;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private roadMat: THREE.MeshStandardMaterial;
  private groundMat: THREE.MeshStandardMaterial;
  private roadTexMap: Map<string, THREE.CanvasTexture> = new Map();
  private buildingMatCache: Map<number, THREE.MeshStandardMaterial> = new Map();

  private auto: AutoRig;
  private skyBackdrop: SkyBackdropRig;
  private worldGroup: THREE.Group;
  private garageGroup: THREE.Group;
  private garageRingMat: THREE.MeshBasicMaterial;
  private roadMeshes: THREE.Mesh[] = [];
  private chunks: SceneryChunk[] = [];
  private traffic: TrafficEntity[] = [];
  private chasers: ChaserEntity[] = [];
  private cableLine: THREE.Line;
  private cablePositions: Float32Array;
  private particleMesh: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private particleCursor = 0;

  private phase: GamePhase = 'title';
  private settings: SettingsState;
  private progress: PlayerProgress;

  // Live simulation state
  private input: InputState = {
    left: false,
    right: false,
    gas: false,
    brake: false,
    hornQueued: false,
  };
  private touchInput: InputState = {
    left: false,
    right: false,
    gas: false,
    brake: false,
    hornQueued: false,
  };

  private playerX = 0;
  private playerVx = 0;
  private speed = 15;
  private distance = 0;
  private score = 0;
  private combo = 0;
  private comboTimer = 0;
  private battery = 100;
  private isCharging = false;
  private lastChargingState = false;
  private lowBatteryWarned = false;
  private districtIndex = 0;
  private districtBannerId = 0;
  private busWarning = false;
  private voiceLine: string | null = null;
  private voiceId = 0;
  private hitFlash = 0;
  private trauma = 0;
  private hitstopTimer = 0;
  private hornAnimTimer = 0;
  private spawnTimer = 0.8;
  private nextEntityId = 1;
  private worldTime = 0;
  private gameOverReason: GameOverReason | null = null;
  private finalCoinsEarned = 0;
  private isNewBest = false;
  private lastHudPush = 0;
  private disposed = false;
  private frameId = 0;
  private lastFrameMs = 0;

  private resizeObserver: ResizeObserver;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onBlurBound: () => void;
  private onVisibilityBound: () => void;

  constructor(
    container: HTMLElement,
    settings: SettingsState,
    progress: PlayerProgress,
    callbacks: {
      onHudUpdate: (snapshot: HudSnapshot) => void;
      onRunFinished: (
        score: number,
        distance: number,
        districtIdx: number,
        coinsEarned: number,
      ) => { isNewBest: boolean };
    },
  ) {
    this.container = container;
    this.settings = settings;
    this.progress = progress;
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onRunFinished = callbacks.onRunFinished;

    this.sound.setOptions(settings.sound, settings.voice, settings.vibration);

    // Detect software WebGL (SwiftShader / llvmpipe / WARP) via GPU renderer string
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && settings.graphics === 'high',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.9;
    const targetDpr =
      this.isSoftwareGl || settings.graphics === 'low'
        ? 1
        : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(targetDpr);
    this.renderer.shadowMap.enabled =
      !this.isSoftwareGl && settings.graphics === 'high';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    container.appendChild(this.renderer.domElement);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    this.scene = new THREE.Scene();
    const startDistrict = DISTRICTS[0];
    this.scene.background = new THREE.Color(startDistrict.skyColor);
    this.scene.fog = new THREE.Fog(startDistrict.fogColor, 40, 138);

    // Zero-dependency Studio PBR reflections (kept subtle so cartoon colors stay vivid)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 720;
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 240);
    this.camera.position.set(-5.0, 2.25, -5.2);
    this.camera.lookAt(0, 1.12, 0);

    // Warm sun key + cool sky/ground fill
    this.hemiLight = new THREE.HemisphereLight(0xbbe6ff, 0x45583a, 0.65);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe7b8, 1.52);
    this.sunLight.position.set(18, 28, -14);
    this.sunLight.castShadow = !this.isSoftwareGl && settings.graphics === 'high';
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 85;
    const d = 24;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Shared procedural textures & PBR assets
    this.assets = createSharedAssets(
      createContactShadowTexture(),
      createWarningRingTexture(),
      createChargePadTexture(maxAniso),
      createTruckArtStripeTexture(maxAniso),
      maxAniso,
    );

    const roadBump = createRoadBumpTexture(maxAniso);
    const roadTex = this.getRoadTexture(startDistrict.roadColor, maxAniso);
    this.roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      bumpMap: roadBump,
      bumpScale: 0.04,
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.04,
    });

    this.groundMat = new THREE.MeshStandardMaterial({
      color: startDistrict.groundColor,
      roughness: 0.95,
      metalness: 0.02,
    });

    // World container (hidden in Free Fire 3D garage lobby)
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    // Visible glowing sun & fluffy drifting low-poly clouds in the sky!
    this.skyBackdrop = buildSkyBackdrop();
    this.worldGroup.add(this.skyBackdrop.group);

    // Endless wide ground plane extending to the fog horizon
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 260),
      this.groundMat,
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.06, -65);
    ground.receiveShadow = true;
    this.worldGroup.add(ground);

    // Scrolling asphalt road strips
    const roadGeo = new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, CHUNK_LENGTH);
    for (let i = 0; i < CHUNK_COUNT; i++) {
      const m = new THREE.Mesh(roadGeo, this.roadMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0, 24 - i * CHUNK_LENGTH);
      m.receiveShadow = true;
      this.worldGroup.add(m);
      this.roadMeshes.push(m);
    }

    // Hero 3D Garage Showroom Turntable Group (visible on Title/Lobby screen!)
    this.garageGroup = new THREE.Group();
    const garageFloorTex = createGarageFloorTexture();
    const podiumBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3.45, 3.85, 0.36, 32),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.45,
        metalness: 0.55,
      }),
    );
    podiumBase.position.y = -0.19;
    this.garageGroup.add(podiumBase);

    const podiumTop = new THREE.Mesh(
      new THREE.CircleGeometry(3.42, 32),
      new THREE.MeshStandardMaterial({
        map: garageFloorTex,
        roughness: 0.38,
        metalness: 0.35,
      }),
    );
    podiumTop.rotation.x = -Math.PI / 2;
    podiumTop.position.y = 0.002;
    this.garageGroup.add(podiumTop);

    this.garageRingMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const podiumRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.45, 0.065, 8, 48),
      this.garageRingMat,
    );
    podiumRing.rotation.x = Math.PI / 2;
    podiumRing.position.y = 0.02;
    this.garageGroup.add(podiumRing);

    // Wide studio dark floor surrounding the turntable
    const studioGround = new THREE.Mesh(
      new THREE.CircleGeometry(30, 32),
      new THREE.MeshStandardMaterial({
        color: 0x0b1220,
        roughness: 0.85,
        metalness: 0.25,
      }),
    );
    studioGround.rotation.x = -Math.PI / 2;
    studioGround.position.y = -0.37;
    this.garageGroup.add(studioGround);

    // Backdrop studio arch pillars with warm gold/emerald accent light bars
    for (let i = 0; i < 6; i++) {
      const a = ((i / 6) * Math.PI * 2) + 0.4;
      const dist = 10.5;
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 7.5, 0.45),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }),
      );
      col.position.set(Math.sin(a) * dist, 3.4, Math.cos(a) * dist);
      this.garageGroup.add(col);

      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 5.2, 0.14),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xfacc15 : 0x10b981,
        }),
      );
      strip.position.set(
        Math.sin(a) * (dist - 0.26),
        3.2,
        Math.cos(a) * (dist - 0.26),
      );
      this.garageGroup.add(strip);
    }

    const warmRim = new THREE.PointLight(0xffcf6e, 18, 22, 1.4);
    warmRim.position.set(4.5, 4.2, 4.0);
    this.garageGroup.add(warmRim);

    const coolRim = new THREE.PointLight(0x34d399, 12, 22, 1.4);
    coolRim.position.set(-5.0, 3.8, -3.5);
    this.garageGroup.add(coolRim);

    this.scene.add(this.garageGroup);

    // Hero Auto-Rickshaw
    const skin =
      AUTO_COLORS.find((c) => c.id === progress.selectedColor) || AUTO_COLORS[0];
    this.auto = buildAutoRickshaw(this.assets, skin);
    this.scene.add(this.auto.group);
    this.applyLobbyVisualMode(true);

    // Build initial endless roadside scenery chunks
    for (let i = 0; i < CHUNK_COUNT; i++) {
      const z = 24 - i * CHUNK_LENGTH;
      const chunk = this.createSceneryChunk(z, 0, i === 3);
      this.chunks.push(chunk);
      this.worldGroup.add(chunk.group);
    }

    // Illegal charging lightning cable line (pole -> auto roof)
    this.cablePositions = new Float32Array(8 * 3);
    const cableGeo = new THREE.BufferGeometry();
    cableGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.cablePositions, 3),
    );
    const cableMat = new THREE.LineBasicMaterial({
      color: 0xfef08a,
      linewidth: 2,
    });
    this.cableLine = new THREE.Line(cableGeo, cableMat);
    this.cableLine.visible = false;
    this.scene.add(this.cableLine);

    // Pooled InstancedMesh particles (sparks, debris, dust)
    const pGeo = new THREE.DodecahedronGeometry(0.18, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 0.5,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        color: new THREE.Color(0xfacc15),
        scale: 0,
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, new THREE.Color(0xfacc15));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Lively Bangladesh street traffic visible right on the Title Screen!
    this.spawnTrafficVehicle('cng', -3.9, -22);
    this.spawnTrafficVehicle('bike', 0.2, -32);
    this.spawnTrafficVehicle('rickshaw', 3.9, -38);
    this.spawnTrafficVehicle('car', -0.4, -52);
    this.spawnTrafficVehicle('bus', -3.6, -64);
    this.spawnTrafficVehicle('cng', 3.9, -78);

    // Input & resize listeners
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    this.onKeyUpBound = (e) => this.handleKeyUp(e);
    this.onBlurBound = () => this.clearInputs();
    this.onVisibilityBound = () => {
      if (document.hidden) this.clearInputs();
    };
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
    document.addEventListener('visibilitychange', this.onVisibilityBound);

    document.body.dataset.state = 'title';
    this.pushHud(true);

    this.lastFrameMs = performance.now();
    this.scheduleNextFrame();
  }

  private getRoadTexture(hex: string, maxAniso: number): THREE.CanvasTexture {
    let tex = this.roadTexMap.get(hex);
    if (!tex) {
      tex = createRoadTexture(hex, maxAniso);
      this.roadTexMap.set(hex, tex);
    }
    return tex;
  }

  private getBuildingMat(colorHex: number): THREE.MeshStandardMaterial {
    let mat = this.buildingMatCache.get(colorHex);
    if (!mat) {
      const hexStr = `#${colorHex.toString(16).padStart(6, '0')}`;
      const tex = createBuildingFacadeTexture(
        hexStr,
        this.assets.maxAnisotropy,
      );
      mat = new THREE.MeshStandardMaterial({
        map: tex,
        color: 0xffffff,
        roughness: 0.85,
        metalness: 0.04,
      });
      this.buildingMatCache.set(colorHex, mat);
    }
    return mat;
  }

  private createSceneryChunk(
    z: number,
    districtIdx: number,
    includeChargeStation: boolean,
  ): SceneryChunk {
    const district = DISTRICTS[districtIdx];
    const group = new THREE.Group();
    group.position.z = z;

    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: district.sidewalkColor,
      roughness: 0.92,
    });

    // Sidewalks flanking the asphalt road
    [-1, 1].forEach((side) => {
      const sw = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.22, CHUNK_LENGTH),
        sidewalkMat,
      );
      sw.position.set(side * (ROAD_HALF_WIDTH + 1.6), 0.05, 0);
      sw.receiveShadow = true;
      group.add(sw);
    });

    // Colorful buildings set back behind sidewalk
    [-1, 1].forEach((side) => {
      for (let b = 0; b < 2; b++) {
        const bh = 6 + Math.random() * 8.5;
        const bw = 6.2 + Math.random() * 2.5;
        const bd = 8.4 + Math.random() * 2.2;
        const col =
          district.buildingPalette[
            Math.floor(Math.random() * district.buildingPalette.length)
          ];
        const building = new THREE.Mesh(
          new THREE.BoxGeometry(bw, bh, bd),
          this.getBuildingMat(col),
        );
        building.position.set(
          side * (ROAD_HALF_WIDTH + (side === -1 && district.landmark === 'metro' ? 11.4 : 8.8) + bw * 0.25),
          bh / 2,
          (b === 0 ? -6 : 6) + (Math.random() - 0.5) * 1.4,
        );
        building.castShadow = !this.isSoftwareGl;
        building.receiveShadow = true;
        group.add(building);

        // Rooftop water tank detail
        if (Math.random() > 0.45) {
          const tank = new THREE.Mesh(
            new THREE.CylinderGeometry(0.65, 0.65, 1.3, 8),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }),
          );
          tank.position.set(
            building.position.x - side * 1.2,
            bh + 0.65,
            building.position.z,
          );
          group.add(tank);
        }
      }
    });

    // Lush roadside trees
    [-1, 1].forEach((side) => {
      const tree = buildTree(district);
      tree.position.set(
        side * (ROAD_HALF_WIDTH + 3.2),
        0.1,
        (Math.random() - 0.5) * 10,
      );
      const s = 0.85 + Math.random() * 0.35;
      tree.scale.setScalar(s);
      group.add(tree);
    });

    // Smashable roadside tea stalls / shops
    const shops: SceneryChunk['shops'] = [];
    if (Math.random() > 0.35) {
      const shopSide: -1 | 1 = Math.random() > 0.5 ? 1 : -1;
      const shopZLocal = includeChargeStation ? -7.5 : (Math.random() - 0.5) * 8;
      const shopX = shopSide * (ROAD_HALF_WIDTH + 0.55);
      const shopGroup = buildRoadsideShop(this.assets, district, shopSide);
      shopGroup.position.set(shopX, 0.08, shopZLocal);
      group.add(shopGroup);
      shops.push({
        group: shopGroup,
        x: shopX,
        zLocal: shopZLocal,
        hit: false,
        tumbleY: 0,
        tumbleSpin: 0,
      });
    }

    // Yellow Illegal Charging Zone ("চুরাই লাইন")
    let chargeZone: SceneryChunk['chargeZone'];
    if (includeChargeStation) {
      const side: -1 | 1 = Math.random() > 0.5 ? 1 : -1;
      const station = buildChargingStation(this.assets, side);
      const padX = side * (ROAD_HALF_WIDTH - 1.45);
      const padZ = 2.0;
      station.group.position.set(padX, 0.01, padZ);
      group.add(station.group);
      chargeZone = {
        side,
        x: padX,
        zLocal: padZ,
        poleTopOffset: station.poleTopOffset,
      };
    }

    // District signature landmark (Dhaka Metro Rail, Sylhet tea hills, Chattogram port crane)
    const landmark = buildDistrictLandmark(district, this.assets);
    if (landmark) group.add(landmark);

    return { group, z, districtIdx, shops, chargeZone };
  }

  private spawnTrafficVehicle(
    kind: TrafficKind,
    x: number,
    z: number,
  ): TrafficEntity {
    const bp = buildTrafficVehicle(kind, this.assets);
    bp.group.position.set(x, 0, z);
    this.worldGroup.add(bp.group);

    const diff = calculateDifficultyMultiplier(this.distance);
    const baseSpeed =
      kind === 'bus'
        ? 11.5
        : kind === 'truck'
          ? 9.5
          : kind === 'car'
            ? 14
            : kind === 'cng'
              ? 11
              : kind === 'bike'
                ? 15
                : 6.5;

    const entity: TrafficEntity = {
      id: this.nextEntityId++,
      kind,
      group: bp.group,
      wheels: bp.wheels,
      warningRing: bp.warningRing,
      x,
      z,
      speed: baseSpeed * diff,
      halfW: bp.halfW,
      halfD: bp.halfD,
      hit: false,
      tumbleVelY: 0,
      tumbleVelX: 0,
      tumbleSpin: 0,
    };
    this.traffic.push(entity);
    return entity;
  }

  private spawnChaser(): void {
    if (this.chasers.length >= 4) return;
    const bp = buildChaserPerson(this.assets);
    const x = THREE.MathUtils.clamp(
      this.playerX + (Math.random() - 0.5) * 4.5,
      -PLAYER_MAX_X,
      PLAYER_MAX_X,
    );
    const z = 11.5 + Math.random() * 2.5;
    bp.group.position.set(x, 0, z);
    this.worldGroup.add(bp.group);
    this.chasers.push({
      ...bp,
      x,
      z,
      grabbed: false,
      grabOffsetX: (Math.random() - 0.5) * 1.1,
      runPhase: Math.random() * 6,
      speed: 14.5 + Math.random() * 3.5,
    });
  }

  private emitParticles(
    x: number,
    y: number,
    z: number,
    count: number,
    colorHex: number,
    power = 7,
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.4;
      p.pos.set(x, y, z);
      p.vel.set(
        (Math.random() - 0.5) * power * 1.4,
        3.5 + Math.random() * power,
        (Math.random() - 0.5) * power * 1.2,
      );
      p.color.setHex(colorHex);
      p.scale = 0.7 + Math.random() * 1.0;
    }
  }

  private triggerVoice(
    category: Parameters<SoundEngine['speak']>[0],
    force = false,
  ): void {
    const line = this.sound.speak(category, force);
    if (line) {
      this.voiceLine = line;
      this.voiceId++;
    }
  }

  // ---- Public UI Controls ----

  startNewGame(): void {
    this.sound.unlock();
    this.clearInputs();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    // Clear existing traffic & chasers
    for (const t of this.traffic) this.worldGroup.remove(t.group);
    this.traffic = [];
    for (const c of this.chasers) this.worldGroup.remove(c.group);
    this.chasers = [];

    // Rebuild chunks fresh for Dhaka
    for (const chunk of this.chunks) this.worldGroup.remove(chunk.group);
    this.chunks = [];
    for (let i = 0; i < CHUNK_COUNT; i++) {
      const z = 24 - i * CHUNK_LENGTH;
      const chunk = this.createSceneryChunk(z, 0, i === 4);
      this.chunks.push(chunk);
      this.worldGroup.add(chunk.group);
    }

    this.playerX = 0;
    this.playerVx = 0;
    this.speed = 13;
    this.distance = 0;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.battery = 100;
    this.isCharging = false;
    this.lastChargingState = false;
    this.lowBatteryWarned = false;
    this.districtIndex = 0;
    this.districtBannerId++;
    this.busWarning = false;
    this.hitFlash = 0;
    this.trauma = 0;
    this.hitstopTimer = 0;
    this.spawnTimer = 1.0;
    this.gameOverReason = null;
    this.finalCoinsEarned = 0;
    this.isNewBest = false;
    this.auto.group.position.set(0, 0, 0);
    this.auto.group.rotation.set(0, 0, 0);
    this.auto.tiltGroup.rotation.set(0, 0, 0);
    this.cableLine.visible = false;

    this.applyLobbyVisualMode(false);
    this.applyDistrictAtmosphere(DISTRICTS[0], true);

    // Lively starter traffic ahead across lanes (keeping player lane clear at t=0!)
    this.spawnTrafficVehicle('rickshaw', -3.9, -26);
    this.spawnTrafficVehicle('bike', 3.9, -34);
    this.spawnTrafficVehicle('cng', -3.9, -46);
    this.spawnTrafficVehicle('car', 3.9, -58);
    this.spawnTrafficVehicle('cng', 0, -72);

    this.phase = 'playing';
    document.body.dataset.state = 'playing';
    this.pushHud(true);
  }

  private autoPausedByOrientation = false;

  setOrientationPaused(shouldPause: boolean): void {
    if (shouldPause && this.phase === 'playing') {
      this.autoPausedByOrientation = true;
      this.phase = 'paused';
      document.body.dataset.state = 'paused';
      this.sound.setMotorSpeed(0, false);
      this.clearInputs();
      this.pushHud(true);
    } else if (!shouldPause && this.autoPausedByOrientation && this.phase === 'paused') {
      this.autoPausedByOrientation = false;
      this.phase = 'playing';
      document.body.dataset.state = 'playing';
      this.lastFrameMs = performance.now();
      this.pushHud(true);
    }
  }

  togglePause(): void {
    if (this.phase === 'playing') {
      this.autoPausedByOrientation = false;
      this.phase = 'paused';
      document.body.dataset.state = 'paused';
      this.sound.setMotorSpeed(0, false);
      this.clearInputs();
      this.pushHud(true);
    } else if (this.phase === 'paused') {
      this.autoPausedByOrientation = false;
      this.phase = 'playing';
      document.body.dataset.state = 'playing';
      this.lastFrameMs = performance.now();
      this.pushHud(true);
    }
  }

  private applyLobbyVisualMode(inLobby: boolean): void {
    this.worldGroup.visible = !inLobby;
    this.garageGroup.visible = inLobby;
    if (inLobby) {
      this.scene.background = new THREE.Color(0x0b1324);
      this.scene.fog = new THREE.Fog(0x0b1324, 16, 42);
      this.scene.environmentIntensity = 0.72;
      this.sunLight.intensity = 1.65;
      this.hemiLight.intensity = 0.75;
      this.camera.position.set(-5.0, 2.25, -5.2);
      this.camera.fov = 44;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(0, 1.12, 0);
    } else {
      const d = DISTRICTS[this.districtIndex] || DISTRICTS[0];
      this.scene.background = new THREE.Color(d.skyColor);
      this.scene.fog = new THREE.Fog(d.fogColor, 40, 138);
      this.scene.environmentIntensity = 0.42;
      this.sunLight.intensity = 1.52;
      this.hemiLight.intensity = 0.65;
    }
  }

  returnToTitle(): void {
    this.phase = 'title';
    document.body.dataset.state = 'title';
    this.sound.setMotorSpeed(0, false, false);
    this.cableLine.visible = false;
    this.clearInputs();
    this.playerX = 0;
    this.auto.group.position.set(0, 0, 0);
    this.auto.group.rotation.set(0, 0, 0);
    this.auto.tiltGroup.rotation.set(0, 0, 0);
    this.applyLobbyVisualMode(true);
    this.pushHud(true);
  }

  setCustomVoiceFile(event: VoiceCategory, file: File): void {
    this.sound.unlock();
    this.sound.setCustomVoiceFile(event, file);
    this.sound.playVoiceMp3(event);
  }

  previewVoiceEvent(event: VoiceCategory): boolean {
    this.sound.unlock();
    return this.sound.playVoiceMp3(event);
  }

  setTouchControl(
    control: 'left' | 'right' | 'gas' | 'brake',
    pressed: boolean,
  ): void {
    this.touchInput[control] = pressed;
    if (pressed) this.sound.unlock();
  }

  triggerHorn(): void {
    this.sound.playHorn(this.progress.selectedHorn);
    this.hornAnimTimer = 0.68;
    // Scares nearby rickshaws/bikes slightly sideways!
    for (const t of this.traffic) {
      if (t.hit || isFatalTrafficKind(t.kind)) continue;
      if (t.z < 2 && t.z > -28 && Math.abs(t.x - this.playerX) < 3.6) {
        t.x += t.x >= this.playerX ? 1.0 : -1.0;
        t.x = THREE.MathUtils.clamp(t.x, -PLAYER_MAX_X, PLAYER_MAX_X);
      }
    }
  }

  updateSettings(settings: SettingsState): void {
    this.settings = settings;
    this.sound.setOptions(settings.sound, settings.voice, settings.vibration);
    const useHigh = !this.isSoftwareGl && settings.graphics === 'high';
    this.renderer.setPixelRatio(
      useHigh ? Math.min(window.devicePixelRatio || 1, 2) : 1,
    );
    this.renderer.shadowMap.enabled = useHigh;
    this.sunLight.castShadow = useHigh;
  }

  updateProgress(progress: PlayerProgress): void {
    this.progress = progress;
    const skin =
      AUTO_COLORS.find((c) => c.id === progress.selectedColor) || AUTO_COLORS[0];
    applyAutoSkin(this.auto, skin);
    this.garageRingMat.color.setHex(
      skin.variant === 'fire' ? 0xf97316 : skin.variant === 'gold' ? 0xfacc15 : 0x10b981,
    );
  }

  private clearInputs(): void {
    this.input.left = false;
    this.input.right = false;
    this.input.gas = false;
    this.input.brake = false;
    this.input.hornQueued = false;
    this.touchInput.left = false;
    this.touchInput.right = false;
    this.touchInput.gas = false;
    this.touchInput.brake = false;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startNewGame();
      return;
    }

    if (code === 'KeyP' || code === 'Escape') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.togglePause();
      }
      return;
    }

    if (code === 'KeyA' || code === 'ArrowLeft') this.input.left = true;
    if (code === 'KeyD' || code === 'ArrowRight') this.input.right = true;
    if (code === 'KeyW' || code === 'ArrowUp') this.input.gas = true;
    if (code === 'KeyS' || code === 'ArrowDown') this.input.brake = true;
    if ((code === 'Space' || code === 'KeyH') && this.phase === 'playing') {
      if (!e.repeat) this.triggerHorn();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    const code = e.code;
    if (code === 'KeyA' || code === 'ArrowLeft') this.input.left = false;
    if (code === 'KeyD' || code === 'ArrowRight') this.input.right = false;
    if (code === 'KeyW' || code === 'ArrowUp') this.input.gas = false;
    if (code === 'KeyS' || code === 'ArrowDown') this.input.brake = false;
  }

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private applyDistrictAtmosphere(district: DistrictConfig, instant = false): void {
    _skyTarget.setHex(district.skyColor);
    _groundTarget.setHex(district.groundColor);
    if (instant) {
      (this.scene.background as THREE.Color).copy(_skyTarget);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(district.fogColor);
      }
      this.groundMat.color.copy(_groundTarget);
      this.roadMat.map = this.getRoadTexture(
        district.roadColor,
        this.assets.maxAnisotropy,
      );
      this.roadMat.needsUpdate = true;
    }
  }

  private finishGame(reason: GameOverReason): void {
    if (this.phase === 'gameover') return;
    this.phase = 'gameover';
    document.body.dataset.state = 'gameover';
    this.gameOverReason = reason;
    this.trauma = 1.0;
    this.hitFlash = 1.0;
    this.cableLine.visible = false;
    this.sound.playGameOverSting();
    this.triggerVoice('gameover', true);

    const coins = calculateCoinsFromScore(this.score);
    this.finalCoinsEarned = coins;
    const res = this.onRunFinished(
      this.score,
      Math.round(this.distance),
      this.districtIndex,
      coins,
    );
    this.isNewBest = res.isNewBest;
    this.pushHud(true);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;
    const nowMs = performance.now();
    const rawDt = (nowMs - this.lastFrameMs) / 1000;
    this.lastFrameMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.worldTime += dt;

    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 2.6);
    }
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - dt * 2.2);
    }

    if (this.phase === 'title') {
      this.updateTitleScene(dt);
    } else if (this.phase === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else {
        this.updatePlaying(dt);
      }
    }

    this.updateParticles(dt);
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);

    if (nowMs - this.lastHudPush >= 90) {
      this.pushHud(false);
    }

    this.scheduleNextFrame();
  }

  private updateAutoExtras(dt: number, speedFactor: number): void {
    // Smoothly wave Bangladesh flag directly from its vertical pole pivot
    const wave = Math.sin(this.worldTime * (4.5 + speedFactor * 6));
    this.auto.flagMesh.rotation.y = -Math.PI / 2 + wave * 0.24;

    // Flicker Fire Edition rear flame bursts dynamically
    if (this.auto.fireExtraGroup.visible) {
      const baseScale = this.phase === 'title' ? 0.85 : 0.72 + speedFactor * 0.9;
      const flicker = baseScale + Math.sin(this.worldTime * 34) * 0.16;
      this.auto.flameGroup.scale.set(
        0.92 + Math.sin(this.worldTime * 27) * 0.08,
        0.92 + Math.cos(this.worldTime * 23) * 0.08,
        Math.max(0.45, flicker),
      );
    }

    // Subtle floating golden sparkles for "বাংলার সোনার অটো" in lobby
    if (
      this.phase === 'title' &&
      this.auto.goldExtraGroup.visible &&
      Math.random() < dt * 7
    ) {
      this.emitParticles(
        (Math.random() - 0.5) * 2.8,
        0.3 + Math.random() * 2.2,
        (Math.random() - 0.5) * 3.4,
        1,
        0xfde047,
        1.4,
      );
    }

    // Drift sky clouds gently & breathe the glowing sun halo while driving
    if (this.worldGroup.visible) {
      const haloScale = 1 + Math.sin(this.worldTime * 1.4) * 0.045;
      this.skyBackdrop.sunHalo.scale.set(haloScale, haloScale, 1);
      for (const c of this.skyBackdrop.clouds) {
        c.group.position.x += c.speed * dt;
        c.group.position.y =
          c.baseY + Math.sin(this.worldTime * 0.6 + c.phase) * 0.35;
        if (c.group.position.x > 78) {
          c.group.position.x = -78;
        }
      }
    }
  }

  private updateTitleScene(dt: number): void {
    // Free Fire / Car-Game style 3D Garage turntable showcase: auto slowly spins!
    this.auto.group.rotation.y += dt * 0.52;
    this.auto.tiltGroup.position.y = Math.sin(this.worldTime * 2.4) * 0.02;
    this.auto.tiltGroup.rotation.z = 0;
    // Gentle relaxed driver breathing idle in the lobby
    this.auto.driverPivot.position.y = 0.92 + Math.sin(this.worldTime * 2.2) * 0.015;
    this.auto.driverPivot.rotation.z = Math.sin(this.worldTime * 1.1) * 0.025;
    this.auto.driverHeadGroup.rotation.y = Math.sin(this.worldTime * 0.9) * 0.16;
    this.auto.driverRightArm.rotation.x = -1.08;
    this.auto.driverRightArm.rotation.z = 0;
    this.updateAutoExtras(dt, 0.35);
  }

  private updatePlaying(dt: number): void {
    const steerLeft = this.input.left || this.touchInput.left;
    const steerRight = this.input.right || this.touchInput.right;
    const gas = this.input.gas || this.touchInput.gas;
    const brake = this.input.brake || this.touchInput.brake;

    // Speed control (auto cruises lightly if idle so the game feels snappy and survives first seconds)
    let accel = 0;
    if (gas) accel = 16;
    else if (brake) accel = -28;
    else accel = this.speed < 12.5 ? 5.5 : -2.2;

    if (this.battery <= 0) {
      accel = -12;
    }

    this.speed = THREE.MathUtils.clamp(
      this.speed + accel * dt,
      0,
      MAX_SPEED_MS,
    );

    // Steering lateral velocity
    const steerDir = (steerRight ? 1 : 0) - (steerLeft ? 1 : 0);
    const steerResponse = this.speed > 1.5 ? 11.5 : 4.2;
    const targetVx = steerDir * steerResponse;
    this.playerVx = THREE.MathUtils.damp(this.playerVx, targetVx, 11, dt);
    this.playerX = THREE.MathUtils.clamp(
      this.playerX + this.playerVx * dt,
      -PLAYER_MAX_X,
      PLAYER_MAX_X,
    );

    this.auto.group.position.x = this.playerX;
    this.auto.tiltGroup.rotation.z = THREE.MathUtils.damp(
      this.auto.tiltGroup.rotation.z,
      -this.playerVx * 0.022,
      10,
      dt,
    );
    this.auto.tiltGroup.rotation.y = THREE.MathUtils.damp(
      this.auto.tiltGroup.rotation.y,
      -this.playerVx * 0.028,
      10,
      dt,
    );
    this.auto.tiltGroup.position.y =
      Math.sin(this.worldTime * (4 + this.speed * 0.5)) * 0.022;

    // Driver animation: lean into left/right turns, bounce on the road, wave hand on horn!
    const speedNorm = this.speed / MAX_SPEED_MS;
    const targetDriverLean = THREE.MathUtils.clamp(-this.playerVx * 0.036, -0.34, 0.34);
    this.auto.driverPivot.rotation.z = THREE.MathUtils.damp(
      this.auto.driverPivot.rotation.z,
      targetDriverLean,
      11,
      dt,
    );
    this.auto.driverPivot.rotation.x = THREE.MathUtils.damp(
      this.auto.driverPivot.rotation.x,
      speedNorm * 0.08 + (gas ? 0.06 : brake ? -0.1 : 0),
      9,
      dt,
    );
    this.auto.driverPivot.position.y =
      0.92 +
      Math.sin(this.worldTime * (9 + this.speed * 0.58)) *
        (0.012 + speedNorm * 0.042);
    this.auto.driverHeadGroup.rotation.y = THREE.MathUtils.damp(
      this.auto.driverHeadGroup.rotation.y,
      -this.playerVx * 0.045,
      10,
      dt,
    );

    if (this.hornAnimTimer > 0) {
      this.hornAnimTimer = Math.max(0, this.hornAnimTimer - dt);
      const wave = Math.sin(this.worldTime * 28);
      this.auto.driverRightArm.rotation.x = THREE.MathUtils.damp(
        this.auto.driverRightArm.rotation.x,
        -2.25 + wave * 0.25,
        18,
        dt,
      );
      this.auto.driverRightArm.rotation.z = wave * 0.48;
      this.auto.driverHeadGroup.rotation.z = wave * 0.14;
    } else {
      this.auto.driverRightArm.rotation.x = THREE.MathUtils.damp(
        this.auto.driverRightArm.rotation.x,
        -1.08 + Math.sin(this.worldTime * 11) * speedNorm * 0.04,
        12,
        dt,
      );
      this.auto.driverRightArm.rotation.z = THREE.MathUtils.damp(
        this.auto.driverRightArm.rotation.z,
        0,
        12,
        dt,
      );
      this.auto.driverHeadGroup.rotation.z = THREE.MathUtils.damp(
        this.auto.driverHeadGroup.rotation.z,
        0,
        12,
        dt,
      );
    }
    this.auto.driverLeftArm.rotation.x = -1.08 - targetDriverLean * 0.25;

    // Keep sunlight shadow frustum centered near the player auto
    this.sunLight.position.set(this.playerX + 18, 28, -14);
    this.sunLight.target.position.set(this.playerX, 0, -6);

    for (const w of this.auto.wheels) {
      w.rotation.x -= this.speed * dt * 2.6;
    }
    this.updateAutoExtras(dt, speedNorm);

    // Motor audio pitch ("ভটভট" + electric hum) rises with gas & speed
    this.sound.setMotorSpeed(speedNorm, this.speed > 0.5, gas);

    // Advance distance & check district change every 2000m
    this.distance += this.speed * dt;
    const newDistrictIdx = getDistrictIndexByDistance(this.distance);
    if (newDistrictIdx !== this.districtIndex) {
      this.districtIndex = newDistrictIdx;
      this.districtBannerId++;
      this.sound.playDistrictFanfare();
      const d = DISTRICTS[newDistrictIdx];
      this.roadMat.map = this.getRoadTexture(
        d.roadColor,
        this.assets.maxAnisotropy,
      );
      this.roadMat.needsUpdate = true;
      this.pushHud(true);
    }

    // Smooth atmospheric color shift across districts
    const curDistrict = getDistrictByDistance(this.distance);
    _skyTarget.setHex(curDistrict.skyColor);
    (this.scene.background as THREE.Color).lerp(_skyTarget, dt * 0.8);
    if (this.scene.fog instanceof THREE.Fog) {
      _skyTarget.setHex(curDistrict.fogColor);
      this.scene.fog.color.lerp(_skyTarget, dt * 0.8);
    }
    _groundTarget.setHex(curDistrict.groundColor);
    this.groundMat.color.lerp(_groundTarget, dt * 0.8);

    // Combo window countdown
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.combo = 0;
    }

    // Scroll world & detect yellow illegal charging zone
    this.scrollWorld(this.speed * dt, newDistrictIdx);
    this.updateChargingZone(dt);

    // Update battery drain / recharge
    this.battery = stepBattery(this.battery, this.speed, this.isCharging, dt);
    this.auto.batteryGlowMat.color.setHex(
      this.isCharging ? 0xfacc15 : this.battery < 22 ? 0xef4444 : 0x22c55e,
    );
    this.auto.batteryGlowMat.emissive.setHex(
      this.isCharging ? 0xfacc15 : this.battery < 22 ? 0xdc2626 : 0x16a34a,
    );
    this.auto.batteryGlowMat.emissiveIntensity = this.isCharging ? 1.4 : 0.35;

    if (this.battery < 22 && !this.lowBatteryWarned && !this.isCharging) {
      this.lowBatteryWarned = true;
      this.triggerVoice('lowBattery', true);
    } else if (this.battery > 35) {
      this.lowBatteryWarned = false;
    }

    if (this.battery <= 0 && this.speed < 0.8 && !this.isCharging) {
      this.finishGame('battery');
      return;
    }

    // Spawn & update denser Bangladesh road traffic (cars, bikes, CNGs, rickshaws, buses, trucks)
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = getSpawnIntervalSec(this.distance);
      const lanes = [-3.9, 0, 3.9];
      const primaryIdx = Math.floor(Math.random() * lanes.length);
      const spawnOne = (laneX: number, zOff: number, forceSmall = false) => {
        const blocked = this.traffic.some(
          (t) => !t.hit && t.z < -72 && Math.abs(t.x - laneX) < 2.2,
        );
        if (blocked) return;
        let kind = pickWeightedTrafficKind(curDistrict);
        if (forceSmall && isFatalTrafficKind(kind)) kind = Math.random() > 0.5 ? 'cng' : 'bike';
        this.spawnTrafficVehicle(kind, laneX, -104 + zOff - Math.random() * 14);
      };
      spawnOne(lanes[primaryIdx], 0);
      // 45% chance to spawn a second smaller vehicle in another lane so the road feels full!
      if (Math.random() < 0.45) {
        const otherIdx = (primaryIdx + 1 + Math.floor(Math.random() * 2)) % lanes.length;
        spawnOne(lanes[otherIdx], -8, true);
      }
    }

    let warnBus = false;
    for (let i = this.traffic.length - 1; i >= 0; i--) {
      const t = this.traffic[i];
      if (t.hit) {
        t.tumbleVelY -= 26 * dt;
        t.group.position.x += t.tumbleVelX * dt;
        t.group.position.y += t.tumbleVelY * dt;
        t.group.position.z += (this.speed + 8) * dt;
        t.group.rotation.x += t.tumbleSpin * dt;
        t.group.rotation.z += t.tumbleSpin * 0.7 * dt;
        if (t.group.position.z > 28 || t.group.position.y < -12) {
          this.worldGroup.remove(t.group);
          this.traffic.splice(i, 1);
        }
        continue;
      }

      t.z += (this.speed + t.speed * curDistrict.trafficSpeedFactor * 0.52) * dt;
      t.group.position.z = t.z;
      t.group.position.x = t.x;
      for (const w of t.wheels) {
        w.rotation.x += (t.speed + this.speed * 0.4) * dt * 1.4;
      }

      // Pulse bus/truck red warning circle & emit heads-up audio/voice
      if (isFatalTrafficKind(t.kind)) {
        if (t.warningRing) {
          const pulse = 0.94 + Math.sin(this.worldTime * 10) * 0.08;
          t.warningRing.scale.set(pulse, pulse, 1);
        }
        if (t.z < -6 && t.z > -48) {
          warnBus = true;
          if (!this.busWarning) {
            this.sound.playBusWarning();
            this.triggerVoice('bus');
          }
        }
      }

      // Check collision with player auto-rickshaw
      if (checkAabbOverlap(this.playerX, 0, 0.85, 1.38, t.x, t.z, t.halfW, t.halfD)) {
        if (isFatalTrafficKind(t.kind)) {
          this.emitParticles(this.playerX, 1.2, -0.8, 28, 0xef4444, 12);
          this.sound.playCrash(true, 1);
          this.finishGame(t.kind === 'bus' ? 'bus' : 'truck');
          return;
        }
        // Smashable vehicle impact!
        t.hit = true;
        t.tumbleVelY = 10 + Math.random() * 4;
        t.tumbleVelX = (t.x >= this.playerX ? 1 : -1) * (8 + Math.random() * 5);
        t.tumbleSpin = (Math.random() > 0.5 ? 1 : -1) * (6 + Math.random() * 4);
        const dmg = calculateImpactDamage(
          getTrafficDamageValue(t.kind),
          this.combo,
          this.comboTimer,
        );
        this.score += dmg.points;
        this.combo = dmg.nextCombo;
        this.comboTimer = dmg.nextTimer;
        this.hitstopTimer = 0.055;
        this.trauma = Math.min(1, this.trauma + 0.88);
        this.hitFlash = 0.82;
        this.sound.playCrash(false, this.combo);
        this.emitParticles(t.x, 1.0, t.z, 22, 0xfacc15, 11);
        this.triggerVoice(Math.random() > 0.4 ? 'hit' : 'chase', true);
        this.spawnChaser();
        if (this.combo >= 2) this.spawnChaser();
        this.pushHud(true);
      }

      if (t.z > 28) {
        this.worldGroup.remove(t.group);
        this.traffic.splice(i, 1);
      }
    }
    this.busWarning = warnBus;

    // Roadside smashable shop collisions
    for (const chunk of this.chunks) {
      for (const shop of chunk.shops) {
        const shopWorldZ = chunk.z + shop.zLocal;
        if (shop.hit) {
          shop.tumbleY += 9 * dt;
          shop.group.position.y += 4.5 * dt;
          shop.group.rotation.z += shop.tumbleSpin * dt;
          continue;
        }
        if (
          checkAabbOverlap(
            this.playerX,
            0,
            0.85,
            1.38,
            shop.x,
            shopWorldZ,
            1.8,
            1.9,
          )
        ) {
          shop.hit = true;
          shop.tumbleSpin = shop.x > 0 ? -4 : 4;
          const dmg = calculateImpactDamage(
            getShopDamageValue(),
            this.combo,
            this.comboTimer,
          );
          this.score += dmg.points;
          this.combo = dmg.nextCombo;
          this.comboTimer = dmg.nextTimer;
          this.hitstopTimer = 0.06;
          this.trauma = Math.min(1, this.trauma + 0.9);
          this.hitFlash = 0.86;
          this.sound.playCrash(false, this.combo);
          this.emitParticles(shop.x, 1.2, shopWorldZ, 24, 0xf97316, 12);
          this.triggerVoice('hit', true);
          this.spawnChaser();
          this.pushHud(true);
        }
      }
    }

    // Update chasing angry public!
    let grabCount = 0;
    for (let i = this.chasers.length - 1; i >= 0; i--) {
      const c = this.chasers[i];
      if (c.grabbed) {
        grabCount++;
        c.x = THREE.MathUtils.damp(c.x, this.playerX + c.grabOffsetX, 10, dt);
        c.z = THREE.MathUtils.damp(c.z, 1.95, 10, dt);
        c.group.position.set(c.x, 0.15 + Math.sin(this.worldTime * 18) * 0.08, c.z);
        continue;
      }

      // Chaser sprints hard when player slows down or charges!
      const relSpeed = c.speed - this.speed * 0.72;
      c.z -= relSpeed * dt;
      c.x = THREE.MathUtils.damp(c.x, this.playerX, 3.2, dt);
      c.runPhase += dt * (11 + Math.max(0, relSpeed));
      const swing = Math.sin(c.runPhase) * 0.75;
      c.leftLeg.rotation.x = swing;
      c.rightLeg.rotation.x = -swing;
      c.leftArm.rotation.x = -0.9 + swing * 0.5;
      c.rightArm.rotation.x = -0.9 - swing * 0.5;
      c.group.position.set(c.x, Math.abs(Math.cos(c.runPhase)) * 0.1, c.z);

      if (c.z <= 2.1 && Math.abs(c.x - this.playerX) < 1.35) {
        c.grabbed = true;
        grabCount++;
        this.trauma = Math.min(1, this.trauma + 0.35);
        this.triggerVoice('chase', true);
      } else if (c.z > 24) {
        this.worldGroup.remove(c.group);
        this.chasers.splice(i, 1);
      }
    }

    const crowdFail = checkCrowdGameOver(grabCount, this.speed);
    if (crowdFail) {
      this.finishGame(crowdFail);
    }
  }

  private scrollWorld(deltaZ: number, nextDistrictIdx: number): void {
    for (const r of this.roadMeshes) {
      r.position.z += deltaZ;
      if (r.position.z > 48) {
        r.position.z -= CHUNK_COUNT * CHUNK_LENGTH;
      }
    }

    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      c.z += deltaZ;
      c.group.position.z = c.z;
      if (c.z > 48) {
        const minZ = Math.min(...this.chunks.map((ch) => ch.z));
        this.worldGroup.remove(c.group);
        const wantsCharge =
          this.phase === 'playing' &&
          (Math.random() < 0.24 || (this.battery < 45 && Math.random() < 0.55));
        const replacement = this.createSceneryChunk(
          minZ - CHUNK_LENGTH,
          nextDistrictIdx,
          wantsCharge,
        );
        this.chunks[i] = replacement;
        this.worldGroup.add(replacement.group);
      }
    }
  }

  private updateChargingZone(dt: number): void {
    let activeChunk: SceneryChunk | null = null;
    for (const c of this.chunks) {
      if (!c.chargeZone) continue;
      const wz = c.z + c.chargeZone.zLocal;
      if (
        Math.abs(this.playerX - c.chargeZone.x) < 2.1 &&
        Math.abs(wz) < 3.8 &&
        this.speed < 14
      ) {
        activeChunk = c;
        break;
      }
    }

    this.isCharging = activeChunk !== null && this.battery < 100;
    if (this.isCharging && activeChunk && activeChunk.chargeZone) {
      if (!this.lastChargingState) {
        this.triggerVoice('charging', true);
      }
      this.sound.playChargeTick();

      // Draw glowing crackling cable from pole top to auto roof battery pack
      _vec3.set(
        activeChunk.chargeZone.x + activeChunk.chargeZone.poleTopOffset.x,
        activeChunk.chargeZone.poleTopOffset.y,
        activeChunk.z + activeChunk.chargeZone.zLocal,
      );
      _vec3b.set(
        this.playerX,
        this.auto.chargeAnchor.y,
        this.auto.chargeAnchor.z,
      );

      for (let i = 0; i < 8; i++) {
        const t = i / 7;
        const px = THREE.MathUtils.lerp(_vec3.x, _vec3b.x, t);
        const py =
          THREE.MathUtils.lerp(_vec3.y, _vec3b.y, t) -
          Math.sin(t * Math.PI) * 0.55 +
          (i > 0 && i < 7 ? (Math.random() - 0.5) * 0.18 : 0);
        const pz = THREE.MathUtils.lerp(_vec3.z, _vec3b.z, t);
        this.cablePositions[i * 3] = px;
        this.cablePositions[i * 3 + 1] = py;
        this.cablePositions[i * 3 + 2] = pz;
      }
      this.cableLine.geometry.attributes.position.needsUpdate = true;
      this.cableLine.visible = true;

      if (Math.random() < dt * 12) {
        this.emitParticles(_vec3b.x, _vec3b.y, _vec3b.z, 2, 0xfde047, 3.5);
      }
    } else {
      this.cableLine.visible = false;
    }
    this.lastChargingState = this.isCharging;
  }

  private updateParticles(dt: number): void {
    let anyDirty = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyDirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vel.y -= 18 * dt;
      p.pos.addScaledVector(p.vel, dt);
      const t = 1 - p.life / p.maxLife;
      const s = p.scale * t;
      _scale.set(s, s, s);
      _mat4.compose(p.pos, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyDirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private updateCamera(dt: number): void {
    if (this.phase === 'title') {
      // Hero FRONT 3/4 garage showcase angle showing sculpted nose, headlights, crown/garland, side decals & waving flag
      _vec3.set(-5.0, 2.25, -5.2);
      this.camera.position.lerp(_vec3, 1 - Math.exp(-5 * dt));
      this.camera.lookAt(0, 1.12, 0);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 44, 6, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    // Dynamic chase camera: pulls backward & widens FOV as speed rises, shakes strongly on collision!
    const speedNorm = this.speed / MAX_SPEED_MS;
    const target = computeChaseCameraTarget(this.playerX, speedNorm);
    const speedJitter =
      this.phase === 'playing' && speedNorm > 0.6
        ? (speedNorm - 0.6) * 0.14
        : 0;
    const shake = this.trauma * this.trauma * 1.35 + speedJitter;
    const shakeX = (Math.random() - 0.5) * shake;
    const shakeY = (Math.random() - 0.5) * shake * 0.9;
    const shakeRoll = (Math.random() - 0.5) * this.trauma * this.trauma * 0.085;

    _vec3.set(target.x + shakeX, target.y + shakeY, target.z);
    this.camera.position.lerp(_vec3, 1 - Math.exp(-7 * dt));
    this.camera.lookAt(this.playerX * 0.36, 1.85, -14);
    if (shakeRoll !== 0) {
      this.camera.rotateZ(shakeRoll);
    }

    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, target.fov, 5.5, dt);
    this.camera.updateProjectionMatrix();
  }

  private pushHud(force: boolean): void {
    this.lastHudPush = performance.now();
    let grabCount = 0;
    for (const c of this.chasers) if (c.grabbed) grabCount++;

    const district = DISTRICTS[this.districtIndex];
    if (!force && this.phase === 'paused') return;

    this.onHudUpdate({
      phase: this.phase,
      score: Math.round(this.score),
      combo: this.combo,
      comboTimer: this.comboTimer,
      distance: Math.round(this.distance),
      speedKmh: speedToKmh(this.speed),
      battery: Math.round(this.battery),
      isCharging: this.isCharging,
      chaserCount: this.chasers.length,
      grabCount,
      districtIndex: this.districtIndex,
      districtNameBn: district.nameBn,
      districtNameEn: district.nameEn,
      busWarning: this.busWarning,
      voiceLine: this.voiceLine,
      voiceId: this.voiceId,
      districtBannerId: this.districtBannerId,
      hitFlash: this.hitFlash,
      gameOverReason: this.gameOverReason,
      finalCoinsEarned: this.finalCoinsEarned,
      isNewBest: this.isNewBest,
    });
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
    this.sound.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
