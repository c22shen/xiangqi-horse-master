import React from 'react';
import { BOARD_WIDTH, BOARD_HEIGHT } from '../logic/xiangqi';
import type { BoardState, Position, Piece as XiangqiPiece } from '../logic/xiangqi';

interface BoardProps {
  board: BoardState;
  onSquareClick: (pos: Position) => void;
  highlightedSquares?: Position[];
  possibleMoves?: Position[];
  errorPos?: Position | null;
  ripples?: { id: number; x: number; y: number; isError: boolean }[];
}

const SQUARE_SIZE = 60;
const PADDING = 40;

const Board: React.FC<BoardProps> = ({ board, onSquareClick, highlightedSquares = [], possibleMoves = [], errorPos, ripples = [] }) => {
  const width = (BOARD_WIDTH - 1) * SQUARE_SIZE + 2 * PADDING;
  const height = (BOARD_HEIGHT - 1) * SQUARE_SIZE + 2 * PADDING;

  const renderGrid = () => {
    const lines = [];
    const color = "rgba(0, 210, 255, 0.4)";
    
    // Vertical lines
    for (let x = 0; x < BOARD_WIDTH; x++) {
      if (x === 0 || x === BOARD_WIDTH - 1) {
        lines.push(
          <line key={`v-${x}`} x1={PADDING + x * SQUARE_SIZE} y1={PADDING} x2={PADDING + x * SQUARE_SIZE} y2={PADDING + 9 * SQUARE_SIZE} stroke={color} strokeWidth="2" />
        );
      } else {
        lines.push(<line key={`v-${x}-top`} x1={PADDING + x * SQUARE_SIZE} y1={PADDING} x2={PADDING + x * SQUARE_SIZE} y2={PADDING + 4 * SQUARE_SIZE} stroke={color} strokeWidth="1" />);
        lines.push(<line key={`v-${x}-bottom`} x1={PADDING + x * SQUARE_SIZE} y1={PADDING + 5 * SQUARE_SIZE} x2={PADDING + x * SQUARE_SIZE} y2={PADDING + 9 * SQUARE_SIZE} stroke={color} strokeWidth="1" />);
      }
    }

    // Horizontal lines
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      lines.push(<line key={`h-${y}`} x1={PADDING} y1={PADDING + y * SQUARE_SIZE} x2={PADDING + 8 * SQUARE_SIZE} y2={PADDING + y * SQUARE_SIZE} stroke={color} strokeWidth="1" />);
    }

    // Palace X marks
    const drawX = (x: number, y: number, key: string) => (
      <g key={key} stroke={color} strokeWidth="1">
        <line x1={PADDING + x * SQUARE_SIZE} y1={PADDING + y * SQUARE_SIZE} x2={PADDING + (x + 2) * SQUARE_SIZE} y2={PADDING + (y + 2) * SQUARE_SIZE} />
        <line x1={PADDING + (x + 2) * SQUARE_SIZE} y1={PADDING + y * SQUARE_SIZE} x2={PADDING + x * SQUARE_SIZE} y2={PADDING + (y + 2) * SQUARE_SIZE} />
      </g>
    );
    lines.push(drawX(3, 0, 'top-x'));
    lines.push(drawX(3, 7, 'bottom-x'));

    return lines;
  };

  const isHighlighted = (x: number, y: number) => highlightedSquares.some(s => s.x === x && s.y === y);
  const isPossibleMove = (x: number, y: number) => possibleMoves.some(s => s.x === x && s.y === y);
  const isError = (x: number, y: number) => errorPos?.x === x && errorPos?.y === y;

  return (
    <div className="board-container">
      <svg 
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', maxWidth: width }}
      >
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2.5" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        <rect width={width} height={height} fill="#0d0e25" rx="10" />
        <rect x={PADDING - 10} y={PADDING - 10} width={(BOARD_WIDTH-1)*SQUARE_SIZE + 20} height={(BOARD_HEIGHT-1)*SQUARE_SIZE + 20} fill="none" stroke="rgba(0, 210, 255, 0.2)" strokeWidth="2" rx="5" />
        
        {renderGrid()}

        <text x={width/2 - 90} y={PADDING + 4.5 * SQUARE_SIZE + 8} fontSize="24" fill="rgba(0, 210, 255, 0.6)" fontFamily="serif" style={{ letterSpacing: '20px' }}>楚河</text>
        <text x={width/2 + 40} y={PADDING + 4.5 * SQUARE_SIZE + 8} fontSize="24" fill="rgba(0, 210, 255, 0.6)" fontFamily="serif" style={{ letterSpacing: '20px' }}>漢界</text>

        {board.map((row, y) => 
          row.map((piece, x) => {
            const cx = PADDING + x * SQUARE_SIZE;
            const cy = PADDING + y * SQUARE_SIZE;
            
            return (
              <g key={`${x}-${y}`} onClick={() => onSquareClick({x, y})} style={{ cursor: 'pointer' }}>
                <circle cx={cx} cy={cy} r={25} fill="transparent" />
                
                {isPossibleMove(x, y) && (
                  <circle cx={cx} cy={cy} r={8} fill="rgba(57, 255, 20, 0.3)" filter="url(#glow)">
                    <animate attributeName="r" values="6;10;6" dur="2s" repeatCount="indefinite" />
                  </circle>
                )}

                {isHighlighted(x, y) && (
                  <circle cx={cx} cy={cy} r={28} fill="none" stroke="#00d2ff" strokeWidth="2" filter="url(#glow)" strokeDasharray="4 2" />
                )}

                {isError(x, y) && (
                  <g>
                    <circle cx={cx} cy={cy} r={30} fill="rgba(255, 0, 127, 0.2)" stroke="#ff007f" strokeWidth="2">
                      <animate attributeName="opacity" values="1;0" dur="0.5s" repeatCount="1" />
                    </circle>
                    <line x1={cx-10} y1={cy-10} x2={cx+10} y2={cy+10} stroke="#ff007f" strokeWidth="3" />
                    <line x1={cx+10} y1={cy-10} x2={cx-10} y2={cy+10} stroke="#ff007f" strokeWidth="3" />
                  </g>
                )}

                {piece && (
                  <Piece piece={piece} x={cx} y={cy} />
                )}
              </g>
            );
          })
        )}

        {ripples.map(r => (
          <circle 
            key={r.id} 
            cx={r.x} 
            cy={r.y} 
            r={25} 
            className={`svg-ripple ${r.isError ? 'error' : ''}`}
          />
        ))}
      </svg>
    </div>
  );
};

