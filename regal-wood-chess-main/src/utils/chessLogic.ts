import { Piece, PieceColor, Position, Move, GameState } from '@/types/chess';
import { Difficulty } from '@/types/gameSettings';

// Piece values for move evaluation
const PIECE_VALUES: Record<string, number> = {
  pawn: 100,
  knight: 320,
  bishop: 330,
  rook: 500,
  queen: 900,
  king: 20000,
};

// Position tables for piece-square evaluation
const PAWN_TABLE = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5,  5, 10, 25, 25, 10,  5,  5],
  [0,  0,  0, 20, 20,  0,  0,  0],
  [5, -5,-10,  0,  0,-10, -5,  5],
  [5, 10, 10,-20,-20, 10, 10,  5],
  [0,  0,  0,  0,  0,  0,  0,  0]
];

const KNIGHT_TABLE = [
  [-50,-40,-30,-30,-30,-30,-40,-50],
  [-40,-20,  0,  0,  0,  0,-20,-40],
  [-30,  0, 10, 15, 15, 10,  0,-30],
  [-30,  5, 15, 20, 20, 15,  5,-30],
  [-30,  0, 15, 20, 20, 15,  0,-30],
  [-30,  5, 10, 15, 15, 10,  5,-30],
  [-40,-20,  0,  5,  5,  0,-20,-40],
  [-50,-40,-30,-30,-30,-30,-40,-50]
];

const BISHOP_TABLE = [
  [-20,-10,-10,-10,-10,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5, 10, 10,  5,  0,-10],
  [-10,  5,  5, 10, 10,  5,  5,-10],
  [-10,  0, 10, 10, 10, 10,  0,-10],
  [-10, 10, 10, 10, 10, 10, 10,-10],
  [-10,  5,  0,  0,  0,  0,  5,-10],
  [-20,-10,-10,-10,-10,-10,-10,-20]
];

// Evaluate a move and return a score (higher is better)
export const evaluateMove = (
  board: (Piece | null)[][],
  from: Position,
  to: Position,
  color: PieceColor
): number => {
  let score = 0;
  const piece = board[from.row][from.col];
  if (!piece) return 0;

  const targetPiece = board[to.row][to.col];
  
  // Capturing is good (value of captured piece)
  if (targetPiece) {
    score += PIECE_VALUES[targetPiece.type] * 10;
  }

  // Center control is good
  const centerDistance = Math.abs(to.row - 3.5) + Math.abs(to.col - 3.5);
  score += (7 - centerDistance) * 2;

  // Moving pieces forward is good
  const forwardBonus = color === 'white' ? (from.row - to.row) : (to.row - from.row);
  score += forwardBonus;

  return score;
};

// Get the best moves for the current position
export const getBestMoves = (
  board: (Piece | null)[][],
  selectedSquare: Position,
  legalMoves: Position[],
  color: PieceColor,
  topN: number = 3
): Position[] => {
  if (legalMoves.length === 0) return [];

  const scoredMoves = legalMoves.map(move => ({
    move,
    score: evaluateMove(board, selectedSquare, move, color),
  }));

  scoredMoves.sort((a, b) => b.score - a.score);
  return scoredMoves.slice(0, topN).map(sm => sm.move);
};

// Evaluate board position for a given color
export const evaluateBoard = (board: (Piece | null)[][], color: PieceColor): number => {
  let score = 0;
  
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece) continue;
      
      let pieceValue = PIECE_VALUES[piece.type];
      
      // Add positional bonus
      const tableRow = piece.color === 'white' ? row : 7 - row;
      if (piece.type === 'pawn') {
        pieceValue += PAWN_TABLE[tableRow][col];
      } else if (piece.type === 'knight') {
        pieceValue += KNIGHT_TABLE[tableRow][col];
      } else if (piece.type === 'bishop') {
        pieceValue += BISHOP_TABLE[tableRow][col];
      }
      
      if (piece.color === color) {
        score += pieceValue;
      } else {
        score -= pieceValue;
      }
    }
  }
  
  return score;
};

