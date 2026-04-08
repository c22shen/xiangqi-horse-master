export type PieceType = 'horse' | 'blocker' | 'target';
export type Side = 'red' | 'black';

export interface Piece {
  type: PieceType;
  side: Side;
  id: string;
}

export interface Position {
  x: number; // 0-8
  y: number; // 0-9
}

export type BoardState = (Piece | null)[][];

export const BOARD_WIDTH = 9;
export const BOARD_HEIGHT = 10;

export function createEmptyBoard(): BoardState {
  return Array(BOARD_HEIGHT).fill(null).map(() => Array(BOARD_WIDTH).fill(null));
}

export function isValidHorseMove(from: Position, to: Position, board: BoardState): boolean {
  const dx = Math.abs(to.x - from.x);
  const dy = Math.abs(to.y - from.y);

  // Horse moves in an "L" shape: (1,2) or (2,1)
  if (!((dx === 1 && dy === 2) || (dx === 2 && dy === 1))) {
    return false;
  }

  // Check for blocking (limping the horse's leg)
  // If moving 2 steps vertically (dy=2), the blocker is at (from.x, from.y + sign(dy))
  // If moving 2 steps horizontally (dx=2), the blocker is at (from.x + sign(dx), from.y)
  
  let blockerX = from.x;
  let blockerY = from.y;

  if (dy === 2) {
    blockerY += (to.y - from.y) / 2;
  } else {
    blockerX += (to.x - from.x) / 2;
  }

  // Ensure blocker is within bounds (should always be if 'to' is within bounds)
  if (blockerX < 0 || blockerX >= BOARD_WIDTH || blockerY < 0 || blockerY >= BOARD_HEIGHT) {
    return false;
  }

  if (board[blockerY][blockerX] !== null) {
    return false; // Leg is blocked
  }

  return true;
}

export function getPossibleHorseMoves(from: Position, board: BoardState): Position[] {
  const moves: Position[] = [
    { x: from.x + 1, y: from.y + 2 },
    { x: from.x + 1, y: from.y - 2 },
    { x: from.x - 1, y: from.y + 2 },
    { x: from.x - 1, y: from.y - 2 },
    { x: from.x + 2, y: from.y + 1 },
    { x: from.x + 2, y: from.y - 1 },
    { x: from.x - 2, y: from.y + 1 },
    { x: from.x - 2, y: from.y - 1 },
  ];

  return moves.filter(move => 
    move.x >= 0 && move.x < BOARD_WIDTH && 
    move.y >= 0 && move.y < BOARD_HEIGHT && 
    isValidHorseMove(from, move, board)
  );
}
