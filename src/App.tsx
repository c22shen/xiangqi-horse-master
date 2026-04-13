import { useState, useEffect } from 'react';
import './App.css';
import Board from './components/Board';
import { createEmptyBoard, getPossibleHorseMoves } from './logic/xiangqi';
import type { Position, BoardState } from './logic/xiangqi';
import { LEVELS } from './logic/scenarios';
import type { Level } from './logic/scenarios';

interface LevelStat {
  levelId: number;
  errors: number;
  hints: number;
  score: number;
  efficiency?: number;
}

function App() {
  const [currentLevelIndex, setCurrentLevelIndex] = useState(0);
  const [board, setBoard] = useState<BoardState>(createEmptyBoard());
  const [horsePos, setHorsePos] = useState<Position>({ x: 0, y: 0 });
  const [score, setScore] = useState(0);
  const [identifiedMoves, setIdentifiedMoves] = useState<Position[]>([]);
  const [message, setMessage] = useState('');
  const [levelComplete, setLevelComplete] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [errorPos, setErrorPos] = useState<Position | null>(null);
  const [isErrorShake, setIsErrorShake] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [hintPos, setHintPos] = useState<Position | null>(null);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; isError: boolean }[]>([]);
  const [glitchActive, setGlitchActive] = useState(false);
  const [movesTaken, setMovesTaken] = useState(0);
  const [levelStats, setLevelStats] = useState<LevelStat[]>([]);
  const [currentLevelStats, setCurrentLevelStats] = useState({ errors: 0, hints: 0, initialScore: 0 });

  const currentLevel: Level = LEVELS[currentLevelIndex];

  useEffect(() => {
    loadLevel(currentLevelIndex);
  }, [currentLevelIndex]);

  const loadLevel = (index: number) => {
    const newBoard = createEmptyBoard();
    const { horsePos: startPos } = LEVELS[index].setup(newBoard);
    setBoard(newBoard);
    setHorsePos(startPos);
    setIdentifiedMoves([]);
    setMessage('');
    setLevelComplete(false);
    setGameOver(false);
    setErrorPos(null);
    setShowHints(false);
    setHintPos(null);
    setRipples([]);
    setGlitchActive(false);
    setMovesTaken(0);
    setCurrentLevelStats({ errors: 0, hints: 0, initialScore: score });
  };

  const possibleMoves = getPossibleHorseMoves(horsePos, board);

  const addRipple = (x: number, y: number, isError: boolean) => {
    const id = Date.now();
    setRipples(prev => [...prev, { id, x, y, isError }]);
    setTimeout(() => {
      setRipples(prev => prev.filter(r => r.id !== id));
    }, 600);
  };

  const toggleHints = () => {
    if (showHints || levelComplete || gameOver) return;

    // Filter out moves that have already been identified
    const remainingMoves = possibleMoves.filter(
      pm => !identifiedMoves.some(im => im.x === pm.x && im.y === pm.y)
    );

    if (remainingMoves.length === 0) return;
    
    // Pick ONE random move from the remaining ones
    const randomMove = remainingMoves[Math.floor(Math.random() * remainingMoves.length)];
    
    setScore(s => s - 100);
    setHintPos(randomMove);
    setShowHints(true);
    setCurrentLevelStats(prev => ({ ...prev, hints: prev.hints + 1 }));
    setMessage('SYSTEM: SINGLE VECTOR OVERLAY ACTIVATED (-100 PTS)');
    
    setTimeout(() => {
      setShowHints(false);
      setHintPos(null);
    }, 3000);
  };

  const triggerError = (pos: Position) => {
    setErrorPos(pos);
    setIsErrorShake(true);
    setScore(s => s - 50);
    setCurrentLevelStats(prev => ({ ...prev, errors: prev.errors + 1 }));
    setTimeout(() => {
      setErrorPos(null);
      setIsErrorShake(false);
    }, 500);
  };

  const handleSquareClick = (pos: Position) => {
    if (levelComplete || gameOver) return;

    const isPossible = possibleMoves.some(m => m.x === pos.x && m.y === pos.y);
    const alreadyIdentified = identifiedMoves.some(m => m.x === pos.x && m.y === pos.y);

    // Coordinate conversion for ripple (roughly based on SQUARE_SIZE and PADDING)
    const rippleX = 40 + pos.x * 60;
    const rippleY = 40 + pos.y * 60;
    addRipple(rippleX, rippleY, !isPossible);

    if (currentLevel.objective === 'identify_all_moves') {
      if (isPossible) {
        if (!alreadyIdentified) {
          const newIdentified = [...identifiedMoves, pos];
          setIdentifiedMoves(newIdentified);
          setScore(s => s + 10);
          setMessage('SYSTEM: OPTIMAL PATH DETECTED');

          if (newIdentified.length === possibleMoves.length) {
            setMessage('LEVEL CLEAR: SECTOR SECURED');

            setTimeout(() => {
              setLevelComplete(true);
              setScore(s => s + 50);

              // Record level stats
              const finalLevelScore = 50 + (newIdentified.length * 10) - (currentLevelStats.errors * 50) - (currentLevelStats.hints * 100);

              setLevelStats(prev => [...prev, {
                levelId: currentLevel.id,
                errors: currentLevelStats.errors,
                hints: currentLevelStats.hints,
                score: finalLevelScore
              }]);
            }, 600);
          }
          } else {
          setMessage('SYSTEM: COORDINATES ALREADY MAPPED');
        }
      } else {
        setMessage('ERROR: INVALID VECTOR');
        setGlitchActive(true);
        setTimeout(() => setGlitchActive(false), 300);
        triggerError(pos);
      }
    } else if (currentLevel.objective === 'reach_target') {
      if (isPossible) {
        const targetPiece = board[pos.y][pos.x];
        
        // Special logic for Sector 5: Must capture all blockers first
        if (currentLevel.id === 5 && targetPiece?.type === 'target') {
          const hasBlockers = board.some(row => row.some(p => p?.type === 'blocker'));
          if (hasBlockers) {
            setMessage('ERROR: GUARDS STILL ACTIVE. CLEAR PATH FIRST.');
            setGlitchActive(true);
            setTimeout(() => setGlitchActive(false), 300);
            triggerError(pos);
            return;
          }
        }

        setMovesTaken(prev => prev + 1);
        const newBoard = [...board.map(row => [...row])];
        newBoard[horsePos.y][horsePos.x] = null;
        newBoard[pos.y][pos.x] = { type: 'horse', side: 'red', id: 'horse1' };
        
        setBoard(newBoard);
        setHorsePos(pos);
        
        if (targetPiece?.type === 'target') {
          let bonus = 100;
          let isPerfect = false;
          let efficiencyScore = 100;
          
          if (currentLevel.optimalMoves) {
            const actualMoves = movesTaken + 1;
            const efficiency = Math.min(1, currentLevel.optimalMoves / actualMoves);
            isPerfect = actualMoves <= currentLevel.optimalMoves;
            bonus = Math.round(100 * efficiency);
            efficiencyScore = Math.round(efficiency * 100);
            setMessage(isPerfect ? `MISSION SUCCESS: PERFECT SYNC (+${bonus})` : `MISSION SUCCESS: TARGET ACQUIRED (+${bonus} EFFICIENCY)`);
          } else {
            setScore(s => s + 100);
            setMessage('MISSION SUCCESS: TARGET ACQUIRED');
          }

          setScore(s => s + bonus);

          // Record level stats
          const finalLevelScore = bonus - (currentLevelStats.errors * 50) - (currentLevelStats.hints * 100);
          
          setTimeout(() => {
            setLevelComplete(true);
            setLevelStats(prev => [...prev, {
              levelId: currentLevel.id,
              errors: currentLevelStats.errors,
              hints: currentLevelStats.hints,
              score: finalLevelScore,
              efficiency: efficiencyScore
            }]);
          }, 600);
        } else if (targetPiece?.type === 'blocker') {
          setMessage('GUARD ELIMINATED.');
          setScore(s => s + 20); 
        } else {
          setMessage('UNIT ADVANCING...');
        }
      } else {
        setMessage('ERROR: MOVEMENT BLOCKED OR INVALID');
        setGlitchActive(true);
        setTimeout(() => setGlitchActive(false), 300);
        triggerError(pos);
      }
    }
  };

  const nextLevel = () => {
    if (currentLevelIndex < LEVELS.length - 1) {
      setCurrentLevelIndex(currentLevelIndex + 1);
    } else {
      setGameOver(true);
      setLevelComplete(false);
    }
  };

  const restartGame = () => {
    setScore(0);
    setCurrentLevelIndex(0);
    setLevelStats([]);
    loadLevel(0);
  };

  const getGrade = (score: number) => {
    if (score >= 600) return { grade: 'S', label: 'SHEN (神)', message: 'FLAWLESS EXECUTION. GOD OF THE HORSE.', range: '600+' };
    if (score >= 500) return { grade: 'A', label: 'MASTER (大師)', message: 'SUPREME SKILL. NEARLY FLAWLESS.', range: '500-599' };
    if (score >= 350) return { grade: 'B', label: 'SOLDIER (兵)', message: 'PATH SECURED. STEADY PROGRESS.', range: '350-499' };
    return { grade: 'C', label: 'RECRUIT (新兵)', message: 'CRITICAL FAILURE. DRILL REQUIRED.', range: '< 350' };
  };

  const finalResult = getGrade(score);

  return (
    <div className="App">
      <h1>象棋 馬 Master</h1>
      
      <div className="game-info">
        <div className="stats">
          <span>[ SECTOR {currentLevel.id} ] {currentLevel.title}</span>
          <span>SCORE: {score}</span>
        </div>
        
        {currentLevel.objective === 'identify_all_moves' ? (
          <div style={{ marginBottom: '20px' }}>
            <div className="progress-container">
              <div 
                className="progress-bar" 
                style={{ width: `${(identifiedMoves.length / (possibleMoves.length || 1)) * 100}%` }}
              />
            </div>
            <div className="progress-text">
              DATA SYNC: {Math.round((identifiedMoves.length / (possibleMoves.length || 1)) * 100)}%
            </div>
          </div>
        ) : currentLevel.optimalMoves ? (
          <div style={{ marginBottom: '20px' }}>
            <div className="progress-container">
              <div 
                className={`progress-bar efficiency ${movesTaken <= currentLevel.optimalMoves ? 'perfect' : ''}`} 
                style={{ width: `${Math.min(100, (currentLevel.optimalMoves / Math.max(currentLevel.optimalMoves, movesTaken)) * 100)}%` }}
              />
            </div>
            <div className="progress-text" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>GOAL: {currentLevel.optimalMoves} MOVES</span>
              <span>EFFICIENCY: {Math.round(Math.min(100, (currentLevel.optimalMoves / Math.max(currentLevel.optimalMoves, movesTaken)) * 100))}%</span>
            </div>
          </div>
        ) : null}

        <p className="description">{currentLevel.description}</p>
        <div className={`message ${isErrorShake ? 'error-shake' : ''}`}>
          {message || '> STANDBY for input...'}
        </div>
        {!levelComplete && !gameOver && (
          <button className="hint-btn" onClick={toggleHints} disabled={showHints}>
            {showHints ? '[ OVERLAY ACTIVE ]' : '[ ACCESS TACTICAL HINTS ]'}
          </button>
        )}
      </div>

      <div className="board-container">
        {ripples.map(r => (
          <div 
            key={r.id} 
            className={`ripple ${r.isError ? 'error' : ''}`} 
            style={{ left: r.x - 25, top: r.y - 25, width: 50, height: 50 }}
          />
        ))}
        <div className={glitchActive ? 'glitch-active' : ''}>
          <Board 
            board={board} 
            onSquareClick={handleSquareClick} 
            highlightedSquares={identifiedMoves}
            possibleMoves={showHints && hintPos ? [hintPos] : []}
            errorPos={errorPos}
            ripples={ripples}
          />
        </div>
        
        {levelComplete && (
          <div className="level-overlay">
            <h2>SECTOR CLEAR</h2>
            <button className="overlay-btn" onClick={nextLevel}>
              {currentLevelIndex < LEVELS.length - 1 ? 'NEXT SECTOR' : 'FINISH MISSION'}
            </button>
          </div>
        )}
      </div>

      {gameOver && (
        <div className="level-overlay game-over fullscreen">
          <div className="debrief-container">
            <div className="debrief-header">
              <div className="grade-badge-container">
                <div className="grade-badge">{finalResult.grade}</div>
                <h2 className="grade-label">{finalResult.label}</h2>
              </div>
              
              <div className="final-score-section">
                <p className="final-score-label">FINAL SCORE</p>
                <p className="final-score">{score}</p>
              </div>
            </div>
            
            <div className="grade-ladder">
              {['C', 'B', 'A', 'S'].map(g => {
                const gr = getGrade(g === 'S' ? 600 : g === 'A' ? 500 : g === 'B' ? 350 : 0);
                return (
                  <div key={g} className={`ladder-item ${finalResult.grade === g ? 'active' : ''}`}>
                    {g} ({gr.range})
                  </div>
                );
              })}
            </div>

            <div className="table-container">
              <table className="debrief-table">
                <thead>
                  <tr>
                    <th>SECTOR</th>
                    <th>ERRORS</th>
                    <th>HINTS</th>
                    <th>EFFICIENCY</th>
                    <th>PTS</th>
                  </tr>
                </thead>
                <tbody>
                  {levelStats.map(stat => (
                    <tr key={stat.levelId}>
                      <td>SECTOR {stat.levelId}</td>
                      <td className={stat.errors > 0 ? 'warning' : 'perfect'}>{stat.errors}</td>
                      <td className={stat.hints > 0 ? 'warning' : 'perfect'}>{stat.hints}</td>
                      <td className={stat.efficiency && stat.efficiency < 100 ? 'warning' : 'perfect'}>
                        {stat.efficiency ? `${stat.efficiency}%` : '100%'}
                      </td>
                      <td>{stat.score > 0 ? '+' : ''}{stat.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="congrats-text">{finalResult.message}</p>
            <button className="overlay-btn restart" onClick={restartGame}>
              REPLAY JOURNEY
            </button>
          </div>
        </div>
      )}

      {!gameOver && (
        <div className="legend">
          <div><span className="dot red"></span> 馬</div>
          <div><span className="dot black"></span> 兵</div>
          <div><span className="dot target"></span> 將</div>
        </div>
      )}
    </div>
  );
}

export default App;
