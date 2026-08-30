import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FaceName, MoveNotation } from '../types';
import { textureAtlas } from './PixelTextureAtlas';

// Scramble sequence (10 moves)
export const SCRAMBLE_MOVES: MoveNotation[] = [
  'R', 'U', "F'", 'D', "L'", 'B', "R'", "U'", 'F', "D'"
];

// Inverse exact solve sequence (10 moves) that brings all faces back to solved
export const SOLVE_MOVES: MoveNotation[] = [
  'D', "F'", 'U', 'R', "B'", 'L', "D'", 'F', "U'", "R'"
];

export interface TurnConfig {
  axis: 'x' | 'y' | 'z';
  layerValue: number; // -1 or 1
  angle: number; // radians
}

export interface GlassMaterialParams {
  transmission?: number;
  roughness?: number;
  ior?: number;
  thickness?: number;
  reflectivity?: number;
  clearcoat?: number;
}

export class ThreeRubiksCube {
  public rootGroup: THREE.Group;
  public pivotGroup: THREE.Group;
  public cubies: THREE.Group[] = [];
  public glassMaterial!: THREE.MeshPhysicalMaterial;
  
  private currentMove: MoveNotation | null = null;
  private turnStartQuat = new THREE.Quaternion();
  private turnTargetQuat = new THREE.Quaternion();
  private activeCubies: THREE.Group[] = [];

  public phase: 'INITIAL_SOLVED' | 'SCRAMBLE' | 'PAUSE' | 'SOLVE' | 'SOLVED_HALTED' = 'INITIAL_SOLVED';
  public currentMoveNotation: MoveNotation | null = null;
  public currentMoveProgress = 0;
  public moveIndex = 0;
  public totalMoves = SOLVE_MOVES.length;
  public isTurning = false;

  private moveElapsed = 0;
  private phaseElapsed = 0;
  private readonly moveDuration = 0.44; // seconds per turn
  private readonly initialSolvedDuration = 1.4;
  private readonly pauseDuration = 1.2;

  // Spacing & dimensions
  private readonly cubieSize = 0.94;
  private readonly cornerRadius = 0.12;
  private readonly pitch = 1.01; // tight crystal cube spacing

  private initialCubieStates: Array<{
    cubie: THREE.Group;
    position: THREE.Vector3;
    quaternion: THREE.Quaternion;
  }> = [];

  constructor() {
    this.rootGroup = new THREE.Group();
    this.pivotGroup = new THREE.Group();
    this.rootGroup.add(this.pivotGroup);

    this.createCubies();
  }

