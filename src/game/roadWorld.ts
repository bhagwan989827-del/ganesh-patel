import * as THREE from 'three';
import { EnvironmentType, TimeOfDay } from './types';
import {
  createFinishBannerTexture,
  createGroundTexture,
  createRoadTexture,
} from './textures';

export interface EnvironmentPalette {
  skyHex: string;
  fogHex: string;
  groundBase: string;
  groundAccent: string;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
}

export function getEnvironmentPalette(
  env: EnvironmentType,
  time: TimeOfDay,
): EnvironmentPalette {
  if (time === 'night') {
    switch (env) {
      case 'city':
        return {
          skyHex: '#070b18',
          fogHex: '#0b1224',
          groundBase: '#111622',
          groundAccent: '#1e293b',
          sunColor: 0x93c5fd,
          sunIntensity: 0.75,
          hemiSky: 0x3b82f6,
          hemiGround: 0x0f172a,
          hemiIntensity: 0.55,
        };
      case 'desert':
        return {
          skyHex: '#0c0a18',
          fogHex: '#171226',
          groundBase: '#2d2219',
          groundAccent: '#423123',
          sunColor: 0xc4b5fd,
          sunIntensity: 0.65,
          hemiSky: 0x4c1d95,
          hemiGround: 0x1c140e,
          hemiIntensity: 0.5,
        };
      case 'mountains':
        return {
          skyHex: '#060c14',
          fogHex: '#0c1622',
          groundBase: '#16202a',
          groundAccent: '#253341',
          sunColor: 0xbfdbfe,
          sunIntensity: 0.7,
          hemiSky: 0x1e3a8a,
          hemiGround: 0x0f172a,
          hemiIntensity: 0.5,
        };
      case 'village':
        return {
          skyHex: '#090e16',
          fogHex: '#111926',
          groundBase: '#15221a',
          groundAccent: '#1f3326',
          sunColor: 0xfde68a,
          sunIntensity: 0.65,
          hemiSky: 0x1e293b,
          hemiGround: 0x111a14,
          hemiIntensity: 0.5,
        };
      case 'highway':
      default:
        return {
          skyHex: '#070a12',
          fogHex: '#0d1320',
          groundBase: '#141c18',
          groundAccent: '#1e2923',
          sunColor: 0x93c5fd,
          sunIntensity: 0.7,
          hemiSky: 0x1d4ed8,
          hemiGround: 0x0f172a,
          hemiIntensity: 0.5,
        };
    }
  }

  // Day palettes
  switch (env) {
    case 'desert':
      return {
        skyHex: '#e6b87d',
        fogHex: '#e6b87d',
        groundBase: '#c28d53',
        groundAccent: '#a5713b',
        sunColor: 0xfff3d6,
        sunIntensity: 2.1,
        hemiSky: 0xfef3c7,
        hemiGround: 0x92400e,
        hemiIntensity: 0.75,
      };
    case 'mountains':
      return {
        skyHex: '#8ab4d6',
        fogHex: '#a4c4de',
        groundBase: '#4b644a',
        groundAccent: '#627264',
        sunColor: 0xfffbeb,
        sunIntensity: 1.9,
        hemiSky: 0x93c5fd,
        hemiGround: 0x374151,
        hemiIntensity: 0.7,
      };
    case 'village':
      return {
        skyHex: '#8ecae6',
        fogHex: '#aed9ee',
        groundBase: '#4d7c3f',
        groundAccent: '#3f6833',
        sunColor: 0xfff8e1,
        sunIntensity: 1.95,
        hemiSky: 0xbae6fd,
        hemiGround: 0x365314,
        hemiIntensity: 0.72,
      };
    case 'city':
      return {
        skyHex: '#7fa8cc',
        fogHex: '#9fbdd6',
        groundBase: '#333b48',
        groundAccent: '#475569',
        sunColor: 0xffffff,
        sunIntensity: 1.85,
        hemiSky: 0xcbd5e1,
        hemiGround: 0x1e293b,
        hemiIntensity: 0.7,
      };
    case 'highway':
    default:
      return {
        skyHex: '#7bb5e3',
        fogHex: '#a3cde9',
        groundBase: '#456f42',
        groundAccent: '#345832',
        sunColor: 0xfff7e6,
        sunIntensity: 2.0,
        hemiSky: 0x93c5fd,
        hemiGround: 0x365314,
        hemiIntensity: 0.7,
      };
  }
}