// AI move selection
export const getAIMove = (
  board: (Piece | null)[][],
  color: PieceColor,
  kingPositions: { white: Position; black: Position },
  difficulty: Difficulty
): { from: Position; to: Position } | null => {
  const allMoves: { from: Position; to: Position; score: number }[] = [];
  
  // Get all legal moves for AI
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.color === color) {
        const moves = getLegalMoves(board, { row, col }, kingPositions);
        moves.forEach(to => {
          // Simulate move and evaluate
          const tempBoard = board.map(r => [...r]);
          tempBoard[to.row][to.col] = tempBoard[row][col];
          tempBoard[row][col] = null;
          
          let score = evaluateBoard(tempBoard, color);
          
          // Add some randomness based on difficulty
          if (difficulty === '700') {
            score += (Math.random() - 0.5) * 600;
          } else if (difficulty === '2000') {
            score += (Math.random() - 0.5) * 200;
          } else if (difficulty === '3000') {
            score += (Math.random() - 0.5) * 50;
          } else {
            // Grandmaster: minimal randomness
            score += (Math.random() - 0.5) * 10;
          }
          
          allMoves.push({ from: { row, col }, to, score });
        });
      }
    }
  }
  
  if (allMoves.length === 0) return null;
  
  // Sort by score
  allMoves.sort((a, b) => b.score - a.score);
  
  // Select move based on difficulty
  let selectedIndex = 0;
  if (difficulty === '700') {
    // Pick from top 50% randomly
    selectedIndex = Math.floor(Math.random() * Math.max(1, Math.floor(allMoves.length / 2)));
  } else if (difficulty === '2000') {
    // Pick from top 3
    selectedIndex = Math.floor(Math.random() * Math.min(3, allMoves.length));
  } else if (difficulty === '3000') {
    // Pick from top 2
    selectedIndex = Math.floor(Math.random() * Math.min(2, allMoves.length));
  }
  // Grandmaster: always pick best move
  
  return allMoves[selectedIndex];
};

export const initialBoard = (): (Piece | null)[][] => {
  const board: (Piece | null)[][] = Array(8).fill(null).map(() => Array(8).fill(null));
  
  // Black pieces
  board[0] = [
    { type: 'rook', color: 'black' },
    { type: 'knight', color: 'black' },
    { type: 'bishop', color: 'black' },
    { type: 'queen', color: 'black' },
    { type: 'king', color: 'black' },
    { type: 'bishop', color: 'black' },
    { type: 'knight', color: 'black' },
    { type: 'rook', color: 'black' },
  ];
  board[1] = Array(8).fill(null).map(() => ({ type: 'pawn' as const, color: 'black' as const }));
  
  // White pieces
  board[6] = Array(8).fill(null).map(() => ({ type: 'pawn' as const, color: 'white' as const }));
  board[7] = [
    { type: 'rook', color: 'white' },
    { type: 'knight', color: 'white' },
    { type: 'bishop', color: 'white' },
    { type: 'queen', color: 'white' },
    { type: 'king', color: 'white' },
    { type: 'bishop', color: 'white' },
    { type: 'knight', color: 'white' },
    { type: 'rook', color: 'white' },
  ];
  
  return board;
};

export const isValidPosition = (pos: Position): boolean => {
  return pos.row >= 0 && pos.row < 8 && pos.col >= 0 && pos.col < 8;
};

