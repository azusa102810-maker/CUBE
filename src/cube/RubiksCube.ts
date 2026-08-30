import { 
  Vec3, Mat3, Cubie, Sticker, FaceName, MoveNotation 
} from '../types';
import { 
  mIdentity, mRotateAxis, mTransformVec, mMultiply 
} from '../utils/math3d';

export interface FaceColorDef {
  name: string;
  baseHex: string;
  rgb: [number, number, number];
  glow: string;
  specular: string;
}

export const FACE_COLORS: Record<FaceName, FaceColorDef> = {
  U: { 
    name: 'Top / Shiba', 
    baseHex: '#FFF8E1', 
    rgb: [255, 248, 225], 
    glow: 'rgba(255, 248, 225, 0.95)', 
    specular: '#FFFFFF' 
  }, // Top (+Y)
  D: { 
    name: 'Bottom / Arcade', 
    baseHex: '#F3E5F5', 
    rgb: [243, 229, 245], 
    glow: 'rgba(243, 229, 245, 0.95)', 
    specular: '#FFFFFF' 
  }, // Bottom (-Y)
  F: { 
    name: 'Front / Pixel Cat', 
    baseHex: '#F4F6FB', 
    rgb: [244, 246, 251], 
    glow: 'rgba(255, 255, 255, 0.98)', 
    specular: '#FFFFFF' 
  }, // Front (+Z)
  B: { 
    name: 'Back / Galaxy', 
    baseHex: '#E8EAF6', 
    rgb: [232, 234, 246], 
    glow: 'rgba(232, 234, 246, 0.95)', 
    specular: '#FFFFFF' 
  }, // Back (-Z)
  R: { 
    name: 'Right / Heart', 
    baseHex: '#FFEBEE', 
    rgb: [255, 235, 238], 
    glow: 'rgba(255, 235, 238, 0.95)', 
    specular: '#FFFFFF' 
  }, // Right (+X)
  L: { 
    name: 'Left / Lucky Duck', 
    baseHex: '#E0F7FA', 
    rgb: [224, 247, 250], 
    glow: 'rgba(224, 247, 250, 0.95)', 
    specular: '#FFFFFF' 
  }, // Left (-X)
};

export class RubiksCubeModel {
  cubies: Cubie[] = [];
  
  // Active animated turn
  activeMove: MoveNotation | null = null;
  activeTurnAngle = 0; // 0 to targetAngle
  activeTurnTargetAngle = 0;
  activeTurnAxis: Vec3 = [1, 0, 0];
  activeTurnFilter: (pos: Vec3) => boolean = () => false;

  constructor() {
    this.reset();
  }

