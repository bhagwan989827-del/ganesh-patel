import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ALL_CARS, getEffectiveCarStats } from './carsData';
import { buildProceduralCar, CarModelRig } from './carMesh';
import { getEnvironmentPalette, RoadWorld } from './roadWorld';
import { soundEngine } from './soundEngine';
import {
  CameraMode,
  CarSpec,
  CarUpgrades,
  GraphicsQuality,
  LevelSpec,
  RaceResult,
  RaceTelemetry,
} from './types';

export interface InputState {
  left: boolean;
  right: boolean;
  accelerate: boolean;
  brake: boolean;
  nitro: boolean;
  horn: boolean;
}

interface TrafficActor {
  rig: CarModelRig;
  lane: number;
  x: number;
  z: number;
  baseSpeedMps: number;
  currentSpeedMps: number;
  overtaken: boolean;
  nearMissed: boolean;
}

interface PickupActor {
  mesh: THREE.Mesh;
  type: 'coin' | 'nitro';
  x: number;
  z: number;
  collected: boolean;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

// Module-scoped reusable vectors to avoid GC inside the animation loop
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class RacingEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;

  private world: RoadWorld;
  private playerRig: CarModelRig;
  private level: LevelSpec;
  private carSpec: CarSpec;
  private stats: ReturnType<typeof getEffectiveCarStats>;

  private traffic: TrafficActor[] = [];
  private pickups: PickupActor[] = [];
  private sparks: SparkParticle[] = [];
  private coinGeo: THREE.CylinderGeometry;
  private coinMat: THREE.MeshStandardMaterial;
  private nitroGeo: THREE.OctahedronGeometry;
  private nitroMat: THREE.MeshStandardMaterial;
  private sparkGeo: THREE.BoxGeometry;
  private sparkMat: THREE.MeshBasicMaterial;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private envRT: THREE.WebGLRenderTarget;

  public input: InputState = {
    left: false,
    right: false,
    accelerate: false,
    brake: false,
    nitro: false,
    horn: false,
  };

  private cameraMode: CameraMode;
  private steeringSensitivity: number;
  private steeringAssist: boolean;

  private paused = false;
  private disposed = false;
  private frameId = 0;
  private lastTimestamp = 0;

  // Player vehicle physics state
  private playerX = 0;
  private playerZ = 0;
  private playerVx = 0;
  private speedMps = 0;
  private maxSpeedReachedKmh = 0;
  private nitroAmount = 100;
  private wasNitroActive = false;
  private wasHornActive = false;

  private distanceTraveled = 0;
  private elapsedTime = 0;
  private score = 0;
  private coinsCollected = 0;
  private overtakes = 0;
  private nearMisses = 0;

  // Crash & Finish state
  private crashed = false;
  private crashTimer = 0;
  private crashSpinVel = 0;
  private crashBounceVy = 0;
  private playerY = 0;
  private finished = false;
  private resultDispatched = false;
  private countdownSeconds = 0;
  private lastCountdownInt = -1;

  // Spawn pacing
  private nextSpawnDistance = 42;
  private spawnPatternCounter = 0;
  private nextPickupDistance = 30;
  private trafficPoolSpecs: CarSpec[];

  private onTelemetry: (t: RaceTelemetry) => void;
  private onFinish: (r: RaceResult) => void;
  private onCountdown?: (count: number) => void;

  private lastTelemetryEmit = 0;

