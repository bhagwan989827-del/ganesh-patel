import * as THREE from 'three';
import { CarCategory, CarSpec } from './types';
import { createCarRoofDecalTexture, createRadialShadowTexture } from './textures';

export interface CarModelRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  frontWheelPivots: THREE.Object3D[];
  brakeLights: THREE.MeshStandardMaterial[];
  headlightBeams: THREE.SpotLight[];
  nitroFlames: THREE.Mesh[];
  policeLights?: { red: THREE.MeshStandardMaterial; blue: THREE.MeshStandardMaterial };
  halfWidth: number;
  halfLength: number;
  dispose: () => void;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
function getShadowTexture(): THREE.CanvasTexture {
  if (!sharedShadowTex) {
    sharedShadowTex = createRadialShadowTexture();
  }
  return sharedShadowTex;
}

interface BodyDimensions {
  width: number;
  length: number;
  chassisHeight: number;
  cabinHeight: number;
  clearance: number;
  wheelRadius: number;
  wheelWidth: number;
  hoodSlope: number;
  hasWing: boolean;
  wingHeight: number;
  hasRoofRails: boolean;
  hasLightbar: boolean;
}

function getDimensions(category: CarCategory): BodyDimensions {
  switch (category) {
    case 'supercar':
      return {
        width: 1.94,
        length: 4.35,
        chassisHeight: 0.48,
        cabinHeight: 0.42,
        clearance: 0.14,
        wheelRadius: 0.35,
        wheelWidth: 0.30,
        hoodSlope: 0.18,
        hasWing: true,
        wingHeight: 0.28,
        hasRoofRails: false,
        hasLightbar: false,
      };
    case 'racing':
      return {
        width: 1.98,
        length: 4.48,
        chassisHeight: 0.46,
        cabinHeight: 0.40,
        clearance: 0.12,
        wheelRadius: 0.36,
        wheelWidth: 0.33,
        hoodSlope: 0.16,
        hasWing: true,
        wingHeight: 0.40,
        hasRoofRails: false,
        hasLightbar: false,
      };
    case 'suv':
      return {
        width: 1.98,
        length: 4.42,
        chassisHeight: 0.72,
        cabinHeight: 0.62,
        clearance: 0.28,
        wheelRadius: 0.43,
        wheelWidth: 0.32,
        hoodSlope: 0.08,
        hasWing: false,
        wingHeight: 0,
        hasRoofRails: true,
        hasLightbar: false,
      };
    case 'police':
      return {
        width: 1.88,
        length: 4.45,
        chassisHeight: 0.56,
        cabinHeight: 0.50,
        clearance: 0.18,
        wheelRadius: 0.36,
        wheelWidth: 0.27,
        hoodSlope: 0.11,
        hasWing: true,
        wingHeight: 0.14,
        hasRoofRails: false,
        hasLightbar: true,
      };
    case 'luxury':
      return {
        width: 1.92,
        length: 4.68,
        chassisHeight: 0.58,
        cabinHeight: 0.48,
        clearance: 0.17,
        wheelRadius: 0.37,
        wheelWidth: 0.28,
        hoodSlope: 0.10,
        hasWing: false,
        wingHeight: 0,
        hasRoofRails: false,
        hasLightbar: false,
      };
    case 'sports':
    default:
      return {
        width: 1.86,
        length: 4.30,
        chassisHeight: 0.52,
        cabinHeight: 0.45,
        clearance: 0.16,
        wheelRadius: 0.35,
        wheelWidth: 0.28,
        hoodSlope: 0.14,
        hasWing: true,
        wingHeight: 0.18,
        hasRoofRails: false,
        hasLightbar: false,
      };
  }
}

