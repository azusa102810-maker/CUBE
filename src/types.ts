export type Vec3 = [number, number, number];

export type Mat3 = [
  number, number, number,
  number, number, number,
  number, number, number
];

export type FaceName = 'U' | 'D' | 'F' | 'B' | 'R' | 'L';

export interface Sticker {
  face: FaceName;
  initialFace: FaceName;
  color: string;
  glowColor: string;
  specularColor: string;
  localVertices: Vec3[];
  sliceGridX: number; // 0, 1, 2
  sliceGridY: number; // 0, 1, 2
}

export interface Cubie {
  id: number;
  initialPos: Vec3;
  pos: Vec3;
  rot: Mat3;
  stickers: Sticker[];
}

export interface ProjectedPolygon {
  points: { x: number; y: number }[];
  depth: number;
  normalCam: Vec3;
  normalWorld: Vec3;
  centerCam: Vec3;
  face: FaceName;
  initialFace: FaceName;
  color: string;
  glowColor: string;
  specularColor: string;
  isSticker: boolean;
  cubieId: number;
  sliceGridX?: number;
  sliceGridY?: number;
}

export type MoveNotation = 
  | 'R' | "R'" | 'L' | "L'" 
  | 'U' | "U'" | 'D' | "D'" 
  | 'F' | "F'" | 'B' | "B'";

export enum AnimationPhase {
  INITIAL_SOLVED = 'INITIAL_SOLVED',
  SCRAMBLE = 'SCRAMBLE',
  PAUSE = 'PAUSE',
  SOLVE = 'SOLVE',
  FINAL_SOLVED = 'FINAL_SOLVED'
}

export interface SequenceStep {
  move: MoveNotation;
  index: number;
  total: number;
}

export type BackgroundStyle = 'studio_light' | 'obsidian_dark';