  reset() {
    this.cubies = [];
    let idCounter = 0;
    const s = 0.44; // half-width of sticker
    const d = 0.47; // offset outward for sticker plane

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const stickers: Sticker[] = [];

          // Top (U, +Y)
          if (y === 1) {
            stickers.push({
              face: 'U',
              initialFace: 'U',
              color: FACE_COLORS.U.baseHex,
              glowColor: FACE_COLORS.U.glow,
              specularColor: FACE_COLORS.U.specular,
              sliceGridX: x + 1, // 0, 1, 2
              sliceGridY: z + 1, // 0, 1, 2
              localVertices: [
                [-s, d, -s],
                [s, d, -s],
                [s, d, s],
                [-s, d, s],
              ],
            });
          }

          // Bottom (D, -Y)
          if (y === -1) {
            stickers.push({
              face: 'D',
              initialFace: 'D',
              color: FACE_COLORS.D.baseHex,
              glowColor: FACE_COLORS.D.glow,
              specularColor: FACE_COLORS.D.specular,
              sliceGridX: x + 1,
              sliceGridY: 1 - z,
              localVertices: [
                [-s, -d, s],
                [s, -d, s],
                [s, -d, -s],
                [-s, -d, -s],
              ],
            });
          }

          // Front (F, +Z): Reference Pixel Cat!
          if (z === 1) {
            stickers.push({
              face: 'F',
              initialFace: 'F',
              color: FACE_COLORS.F.baseHex,
              glowColor: FACE_COLORS.F.glow,
              specularColor: FACE_COLORS.F.specular,
              sliceGridX: x + 1, // left: 0, center: 1, right: 2
              sliceGridY: 1 - y, // top: 0, middle: 1, bottom: 2
              localVertices: [
                [-s, s, d],
                [s, s, d],
                [s, -s, d],
                [-s, -s, d],
              ],
            });
          }

          // Back (B, -Z)
          if (z === -1) {
            stickers.push({
              face: 'B',
              initialFace: 'B',
              color: FACE_COLORS.B.baseHex,
              glowColor: FACE_COLORS.B.glow,
              specularColor: FACE_COLORS.B.specular,
              sliceGridX: 1 - x,
              sliceGridY: 1 - y,
              localVertices: [
                [s, s, -d],
                [-s, s, -d],
                [-s, -s, -d],
                [s, -s, -d],
              ],
            });
          }

          // Right (R, +X)
          if (x === 1) {
            stickers.push({
              face: 'R',
              initialFace: 'R',
              color: FACE_COLORS.R.baseHex,
              glowColor: FACE_COLORS.R.glow,
              specularColor: FACE_COLORS.R.specular,
              sliceGridX: 1 - z,
              sliceGridY: 1 - y,
              localVertices: [
                [d, s, s],
                [d, s, -s],
                [d, -s, -s],
                [d, -s, s],
              ],
            });
          }

          // Left (L, -X)
          if (x === -1) {
            stickers.push({
              face: 'L',
              initialFace: 'L',
              color: FACE_COLORS.L.baseHex,
              glowColor: FACE_COLORS.L.glow,
              specularColor: FACE_COLORS.L.specular,
              sliceGridX: z + 1,
              sliceGridY: 1 - y,
              localVertices: [
                [-d, s, -s],
                [-d, s, s],
                [-d, -s, s],
                [-d, -s, -s],
              ],
            });
          }

          this.cubies.push({
            id: idCounter++,
            initialPos: [x, y, z],
            pos: [x, y, z],
            rot: mIdentity(),
            stickers,
          });
        }
      }
    }
  }

  getMoveConfig(move: MoveNotation): {
    axis: Vec3;
    angle: number;
    filter: (pos: Vec3) => boolean;
  } {
    const halfPi = Math.PI / 2;
    switch (move) {
      case 'R':
        return {
          axis: [1, 0, 0],
          angle: -halfPi,
          filter: (p) => Math.round(p[0]) === 1,
        };
      case "R'":
        return {
          axis: [1, 0, 0],
          angle: halfPi,
          filter: (p) => Math.round(p[0]) === 1,
        };
      case 'L':
        return {
          axis: [-1, 0, 0],
          angle: -halfPi,
          filter: (p) => Math.round(p[0]) === -1,
        };
      case "L'":
        return {
          axis: [-1, 0, 0],
          angle: halfPi,
          filter: (p) => Math.round(p[0]) === -1,
        };
      case 'U':
        return {
          axis: [0, 1, 0],
          angle: -halfPi,
          filter: (p) => Math.round(p[1]) === 1,
        };
      case "U'":
        return {
          axis: [0, 1, 0],
          angle: halfPi,
          filter: (p) => Math.round(p[1]) === 1,
        };
      case 'D':
        return {
          axis: [0, -1, 0],
          angle: -halfPi,
          filter: (p) => Math.round(p[1]) === -1,
        };
      case "D'":
        return {
          axis: [0, -1, 0],
          angle: halfPi,
          filter: (p) => Math.round(p[1]) === -1,
        };
      case 'F':
        return {
          axis: [0, 0, 1],
          angle: -halfPi,
          filter: (p) => Math.round(p[2]) === 1,
        };
      case "F'":
        return {
          axis: [0, 0, 1],
          angle: halfPi,
          filter: (p) => Math.round(p[2]) === 1,
        };
      case 'B':
        return {
          axis: [0, 0, -1],
          angle: -halfPi,
          filter: (p) => Math.round(p[2]) === -1,
        };
      case "B'":
        return {
          axis: [0, 0, -1],
          angle: halfPi,
          filter: (p) => Math.round(p[2]) === -1,
        };
    }
  }

  startTurn(move: MoveNotation) {
    this.activeMove = move;
    const config = this.getMoveConfig(move);
    this.activeTurnAxis = config.axis;
    this.activeTurnTargetAngle = config.angle;
    this.activeTurnFilter = config.filter;
    this.activeTurnAngle = 0;
  }

  setTurnProgress(progress: number) {
    this.activeTurnAngle = this.activeTurnTargetAngle * progress;
  }

  finishTurn() {
    if (!this.activeMove) return;

    const rotMatrix = mRotateAxis(this.activeTurnAxis, this.activeTurnTargetAngle);

    for (const cubie of this.cubies) {
      if (this.activeTurnFilter(cubie.pos)) {
        // Rotate position
        const newPos = mTransformVec(rotMatrix, cubie.pos);
        cubie.pos = [
          Math.round(newPos[0]),
          Math.round(newPos[1]),
          Math.round(newPos[2]),
        ];
        // Rotate orientation
        cubie.rot = mMultiply(rotMatrix, cubie.rot);
      }
    }

    this.activeMove = null;
    this.activeTurnAngle = 0;
  }
}