export const getLegalMoves = (
  board: (Piece | null)[][],
  pos: Position,
  kingPositions: { white: Position; black: Position }
): Position[] => {
  const piece = board[pos.row][pos.col];
  if (!piece) return [];

  let moves: Position[] = [];

  switch (piece.type) {
    case 'pawn':
      moves = getPawnMoves(board, pos, piece.color);
      break;
    case 'knight':
      moves = getKnightMoves(board, pos, piece.color);
      break;
    case 'bishop':
      moves = getBishopMoves(board, pos, piece.color);
      break;
    case 'rook':
      moves = getRookMoves(board, pos, piece.color);
      break;
    case 'queen':
      moves = getQueenMoves(board, pos, piece.color);
      break;
    case 'king':
      moves = getKingMoves(board, pos, piece.color);
      break;
  }

  // Filter out moves that would put own king in check
  return moves.filter(move => !wouldBeInCheck(board, pos, move, piece.color, kingPositions));
};

const getPawnMoves = (board: (Piece | null)[][], pos: Position, color: PieceColor): Position[] => {
  const moves: Position[] = [];
  const direction = color === 'white' ? -1 : 1;
  const startRow = color === 'white' ? 6 : 1;

  // Forward move
  const forward: Position = { row: pos.row + direction, col: pos.col };
  if (isValidPosition(forward) && !board[forward.row][forward.col]) {
    moves.push(forward);

    // Double move from start
    if (pos.row === startRow) {
      const doubleForward: Position = { row: pos.row + 2 * direction, col: pos.col };
      if (!board[doubleForward.row][doubleForward.col]) {
        moves.push(doubleForward);
      }
    }
  }

  // Captures
  [-1, 1].forEach(offset => {
    const capture: Position = { row: pos.row + direction, col: pos.col + offset };
    if (isValidPosition(capture)) {
      const target = board[capture.row][capture.col];
      if (target && target.color !== color) {
        moves.push(capture);
      }
    }
  });

  return moves;
};

const getKnightMoves = (board: (Piece | null)[][], pos: Position, color: PieceColor): Position[] => {
  const moves: Position[] = [];
  const offsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1]
  ];

  offsets.forEach(([rowOffset, colOffset]) => {
    const newPos: Position = { row: pos.row + rowOffset, col: pos.col + colOffset };
    if (isValidPosition(newPos)) {
      const target = board[newPos.row][newPos.col];
      if (!target || target.color !== color) {
        moves.push(newPos);
      }
    }
  });

  return moves;
};

const getBishopMoves = (board: (Piece | null)[][], pos: Position, color: PieceColor): Position[] => {
  return getSlidingMoves(board, pos, color, [[-1, -1], [-1, 1], [1, -1], [1, 1]]);
};

const getRookMoves = (board: (Piece | null)[][], pos: Position, color: PieceColor): Position[] => {
  return getSlidingMoves(board, pos, color, [[-1, 0], [1, 0], [0, -1], [0, 1]]);
};

const getQueenMoves = (board: (Piece | null)[][], pos: Position, color: PieceColor): Position[] => {
  return getSlidingMoves(board, pos, color, [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1]
  ]);
};

const getKingMoves = (board: (Piece | null)[][], pos: Position, color: PieceColor): Position[] => {
  const moves: Position[] = [];
  const offsets = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1]
  ];

  offsets.forEach(([rowOffset, colOffset]) => {
    const newPos: Position = { row: pos.row + rowOffset, col: pos.col + colOffset };
    if (isValidPosition(newPos)) {
      const target = board[newPos.row][newPos.col];
      if (!target || target.color !== color) {
        moves.push(newPos);
      }
    }
  });

  return moves;
};

const getSlidingMoves = (
  board: (Piece | null)[][],
  pos: Position,
  color: PieceColor,
  directions: number[][]
): Position[] => {
  const moves: Position[] = [];

  directions.forEach(([rowDir, colDir]) => {
    let currentRow = pos.row + rowDir;
    let currentCol = pos.col + colDir;

    while (isValidPosition({ row: currentRow, col: currentCol })) {
      const target = board[currentRow][currentCol];
      
      if (!target) {
        moves.push({ row: currentRow, col: currentCol });
      } else {
        if (target.color !== color) {
          moves.push({ row: currentRow, col: currentCol });
        }
        break;
      }

      currentRow += rowDir;
      currentCol += colDir;
    }
  });

  return moves;
};