export interface SceneryChunk {
  group: THREE.Group;
  zStart: number;
}

export class RoadWorld {
  public readonly lanes: 3 | 4;
  public readonly laneWidth = 3.6;
  public readonly roadWidth: number;
  public readonly roadHalfWidth: number;
  public readonly laneCenters: number[];
  public readonly chunkLength = 80;
  public readonly chunkCount = 6;

  private root = new THREE.Group();
  private chunks: SceneryChunk[] = [];
  private roadTex: THREE.CanvasTexture;
  private groundTex: THREE.CanvasTexture;
  private finishTex: THREE.CanvasTexture | null = null;
  private finishGate: THREE.Group | null = null;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(
    scene: THREE.Scene,
    lanes: 3 | 4,
    env: EnvironmentType,
    timeOfDay: TimeOfDay,
    levelId: number,
    targetDistance: number,
    maxAnisotropy: number,
  ) {
    this.lanes = lanes;
    this.roadWidth = lanes * this.laneWidth;
    this.roadHalfWidth = this.roadWidth / 2;

    this.laneCenters = [];
    for (let i = 0; i < lanes; i++) {
      this.laneCenters.push(-this.roadHalfWidth + this.laneWidth * (i + 0.5));
    }

    const palette = getEnvironmentPalette(env, timeOfDay);
    this.roadTex = createRoadTexture(lanes, maxAnisotropy);
    this.groundTex = createGroundTexture(palette.groundBase, palette.groundAccent, maxAnisotropy);
    this.disposables.push(this.roadTex, this.groundTex);

    const roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTex,
      roughness: 0.85,
      metalness: 0.08,
    });
    const groundMat = new THREE.MeshStandardMaterial({
      map: this.groundTex,
      roughness: 0.96,
      metalness: 0.0,
    });
    const curbMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.75,
      metalness: 0.15,
    });
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.38,
      metalness: 0.72,
    });
    const postMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.6,
      metalness: 0.5,
    });
    this.disposables.push(roadMat, groundMat, curbMat, railMat, postMat);

    // Shared geometries for road chunks
    const roadGeo = new THREE.PlaneGeometry(this.roadWidth, this.chunkLength);
    roadGeo.rotateX(-Math.PI / 2);
    const groundGeo = new THREE.PlaneGeometry(180, this.chunkLength);
    groundGeo.rotateX(-Math.PI / 2);
    const curbGeo = new THREE.BoxGeometry(0.6, 0.14, this.chunkLength);
    // Guardrail strictly placed OUTSIDE driving lanes at ±(roadHalfWidth + 0.65)
    const railGeo = new THREE.BoxGeometry(0.14, 0.28, this.chunkLength);
    const postGeo = new THREE.BoxGeometry(0.16, 0.78, 0.16);
    this.disposables.push(roadGeo, groundGeo, curbGeo, railGeo, postGeo);

    // Environment-specific prop materials & geometries
    const propMats = this.createEnvPropBuilders(env, timeOfDay);

    for (let i = 0; i < this.chunkCount; i++) {
      const chunkGroup = new THREE.Group();
      const zCenter = 40 - i * this.chunkLength;

      const roadMesh = new THREE.Mesh(roadGeo, roadMat);
      roadMesh.position.y = 0.01;
      roadMesh.receiveShadow = true;

      const groundMesh = new THREE.Mesh(groundGeo, groundMat);
      groundMesh.position.y = -0.02;
      groundMesh.receiveShadow = true;

      // Curbs & outer guardrails — guaranteed outside lane boundaries
      const barrierOffset = this.roadHalfWidth + 0.55;
      const curbL = new THREE.Mesh(curbGeo, curbMat);
      curbL.position.set(-barrierOffset, 0.06, 0);
      const curbR = new THREE.Mesh(curbGeo, curbMat);
      curbR.position.set(barrierOffset, 0.06, 0);

      const railL = new THREE.Mesh(railGeo, railMat);
      railL.position.set(-(this.roadHalfWidth + 0.72), 0.58, 0);
      const railR = new THREE.Mesh(railGeo, railMat);
      railR.position.set(this.roadHalfWidth + 0.72, 0.58, 0);

      chunkGroup.add(groundMesh, roadMesh, curbL, curbR, railL, railR);

      // Guardrail posts every 10m
      for (let pz = -this.chunkLength / 2 + 5; pz < this.chunkLength / 2; pz += 10) {
        const postL = new THREE.Mesh(postGeo, postMat);
        postL.position.set(-(this.roadHalfWidth + 0.75), 0.39, pz);
        const postR = new THREE.Mesh(postGeo, postMat);
        postR.position.set(this.roadHalfWidth + 0.75, 0.39, pz);
        chunkGroup.add(postL, postR);
      }

      // Roadside scenery objects strictly placed at |x| >= roadHalfWidth + 3.6
      this.populateChunkScenery(chunkGroup, env, timeOfDay, propMats, i);

      chunkGroup.position.z = zCenter;
      this.root.add(chunkGroup);
      this.chunks.push({ group: chunkGroup, zStart: zCenter });
    }

    // Finish Gate placed at -targetDistance
    this.buildFinishGate(levelId, targetDistance);

    scene.add(this.root);
  }

  private createEnvPropBuilders(env: EnvironmentType, timeOfDay: TimeOfDay) {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({
      color: env === 'mountains' ? 0x1e4d2b : 0x2f7a3e,
      roughness: 0.85,
    });
    const rockMat = new THREE.MeshStandardMaterial({
      color: env === 'desert' ? 0xb45309 : 0x52525b,
      roughness: 0.92,
    });
    const buildingMatA = new THREE.MeshStandardMaterial({
      color: env === 'village' ? 0xe7d8c9 : 0x334155,
      roughness: 0.75,
    });
    const buildingMatB = new THREE.MeshStandardMaterial({
      color: env === 'village' ? 0xb45309 : 0x1e293b,
      roughness: 0.7,
    });
    const windowGlowMat = new THREE.MeshStandardMaterial({
      color: timeOfDay === 'night' ? 0xfef08a : 0x93c5fd,
      emissive: timeOfDay === 'night' ? 0xf59e0b : 0x1e3a8a,
      emissiveIntensity: timeOfDay === 'night' ? 1.5 : 0.2,
      roughness: 0.3,
    });
    const lampPoleMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.7,
      roughness: 0.35,
    });
    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfde68a,
      emissiveIntensity: timeOfDay === 'night' ? 3.0 : 0.3,
    });

    this.disposables.push(
      trunkMat,
      leafMat,
      rockMat,
      buildingMatA,
      buildingMatB,
      windowGlowMat,
      lampPoleMat,
      lampBulbMat,
    );

    return {
      trunkMat,
      leafMat,
      rockMat,
      buildingMatA,
      buildingMatB,
      windowGlowMat,
      lampPoleMat,
      lampBulbMat,
    };
  }

  private populateChunkScenery(
    chunkGroup: THREE.Group,
    env: EnvironmentType,
    timeOfDay: TimeOfDay,
    mats: ReturnType<RoadWorld['createEnvPropBuilders']>,
    seedIndex: number,
  ) {
    const minSideX = this.roadHalfWidth + 3.8; // Strict clearance outside road & barrier

    // Streetlamps on highway, city, and night modes
    if (env === 'highway' || env === 'city' || timeOfDay === 'night') {
      const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, 6.2, 6);
      const armGeo = new THREE.BoxGeometry(1.6, 0.1, 0.1);
      const bulbGeo = new THREE.BoxGeometry(0.55, 0.12, 0.25);
      this.disposables.push(poleGeo, armGeo, bulbGeo);

      for (let z = -30; z <= 30; z += 30) {
        for (const side of [-1, 1]) {
          const x = side * (this.roadHalfWidth + 1.45);
          const pole = new THREE.Mesh(poleGeo, mats.lampPoleMat);
          pole.position.set(x, 3.1, z);
          const arm = new THREE.Mesh(armGeo, mats.lampPoleMat);
          arm.position.set(x - side * 0.7, 6.15, z);
          const bulb = new THREE.Mesh(bulbGeo, mats.lampBulbMat);
          bulb.position.set(x - side * 1.25, 6.06, z);
          chunkGroup.add(pole, arm, bulb);
        }
      }
    }

    // Environment-specific landmarks strictly outside driving lanes
    for (let slot = 0; slot < 4; slot++) {
      const zPos = -30 + slot * 20;
      const hash = ((seedIndex + 1) * 31 + slot * 17) % 100;

      for (const side of [-1, 1]) {
        const distOut = minSideX + 2.5 + ((hash + (side > 0 ? 11 : 3)) % 14);
        const xPos = side * distOut;

        if (env === 'city') {
          const h = 14 + ((hash * (side > 0 ? 3 : 7)) % 26);
          const w = 6 + (hash % 5);
          const d = 8 + (hash % 6);
          const bGeo = new THREE.BoxGeometry(w, h, d);
          this.disposables.push(bGeo);
          const bMesh = new THREE.Mesh(bGeo, slot % 2 === 0 ? mats.buildingMatA : mats.buildingMatB);
          bMesh.position.set(xPos + side * 3.5, h / 2, zPos);
          chunkGroup.add(bMesh);

          const stripGeo = new THREE.BoxGeometry(0.15, h * 0.75, d * 0.7);
          this.disposables.push(stripGeo);
          const strip = new THREE.Mesh(stripGeo, mats.windowGlowMat);
          strip.position.set(xPos + side * 3.5 - side * (w / 2 + 0.02), h * 0.52, zPos);
          chunkGroup.add(strip);
        } else if (env === 'mountains') {
          // Layered pine trees near road + tall rocky peaks further out
          const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 2.2, 6);
          const coneGeo = new THREE.ConeGeometry(1.7, 4.5, 7);
          const peakGeo = new THREE.ConeGeometry(12 + (hash % 6), 24 + (hash % 14), 5);
          this.disposables.push(trunkGeo, coneGeo, peakGeo);

          const trunk = new THREE.Mesh(trunkGeo, mats.trunkMat);
          trunk.position.set(side * (minSideX + 1.2), 1.1, zPos);
          const foliage = new THREE.Mesh(coneGeo, mats.leafMat);
          foliage.position.set(side * (minSideX + 1.2), 4.0, zPos);
          chunkGroup.add(trunk, foliage);

          if (slot % 2 === 0) {
            const peak = new THREE.Mesh(peakGeo, mats.rockMat);
            peak.position.set(side * (minSideX + 20), 11, zPos);
            chunkGroup.add(peak);
          }
        } else if (env === 'desert') {
          // Sandstone mesas & desert cacti
          const cactusStemGeo = new THREE.CylinderGeometry(0.24, 0.28, 3.4, 7);
          const cactusArmGeo = new THREE.CylinderGeometry(0.16, 0.18, 1.2, 6);
          const mesaGeo = new THREE.CylinderGeometry(7, 11, 12 + (hash % 8), 6);
          this.disposables.push(cactusStemGeo, cactusArmGeo, mesaGeo);

          const cStem = new THREE.Mesh(cactusStemGeo, mats.leafMat);
          cStem.position.set(side * (minSideX + 1.8), 1.7, zPos);
          const cArm = new THREE.Mesh(cactusArmGeo, mats.leafMat);
          cArm.position.set(side * (minSideX + 1.8) + 0.45, 2.2, zPos);
          cArm.rotation.z = -Math.PI / 4;
          chunkGroup.add(cStem, cArm);

          if (slot % 2 === 1) {
            const mesa = new THREE.Mesh(mesaGeo, mats.rockMat);
            mesa.position.set(side * (minSideX + 22), 6, zPos);
            chunkGroup.add(mesa);
          }
        } else if (env === 'village') {
          // Cottages & roadside trees
          if (slot % 2 === 0) {
            const wallGeo = new THREE.BoxGeometry(5.5, 3.6, 6.2);
            const roofGeo = new THREE.ConeGeometry(4.6, 2.4, 4);
            roofGeo.rotateY(Math.PI / 4);
            this.disposables.push(wallGeo, roofGeo);
            const wall = new THREE.Mesh(wallGeo, mats.buildingMatA);
            wall.position.set(xPos + side * 2, 1.8, zPos);
            const roof = new THREE.Mesh(roofGeo, mats.buildingMatB);
            roof.position.set(xPos + side * 2, 4.8, zPos);
            const winGeo = new THREE.BoxGeometry(0.1, 1.1, 1.4);
            this.disposables.push(winGeo);
            const win = new THREE.Mesh(winGeo, mats.windowGlowMat);
            win.position.set(xPos + side * 2 - side * 2.76, 1.9, zPos);
            chunkGroup.add(wall, roof, win);
          } else {
            const trunkGeo = new THREE.CylinderGeometry(0.28, 0.36, 2.4, 6);
            const crownGeo = new THREE.DodecahedronGeometry(2.0, 0);
            this.disposables.push(trunkGeo, crownGeo);
            const trunk = new THREE.Mesh(trunkGeo, mats.trunkMat);
            trunk.position.set(side * (minSideX + 1.4), 1.2, zPos);
            const crown = new THREE.Mesh(crownGeo, mats.leafMat);
            crown.position.set(side * (minSideX + 1.4), 3.6, zPos);
            chunkGroup.add(trunk, crown);
          }
        } else {
          // Highway billboards / trees / gantries
          const trunkGeo = new THREE.CylinderGeometry(0.24, 0.32, 2.3, 6);
          const crownGeo = new THREE.ConeGeometry(1.8, 3.8, 7);
          this.disposables.push(trunkGeo, crownGeo);
          const trunk = new THREE.Mesh(trunkGeo, mats.trunkMat);
          trunk.position.set(side * (minSideX + 2.5), 1.15, zPos);
          const crown = new THREE.Mesh(crownGeo, mats.leafMat);
          crown.position.set(side * (minSideX + 2.5), 3.7, zPos);
          chunkGroup.add(trunk, crown);
        }
      }
    }
  }

  private buildFinishGate(levelId: number, targetDistance: number) {
    this.finishTex = createFinishBannerTexture(levelId);
    this.disposables.push(this.finishTex);

    const gate = new THREE.Group();
    const pillarGeo = new THREE.BoxGeometry(0.65, 6.5, 0.65);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.35,
      metalness: 0.6,
    });
    const bannerGeo = new THREE.BoxGeometry(this.roadWidth + 1.8, 2.0, 0.4);
    const bannerMat = new THREE.MeshBasicMaterial({ map: this.finishTex });
    this.disposables.push(pillarGeo, pillarMat, bannerGeo, bannerMat);

    // Pillars strictly outside the road driving lanes!
    const pillarL = new THREE.Mesh(pillarGeo, pillarMat);
    pillarL.position.set(-(this.roadHalfWidth + 0.65), 3.25, 0);
    const pillarR = new THREE.Mesh(pillarGeo, pillarMat);
    pillarR.position.set(this.roadHalfWidth + 0.65, 3.25, 0);
    const banner = new THREE.Mesh(bannerGeo, bannerMat);
    banner.position.set(0, 5.7, 0);

    gate.add(pillarL, pillarR, banner);
    gate.position.z = -targetDistance;
    this.root.add(gate);
    this.finishGate = gate;
  }

  public update(playerZ: number) {
    // Recycle any chunk that passes behind the camera (+60m behind player)
    const recycleThreshold = playerZ + 55;
    for (const chunk of this.chunks) {
      if (chunk.group.position.z > recycleThreshold) {
        chunk.group.position.z -= this.chunkCount * this.chunkLength;
      }
    }
    if (this.finishGate) {
      this.finishGate.visible = Math.abs(this.finishGate.position.z - playerZ) < 260;
    }
  }

  public dispose(scene: THREE.Scene) {
    scene.remove(this.root);
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables = [];
  }
}