  constructor(params: {
    container: HTMLElement;
    car: CarSpec;
    upgrades?: CarUpgrades;
    level: LevelSpec;
    quality: GraphicsQuality;
    cameraMode: CameraMode;
    steeringSensitivity: number;
    steeringAssist: boolean;
    onTelemetry: (t: RaceTelemetry) => void;
    onFinish: (r: RaceResult) => void;
    onCountdown?: (count: number) => void;
  }) {
    this.container = params.container;
    this.carSpec = params.car;
    this.level = params.level;
    this.stats = getEffectiveCarStats(params.car, params.upgrades);
    this.cameraMode = params.cameraMode;
    this.steeringSensitivity = params.steeringSensitivity;
    this.steeringAssist = params.steeringAssist;
    this.onTelemetry = params.onTelemetry;
    this.onFinish = params.onFinish;
    this.onCountdown = params.onCountdown;

    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && params.quality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = params.level.timeOfDay === 'night' ? 1.05 : 1.12;
    const dprCap =
      this.isSoftwareGl || params.quality === 'low'
        ? 1
        : params.quality === 'medium'
          ? 1.5
          : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(dprCap);
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && params.quality === 'high';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    // WebGL context loss safety
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
    });

    this.scene = new THREE.Scene();
    const palette = getEnvironmentPalette(params.level.environment, params.level.timeOfDay);
    this.scene.background = new THREE.Color(palette.skyHex);
    this.scene.fog = new THREE.FogExp2(
      palette.fogHex,
      params.level.timeOfDay === 'night' ? 0.0085 : 0.0055,
    );

    // Studio Environment Reflection Map (mandatory for metallic/clearcoat car paint)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmremGenerator.dispose();

    // Camera (realistic 3rd-person chase cam, never clips into player car)
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.25, 420);

    // Lighting rig: warm key sun + cool hemisphere sky/ground fill
    this.hemiLight = new THREE.HemisphereLight(
      palette.hemiSky,
      palette.hemiGround,
      palette.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(palette.sunColor, palette.sunIntensity);
    this.sunLight.position.set(22, 36, 18);
    if (!this.isSoftwareGl && params.quality === 'high') {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 110;
      const d = 28;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    // Road & Environment World
    this.world = new RoadWorld(
      this.scene,
      params.level.lanes,
      params.level.environment,
      params.level.timeOfDay,
      params.level.id,
      params.level.targetDistance,
      maxAnisotropy,
    );

    // Player Car
    this.playerRig = buildProceduralCar(params.car, {
      isPlayer: true,
      isNight: params.level.timeOfDay === 'night',
      isSoftwareGl: this.isSoftwareGl,
    });
    // Start cleanly in center lane
    const centerLane = Math.floor(params.level.lanes / 2);
    this.playerX = this.world.laneCenters[centerLane] ?? 0;
    this.playerRig.group.position.set(this.playerX, 0, 0);
    this.scene.add(this.playerRig.group);

    // Pickups & Sparks shared geometry/materials
    this.coinGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.14, 16);
    this.coinGeo.rotateX(Math.PI / 2);
    this.coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.2,
    });
    this.nitroGeo = new THREE.OctahedronGeometry(0.55, 0);
    this.nitroMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.8,
      metalness: 0.6,
      roughness: 0.2,
    });
    this.sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    this.sparkMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

    // Traffic pool (diverse cars excluding exact player id for variety)
    this.trafficPoolSpecs = ALL_CARS.filter((c) => c.id !== params.car.id);

    // Pre-populate initial traffic far ahead (at least 65m clear runway!)
    this.seedInitialTraffic();

    // Snap camera immediately behind car on frame 0
    this.camera.position.set(this.playerX, 3.2, 7.6);
    this.camera.lookAt(this.playerX, 1.1, -18);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    soundEngine.startEngine();
    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      soundEngine.stopHorn();
      soundEngine.updateEngine(0, 0, false, false);
    } else {
      this.lastTimestamp = performance.now();
    }
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
  }

  public updateSettings(opts: {
    cameraMode: CameraMode;
    steeringSensitivity: number;
    steeringAssist: boolean;
  }) {
    this.cameraMode = opts.cameraMode;
    this.steeringSensitivity = opts.steeringSensitivity;
    this.steeringAssist = opts.steeringAssist;
  }

  private seedInitialTraffic() {
    // Seed cars between z = -75 and z = -220 with guaranteed open lane
    for (let z = -75; z >= -220; z -= 38) {
      this.spawnTrafficRow(z);
    }
    this.nextSpawnDistance = 24;
  }

  private isLaneClearAt(lane: number, zTarget: number, minGap: number): boolean {
    for (const t of this.traffic) {
      if (t.lane === lane && Math.abs(t.z - zTarget) < minGap) {
        return false;
      }
    }
    return true;
  }

  private spawnTrafficRow(zSpawn: number) {
    const numLanes = this.world.lanes;
    // Always guarantee AT LEAST ONE open lane at any Z slice so player is never walled in!
    const maxCarsInRow = Math.min(numLanes - 1, Math.random() < this.level.trafficDensity ? 2 : 1);
    const openLane = this.spawnPatternCounter % numLanes;
    this.spawnPatternCounter += 1 + Math.floor(Math.random() * 2);

    const candidateLanes: number[] = [];
    for (let l = 0; l < numLanes; l++) {
      if (l !== openLane) candidateLanes.push(l);
    }
    // Shuffle candidates
    for (let i = candidateLanes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidateLanes[i], candidateLanes[j]] = [candidateLanes[j], candidateLanes[i]];
    }

    let spawned = 0;
    for (const lane of candidateLanes) {
      if (spawned >= maxCarsInRow) break;
      // Strict longitudinal clearance >= 28m inside same lane so cars NEVER overlap or spawn inside each other
      const jitterZ = zSpawn - Math.random() * 8;
      if (!this.isLaneClearAt(lane, jitterZ, 28)) continue;

      const spec =
        this.trafficPoolSpecs[Math.floor(Math.random() * this.trafficPoolSpecs.length)];
      const rig = buildProceduralCar(spec, {
        isPlayer: false,
        isNight: this.level.timeOfDay === 'night',
        isSoftwareGl: this.isSoftwareGl,
      });

      const laneX = this.world.laneCenters[lane];
      rig.group.position.set(laneX, 0, jitterZ);
      this.scene.add(rig.group);

      const speedKmh =
        this.level.trafficSpeedMin +
        Math.random() * (this.level.trafficSpeedMax - this.level.trafficSpeedMin);
      const speedMps = speedKmh / 3.6;

      this.traffic.push({
        rig,
        lane,
        x: laneX,
        z: jitterZ,
        baseSpeedMps: speedMps,
        currentSpeedMps: speedMps,
        overtaken: false,
        nearMissed: false,
      });
      spawned++;
    }
  }

  private spawnPickup(zSpawn: number) {
    const lane = Math.floor(Math.random() * this.world.lanes);
    const x = this.world.laneCenters[lane];
    // Never spawn a pickup directly inside a traffic vehicle
    if (!this.isLaneClearAt(lane, zSpawn, 9)) return;

    const isNitro = Math.random() < 0.16;
    const mesh = new THREE.Mesh(
      isNitro ? this.nitroGeo : this.coinGeo,
      isNitro ? this.nitroMat : this.coinMat,
    );
    mesh.position.set(x, 0.85, zSpawn);
    this.scene.add(mesh);
    this.pickups.push({
      mesh,
      type: isNitro ? 'nitro' : 'coin',
      x,
      z: zSpawn,
      collected: false,
    });
  }

  private spawnCrashSparks(x: number, y: number, z: number, count: number) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.sparkGeo, this.sparkMat);
      mesh.position.set(x, y + 0.5, z);
      this.scene.add(mesh);
      this.sparks.push({
        mesh,
        vx: (Math.random() - 0.5) * 14,
        vy: 3 + Math.random() * 9,
        vz: (Math.random() - 0.5) * 14,
        life: 0.65 + Math.random() * 0.45,
      });
    }
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) this.tick();
      });
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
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

  private tick() {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(rawDt, 0.05); // Cap delta to prevent physics tunneling on tab switch

    if (!this.paused) {
      this.stepSimulation(dt, now);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private stepSimulation(dt: number, nowMs: number) {
    // Handle pre-race 3-2-1 countdown (optional quick 2.1s launch)
    if (this.countdownSeconds > 0) {
      this.countdownSeconds = Math.max(0, this.countdownSeconds - dt);
      const ceilCount = Math.ceil(this.countdownSeconds);
      if (ceilCount !== this.lastCountdownInt) {
        this.lastCountdownInt = ceilCount;
        this.onCountdown?.(ceilCount);
        soundEngine.playCountdownBeep(ceilCount === 0);
      }
    }

    // Handle Crash Tumble Animation
    if (this.crashed) {
      this.crashTimer += dt;
      this.speedMps = THREE.MathUtils.damp(this.speedMps, 0, 2.5, dt);
      this.playerZ -= this.speedMps * dt;
      this.playerRig.group.position.z = this.playerZ;
      this.playerRig.group.rotation.y += this.crashSpinVel * dt;
      this.crashBounceVy -= 22 * dt;
      this.playerY = Math.max(0, this.playerY + this.crashBounceVy * dt);
      if (this.playerY === 0 && this.crashBounceVy < -2) {
        this.crashBounceVy = -this.crashBounceVy * 0.35;
      }
      this.playerRig.group.position.y = this.playerY;
      this.updateSparks(dt);
      this.updateCamera(dt, 0);

      if (this.crashTimer >= 1.35 && !this.resultDispatched) {
        this.finishRace(false, 'crashed');
      }
      return;
    }

    if (this.finished) {
      this.speedMps = THREE.MathUtils.damp(this.speedMps, 0, 2.0, dt);
      this.playerZ -= this.speedMps * dt;
      this.playerRig.group.position.z = this.playerZ;
      this.updateCamera(dt, 0);
      return;
    }

    this.elapsedTime += dt;

    // Horn SFX
    if (this.input.horn && !this.wasHornActive) {
      soundEngine.startHorn();
    } else if (!this.input.horn && this.wasHornActive) {
      soundEngine.stopHorn();
    }
    this.wasHornActive = this.input.horn;

    // Nitro logic
    const nitroActive =
      this.input.nitro && this.nitroAmount > 2 && this.speedMps > 8 && !this.input.brake;
    if (nitroActive && !this.wasNitroActive) {
      soundEngine.playNitroBurst();
    }
    this.wasNitroActive = nitroActive;

    if (nitroActive) {
      const drainRate = 28 - (this.stats.nitroPower - 50) * 0.14;
      this.nitroAmount = Math.max(0, this.nitroAmount - drainRate * dt);
    } else {
      // Gentle regeneration while driving fast
      const regen = this.speedMps > 20 ? 5.5 : 2.5;
      this.nitroAmount = Math.min(100, this.nitroAmount + regen * dt);
    }

    // Toggle nitro exhaust flames
    for (const flame of this.playerRig.nitroFlames) {
      flame.visible = nitroActive;
      if (nitroActive) {
        flame.scale.setScalar(0.85 + Math.random() * 0.45);
      }
    }

    // Speed & Acceleration
    const topSpeedMps =
      (this.stats.topSpeed / 3.6) * (nitroActive ? 1.24 + (this.stats.nitroPower - 50) * 0.002 : 1.0);
    const accelForce = 12 + (this.stats.acceleration / 100) * 20 + (nitroActive ? 22 : 0);
    const brakeForce = 24 + (this.stats.braking / 100) * 34;

    if (this.input.brake) {
      this.speedMps = Math.max(0, this.speedMps - brakeForce * dt);
    } else if (this.input.accelerate || nitroActive) {
      this.speedMps = Math.min(topSpeedMps, this.speedMps + accelForce * dt);
    } else {
      // Natural aerodynamic & rolling drag
      this.speedMps = Math.max(0, this.speedMps - (4.5 + this.speedMps * 0.09) * dt);
    }

    // Clamp if nitro ended and speed is above normal top speed
    if (!nitroActive && this.speedMps > this.stats.topSpeed / 3.6) {
      this.speedMps = THREE.MathUtils.damp(this.speedMps, this.stats.topSpeed / 3.6, 3.0, dt);
    }

    const speedKmh = this.speedMps * 3.6;
    if (speedKmh > this.maxSpeedReachedKmh) {
      this.maxSpeedReachedKmh = speedKmh;
    }

    // Brake light glow
    const isBraking = this.input.brake && this.speedMps > 1;
    for (const mat of this.playerRig.brakeLights) {
      mat.emissiveIntensity = isBraking ? 4.2 : this.level.timeOfDay === 'night' ? 1.8 : 0.85;
    }

    // Steering with smooth lateral physics
    const steerInput = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const steerAgility =
      (7.5 + (this.stats.handling / 100) * 6.5) * this.steeringSensitivity;
    const speedFactor = THREE.MathUtils.clamp(this.speedMps / 14, 0.25, 1.15);

    let targetVx = steerInput * steerAgility * speedFactor;

    // Gentle lane centering assist when no steering input is held
    if (steerInput === 0 && this.steeringAssist) {
      let nearestLaneX = this.world.laneCenters[0];
      let minDist = Infinity;
      for (const lx of this.world.laneCenters) {
        const d = Math.abs(this.playerX - lx);
        if (d < minDist) {
          minDist = d;
          nearestLaneX = lx;
        }
      }
      if (minDist < 0.9) {
        targetVx = (nearestLaneX - this.playerX) * 2.4;
      }
    }

    this.playerVx = THREE.MathUtils.damp(this.playerVx, targetVx, 11, dt);
    this.playerX += this.playerVx * dt;

    // Strict road edge boundary (scrape guardrail gently instead of false crashes)
    const maxPlayableX = this.world.roadHalfWidth - this.playerRig.halfWidth - 0.15;
    if (this.playerX < -maxPlayableX) {
      this.playerX = -maxPlayableX;
      this.playerVx = Math.max(0, this.playerVx);
      if (this.speedMps > 18) {
        this.speedMps *= 0.992;
        if (Math.random() < 0.35) this.spawnCrashSparks(this.playerX - 0.7, 0.2, this.playerZ, 2);
      }
    } else if (this.playerX > maxPlayableX) {
      this.playerX = maxPlayableX;
      this.playerVx = Math.min(0, this.playerVx);
      if (this.speedMps > 18) {
        this.speedMps *= 0.992;
        if (Math.random() < 0.35) this.spawnCrashSparks(this.playerX + 0.7, 0.2, this.playerZ, 2);
      }
    }

    // Advance forward along -Z
    const dz = this.speedMps * dt;
    this.playerZ -= dz;
    this.distanceTraveled += dz;

    // Score increments smoothly with speed
    this.score += Math.round(dz * (nitroActive ? 2.5 : 1.25));

    // Apply player transform + subtle body roll & pitch
    this.playerRig.group.position.set(this.playerX, 0, this.playerZ);
    const targetYaw = -this.playerVx * 0.022;
    const targetRoll = -this.playerVx * 0.012;
    const targetPitch = isBraking ? -0.025 : this.input.accelerate ? 0.014 : 0;
    this.playerRig.group.rotation.y = THREE.MathUtils.damp(
      this.playerRig.group.rotation.y,
      targetYaw,
      10,
      dt,
    );
    this.playerRig.group.rotation.z = THREE.MathUtils.damp(
      this.playerRig.group.rotation.z,
      targetRoll,
      10,
      dt,
    );
    this.playerRig.group.rotation.x = THREE.MathUtils.damp(
      this.playerRig.group.rotation.x,
      targetPitch,
      8,
      dt,
    );

    // Spin player wheels & turn front wheels
    const wheelSpin = (this.speedMps * dt) / 0.36;
    for (const w of this.playerRig.wheels) {
      w.rotation.x -= wheelSpin;
    }
    for (const fw of this.playerRig.frontWheelPivots) {
      fw.rotation.y = THREE.MathUtils.damp(fw.rotation.y, -steerInput * 0.28, 12, dt);
    }

    // Police lightbar animation on player car if police car
    if (this.playerRig.policeLights) {
      const flash = Math.sin(nowMs * 0.018) > 0;
      this.playerRig.policeLights.red.emissiveIntensity = flash ? 3.5 : 0.2;
      this.playerRig.policeLights.blue.emissiveIntensity = flash ? 0.2 : 3.5;
    }

    // Scroll Road World chunks
    this.world.update(this.playerZ);

    // Spawn ahead traffic & pickups safely
    this.nextSpawnDistance -= dz;
    if (this.nextSpawnDistance <= 0) {
      this.spawnTrafficRow(this.playerZ - 185);
      const spacing = THREE.MathUtils.lerp(42, 24, this.level.trafficDensity);
      this.nextSpawnDistance = spacing + Math.random() * 14;
    }

    this.nextPickupDistance -= dz;
    if (this.nextPickupDistance <= 0) {
      this.spawnPickup(this.playerZ - 165);
      this.nextPickupDistance = 26 + Math.random() * 20;
    }

    // Update Traffic AI (strict safe following distance so traffic NEVER overlaps!)
    this.updateTraffic(dt, nowMs);

    // Update & Collect Pickups
    this.updatePickups(dt, nowMs);

    // Update Sparks
    this.updateSparks(dt);

    // Update Sun shadow camera to follow player
    this.sunLight.position.set(this.playerX + 22, 36, this.playerZ + 18);
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ - 15);
    this.sunLight.target.updateMatrixWorld();

    // Update 3rd-person Chase Camera
    this.updateCamera(dt, steerInput);

    // Update Sound Engine
    const speedRatio = THREE.MathUtils.clamp(speedKmh / this.stats.topSpeed, 0, 1.25);
    const gear = Math.min(6, Math.max(1, Math.floor(speedRatio * 5.2) + 1));
    const rpmRatio = THREE.MathUtils.clamp(((speedRatio * 5.2) % 1) * 0.75 + 0.25, 0.15, 1);
    soundEngine.updateEngine(rpmRatio, speedRatio, nitroActive, isBraking && speedKmh > 40);

    // Check Victory / Timeout Conditions
    const timeRemaining = Math.max(0, this.level.timeLimit - this.elapsedTime);
    if (this.distanceTraveled >= this.level.targetDistance) {
      if (this.level.challengeType === 'overtake' && this.overtakes < this.level.overtakeTarget) {
        // Still allow finishing if player reached finish line, or award 1 star if short
        this.finishRace(true, 'completed');
      } else {
        this.finishRace(true, 'completed');
      }
      return;
    }

    if (timeRemaining <= 0) {
      this.finishRace(false, 'timeout');
      return;
    }

    // Throttle React HUD updates (~20 Hz) so React never bottlenecks 60fps WebGL loop
    if (nowMs - this.lastTelemetryEmit >= 45) {
      this.lastTelemetryEmit = nowMs;
      this.onTelemetry({
        speedKmh: Math.round(speedKmh),
        maxSpeedKmh: Math.round(this.maxSpeedReachedKmh),
        gear,
        rpmRatio,
        nitro: Math.round(this.nitroAmount),
        nitroActive,
        distance: Math.round(this.distanceTraveled),
        targetDistance: this.level.targetDistance,
        timeRemaining,
        elapsedTime: this.elapsedTime,
        score: this.score,
        coinsCollected: this.coinsCollected,
        overtakes: this.overtakes,
        overtakeTarget: this.level.overtakeTarget,
        nearMisses: this.nearMisses,
        isBraking,
        isCrashed: this.crashed,
      });
    }
  }

  private updateTraffic(dt: number, nowMs: number) {
    // Group by lane to enforce safe following distance
    const byLane: TrafficActor[][] = Array.from({ length: this.world.lanes }, () => []);
    for (const actor of this.traffic) {
      byLane[actor.lane].push(actor);
    }

    for (const laneList of byLane) {
      // Sort front-to-back (most negative Z is furthest ahead)
      laneList.sort((a, b) => a.z - b.z);
      for (let i = 0; i < laneList.length; i++) {
        const car = laneList[i];
        let targetSpeed = car.baseSpeedMps;
        let braking = false;

        if (i > 0) {
          const ahead = laneList[i - 1];
          const gap = car.z - ahead.z; // positive when car is behind ahead
          const safeGap = 16;
          if (gap < safeGap) {
            targetSpeed = Math.min(car.baseSpeedMps, ahead.currentSpeedMps * 0.88);
            braking = true;
            // Hard anti-overlap safeguard
            if (gap < 7.2) {
              car.z = ahead.z + 7.2;
              targetSpeed = ahead.currentSpeedMps;
            }
          }
        }

        car.currentSpeedMps = THREE.MathUtils.damp(car.currentSpeedMps, targetSpeed, 5, dt);
        car.z -= car.currentSpeedMps * dt;
        car.rig.group.position.set(car.x, 0, car.z);

        const spin = (car.currentSpeedMps * dt) / 0.36;
        for (const w of car.rig.wheels) {
          w.rotation.x -= spin;
        }
        for (const bl of car.rig.brakeLights) {
          bl.emissiveIntensity = braking ? 3.5 : this.level.timeOfDay === 'night' ? 1.5 : 0.7;
        }
        if (car.rig.policeLights) {
          const flash = Math.sin(nowMs * 0.016) > 0;
          car.rig.policeLights.red.emissiveIntensity = flash ? 3.2 : 0.2;
          car.rig.policeLights.blue.emissiveIntensity = flash ? 0.2 : 3.2;
        }
      }
    }

    // Accurate AABB Collision Detection & Overtake / Near-Miss Detection
    // Slightly forgiving (~86%) hull hitbox so mirrors never cause unfair random crashes
    const pHalfW = this.playerRig.halfWidth * 0.85;
    const pHalfL = this.playerRig.halfLength * 0.86;

    for (let i = this.traffic.length - 1; i >= 0; i--) {
      const t = this.traffic[i];

      // Overtake tracking when player passes traffic car
      if (!t.overtaken && t.z > this.playerZ + t.rig.halfLength + 1.5) {
        t.overtaken = true;
        this.overtakes++;
        this.score += 120;
      }

      const dx = Math.abs(this.playerX - t.x);
      const dz = Math.abs(this.playerZ - t.z);
      const hitW = pHalfW + t.rig.halfWidth * 0.85;
      const hitL = pHalfL + t.rig.halfLength * 0.86;

      if (dx < hitW && dz < hitL) {
        // Trigger smooth crash!
        this.triggerCrash(t);
        break;
      }

      // Near-miss bonus when passing very close at high speed
      if (!t.nearMissed && this.speedMps > 24 && dz < hitL + 1.2 && dx < hitW + 0.85) {
        t.nearMissed = true;
        this.nearMisses++;
        this.score += 180;
        this.nitroAmount = Math.min(100, this.nitroAmount + 8);
      }

      // Recycle vehicles far behind player
      if (t.z > this.playerZ + 45) {
        this.scene.remove(t.rig.group);
        t.rig.dispose();
        this.traffic.splice(i, 1);
      }
    }
  }

  private triggerCrash(hitCar: TrafficActor) {
    this.crashed = true;
    this.crashTimer = 0;
    this.crashSpinVel = (this.playerX >= hitCar.x ? 1 : -1) * 5.2;
    this.crashBounceVy = 5.4;
    soundEngine.stopHorn();
    soundEngine.updateEngine(0, 0, false, false);
    soundEngine.playCrash();
    this.spawnCrashSparks(
      (this.playerX + hitCar.x) * 0.5,
      0.5,
      (this.playerZ + hitCar.z) * 0.5,
      24,
    );
  }

  private updatePickups(dt: number, nowMs: number) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.mesh.rotation.y += dt * 2.8;
      p.mesh.position.y = 0.85 + Math.sin(nowMs * 0.004 + i) * 0.14;

      if (!p.collected) {
        const dx = Math.abs(this.playerX - p.x);
        const dz = Math.abs(this.playerZ - p.z);
        if (dx < 1.65 && dz < 2.6) {
          p.collected = true;
          if (p.type === 'coin') {
            this.coinsCollected += 50;
            this.score += 100;
            soundEngine.playCoin();
          } else {
            this.nitroAmount = Math.min(100, this.nitroAmount + 40);
            this.score += 150;
            soundEngine.playNitroBurst();
          }
          this.scene.remove(p.mesh);
          this.pickups.splice(i, 1);
          continue;
        }
      }

      if (p.z > this.playerZ + 30) {
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }

  private updateSparks(dt: number) {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      s.vy -= 18 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y = Math.max(0.05, s.mesh.position.y + s.vy * dt);
      s.mesh.position.z += s.vz * dt;
      s.mesh.scale.setScalar(Math.max(0.01, s.life));
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.sparks.splice(i, 1);
      }
    }
  }

  private updateCamera(dt: number, steerInput: number) {
    const speedRatio = THREE.MathUtils.clamp(this.speedMps / 75, 0, 1.2);
    const targetFov =
      (this.cameraMode === 'hood' ? 68 : 60) +
      speedRatio * 12 +
      (this.wasNitroActive ? 5 : 0);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
    this.camera.updateProjectionMatrix();

    if (this.cameraMode === 'hood') {
      _camTargetPos.set(this.playerX, 1.48, this.playerZ - 0.55);
      _camLookTarget.set(this.playerX + steerInput * 1.4, 1.1, this.playerZ - 28);
      this.camera.position.copy(_camTargetPos);
      this.camera.lookAt(_camLookTarget);
      return;
    }

    // Realistic 3rd-person chase camera: strictly stays behind & above car (never enters car!)
    const distBack = this.cameraMode === 'far' ? 10.2 : 7.6;
    const heightUp = this.cameraMode === 'far' ? 4.1 : 3.05;
    const desiredX = this.playerX * 0.86 + steerInput * 0.35;
    const desiredY = heightUp + this.playerY * 0.4;
    const desiredZ = this.playerZ + distBack + (this.wasNitroActive ? 0.7 : 0);

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredX, 10, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredY, 10, dt);
    // Clamp Z directly relative to playerZ so high acceleration never lets camera clip into rear bumper
    this.camera.position.z = Math.max(
      this.playerZ + distBack - 0.4,
      THREE.MathUtils.damp(this.camera.position.z, desiredZ, 18, dt),
    );

    _camLookTarget.set(this.playerX, 1.05 + this.playerY * 0.25, this.playerZ - 18);
    this.camera.lookAt(_camLookTarget);
    this.camera.rotation.z = THREE.MathUtils.damp(
      this.camera.rotation.z,
      -this.playerVx * 0.005,
      8,
      dt,
    );
  }

  private finishRace(victory: boolean, reason: RaceResult['reason']) {
    if (this.resultDispatched) return;
    this.finished = true;
    this.resultDispatched = true;

    soundEngine.stopHorn();
    soundEngine.updateEngine(0, 0, false, false);
    if (victory) {
      soundEngine.playVictory();
    }

    let stars = 0;
    if (victory) {
      stars = 1;
      const timeFraction = this.elapsedTime / this.level.timeLimit;
      if (timeFraction <= 0.82) stars = 2;
      if (timeFraction <= 0.68 && this.nearMisses + this.overtakes >= 3) stars = 3;
      if (
        this.level.challengeType === 'overtake' &&
        this.overtakes < this.level.overtakeTarget
      ) {
        stars = Math.min(stars, 1);
      }
    }

    const levelReward = victory
      ? Math.round(this.level.coinReward * (1 + (stars - 1) * 0.25))
      : Math.round(this.coinsCollected * 0.5);

    const totalCoins = victory ? this.coinsCollected + levelReward : levelReward;

    // Emit final telemetry snapshot
    this.onTelemetry({
      speedKmh: Math.round(this.speedMps * 3.6),
      maxSpeedKmh: Math.round(this.maxSpeedReachedKmh),
      gear: 1,
      rpmRatio: 0,
      nitro: Math.round(this.nitroAmount),
      nitroActive: false,
      distance: Math.min(this.level.targetDistance, Math.round(this.distanceTraveled)),
      targetDistance: this.level.targetDistance,
      timeRemaining: Math.max(0, this.level.timeLimit - this.elapsedTime),
      elapsedTime: this.elapsedTime,
      score: this.score,
      coinsCollected: this.coinsCollected,
      overtakes: this.overtakes,
      overtakeTarget: this.level.overtakeTarget,
      nearMisses: this.nearMisses,
      isBraking: false,
      isCrashed: this.crashed,
    });

    this.onFinish({
      victory,
      reason,
      levelId: this.level.id,
      score: this.score,
      coinsEarned: totalCoins,
      levelReward,
      stars,
      elapsedTime: this.elapsedTime,
      maxSpeedKmh: Math.round(this.maxSpeedReachedKmh),
      overtakes: this.overtakes,
      nearMisses: this.nearMisses,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    soundEngine.stopHorn();
    soundEngine.stopEngine();

    this.world.dispose(this.scene);
    this.playerRig.dispose();
    for (const t of this.traffic) {
      this.scene.remove(t.rig.group);
      t.rig.dispose();
    }
    this.traffic = [];
    for (const p of this.pickups) {
      this.scene.remove(p.mesh);
    }
    this.pickups = [];
    for (const s of this.sparks) {
      this.scene.remove(s.mesh);
    }
    this.sparks = [];

    this.coinGeo.dispose();
    this.coinMat.dispose();
    this.nitroGeo.dispose();
    this.nitroMat.dispose();
    this.sparkGeo.dispose();
    this.sparkMat.dispose();
    this.envRT.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