const wouldBeInCheck = (
  board: (Piece | null)[][],
  from: Position,
  to: Position,
  color: PieceColor,
  kingPositions: { white: Position; black: Position }
): boolean => {
  // Create temporary board with the move
  const tempBoard = board.map(row => [...row]);
  const piece = tempBoard[from.row][from.col];
  tempBoard[to.row][to.col] = piece;
  tempBoard[from.row][from.col] = null;

  // Update king position if moving king
  let kingPos = kingPositions[color];
  if (piece?.type === 'king') {
    kingPos = to;
  }

  return isPositionUnderAttack(tempBoard, kingPos, color);
};

export const isPositionUnderAttack = (
  board: (Piece | null)[][],
  pos: Position,
  color: PieceColor
): boolean => {
  const opponentColor = color === 'white' ? 'black' : 'white';

  // Check all opponent pieces
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.color === opponentColor) {
        const moves = getAttackingMoves(board, { row, col }, piece);
        if (moves.some(m => m.row === pos.row && m.col === pos.col)) {
          return true;
        }
      }
    }
  }

  return false;
};

const getAttackingMoves = (board: (Piece | null)[][], pos: Position, piece: Piece): Position[] => {
  // Similar to getLegalMoves but without check validation
  switch (piece.type) {
    case 'pawn':
      return getPawnAttacks(pos, piece.color);
    case 'knight':
      return getKnightMoves(board, pos, piece.color);
    case 'bishop':
      return getBishopMoves(board, pos, piece.color);
    case 'rook':
      return getRookMoves(board, pos, piece.color);
    case 'queen':
      return getQueenMoves(board, pos, piece.color);
    case 'king':
      return getKingMoves(board, pos, piece.color);
    default:
      return [];
  }
};

const getPawnAttacks = (pos: Position, color: PieceColor): Position[] => {
  const direction = color === 'white' ? -1 : 1;
  const attacks: Position[] = [];

  [-1, 1].forEach(offset => {
    const attack: Position = { row: pos.row + direction, col: pos.col + offset };
    if (isValidPosition(attack)) {
      attacks.push(attack);
    }
  });

  return attacks;
};

export const findKingPosition = (board: (Piece | null)[][], color: PieceColor): Position => {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece?.type === 'king' && piece.color === color) {
        return { row, col };
      }
    }
  }
  return { row: 0, col: 0 }; // Should never happen
};

export const hasLegalMoves = (board: (Piece | null)[][], color: PieceColor, kingPositions: { white: Position; black: Position }): boolean => {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.color === color) {
        const moves = getLegalMoves(board, { row, col }, kingPositions);
        if (moves.length > 0) {
          return true;
        }
      }
    }
  }
  return false;
};

// Convert move to algebraic notation
export const moveToAlgebraic = (move: Move, board: (Piece | null)[][]): string => {
  const files = 'abcdefgh';
  const ranks = '87654321';
  
  const piece = move.piece;
  const from = move.from;
  const to = move.to;
  
  let notation = '';
  
  // Piece letter (except pawns)
  if (piece.type !== 'pawn') {
    const pieceLetters: Record<string, string> = {
      king: 'K', queen: 'Q', rook: 'R', bishop: 'B', knight: 'N'
    };
    notation += pieceLetters[piece.type];
  }
  
  // Capture indicator
  if (move.capturedPiece) {
    if (piece.type === 'pawn') {
      notation += files[from.col];
    }
    notation += 'x';
  }
  
  // Destination square
  notation += files[to.col] + ranks[to.row];
  
  // Promotion
  if (move.promotedTo) {
    const promotionLetters: Record<string, string> = {
      queen: 'Q', rook: 'R', bishop: 'B', knight: 'N'
    };
    notation += '=' + promotionLetters[move.promotedTo];
  }
  
  return notation;
};
