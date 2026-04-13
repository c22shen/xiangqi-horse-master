import { BOARD_WIDTH, BOARD_HEIGHT } from './xiangqi';
import type { BoardState, Position } from './xiangqi';

export interface Level {
  id: number;
  title: string;
  description: string;
  setup: (board: BoardState) => { horsePos: Position, targetPositions: Position[] };
  objective: 'identify_all_moves' | 'reach_target';
  optimalMoves?: number;
}

export const LEVELS: Level[] = [
  {
    id: 1,
    title: "馬 的路徑 / THE HORSE'S PATH",
    description: "馬 (馬) 以 'L' 形移動。在空棋盤中找出所有 8 個可能的移動位置。\nThe horse moves in an 'L' shape. Identify all 8 possible moves on an empty board.",
    objective: 'identify_all_moves',
    setup: (board) => {
      const horsePos = { x: 4, y: 4 };
      board[4][4] = { type: 'horse', side: 'red', id: 'horse1' };
      return { horsePos, targetPositions: [] };
    }
  },
  {
    id: 2,
    title: "彆馬腿 / LIMPING THE LEG",
    description: "如果 馬 的第一步前方有棋子，它就不能向該方向移動。這被稱為 '彆馬腿'。找出 6 個可用的移動位置。\nIf a piece blocks the horse's first step, it cannot move that way. This is 'Limping the Leg'. Find the 6 valid moves.",
    objective: 'identify_all_moves',
    setup: (board) => {
      const horsePos = { x: 4, y: 4 };
      board[4][4] = { type: 'horse', side: 'red', id: 'horse1' };
      board[3][4] = { type: 'blocker', side: 'black', id: 'blocker1' };
      return { horsePos, targetPositions: [] };
    }
  },
  {
    id: 3,
    title: "多重障礙 / DOUBLE TROUBLE",
    description: "多個 兵 (兵) 正在阻擋 馬。你能找到所有有效的移動嗎？\nMultiple blockers are in the way. Can you find all valid vectors for the horse?",
    objective: 'identify_all_moves',
    setup: (board) => {
      const horsePos = { x: 4, y: 4 };
      board[4][4] = { type: 'horse', side: 'red', id: 'horse1' };
      board[3][4] = { type: 'blocker', side: 'black', id: 'blocker1' };
      board[4][3] = { type: 'blocker', side: 'black', id: 'blocker2' };
      return { horsePos, targetPositions: [] };
    }
  },
  {
    id: 4,
    title: "精準打擊 / SURGICAL STRIKE",
    description: "將 (將) 深藏在九宮之中。多個 兵 (兵) 守護著要道。隱藏引導，憑直覺尋找路徑！\nThe General is deep in the palace. Blockers guard the gates. Navigate the path without guidance!",
    objective: 'reach_target',
    optimalMoves: 6,
    setup: (board) => {
      const horsePos = { x: 0, y: 0 };
      const targetPos = { x: 4, y: 8 };
      board[0][0] = { type: 'horse', side: 'red', id: 'horse1' };
      board[8][4] = { type: 'target', side: 'black', id: 'target1' };
      
      board[2][1] = { type: 'blocker', side: 'black', id: 'b1' };
      board[1][2] = { type: 'blocker', side: 'black', id: 'b2' };
      board[4][3] = { type: 'blocker', side: 'black', id: 'b3' };
      board[3][4] = { type: 'blocker', side: 'black', id: 'b4' };
      board[6][4] = { type: 'blocker', side: 'black', id: 'b5' };
      board[7][3] = { type: 'blocker', side: 'black', id: 'b6' };
      
      return { horsePos, targetPositions: [targetPos] };
    }
  },
  {
    id: 5,
    title: "護衛掃除 / ELIMINATE GUARDS",
    description: "必須先掃除所有 兵 (兵)，才能直取 將 (將)！\nYou must capture all Guards (兵) before the General (將) is vulnerable!",
    objective: 'reach_target',
    optimalMoves: 12,
    setup: (board) => {
      const horsePos = { x: 4, y: 4 };
      board[4][4] = { type: 'horse', side: 'red', id: 'horse1' };
      board[8][4] = { type: 'target', side: 'black', id: 'target1' };
      
      // The Guards
      board[2][2] = { type: 'blocker', side: 'black', id: 'g1' };
      board[2][6] = { type: 'blocker', side: 'black', id: 'g2' };
      board[6][2] = { type: 'blocker', side: 'black', id: 'g3' };
      board[6][6] = { type: 'blocker', side: 'black', id: 'g4' };
      
      return { horsePos, targetPositions: [{x:4, y:8}] };
    }
  }
];

export function generateRandomScenario(board: BoardState): { horsePos: Position, targetPositions: Position[] } {
  const horseX = Math.floor(Math.random() * (BOARD_WIDTH - 4)) + 2;
  const horseY = Math.floor(Math.random() * (BOARD_HEIGHT - 4)) + 2;
  const horsePos = { x: horseX, y: horseY };
  board[horseY][horseX] = { type: 'horse', side: 'red', id: 'horse_rand' };

  const numBlockers = Math.floor(Math.random() * 4) + 1;
  const directions = [{x:0,y:1}, {x:0,y:-1}, {x:1,y:0}, {x:-1,y:0}];
  for (let i = 0; i < numBlockers; i++) {
    const dir = directions[Math.floor(Math.random() * directions.length)];
    const bx = horseX + dir.x;
    const by = horseY + dir.y;
    if (board[by][bx] === null) {
      board[by][bx] = { type: 'blocker', side: 'black', id: `blocker_rand_${i}` };
    }
  }

  return { horsePos, targetPositions: [] };
}
