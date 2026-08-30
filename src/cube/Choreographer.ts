import { AnimationPhase, MoveNotation } from '../types';
import { RubiksCubeModel } from './RubiksCube';
import { easeInOutCubic } from '../utils/math3d';

export const SCRAMBLE_MOVES: MoveNotation[] = [
  'R', 'U', "F'", 'D', "L'", 'B', "R'", "U'", 'F', "D'"
];

export const SOLVE_MOVES: MoveNotation[] = [
  'D', "F'", 'U', 'R', "B'", 'L', "D'", 'F', "U'", "R'"
];

export interface ChoreographerState {
  phase: AnimationPhase;
  phaseLabel: string;
  currentMove: MoveNotation | null;
  moveIndex: number; // 0 to 9 in current sequence
  totalMovesInPhase: number;
  moveProgress: number; // 0.0 to 1.0
  elapsedInPhase: number;
  isComplete: boolean;
  activeMoveList: MoveNotation[];
}

export class CubeChoreographer {
  cube: RubiksCubeModel;
  
  phase: AnimationPhase = AnimationPhase.INITIAL_SOLVED;
  phaseStartTime = 0;
  
  currentMoveIndex = 0;
  moveStartTime = 0;
  moveDuration = 0.50; // ~0.5s per turn as requested
  interMovePause = 0.06; // brief settle interval
  isTurning = false;

  private isStarted = false;
  private timelineStart = 0;

  constructor(cube: RubiksCubeModel) {
    this.cube = cube;
  }

  reset(timeNow: number = 0) {
    this.cube.reset();
    this.phase = AnimationPhase.INITIAL_SOLVED;
    this.timelineStart = timeNow;
    this.phaseStartTime = timeNow;
    this.currentMoveIndex = 0;
    this.moveStartTime = 0;
    this.isTurning = false;
    this.isStarted = true;
  }

  update(now: number): ChoreographerState {
    if (!this.isStarted) {
      this.reset(now);
    }

    const elapsedInPhase = now - this.phaseStartTime;

    switch (this.phase) {
      case AnimationPhase.INITIAL_SOLVED: {
        // (1) Show the solved cube slowly rotating for 2 seconds.
        if (elapsedInPhase >= 2.0) {
          this.phase = AnimationPhase.SCRAMBLE;
          this.phaseStartTime = now;
          this.currentMoveIndex = 0;
          this.isTurning = false;
          this.moveStartTime = now;
        }
        return {
          phase: AnimationPhase.INITIAL_SOLVED,
          phaseLabel: 'Solved State Inspection',
          currentMove: null,
          moveIndex: 0,
          totalMovesInPhase: 0,
          moveProgress: Math.min(1, elapsedInPhase / 2.0),
          elapsedInPhase,
          isComplete: false,
          activeMoveList: [],
        };
      }

      case AnimationPhase.SCRAMBLE: {
        // (2) Scramble it with exactly these 10 animated face turns
        return this.processMoveSequence(
          now, 
          SCRAMBLE_MOVES, 
          'Scrambling Phase', 
          AnimationPhase.PAUSE
        );
      }

      case AnimationPhase.PAUSE: {
        // (3) Pause 2 seconds.
        if (elapsedInPhase >= 2.0) {
          this.phase = AnimationPhase.SOLVE;
          this.phaseStartTime = now;
          this.currentMoveIndex = 0;
          this.isTurning = false;
          this.moveStartTime = now;
        }
        return {
          phase: AnimationPhase.PAUSE,
          phaseLabel: 'Scrambled Pause',
          currentMove: null,
          moveIndex: SCRAMBLE_MOVES.length,
          totalMovesInPhase: 0,
          moveProgress: Math.min(1, elapsedInPhase / 2.0),
          elapsedInPhase,
          isComplete: false,
          activeMoveList: SCRAMBLE_MOVES,
        };
      }

      case AnimationPhase.SOLVE: {
        // (4) Solve it with exactly these 10 animated face turns
        return this.processMoveSequence(
          now, 
          SOLVE_MOVES, 
          'Solving Choreography', 
          AnimationPhase.FINAL_SOLVED
        );
      }

      case AnimationPhase.FINAL_SOLVED: {
        // (5) End on the solved cube rotating slowly.
        return {
          phase: AnimationPhase.FINAL_SOLVED,
          phaseLabel: 'Solved Cube - Infinite Orbit',
          currentMove: null,
          moveIndex: SOLVE_MOVES.length,
          totalMovesInPhase: SOLVE_MOVES.length,
          moveProgress: 1.0,
          elapsedInPhase,
          isComplete: true,
          activeMoveList: SOLVE_MOVES,
        };
      }
    }
  }

  private processMoveSequence(
    now: number,
    moves: MoveNotation[],
    phaseLabel: string,
    nextPhase: AnimationPhase
  ): ChoreographerState {
    if (this.currentMoveIndex >= moves.length) {
      // Sequence completed, transition to next phase
      this.phase = nextPhase;
      this.phaseStartTime = now;
      return {
        phase: nextPhase,
        phaseLabel,
        currentMove: null,
        moveIndex: moves.length,
        totalMovesInPhase: moves.length,
        moveProgress: 1.0,
        elapsedInPhase: 0,
        isComplete: nextPhase === AnimationPhase.FINAL_SOLVED,
        activeMoveList: moves,
      };
    }

    const currentMove = moves[this.currentMoveIndex];
    const totalStepDuration = this.moveDuration + this.interMovePause;
    const moveElapsed = now - this.moveStartTime;

    if (!this.isTurning) {
      // Start turning
      this.cube.startTurn(currentMove);
      this.isTurning = true;
    }

    // Calculate normalized turn progress (0.0 -> 1.0 during moveDuration)
    const rawProgress = Math.min(1.0, Math.max(0.0, moveElapsed / this.moveDuration));
    const easedProgress = easeInOutCubic(rawProgress);

    this.cube.setTurnProgress(easedProgress);

    // If step completed (including pause)
    if (moveElapsed >= totalStepDuration) {
      this.cube.finishTurn();
      this.isTurning = false;
      this.currentMoveIndex++;
      this.moveStartTime = now;
    }

    return {
      phase: this.phase,
      phaseLabel,
      currentMove,
      moveIndex: this.currentMoveIndex,
      totalMovesInPhase: moves.length,
      moveProgress: rawProgress,
      elapsedInPhase: now - this.phaseStartTime,
      isComplete: false,
      activeMoveList: moves,
    };
  }
}