  private createCubies() {
    // 1. Crystal Ice / Liquid Glass Material
    this.glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.92,
      opacity: 1.0,
      transparent: true,
      roughness: 0.04,
      metalness: 0.0,
      ior: 1.48, // Optical index of refraction for ice/crystal
      thickness: 0.8,
      attenuationColor: new THREE.Color(0xf5faff),
      attenuationDistance: 3.0,
      specularIntensity: 1.0,
      specularColor: new THREE.Color(0xffffff),
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 0.92,
      side: THREE.FrontSide,
      depthWrite: false, // Ensures clear visibility of stickers
    });

    // 2. Rounded Box Geometry (RoundBox with smooth rounded corners)
    const roundedBoxGeom = new RoundedBoxGeometry(
      this.cubieSize,
      this.cubieSize,
      this.cubieSize,
      6, // segments
      this.cornerRadius // corner radius
    );

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const cubie = new THREE.Group();
          cubie.position.set(x * this.pitch, y * this.pitch, z * this.pitch);

          // (A) Outer Crystal Rounded Ice Glass Mesh
          const glassMesh = new THREE.Mesh(roundedBoxGeom, this.glassMaterial);
          glassMesh.renderOrder = 2; // Glass renders on top of sticker
          cubie.add(glassMesh);

          // (B) Surface-flush Pixel Sticker Slices (Crystal Clear Visibility)
          this.attachSurfaceStickers(cubie, x, y, z);

          this.cubies.push(cubie);
          this.rootGroup.add(cubie);

          // Cache pristine solved position and quaternion
          this.initialCubieStates.push({
            cubie,
            position: cubie.position.clone(),
            quaternion: cubie.quaternion.clone(),
          });
        }
      }
    }
  }

  public updateGlassParams(params: GlassMaterialParams) {
    if (!this.glassMaterial) return;
    if (params.transmission !== undefined) this.glassMaterial.transmission = params.transmission;
    if (params.roughness !== undefined) this.glassMaterial.roughness = params.roughness;
    if (params.ior !== undefined) this.glassMaterial.ior = params.ior;
    if (params.thickness !== undefined) this.glassMaterial.thickness = params.thickness;
    if (params.reflectivity !== undefined) this.glassMaterial.reflectivity = params.reflectivity;
    if (params.clearcoat !== undefined) this.glassMaterial.clearcoat = params.clearcoat;
    this.glassMaterial.needsUpdate = true;
  }

  private attachSurfaceStickers(cubie: THREE.Group, x: number, y: number, z: number) {
    // Position sticker right on the face surface under the clearcoat bevel
    const stickerOffset = this.cubieSize * 0.502;
    const stickerSize = this.cubieSize * 0.90;
    const stickerGeom = new THREE.PlaneGeometry(stickerSize, stickerSize);

    // Helper to create crisp, high-visibility sticker slice material with gloss
    const createStickerMat = (face: FaceName, gx: number, gy: number) => {
      const sliceCanvas = textureAtlas.getSlice(face, gx, gy);
      const texture = new THREE.CanvasTexture(sliceCanvas);
      
      if (face === 'B') {
        // High-definition smooth painterly texture (Heart-Eyes Pink Cat)
        texture.magFilter = THREE.LinearFilter;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.generateMipmaps = true;
        texture.anisotropy = 4;
      } else {
        // Pixel-perfect crisp texture
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        texture.generateMipmaps = false;
      }

      return new THREE.MeshPhysicalMaterial({
        map: texture,
        roughness: 0.1,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        reflectivity: 0.85,
        transmission: 0.0,
        side: THREE.FrontSide,
      });
    };

    // Front (F, +Z): Ponyo & Sosuke Pixel Illustration!
    if (z === 1) {
      const gx = x + 1; // 0, 1, 2
      const gy = 1 - y; // 0, 1, 2
      const mat = createStickerMat('F', gx, gy);
      const stickerMesh = new THREE.Mesh(stickerGeom, mat);
      stickerMesh.position.set(0, 0, stickerOffset);
      stickerMesh.renderOrder = 3;
      cubie.add(stickerMesh);
    }

    // Back (B, -Z): HD Smooth Heart-Eyes Pink Cat (Non-pixelated)
    if (z === -1) {
      const gx = 1 - x;
      const gy = 1 - y;
      const mat = createStickerMat('B', gx, gy);
      const stickerMesh = new THREE.Mesh(stickerGeom, mat);
      stickerMesh.position.set(0, 0, -stickerOffset);
      stickerMesh.rotation.y = Math.PI;
      stickerMesh.renderOrder = 3;
      cubie.add(stickerMesh);
    }

    // Top (U, +Y): Shiba
    if (y === 1) {
      const gx = x + 1;
      const gy = z + 1;
      const mat = createStickerMat('U', gx, gy);
      const stickerMesh = new THREE.Mesh(stickerGeom, mat);
      stickerMesh.position.set(0, stickerOffset, 0);
      stickerMesh.rotation.x = -Math.PI / 2;
      stickerMesh.renderOrder = 3;
      cubie.add(stickerMesh);
    }

    // Bottom (D, -Y): Gamepad
    if (y === -1) {
      const gx = x + 1;
      const gy = 1 - z;
      const mat = createStickerMat('D', gx, gy);
      const stickerMesh = new THREE.Mesh(stickerGeom, mat);
      stickerMesh.position.set(0, -stickerOffset, 0);
      stickerMesh.rotation.x = Math.PI / 2;
      stickerMesh.renderOrder = 3;
      cubie.add(stickerMesh);
    }

    // Right (R, +X): Pixel Heart
    if (x === 1) {
      const gx = 1 - z;
      const gy = 1 - y;
      const mat = createStickerMat('R', gx, gy);
      const stickerMesh = new THREE.Mesh(stickerGeom, mat);
      stickerMesh.position.set(stickerOffset, 0, 0);
      stickerMesh.rotation.y = Math.PI / 2;
      stickerMesh.renderOrder = 3;
      cubie.add(stickerMesh);
    }

    // Left (L, -X): Sunbathing Ginger Cat with Violets
    if (x === -1) {
      const gx = z + 1;
      const gy = 1 - y;
      const mat = createStickerMat('L', gx, gy);
      const stickerMesh = new THREE.Mesh(stickerGeom, mat);
      stickerMesh.position.set(-stickerOffset, 0, 0);
      stickerMesh.rotation.y = -Math.PI / 2;
      stickerMesh.renderOrder = 3;
      cubie.add(stickerMesh);
    }
  }

  private getTurnConfig(move: MoveNotation): TurnConfig {
    const halfPi = Math.PI / 2;
    switch (move) {
      case 'R':  return { axis: 'x', layerValue: 1, angle: -halfPi };
      case "R'": return { axis: 'x', layerValue: 1, angle: halfPi };
      case 'L':  return { axis: 'x', layerValue: -1, angle: halfPi };
      case "L'": return { axis: 'x', layerValue: -1, angle: -halfPi };
      case 'U':  return { axis: 'y', layerValue: 1, angle: -halfPi };
      case "U'": return { axis: 'y', layerValue: 1, angle: halfPi };
      case 'D':  return { axis: 'y', layerValue: -1, angle: halfPi };
      case "D'": return { axis: 'y', layerValue: -1, angle: -halfPi };
      case 'F':  return { axis: 'z', layerValue: 1, angle: -halfPi };
      case "F'": return { axis: 'z', layerValue: 1, angle: halfPi };
      case 'B':  return { axis: 'z', layerValue: -1, angle: halfPi };
      case "B'": return { axis: 'z', layerValue: -1, angle: -halfPi };
    }
  }

  private startTurn(move: MoveNotation) {
    if (this.isTurning) return;
    this.isTurning = true;
    this.currentMove = move;
    this.currentMoveNotation = move;
    this.currentMoveProgress = 0;

    const config = this.getTurnConfig(move);
    this.pivotGroup.rotation.set(0, 0, 0);
    this.pivotGroup.position.set(0, 0, 0);
    this.pivotGroup.scale.set(1, 1, 1);
    this.pivotGroup.quaternion.identity();

    const threshold = 0.45;
    this.activeCubies = [];

    // Find all cubies belonging to target layer
    for (const cubie of this.cubies) {
      let isMatch = false;
      if (config.axis === 'x' && Math.abs(cubie.position.x - config.layerValue * this.pitch) < threshold) isMatch = true;
      if (config.axis === 'y' && Math.abs(cubie.position.y - config.layerValue * this.pitch) < threshold) isMatch = true;
      if (config.axis === 'z' && Math.abs(cubie.position.z - config.layerValue * this.pitch) < threshold) isMatch = true;

      if (isMatch) {
        this.activeCubies.push(cubie);
      }
    }

    // Attach to pivot group while preserving world transforms
    for (const cubie of this.activeCubies) {
      this.pivotGroup.attach(cubie);
    }

    this.turnStartQuat.copy(this.pivotGroup.quaternion);

    const axisVec = config.axis === 'x' ? new THREE.Vector3(1, 0, 0)
                  : config.axis === 'y' ? new THREE.Vector3(0, 1, 0)
                  : new THREE.Vector3(0, 0, 1);

    this.turnTargetQuat.setFromAxisAngle(axisVec, config.angle);
  }

  private finishTurn() {
    if (!this.isTurning) return;

    // Apply exact target rotation
    this.pivotGroup.quaternion.copy(this.turnTargetQuat);
    this.pivotGroup.updateMatrixWorld(true);

    // Reattach cubies to rootGroup and snap positions & orientations
    for (const cubie of this.activeCubies) {
      this.rootGroup.attach(cubie);

      // Snap position to discrete grid
      cubie.position.x = Math.round(cubie.position.x / this.pitch) * this.pitch;
      cubie.position.y = Math.round(cubie.position.y / this.pitch) * this.pitch;
      cubie.position.z = Math.round(cubie.position.z / this.pitch) * this.pitch;

      cubie.updateMatrix();
    }

    this.pivotGroup.quaternion.identity();
    this.pivotGroup.updateMatrixWorld(true);
    this.activeCubies = [];
    this.isTurning = false;
    this.currentMove = null;
    this.currentMoveNotation = null;
    this.currentMoveProgress = 0;
  }

  public resetToSolved() {
    // If a turn was in progress, release active cubies back to rootGroup
    if (this.isTurning && this.activeCubies.length > 0) {
      for (const cubie of this.activeCubies) {
        this.rootGroup.attach(cubie);
      }
    }
    this.pivotGroup.quaternion.identity();
    this.pivotGroup.updateMatrixWorld(true);
    this.activeCubies = [];
    this.isTurning = false;
    this.currentMove = null;
    this.currentMoveNotation = null;
    this.currentMoveProgress = 0;

    // Reset all 27 cubies to their exact pristine solved state
    for (const state of this.initialCubieStates) {
      if (state.cubie.parent !== this.rootGroup) {
        this.rootGroup.attach(state.cubie);
      }
      state.cubie.position.copy(state.position);
      state.cubie.quaternion.copy(state.quaternion);
      state.cubie.updateMatrix();
    }
  }

  public restartChoreography() {
    this.resetToSolved();
    this.phase = 'SCRAMBLE';
    this.phaseElapsed = 0;
    this.moveIndex = 0;
    this.moveElapsed = 0;
    this.currentMoveNotation = null;
    this.currentMoveProgress = 0;
  }

  public update(dt: number) {
    const safeDt = Math.min(Math.max(dt, 0), 0.1);
    this.phaseElapsed += safeDt;

    // Sequence Choreography State Machine
    switch (this.phase) {
      case 'INITIAL_SOLVED': {
        if (this.phaseElapsed >= this.initialSolvedDuration) {
          this.phase = 'SCRAMBLE';
          this.phaseElapsed = 0;
          this.moveIndex = 0;
          this.moveElapsed = 0;
        }
        break;
      }

      case 'SCRAMBLE': {
        if (!this.isTurning && this.moveIndex < SCRAMBLE_MOVES.length) {
          this.startTurn(SCRAMBLE_MOVES[this.moveIndex]);
          this.moveElapsed = 0;
        }

        if (this.isTurning) {
          this.moveElapsed += safeDt;
          const rawP = Math.min(1.0, this.moveElapsed / this.moveDuration);
          this.currentMoveProgress = rawP;
          // Smooth cubic ease-in-out
          const easedP = rawP < 0.5 ? 4 * rawP * rawP * rawP : 1 - Math.pow(-2 * rawP + 2, 3) / 2;
          this.pivotGroup.quaternion.slerpQuaternions(this.turnStartQuat, this.turnTargetQuat, easedP);

          if (rawP >= 1.0) {
            this.finishTurn();
            this.moveIndex++;
            this.moveElapsed = 0;

            if (this.moveIndex >= SCRAMBLE_MOVES.length) {
              this.phase = 'PAUSE';
              this.phaseElapsed = 0;
            }
          }
        }
        break;
      }

      case 'PAUSE': {
        if (this.phaseElapsed >= this.pauseDuration) {
          this.phase = 'SOLVE';
          this.phaseElapsed = 0;
          this.moveIndex = 0;
          this.moveElapsed = 0;
        }
        break;
      }

      case 'SOLVE': {
        if (!this.isTurning && this.moveIndex < SOLVE_MOVES.length) {
          this.startTurn(SOLVE_MOVES[this.moveIndex]);
          this.moveElapsed = 0;
        }

        if (this.isTurning) {
          this.moveElapsed += safeDt;
          const rawP = Math.min(1.0, this.moveElapsed / this.moveDuration);
          this.currentMoveProgress = rawP;
          const easedP = rawP < 0.5 ? 4 * rawP * rawP * rawP : 1 - Math.pow(-2 * rawP + 2, 3) / 2;
          this.pivotGroup.quaternion.slerpQuaternions(this.turnStartQuat, this.turnTargetQuat, easedP);

          if (rawP >= 1.0) {
            this.finishTurn();
            this.moveIndex++;
            this.moveElapsed = 0;

            if (this.moveIndex >= SOLVE_MOVES.length) {
              // Exact requirement: After solving one full round, stop and remain in solved state
              this.resetToSolved();
              this.phase = 'SOLVED_HALTED';
              this.phaseElapsed = 0;
            }
          }
        }
        break;
      }

      case 'SOLVED_HALTED': {
        // Halted: Stay in restored solved state showing the restored picture clearly
        this.currentMoveNotation = null;
        this.currentMoveProgress = 0;
        break;
      }
    }
  }
}
