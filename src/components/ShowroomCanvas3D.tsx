import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildProceduralCar, CarModelRig } from '../game/carMesh';
import { CarSpec } from '../game/types';

interface ShowroomCanvas3DProps {
  car: CarSpec;
  interactive?: boolean;
  offsetX?: number;
}

function isSoftwareWebGL(): boolean {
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

export function ShowroomCanvas3D({
  car,
  interactive = true,
  offsetX = 0,
}: ShowroomCanvas3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const carRigRef = useRef<CarModelRig | null>(null);
  const isSoftwareRef = useRef(false);
  const controlsRef = useRef<OrbitControls | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const softwareGl = isSoftwareWebGL();
    isSoftwareRef.current = softwareGl;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !softwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(softwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0d12);
    scene.fog = new THREE.FogExp2(0x0b0d12, 0.032);
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(4.8 - offsetX, 2.15, 5.1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !softwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = interactive;
    controls.enableRotate = interactive;
    controls.minDistance = 4.2;
    controls.maxDistance = 9.5;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.autoRotate = !softwareGl;
    controls.autoRotateSpeed = 1.1;
    controls.target.set(-offsetX, 0.58, 0);
    controls.update();
    controlsRef.current = controls;

    // 3-Point Studio Lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.65);
    const key = new THREE.DirectionalLight(0xfffbeb, 2.2);
    key.position.set(6, 9, 6);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.35);
    rim.position.set(-7, 4, -6);
    scene.add(hemi, key, rim);

    // Showroom Floor & Turntable Disc
    const floorGeo = new THREE.CircleGeometry(36, 48);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0f131c,
      roughness: 0.42,
      metalness: 0.35,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.02;

    const padGeo = new THREE.CylinderGeometry(3.2, 3.35, 0.08, 48);
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x171c28,
      roughness: 0.3,
      metalness: 0.6,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.y = -0.04;

    const ringGeo = new THREE.RingGeometry(3.16, 3.24, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.005;

    scene.add(floor, pad, ring);

    // Build Initial Car
    const rig = buildProceduralCar(car, {
      isPlayer: false,
      isNight: true,
      isSoftwareGl: softwareGl,
    });
    scene.add(rig.group);
    carRigRef.current = rig;

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      controls.update();
      if (carRigRef.current?.policeLights) {
        const t = performance.now() * 0.012;
        const flash = Math.sin(t) > 0;
        carRigRef.current.policeLights.red.emissiveIntensity = flash ? 3.2 : 0.25;
        carRigRef.current.policeLights.blue.emissiveIntensity = flash ? 0.25 : 3.2;
      }
      renderer.render(scene, camera);
      if (softwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      if (carRigRef.current) {
        scene.remove(carRigRef.current.group);
        carRigRef.current.dispose();
        carRigRef.current = null;
      }
      floorGeo.dispose();
      floorMat.dispose();
      padGeo.dispose();
      padMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [interactive, offsetX]);

  // Swap car mesh cleanly when user browses different cars in Garage
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (carRigRef.current) {
      scene.remove(carRigRef.current.group);
      carRigRef.current.dispose();
    }
    const nextRig = buildProceduralCar(car, {
      isPlayer: false,
      isNight: true,
      isSoftwareGl: isSoftwareRef.current,
    });
    scene.add(nextRig.group);
    carRigRef.current = nextRig;
  }, [car]);

  return <div ref={mountRef} className="w-full h-full" />;
}
