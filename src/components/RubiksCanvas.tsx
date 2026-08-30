import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { 
  Sliders, RotateCcw, Eye, Sparkles, Sun, Moon, Play, Video, User, Compass
} from 'lucide-react';
import { ThreeRubiksCube } from '../cube/ThreeRubiksCube';
import { FaceName } from '../types';
import { FACE_ARTWORKS, textureAtlas } from '../cube/PixelTextureAtlas';

export type CameraMode = 'firstPerson' | 'cinematic' | 'freeOrbit';

export interface RenderSettings {
  exposure: number;
  keyLight: number;
  fillLight: number;
  rimLight: number;
  ambientLight: number;
  roughness: number;
  ior: number;
  orbitSpeed: number;
}

const DEFAULT_SETTINGS: RenderSettings = {
  exposure: 0.95,
  keyLight: 1.9,
  fillLight: 0.9,
  rimLight: 1.2,
  ambientLight: 0.6,
  roughness: 0.04,
  ior: 1.48,
  orbitSpeed: 0.8,
};

const PRESETS: Record<string, { label: string; icon: React.ReactNode; settings: RenderSettings }> = {
  balanced: {
    label: '推荐平衡',
    icon: <Sparkles className="w-3.5 h-3.5" />,
    settings: {
      exposure: 0.95,
      keyLight: 1.9,
      fillLight: 0.9,
      rimLight: 1.2,
      ambientLight: 0.6,
      roughness: 0.04,
      ior: 1.48,
      orbitSpeed: 0.8,
    },
  },
  soft: {
    label: '柔和暗光',
    icon: <Moon className="w-3.5 h-3.5" />,
    settings: {
      exposure: 0.75,
      keyLight: 1.3,
      fillLight: 0.6,
      rimLight: 0.8,
      ambientLight: 0.4,
      roughness: 0.06,
      ior: 1.45,
      orbitSpeed: 0.6,
    },
  },
  crystal: {
    label: '晶莹通透',
    icon: <Sun className="w-3.5 h-3.5" />,
    settings: {
      exposure: 1.1,
      keyLight: 2.3,
      fillLight: 1.2,
      rimLight: 1.5,
      ambientLight: 0.7,
      roughness: 0.02,
      ior: 1.52,
      orbitSpeed: 1.0,
    },
  },
};