export function buildProceduralCar(
  car: CarSpec,
  options: { isPlayer?: boolean; isNight?: boolean; isSoftwareGl?: boolean } = {},
): CarModelRig {
  const { isPlayer = false, isNight = false, isSoftwareGl = false } = options;
  const dim = getDimensions(car.category);
  const group = new THREE.Group();

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];
  const texturesToDispose: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materialsToDispose.push(m);
    return m;
  };

  // Contact Shadow Plane at bottom-center (prevents floating)
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: getShadowTexture(),
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
  );
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(dim.width * 1.42, dim.length * 1.2));
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  group.add(shadowPlane);

  // Car Paint Material (PBR Clearcoat)
  const paintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(car.primaryColor),
      metalness: 0.55,
      roughness: 0.26,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
  );

  // Livery Hood / Roof Texture Material
  const liveryTex = createCarRoofDecalTexture(
    car.primaryColor,
    car.secondaryColor,
    car.livery,
    car.racingNumber,
  );
  texturesToDispose.push(liveryTex);
  const liveryMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: liveryTex,
      metalness: 0.45,
      roughness: 0.28,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    }),
  );

  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161922,
      roughness: 0.65,
      metalness: 0.3,
    }),
  );

  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(car.secondaryColor),
      roughness: 0.35,
      metalness: 0.6,
    }),
  );

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1320,
      metalness: 0.15,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      opacity: 0.88,
      transparent: true,
    }),
  );

  const rimColor =
    car.rimStyle === 'gold'
      ? 0xd4af37
      : car.rimStyle === 'black'
        ? 0x1f242e
        : car.rimStyle === 'chrome'
          ? 0xf1f5f9
          : 0x94a3b8;
  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: rimColor,
      metalness: 0.92,
      roughness: 0.18,
    }),
  );

  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x15171c,
      roughness: 0.88,
      metalness: 0.05,
    }),
  );

  const caliperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(car.caliperColor),
      roughness: 0.35,
      metalness: 0.5,
    }),
  );

  // 1. Primary Sculpted Side-Profile Extruded Lower Chassis
  const halfL = dim.length / 2;
  const baseY = dim.clearance;
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-halfL + 0.15, 0);
  bodyShape.lineTo(halfL - 0.12, 0);
  bodyShape.lineTo(halfL, dim.chassisHeight * 0.45);
  bodyShape.lineTo(halfL - 0.25, dim.chassisHeight * (1 - dim.hoodSlope));
  bodyShape.lineTo(halfL * 0.28, dim.chassisHeight);
  bodyShape.lineTo(-halfL * 0.55, dim.chassisHeight * 1.04);
  bodyShape.lineTo(-halfL + 0.08, dim.chassisHeight * 0.88);
  bodyShape.lineTo(-halfL, dim.chassisHeight * 0.35);
  bodyShape.closePath();

  const bodyExtrude = trackGeo(
    new THREE.ExtrudeGeometry(bodyShape, {
      depth: dim.width - 0.12,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    }),
  );
  bodyExtrude.center();
  // ExtrudeGeometry is in XY plane extruded along +Z; rotate so length runs along Z and width along X
  bodyExtrude.rotateY(Math.PI / 2);

  const chassisMesh = new THREE.Mesh(bodyExtrude, paintMat);
  chassisMesh.position.y = baseY + dim.chassisHeight * 0.5;
  chassisMesh.castShadow = !isSoftwareGl;
  chassisMesh.receiveShadow = true;
  group.add(chassisMesh);

  // 2. Hood & Roof Livery Plate (distinct visual read from third-person chase camera)
  const hoodPlateGeo = trackGeo(new THREE.BoxGeometry(dim.width * 0.72, 0.04, dim.length * 0.34));
  const hoodPlate = new THREE.Mesh(hoodPlateGeo, liveryMat);
  hoodPlate.position.set(0, baseY + dim.chassisHeight * 0.96, -halfL * 0.52);
  hoodPlate.rotation.x = 0.06;
  group.add(hoodPlate);

  // 3. Cabin & Glazing Greenhouse
  const cabinLen = car.category === 'suv' ? dim.length * 0.56 : dim.length * 0.44;
  const cabinWidth = dim.width * 0.82;
  const cabinGeo = trackGeo(new THREE.BoxGeometry(cabinWidth, dim.cabinHeight, cabinLen));
  const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
  const cabinZ = car.category === 'suv' ? 0.12 : 0.18;
  cabinMesh.position.set(0, baseY + dim.chassisHeight + dim.cabinHeight * 0.44, cabinZ);
  cabinMesh.castShadow = !isSoftwareGl;
  group.add(cabinMesh);

  // Roof Cap (painted with livery)
  const roofGeo = trackGeo(new THREE.BoxGeometry(cabinWidth * 0.96, 0.06, cabinLen * 0.82));
  const roofMesh = new THREE.Mesh(roofGeo, liveryMat);
  roofMesh.position.set(0, baseY + dim.chassisHeight + dim.cabinHeight * 0.88, cabinZ + 0.04);
  group.add(roofMesh);

  // Side Skirts / Front Splitter / Rear Diffuser
  const splitterGeo = trackGeo(new THREE.BoxGeometry(dim.width + 0.06, 0.08, 0.34));
  const splitter = new THREE.Mesh(splitterGeo, trimMat);
  splitter.position.set(0, baseY + 0.04, -halfL + 0.04);
  group.add(splitter);

  const diffuserGeo = trackGeo(new THREE.BoxGeometry(dim.width * 0.94, 0.14, 0.28));
  const diffuser = new THREE.Mesh(diffuserGeo, trimMat);
  diffuser.position.set(0, baseY + 0.08, halfL - 0.04);
  group.add(diffuser);

  // Front Grille Accent
  const grilleGeo = trackGeo(new THREE.BoxGeometry(dim.width * 0.58, dim.chassisHeight * 0.38, 0.06));
  const grille = new THREE.Mesh(grilleGeo, accentMat);
  grille.position.set(0, baseY + dim.chassisHeight * 0.34, -halfL - 0.01);
  group.add(grille);

  // Side Mirrors
  const mirrorGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.09, 0.14));
  const mirrorL = new THREE.Mesh(mirrorGeo, paintMat);
  mirrorL.position.set(-dim.width * 0.52, baseY + dim.chassisHeight + 0.08, cabinZ - cabinLen * 0.34);
  const mirrorR = mirrorL.clone();
  mirrorR.position.x = dim.width * 0.52;
  group.add(mirrorL, mirrorR);

  // Optional Rear Wing / Spoiler
  if (dim.hasWing) {
    const wingBladeGeo = trackGeo(new THREE.BoxGeometry(dim.width * 0.94, 0.05, 0.28));
    const wingBlade = new THREE.Mesh(wingBladeGeo, accentMat);
    wingBlade.position.set(0, baseY + dim.chassisHeight + dim.wingHeight, halfL - 0.16);
    wingBlade.rotation.x = 0.08;
    group.add(wingBlade);

    const strutGeo = trackGeo(new THREE.BoxGeometry(0.06, dim.wingHeight + 0.04, 0.18));
    const strutL = new THREE.Mesh(strutGeo, trimMat);
    strutL.position.set(-dim.width * 0.28, baseY + dim.chassisHeight + dim.wingHeight * 0.5, halfL - 0.18);
    const strutR = strutL.clone();
    strutR.position.x = dim.width * 0.28;
    group.add(strutL, strutR);
  }

  // Optional SUV Roof Rails
  if (dim.hasRoofRails) {
    const railGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.07, cabinLen * 0.78));
    const railL = new THREE.Mesh(railGeo, trimMat);
    railL.position.set(-cabinWidth * 0.42, baseY + dim.chassisHeight + dim.cabinHeight * 0.93, cabinZ);
    const railR = railL.clone();
    railR.position.x = cabinWidth * 0.42;
    group.add(railL, railR);
  }

  // Optional Police Lightbar
  let policeLights: CarModelRig['policeLights'];
  if (dim.hasLightbar) {
    const barBaseGeo = trackGeo(new THREE.BoxGeometry(cabinWidth * 0.76, 0.06, 0.22));
    const barBase = new THREE.Mesh(barBaseGeo, trimMat);
    barBase.position.set(0, baseY + dim.chassisHeight + dim.cabinHeight * 0.94, cabinZ - 0.1);
    group.add(barBase);

    const redMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff1e1e,
        emissive: 0xff0000,
        emissiveIntensity: 2.0,
        roughness: 0.2,
      }),
    );
    const blueMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        emissive: 0x0066ff,
        emissiveIntensity: 2.0,
        roughness: 0.2,
      }),
    );
    const beaconGeo = trackGeo(new THREE.BoxGeometry(cabinWidth * 0.34, 0.09, 0.2));
    const beaconL = new THREE.Mesh(beaconGeo, redMat);
    beaconL.position.set(-cabinWidth * 0.2, baseY + dim.chassisHeight + dim.cabinHeight * 0.98, cabinZ - 0.1);
    const beaconR = new THREE.Mesh(beaconGeo, blueMat);
    beaconR.position.set(cabinWidth * 0.2, baseY + dim.chassisHeight + dim.cabinHeight * 0.98, cabinZ - 0.1);
    group.add(beaconL, beaconR);
    policeLights = { red: redMat, blue: blueMat };
  }

  // 4. Headlights & Taillights / Brake Lights
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe0f2fe,
      emissiveIntensity: isNight ? 3.2 : 1.2,
      roughness: 0.15,
    }),
  );
  const hlGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.1, 0.06));
  const hlL = new THREE.Mesh(hlGeo, headlightMat);
  hlL.position.set(-dim.width * 0.34, baseY + dim.chassisHeight * 0.56, -halfL - 0.01);
  const hlR = hlL.clone();
  hlR.position.x = dim.width * 0.34;
  group.add(hlL, hlR);

  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: isNight ? 1.8 : 0.85,
      roughness: 0.2,
    }),
  );
  const tlGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.11, 0.06));
  const tlL = new THREE.Mesh(tlGeo, taillightMat);
  tlL.position.set(-dim.width * 0.34, baseY + dim.chassisHeight * 0.62, halfL + 0.01);
  const tlR = tlL.clone();
  tlR.position.x = dim.width * 0.34;
  group.add(tlL, tlR);

  // Night Mode Player Headlight Beams
  const headlightBeams: THREE.SpotLight[] = [];
  if (isPlayer && isNight) {
    const beamTarget = new THREE.Object3D();
    beamTarget.position.set(0, 0.2, -26);
    group.add(beamTarget);

    const beam = new THREE.SpotLight(0xfffbeb, 6.5, 58, Math.PI / 5, 0.55, 1.4);
    beam.position.set(0, baseY + dim.chassisHeight * 0.6, -halfL);
    beam.target = beamTarget;
    group.add(beam);
    headlightBeams.push(beam);
  }

  // 5. Dual Exhaust Pipes + Nitro Flames
  const exhaustGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 10));
  exhaustGeo.rotateX(Math.PI / 2);
  const exL = new THREE.Mesh(exhaustGeo, rimMat);
  exL.position.set(-dim.width * 0.26, baseY + 0.1, halfL + 0.03);
  const exR = exL.clone();
  exR.position.x = dim.width * 0.26;
  group.add(exL, exR);

  const nitroFlames: THREE.Mesh[] = [];
  if (isPlayer) {
    const flameGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.85, 10));
    flameGeo.rotateX(Math.PI / 2);
    const flameMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.9,
      }),
    );
    const flameL = new THREE.Mesh(flameGeo, flameMat);
    flameL.position.set(-dim.width * 0.26, baseY + 0.1, halfL + 0.45);
    flameL.visible = false;
    const flameR = new THREE.Mesh(flameGeo, flameMat);
    flameR.position.set(dim.width * 0.26, baseY + 0.1, halfL + 0.45);
    flameR.visible = false;
    group.add(flameL, flameR);
    nitroFlames.push(flameL, flameR);
  }

  // 6. 4 Composite Wheel Assemblies (Tire + Rim + Spoke Cross + Caliper)
  const wheels: THREE.Object3D[] = [];
  const frontWheelPivots: THREE.Object3D[] = [];

  const tireGeo = trackGeo(
    new THREE.CylinderGeometry(dim.wheelRadius, dim.wheelRadius, dim.wheelWidth, 20),
  );
  tireGeo.rotateZ(Math.PI / 2);

  const rimGeo = trackGeo(
    new THREE.CylinderGeometry(dim.wheelRadius * 0.62, dim.wheelRadius * 0.62, dim.wheelWidth + 0.02, 14),
  );
  rimGeo.rotateZ(Math.PI / 2);

  const spokeGeo = trackGeo(
    new THREE.BoxGeometry(dim.wheelWidth + 0.035, dim.wheelRadius * 1.1, 0.055),
  );

  const caliperGeo = trackGeo(
    new THREE.BoxGeometry(dim.wheelWidth * 0.4, dim.wheelRadius * 0.45, dim.wheelRadius * 0.4),
  );

  const wheelPositions: Array<{ x: number; z: number; front: boolean }> = [
    { x: -dim.width * 0.48, z: -halfL * 0.62, front: true },
    { x: dim.width * 0.48, z: -halfL * 0.62, front: true },
    { x: -dim.width * 0.48, z: halfL * 0.60, front: false },
    { x: dim.width * 0.48, z: halfL * 0.60, front: false },
  ];

  for (const wp of wheelPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(wp.x, dim.wheelRadius, wp.z);

    const spinGroup = new THREE.Group();
    const tireMesh = new THREE.Mesh(tireGeo, tireMat);
    tireMesh.castShadow = !isSoftwareGl;
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);

    const spoke1 = new THREE.Mesh(spokeGeo, rimMat);
    const spoke2 = new THREE.Mesh(spokeGeo, rimMat);
    spoke2.rotation.x = Math.PI / 3;
    const spoke3 = new THREE.Mesh(spokeGeo, rimMat);
    spoke3.rotation.x = (2 * Math.PI) / 3;

    spinGroup.add(tireMesh, rimMesh, spoke1, spoke2, spoke3);

    const caliper = new THREE.Mesh(caliperGeo, caliperMat);
    caliper.position.set(wp.x > 0 ? -0.04 : 0.04, 0, wp.front ? 0.12 : -0.12);

    pivot.add(spinGroup, caliper);
    group.add(pivot);

    wheels.push(spinGroup);
    if (wp.front) {
      frontWheelPivots.push(pivot);
    }
  }

  return {
    group,
    wheels,
    frontWheelPivots,
    brakeLights: [taillightMat],
    headlightBeams,
    nitroFlames,
    policeLights,
    halfWidth: dim.width * 0.5,
    halfLength: dim.length * 0.5,
    dispose: () => {
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
    },
  };
}