const Piece: React.FC<{ piece: XiangqiPiece, x: number, y: number }> = ({ piece, x, y }) => {
  const isHorse = piece.type === 'horse';
  const isTarget = piece.type === 'target';
  const primaryColor = isHorse ? '#00d2ff' : (isTarget ? '#39ff14' : '#ff007f');
  const glowColor = primaryColor;
  
  let char = '';
  if (piece.type === 'horse') char = '馬';
  if (piece.type === 'blocker') char = '兵';
  if (piece.type === 'target') char = '將';

  return (
    <g filter="url(#glow)">
      <circle cx={x} cy={y} r={22} fill="#0d0e25" />
      <circle cx={x} cy={y} r={22} fill="none" stroke={primaryColor} strokeWidth="2" />
      <circle cx={x} cy={y} r={18} fill="none" stroke={primaryColor} strokeWidth="1" opacity="0.5" />
      
      <text 
        x={x} 
        y={y + 8} 
        textAnchor="middle" 
        fill={primaryColor} 
        fontSize="22" 
        fontWeight="bold"
        style={{ pointerEvents: 'none', filter: `drop-shadow(0 0 5px ${glowColor})` }}
      >
        {char}
      </text>

      {isHorse && (
        <circle cx={x} cy={y} r={24} fill="none" stroke={primaryColor} strokeWidth="1" opacity="0.3">
           <animate attributeName="r" values="22;26;22" dur="3s" repeatCount="indefinite" />
           <animate attributeName="opacity" values="0.3;0.1;0.3" dur="3s" repeatCount="indefinite" />
        </circle>
      )}
    </g>
  );
};

export default Board;