export const RubiksCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState<RenderSettings>(DEFAULT_SETTINGS);
  const [cameraMode, setCameraMode] = useState<CameraMode>('cinematic');
  
  // Focus & showcase artwork face: Ponyo & Sosuke (Front Face 'F')
  const selectedFace: FaceName = 'F';

  // References to live Three.js scene elements for dynamic parameter updates
  const sceneRef = useRef<{
    renderer: THREE.WebGLRenderer | null;
    camera: THREE.PerspectiveCamera | null;
    keyLight: THREE.DirectionalLight | null;
    fillLight: THREE.DirectionalLight | null;
    rimLight1: THREE.DirectionalLight | null;
    rimLight2: THREE.DirectionalLight | null;
    ambientLight: THREE.AmbientLight | null;
    rubiksCube: ThreeRubiksCube | null;
    settings: RenderSettings;
    cameraMode: CameraMode;
    selectedFace: FaceName;
    currentTimeSec: number;
    currentLookAt: THREE.Vector3;
    targetLookAt: THREE.Vector3;
    targetCamPos: THREE.Vector3;
  }>({
    renderer: null,
    camera: null,
    keyLight: null,
    fillLight: null,
    rimLight1: null,
    rimLight2: null,
    ambientLight: null,
    rubiksCube: null,
    settings: DEFAULT_SETTINGS,
    cameraMode: 'cinematic',
    selectedFace: 'F',
    currentTimeSec: 0,
    currentLookAt: new THREE.Vector3(0, 0, 0),
    targetLookAt: new THREE.Vector3(0, 0, 0),
    targetCamPos: new THREE.Vector3(0, 0, 8.4),
  });

  // Keep settings and selectedFace ref in sync
  useEffect(() => {
    sceneRef.current.settings = settings;
    sceneRef.current.selectedFace = selectedFace;

    const { renderer, keyLight, fillLight, rimLight1, rimLight2, ambientLight, rubiksCube } = sceneRef.current;
    if (renderer) {
      renderer.toneMappingExposure = settings.exposure;
    }
    if (keyLight) {
      keyLight.intensity = settings.keyLight;
    }
    if (fillLight) {
      fillLight.intensity = settings.fillLight;
    }
    if (rimLight1) {
      rimLight1.intensity = settings.rimLight;
    }
    if (rimLight2) {
      rimLight2.intensity = settings.rimLight * 0.8;
    }
    if (ambientLight) {
      ambientLight.intensity = settings.ambientLight;
    }
    if (rubiksCube) {
      rubiksCube.updateGlassParams({
        roughness: settings.roughness,
        ior: settings.ior,
      });
    }
  }, [settings, selectedFace]);

  // Keep camera mode ref in sync
  useEffect(() => {
    sceneRef.current.cameraMode = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;

    // 1. Scene Setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050811); // Obsidian dark

    // 2. Perspective Camera (Speedcuber natural FoV ~44 deg)
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0, 8.4);
    camera.lookAt(0, 0, 0);
    sceneRef.current.camera = camera;

    // 3. WebGL Renderer with High Precision & Physically Correct Lighting
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = DEFAULT_SETTINGS.exposure;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    sceneRef.current.renderer = renderer;

    // 4. Physical Studio Environment HDRI Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envTexture = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTexture;

    // 5. Studio 3-Point Light Rig with Tinted Crystals Lights
    const keyLight = new THREE.DirectionalLight(0xfffaed, DEFAULT_SETTINGS.keyLight);
    keyLight.position.set(5.5, 7.0, 6.0);
    scene.add(keyLight);
    sceneRef.current.keyLight = keyLight;

    const fillLight = new THREE.DirectionalLight(0x89cff0, DEFAULT_SETTINGS.fillLight);
    fillLight.position.set(-6.0, -2.0, 4.0);
    scene.add(fillLight);
    sceneRef.current.fillLight = fillLight;

    const rimLight1 = new THREE.DirectionalLight(0xff69b4, DEFAULT_SETTINGS.rimLight);
    rimLight1.position.set(4.0, -5.0, -6.0);
    scene.add(rimLight1);
    sceneRef.current.rimLight1 = rimLight1;

    const rimLight2 = new THREE.DirectionalLight(0x9d4edd, DEFAULT_SETTINGS.rimLight * 0.8);
    rimLight2.position.set(-5.0, 6.0, -5.0);
    scene.add(rimLight2);
    sceneRef.current.rimLight2 = rimLight2;

    const ambientLight = new THREE.AmbientLight(0xffffff, DEFAULT_SETTINGS.ambientLight);
    scene.add(ambientLight);
    sceneRef.current.ambientLight = ambientLight;

    // 6. Instantiate Crystal 3x3 Rubik's Cube
    const rubiksCube = new ThreeRubiksCube();
    scene.add(rubiksCube.rootGroup);
    sceneRef.current.rubiksCube = rubiksCube;

    // Subtle floating dust motes
    const particleCount = 75;
    const particleGeom = new THREE.BufferGeometry();
    const particlePos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      particlePos[i] = (Math.random() - 0.5) * 14;
      particlePos[i + 1] = (Math.random() - 0.5) * 14;
      particlePos[i + 2] = (Math.random() - 0.5) * 10;
    }
    particleGeom.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x90caf9,
      size: 0.045,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeom, particleMat);
    scene.add(particles);

    // 7. Interactive Free Mouse Drag & Parallax Controls
    let isPointerDown = false;
    let startPointerX = 0;
    let startPointerY = 0;
    let currentPointerX = 0;
    let currentPointerY = 0;
    let userYaw = 0;
    let userPitch = 0.2;
    let targetUserYaw = 0;
    let targetUserPitch = 0.2;
    let userDistance = 7.6;
    let targetUserDistance = 7.6;
    let lastInteractionTime = -999;
    let mouseHoverNormX = 0;
    let mouseHoverNormY = 0;

    const onPointerDown = (e: PointerEvent) => {
      // If clicking inside interactive UI elements, don't initiate canvas orbit
      if ((e.target as HTMLElement)?.closest('button, input, #render-settings-panel')) {
        return;
      }
      isPointerDown = true;
      startPointerX = e.clientX;
      startPointerY = e.clientY;
      currentPointerX = e.clientX;
      currentPointerY = e.clientY;
      lastInteractionTime = performance.now() / 1000;
      container.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      // Update normalized mouse coordinates for subtle parallax hover
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mouseHoverNormX = Math.max(-1, Math.min(1, nx));
      mouseHoverNormY = Math.max(-1, Math.min(1, ny));

      if (!isPointerDown) return;

      const deltaX = e.clientX - currentPointerX;
      const deltaY = e.clientY - currentPointerY;
      currentPointerX = e.clientX;
      currentPointerY = e.clientY;

      const sensitivity = 0.0065;
      targetUserYaw += deltaX * sensitivity;
      targetUserPitch += deltaY * sensitivity;

      // Limit pitch angle to prevent flipping
      const maxPitch = Math.PI * 0.46;
      targetUserPitch = Math.max(-maxPitch, Math.min(maxPitch, targetUserPitch));

      lastInteractionTime = performance.now() / 1000;
    };

    const onPointerUp = () => {
      if (isPointerDown) {
        isPointerDown = false;
        container.style.cursor = 'grab';
        lastInteractionTime = performance.now() / 1000;
      }
    };

    const onWheel = (e: WheelEvent) => {
      // Zoom in / out with mouse wheel
      targetUserDistance += e.deltaY * 0.005;
      targetUserDistance = Math.max(3.8, Math.min(12.5, targetUserDistance));
      lastInteractionTime = performance.now() / 1000;
    };

    container.style.cursor = 'grab';
    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    container.addEventListener('wheel', onWheel, { passive: true });

    // 8. Responsive Viewport Handler
    const handleResize = () => {
      if (!container) return;
      width = container.clientWidth;
      height = container.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // 9. Animation & Dynamic Director Showcase Loop
    let animFrameId: number;
    let lastTime = performance.now();
    let timeSec = 0;
    let solvedStartTime = 0;

    const animate = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      timeSec += dt;
      sceneRef.current.currentTimeSec = timeSec;

      const speed = sceneRef.current.settings.orbitSpeed;
      const mode = sceneRef.current.cameraMode;

      // Update cube internal automated state
      rubiksCube.update(dt);

      // Dust particles gentle drift
      const pPositions = particleGeom.attributes.position.array as Float32Array;
      for (let i = 1; i < particleCount * 3; i += 3) {
        pPositions[i] -= dt * 0.08;
        if (pPositions[i] < -7) pPositions[i] = 7;
      }
      particleGeom.attributes.position.needsUpdate = true;

      // First-person dynamic POV parameters
      const phase = rubiksCube.phase;
      const move = rubiksCube.currentMoveNotation;
      const progress = rubiksCube.currentMoveProgress;
      const moveIdx = rubiksCube.moveIndex;

      // Track time in solved state for director showcase
      if (phase === 'SOLVED_HALTED') {
        if (solvedStartTime === 0) {
          solvedStartTime = timeSec;
        }
      } else {
        solvedStartTime = 0;
      }

      // Smooth user inputs damping
      userYaw = THREE.MathUtils.lerp(userYaw, targetUserYaw, 0.12);
      userPitch = THREE.MathUtils.lerp(userPitch, targetUserPitch, 0.12);
      userDistance = THREE.MathUtils.lerp(userDistance, targetUserDistance, 0.1);

      // Subtle mouse hover parallax
      const hoverParallaxX = mouseHoverNormX * 0.15;
      const hoverParallaxY = mouseHoverNormY * 0.12;

      // Subtle handheld breathing micro-sway
      const swayX = Math.sin(timeSec * 1.5) * 0.025;
      const swayY = Math.cos(timeSec * 1.1) * 0.025;

      // Finger-trick wrist recoil computation based on active move
      let wristPitch = 0;
      let wristRoll = 0;
      let wristYaw = 0;
      let dynamicZoomOffset = 0;

      if (move && rubiksCube.isTurning) {
        const recoilIntensity = Math.sin(progress * Math.PI);
        if (move === 'R' || move === "R'") {
          wristRoll = (move === 'R' ? 0.08 : -0.08) * recoilIntensity;
          wristYaw = 0.05 * recoilIntensity;
        } else if (move === 'L' || move === "L'") {
          wristRoll = (move === 'L' ? -0.08 : 0.08) * recoilIntensity;
          wristYaw = -0.05 * recoilIntensity;
        } else if (move === 'U' || move === "U'") {
          wristPitch = (move === 'U' ? -0.07 : 0.07) * recoilIntensity;
        } else if (move === 'D' || move === "D'") {
          wristPitch = (move === 'D' ? 0.06 : -0.06) * recoilIntensity;
        } else if (move === 'F' || move === "F'") {
          wristRoll = (move === 'F' ? 0.06 : -0.06) * recoilIntensity;
          dynamicZoomOffset = -0.15 * recoilIntensity;
        }
      }

      // Determine target camera position, lookAt, and cube rotation
      let desiredCamPos = new THREE.Vector3(0, 0, 8.4);
      let desiredLookAt = new THREE.Vector3(0, 0, 0);
      let targetCubeRotX = 0;
      let targetCubeRotY = 0;
      let lerpFactor = 0.08;

      const timeSinceInteraction = timeSec - lastInteractionTime;
      const isManualOrbitActive = isPointerDown || mode === 'freeOrbit' || timeSinceInteraction < 3.5;

      if (isManualOrbitActive) {
        // --- USER FREE 360° INTERACTIVE INSPECTION MODE ---
        // Direct spherical camera rotation from mouse drag & zoom
        const radius = userDistance;
        const phi = Math.PI / 2 - userPitch - hoverParallaxY * 0.2;
        const theta = userYaw + hoverParallaxX * 0.2;

        desiredCamPos.set(
          radius * Math.sin(phi) * Math.sin(theta),
          radius * Math.cos(phi),
          radius * Math.sin(phi) * Math.cos(theta)
        );
        desiredLookAt.set(0, 0, 0);
        targetCubeRotX = 0;
        targetCubeRotY = 0;
        lerpFactor = 0.15;
        camera.rotation.z = THREE.MathUtils.lerp(camera.rotation.z, 0, 0.1);

      } else if (phase === 'SOLVED_HALTED') {
        // --- COOL DIRECTOR CINEMATIC SHOWCASE (Multi-Angle Face Tour) ---
        const solvedElapsed = (timeSec - solvedStartTime) * speed;
        lerpFactor = 0.06;

        // Director script cycling smoothly between all 6 artistic facets:
        // 0s-3.5s: Front Hero Shot (波妞与宗介) with gentle cinematic breathing
        // 3.5s-7.5s: Smooth High Crane shot up to Top (秋田柴犬)
        // 7.5s-11.5s: Sweeping Dolly Right across Right Face (千寻告别花束)
        // 11.5s-15.5s: Low-angle dramatic pedestal shot to Bottom (像素掌机)
        // 15.5s-19.5s: Rear glide showing Back (心动粉猫) and Left (向阳橘猫)
        // 19.5s+: Continuous floating golden-hour 360° orbit showcasing crystal refraction
        
        const cycleTime = 22.0;
        const t = (solvedElapsed % cycleTime);

        if (t < 3.5) {
          // 1. Front Spotlight: 波妞与宗介 (Front +Z)
          const p = t / 3.5;
          const eased = Math.sin((p * Math.PI) / 2);
          desiredCamPos.set(
            Math.sin(p * 0.4) * 0.8 + hoverParallaxX,
            -0.15 + p * 0.3 + hoverParallaxY,
            6.2 - eased * 0.4
          );
          targetCubeRotX = 0.12 - p * 0.05;
          targetCubeRotY = Math.sin(p * 0.6) * 0.15;
        } else if (t < 7.5) {
          // 2. High Arc Crane: 秋田柴犬 (Top +Y)
          const p = (t - 3.5) / 4.0;
          desiredCamPos.set(
            1.2 * Math.cos(p * Math.PI * 0.5) + hoverParallaxX,
            3.8 + Math.sin(p * Math.PI) * 0.6 + hoverParallaxY,
            4.8 - p * 0.6
          );
          targetCubeRotX = -0.75 + Math.sin(p * Math.PI) * 0.1;
          targetCubeRotY = 0.2 + p * 0.4;
        } else if (t < 11.5) {
          // 3. Sweeping Right Dolly: 千寻告别花束 (Right +X)
          const p = (t - 7.5) / 4.0;
          desiredCamPos.set(
            5.2 + Math.sin(p * Math.PI) * 0.5 + hoverParallaxX,
            0.2 + hoverParallaxY,
            3.2 - p * 1.5
          );
          targetCubeRotX = 0.15;
          targetCubeRotY = -Math.PI / 2 + Math.sin(p * Math.PI) * 0.15;
        } else if (t < 15.5) {
          // 4. Low Dramatic Angle: 像素掌机 (Bottom -Y)
          const p = (t - 11.5) / 4.0;
          desiredCamPos.set(
            -1.5 + p * 1.2 + hoverParallaxX,
            -3.6 + hoverParallaxY,
            4.5
          );
          targetCubeRotX = 0.78 + Math.sin(p * Math.PI) * 0.1;
          targetCubeRotY = -p * 0.3;
        } else if (t < 19.5) {
          // 5. Rear Pan: 心动粉猫 (Back -Z) & 向阳橘猫 (Left -X)
          const p = (t - 15.5) / 4.0;
          desiredCamPos.set(
            -4.8 * Math.cos(p * Math.PI * 0.5) + hoverParallaxX,
            0.5 + Math.sin(p * Math.PI) * 0.3 + hoverParallaxY,
            -4.5 + p * 1.2
          );
          targetCubeRotX = 0.18;
          targetCubeRotY = Math.PI - p * 0.6;
        } else {
          // 6. Seamless Grand 360° Floating Orbit
          const p = (t - 19.5) / 2.5;
          const angle = (timeSec * 0.35 * speed);
          const orbitRadius = 6.8 + Math.sin(angle * 0.8) * 0.6;
          desiredCamPos.set(
            Math.sin(angle) * orbitRadius + hoverParallaxX,
            1.2 * Math.sin(angle * 0.6) + hoverParallaxY,
            Math.cos(angle) * orbitRadius
          );
          targetCubeRotX = 0.22 + Math.sin(timeSec * 0.3) * 0.08;
          targetCubeRotY = timeSec * 0.2;
        }

        desiredLookAt.set(0, 0, 0);
        camera.rotation.z = THREE.MathUtils.lerp(camera.rotation.z, 0, 0.08);

      } else if (mode === 'firstPerson' || (mode === 'cinematic' && phase === 'SOLVE')) {
        // --- FIRST-PERSON SPEEDCUBER PERSPECTIVE ---
        lerpFactor = 0.12;

        if (mode === 'cinematic') {
          if (moveIdx < 3) {
            desiredCamPos.set(0 + swayX + hoverParallaxX * 0.3, -0.45 + swayY, 5.2 + dynamicZoomOffset);
            desiredLookAt.set(0, 0.1, 0);
            targetCubeRotX = 0.38 + wristPitch;
            targetCubeRotY = 0.32 + wristYaw;
          } else if (moveIdx < 6) {
            desiredCamPos.set(0.9 + swayX + hoverParallaxX * 0.3, -0.3 + swayY, 5.0 + dynamicZoomOffset);
            desiredLookAt.set(0.1, 0.05, 0);
            targetCubeRotX = 0.28 + wristPitch;
            targetCubeRotY = -0.42 + wristYaw;
          } else if (moveIdx < 9) {
            desiredCamPos.set(0 + swayX + hoverParallaxX * 0.3, -0.2 + swayY, 4.8 + dynamicZoomOffset);
            desiredLookAt.set(0, 0.0, 0);
            targetCubeRotX = 0.15 + wristPitch;
            targetCubeRotY = 0.02 + wristYaw;
          } else {
            desiredCamPos.set(0.2 + swayX + hoverParallaxX * 0.3, -0.25 + swayY, 4.9 + dynamicZoomOffset);
            desiredLookAt.set(0, 0.0, 0);
            targetCubeRotX = 0.2 + wristPitch;
            targetCubeRotY = 0.08 + wristYaw;
          }
        } else {
          desiredCamPos.set(0 + swayX + hoverParallaxX * 0.3, -0.38 + swayY, 5.2 + dynamicZoomOffset);
          desiredLookAt.set(0, 0.08, 0);
          targetCubeRotX = 0.32 + wristPitch;
          targetCubeRotY = 0.22 + wristYaw;
        }

        camera.rotation.z = THREE.MathUtils.lerp(camera.rotation.z, wristRoll, 0.15);

      } else {
        // --- GLOBAL ORBIT / SCRAMBLE OVERVIEW ---
        desiredCamPos.set(0 + hoverParallaxX * 0.5, 0 + hoverParallaxY * 0.5, 8.2);
        desiredLookAt.set(0, 0, 0);
        targetCubeRotX = 0.25 + Math.sin(timeSec * 0.35 * speed) * 0.08;
        targetCubeRotY = timeSec * 0.28 * speed;
        camera.rotation.z = THREE.MathUtils.lerp(camera.rotation.z, 0, 0.08);
      }

      // Smooth camera position & target look-at interpolation
      camera.position.lerp(desiredCamPos, lerpFactor);
      sceneRef.current.currentLookAt.lerp(desiredLookAt, lerpFactor);
      camera.lookAt(sceneRef.current.currentLookAt);

      // Smooth cube group rotation
      rubiksCube.rootGroup.rotation.x = THREE.MathUtils.lerp(rubiksCube.rootGroup.rotation.x, targetCubeRotX, lerpFactor);
      rubiksCube.rootGroup.rotation.y = THREE.MathUtils.lerp(rubiksCube.rootGroup.rotation.y, targetCubeRotY, lerpFactor);

      renderer.render(scene, camera);
      animFrameId = requestAnimationFrame(animate);
    };

    animFrameId = requestAnimationFrame(animate);

    // Cleanup
    return () => {
      cancelAnimationFrame(animFrameId);
      resizeObserver.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('wheel', onWheel);
      pmremGenerator.dispose();
      roomEnv.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = {
        renderer: null,
        camera: null,
        keyLight: null,
        fillLight: null,
        rimLight1: null,
        rimLight2: null,
        ambientLight: null,
        rubiksCube: null,
        settings: DEFAULT_SETTINGS,
        cameraMode: 'cinematic',
        selectedFace: 'L',
        currentTimeSec: 0,
        currentLookAt: new THREE.Vector3(0, 0, 0),
        targetLookAt: new THREE.Vector3(0, 0, 0),
        targetCamPos: new THREE.Vector3(0, 0, 8.4),
      };
    };
  }, []);

  const updateParam = (key: keyof RenderSettings, val: number) => {
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  const handleReplay = () => {
    if (sceneRef.current.rubiksCube) {
      sceneRef.current.rubiksCube.restartChoreography();
    }
  };

  return (
    <div className="relative w-full h-full min-h-screen overflow-hidden select-none bg-[#04060d]">
      {/* 3D WebGL Canvas Viewport */}
      <div 
        id="rubiks-canvas-container" 
        ref={containerRef} 
        className="w-full h-full min-h-screen"
      />

      {/* Top Main Navigation Header */}
      <div className="absolute top-4 left-4 right-4 z-40 flex flex-col gap-2.5 pointer-events-none">
        {/* Camera Perspective Mode & Actions */}
        <div className="flex items-center justify-between pointer-events-none">
          {/* Left: Perspective Switcher */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-950/80 border border-slate-800/90 rounded-full backdrop-blur-xl shadow-2xl pointer-events-auto">
            <button
              id="camera-mode-cinematic-btn"
              type="button"
              onClick={() => setCameraMode('cinematic')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
                cameraMode === 'cinematic'
                  ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>电影导播视角</span>
            </button>

            <button
              id="camera-mode-firstperson-btn"
              type="button"
              onClick={() => setCameraMode('firstPerson')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
                cameraMode === 'firstPerson'
                  ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>第一人称指法</span>
            </button>

            <button
              id="camera-mode-freeorbit-btn"
              type="button"
              onClick={() => setCameraMode('freeOrbit')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
                cameraMode === 'freeOrbit'
                  ? 'bg-indigo-500/25 text-indigo-300 border border-indigo-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>自由环视</span>
            </button>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 pointer-events-auto">
            {/* Replay Scramble-Solve Button */}
            <button
              id="replay-choreography-btn"
              type="button"
              onClick={handleReplay}
              className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-amber-300 bg-amber-950/80 hover:bg-amber-900 border border-amber-500/60 hover:border-amber-400 rounded-full backdrop-blur-md shadow-lg transition-all duration-200 cursor-pointer active:scale-95"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>重新打乱并复原波妞魔方</span>
            </button>

            {/* Toggle Settings Drawer */}
            <button
              id="toggle-settings-btn"
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 hover:border-slate-500 rounded-full backdrop-blur-md shadow-lg transition-all duration-200 cursor-pointer active:scale-95"
            >
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isOpen ? '收起参数' : '光影材质'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Control Drawer / Panel */}
      {isOpen && (
        <div 
          id="render-settings-panel"
          className="absolute top-20 right-4 z-40 w-80 max-h-[calc(100vh-6rem)] overflow-y-auto bg-slate-950/90 border border-slate-800/80 rounded-2xl p-4.5 backdrop-blur-xl shadow-2xl text-slate-200 text-xs transition-all duration-200 animate-in fade-in slide-in-from-top-2"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 mb-3.5 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-cyan-400" />
              <span className="font-semibold text-slate-100 text-sm">光影与材质调节</span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Presets */}
          <div className="mb-4">
            <div className="text-[11px] text-slate-400 mb-2 font-medium">快速预设方案</div>
            <div className="grid grid-cols-3 gap-1.5">
              {Object.entries(PRESETS).map(([key, preset]) => (
                <button
                  key={key}
                  id={`preset-${key}-btn`}
                  type="button"
                  onClick={() => setSettings(preset.settings)}
                  className="flex flex-col items-center justify-center gap-1 p-2 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800/60 hover:border-slate-600 text-slate-300 hover:text-slate-100 transition-all duration-150 cursor-pointer active:scale-95"
                >
                  <span className="text-cyan-400">{preset.icon}</span>
                  <span className="text-[10px] font-medium">{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Sliders Form */}
          <div className="space-y-3.5">
            {/* Exposure */}
            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>曝光强度 (Exposure)</span>
                <span className="font-mono text-cyan-400">{settings.exposure.toFixed(2)}</span>
              </div>
              <input
                id="slider-exposure"
                type="range"
                min="0.4"
                max="2.0"
                step="0.05"
                value={settings.exposure}
                onChange={(e) => updateParam('exposure', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Key Light */}
            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>主光源强度 (Key Light)</span>
                <span className="font-mono text-cyan-400">{settings.keyLight.toFixed(2)}</span>
              </div>
              <input
                id="slider-key-light"
                type="range"
                min="0.2"
                max="4.0"
                step="0.1"
                value={settings.keyLight}
                onChange={(e) => updateParam('keyLight', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Fill Light */}
            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>辅光源光照 (Fill Light)</span>
                <span className="font-mono text-cyan-400">{settings.fillLight.toFixed(2)}</span>
              </div>
              <input
                id="slider-fill-light"
                type="range"
                min="0.0"
                max="3.0"
                step="0.1"
                value={settings.fillLight}
                onChange={(e) => updateParam('fillLight', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Rim Light */}
            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>边缘轮廓光 (Rim Light)</span>
                <span className="font-mono text-cyan-400">{settings.rimLight.toFixed(2)}</span>
              </div>
              <input
                id="slider-rim-light"
                type="range"
                min="0.0"
                max="3.0"
                step="0.1"
                value={settings.rimLight}
                onChange={(e) => updateParam('rimLight', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Ambient Light */}
            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>环境漫射光 (Ambient Light)</span>
                <span className="font-mono text-cyan-400">{settings.ambientLight.toFixed(2)}</span>
              </div>
              <input
                id="slider-ambient-light"
                type="range"
                min="0.1"
                max="1.5"
                step="0.05"
                value={settings.ambientLight}
                onChange={(e) => updateParam('ambientLight', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Roughness */}
            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>表面粗糙度 (Glass Roughness)</span>
                <span className="font-mono text-cyan-400">{settings.roughness.toFixed(2)}</span>
              </div>
              <input
                id="slider-roughness"
                type="range"
                min="0.0"
                max="0.3"
                step="0.01"
                value={settings.roughness}
                onChange={(e) => updateParam('roughness', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* IOR */}
            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>折射率 (Refraction IOR)</span>
                <span className="font-mono text-cyan-400">{settings.ior.toFixed(2)}</span>
              </div>
              <input
                id="slider-ior"
                type="range"
                min="1.0"
                max="2.2"
                step="0.02"
                value={settings.ior}
                onChange={(e) => updateParam('ior', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Orbit Speed */}
            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>运镜回转速率 (Orbit Speed)</span>
                <span className="font-mono text-cyan-400">{settings.orbitSpeed.toFixed(2)}x</span>
              </div>
              <input
                id="slider-orbit-speed"
                type="range"
                min="0.2"
                max="2.5"
                step="0.1"
                value={settings.orbitSpeed}
                onChange={(e) => updateParam('orbitSpeed', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>
          </div>

          {/* Reset button */}
          <div className="pt-3 mt-3 border-t border-slate-800/80">
            <button
              id="reset-settings-btn"
              type="button"
              onClick={() => setSettings(DEFAULT_SETTINGS)}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700/60 rounded-xl text-slate-300 hover:text-slate-100 font-medium transition-colors cursor-pointer"
            >
              重置为默认光影参数
            </button>
          </div>
        </div>
      )}

      {/* Discreet Bottom Interaction Hint */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex items-center gap-2 px-3 py-1.5 bg-slate-950/60 border border-slate-800/60 rounded-full backdrop-blur-md text-[11px] text-slate-400/90 shadow-lg">
        <Compass className="w-3.5 h-3.5 text-cyan-400" />
        <span>按住鼠标左键可 360° 自由旋转魔方 · 滚轮缩放查看各面切面</span>
      </div>
    </div>
  );
};
