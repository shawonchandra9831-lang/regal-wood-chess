import { Position, Piece } from '@/types/chess';
import { BoardTheme } from '@/types/gameSettings';
import { ChessPiece } from './ChessPiece';

interface ChessBoardProps {
  board: (Piece | null)[][];
  selectedSquare: Position | null;
  legalMoves: Position[];
  bestMoves: Position[];
  onSquareClick: (row: number, col: number) => void;
  isFlipped: boolean;
  isCheck: boolean;
  kingPositions: { white: Position; black: Position };
  currentPlayer: 'white' | 'black';
  boardTheme?: BoardTheme;
}

const boardThemes: Record<BoardTheme, { light: string; dark: string }> = {
  classic: { light: '#f0d9b5', dark: '#b58863' },
  wood: { light: '#deb887', dark: '#8b4513' },
  emerald: { light: '#eeeed2', dark: '#769656' },
  midnight: { light: '#c8c8c8', dark: '#4a4a4a' },
};

export const ChessBoard = ({
  board,
  selectedSquare,
  legalMoves,
  bestMoves,
  onSquareClick,
  isFlipped,
  isCheck,
  kingPositions,
  currentPlayer,
  boardTheme = 'classic',
}: ChessBoardProps) => {
  const displayBoard = isFlipped ? [...board].reverse().map(row => [...row].reverse()) : board;
  const theme = boardThemes[boardTheme];
  
  const getActualPosition = (displayRow: number, displayCol: number): Position => {
    if (isFlipped) {
      return { row: 7 - displayRow, col: 7 - displayCol };
    }
    return { row: displayRow, col: displayCol };
  };

  const isSquareSelected = (row: number, col: number): boolean => {
    if (!selectedSquare) return false;
    const actual = getActualPosition(row, col);
    return selectedSquare.row === actual.row && selectedSquare.col === actual.col;
  };

  const isLegalMove = (row: number, col: number): boolean => {
    const actual = getActualPosition(row, col);
    return legalMoves.some(m => m.row === actual.row && m.col === actual.col);
  };

  const isCapture = (row: number, col: number): boolean => {
    const actual = getActualPosition(row, col);
    return isLegalMove(row, col) && board[actual.row][actual.col] !== null;
  };

  const isKingInCheck = (row: number, col: number): boolean => {
    if (!isCheck) return false;
    const actual = getActualPosition(row, col);
    const kingPos = kingPositions[currentPlayer];
    return actual.row === kingPos.row && actual.col === kingPos.col;
  };

  const isBestMove = (row: number, col: number): boolean => {
    const actual = getActualPosition(row, col);
    return bestMoves.some(m => m.row === actual.row && m.col === actual.col);
  };

  return (
    <div 
      className="rounded-lg overflow-hidden w-full max-w-[95vw] sm:max-w-[90vmin] lg:max-w-[800px] mx-auto" 
      style={{ 
        aspectRatio: '1/1',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 30px rgba(0, 0, 0, 0.3)',
        border: `4px solid ${theme.dark}`,
      }}
    >
      <div className="grid grid-cols-8 gap-0 w-full h-full">
        {displayBoard.map((row, rowIndex) =>
          row.map((piece, colIndex) => {
            const isLight = (rowIndex + colIndex) % 2 === 0;
            const selected = isSquareSelected(rowIndex, colIndex);
            const legal = isLegalMove(rowIndex, colIndex);
            const capture = isCapture(rowIndex, colIndex);
            const kingCheck = isKingInCheck(rowIndex, colIndex);
            const bestMove = isBestMove(rowIndex, colIndex);

            return (
              <button
                key={`${rowIndex}-${colIndex}`}
                aria-label={`${String.fromCharCode(97 + getActualPosition(rowIndex, colIndex).col)}${8 - getActualPosition(rowIndex, colIndex).row}${piece ? ` ${piece.color} ${piece.type}` : ' empty'}`}
                onClick={() => {
                  const actual = getActualPosition(rowIndex, colIndex);
                  onSquareClick(actual.row, actual.col);
                }}
                className="relative aspect-square flex items-center justify-center transition-all duration-200 hover:brightness-105"
                style={{
                  backgroundColor: isLight ? theme.light : theme.dark,
                  boxShadow: selected
                    ? 'inset 0 0 0 4px hsl(var(--primary)), inset 0 0 20px hsl(var(--primary) / 0.3)'
                    : kingCheck
                    ? 'inset 0 0 0 4px hsl(var(--check-warning)), 0 0 24px hsl(var(--check-warning) / 0.6)'
                    : 'none',
                }}
              >
                {piece && (
                  <div className="relative z-10">
                    <ChessPiece piece={piece} size={window.innerWidth < 640 ? 40 : 52} />
                  </div>
                )}
                
                {/* Legal move indicator - Modern blue glow */}
                {legal && !capture && (
                  <div className="move-indicator" style={{
                    background: bestMove 
                      ? 'radial-gradient(circle, hsl(120 85% 55%), hsl(120 85% 45%))'
                      : 'radial-gradient(circle, hsl(var(--move-glow)), hsl(var(--move-indicator)))',
                  }} />
                )}
                
                {/* Capture indicator - Red pulsing glow */}
                {capture && (
                  <div className="capture-indicator" />
                )}

                {/* Best move extra glow */}
                {bestMove && !capture && (
                  <div 
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: 'radial-gradient(circle at center, hsl(120 85% 50% / 0.2), transparent 60%)',
                      animation: 'pulse-glow 2s ease-in-out infinite',
                    }}
                  />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
