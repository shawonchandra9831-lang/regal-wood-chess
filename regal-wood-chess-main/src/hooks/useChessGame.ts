import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { GameState, Position, Move, PieceType, Piece } from '@/types/chess';
import { GameSettings, TimeControlOption, GameMode, Difficulty } from '@/types/gameSettings';
import { useGameClock } from './useGameClock';
import {
  initialBoard,
  getLegalMoves,
  findKingPosition,
  isPositionUnderAttack,
  hasLegalMoves,
  getBestMoves,
  getAIMove,
} from '@/utils/chessLogic';

export type SavedGameSession = {
  gameState: GameState;
  timeControl: TimeControlOption;
  whiteTime: number | null;
  blackTime: number | null;
  isFlipped: boolean;
  assistMode: boolean;
  promotionState: { from: Position; to: Position } | null;
  historyIndex: number;
} | null;

const createInitialGameState = (): GameState => {
  const board = initialBoard();
  return {
    board,
    currentPlayer: 'white',
    selectedSquare: null,
    legalMoves: [],
    bestMoves: [],
    moveHistory: [],
    capturedPieces: { white: [], black: [] },
    isCheck: false,
    isCheckmate: false,
    isStalemate: false,
    isGameOver: false,
    kingPositions: {
      white: findKingPosition(board, 'white'),
      black: findKingPosition(board, 'black'),
    },
  };
};

const getTimeValues = (control: TimeControlOption) => {
  if (control === '5min') return { white: 300, black: 300 };
  if (control === '10min') return { white: 600, black: 600 };
  return { white: null, black: null };
};

export const useChessGame = (settings: GameSettings, savedSession?: SavedGameSession) => {
  const initialSession = savedSession ?? null;

  const [gameMode, setGameMode] = useState<GameMode>(initialSession ? settings.gameMode : settings.gameMode);
  const [timeControl, setTimeControl] = useState<TimeControlOption>(initialSession?.timeControl ?? settings.timeControl);
  const aiTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settingsRef = useRef(settings);
  const restoredSessionRef = useRef(Boolean(initialSession));

  // Keep settings ref updated
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const [gameState, setGameState] = useState<GameState>(initialSession?.gameState ?? createInitialGameState());
  const gameStateRef = useRef<GameState>(initialSession?.gameState ?? createInitialGameState());
  const { whiteTime, blackTime, resetClock } = useGameClock(timeControl, gameState.currentPlayer, gameState.isGameOver,
    loser => setGameState(prev => ({ ...prev, isGameOver: true,
      gameOverReason: `${loser === 'white' ? 'Black' : 'White'} wins on time!` })), initialSession ?? undefined);

  const [historyIndex, setHistoryIndex] = useState(initialSession?.historyIndex ?? -1);
  const historyIndexRef = useRef(initialSession?.historyIndex ?? -1);
  const [isFlipped, setIsFlipped] = useState(initialSession?.isFlipped ?? false);
  const [assistMode, setAssistMode] = useState(initialSession?.assistMode ?? false);
  const [promotionState, setPromotionState] = useState<{ from: Position; to: Position } | null>(initialSession?.promotionState ?? null);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Keep historyIndex ref in sync
  useEffect(() => {
    historyIndexRef.current = historyIndex;
  }, [historyIndex]);

  // Sound refs
  const moveSound = useRef<HTMLAudioElement | null>(null);
  const captureSound = useRef<HTMLAudioElement | null>(null);
  const clickSound = useRef<HTMLAudioElement | null>(null);

  // Initialize with settings for fresh games only
  useEffect(() => {
    if (restoredSessionRef.current) {
      restoredSessionRef.current = false;
      return;
    }

    setGameMode(settings.gameMode);
    setTimeControl(settings.timeControl);

    resetClock(settings.timeControl);
  }, [settings.gameMode, settings.timeControl]);

  useEffect(() => {
    // Create audio elements
    moveSound.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvDYijkIGWi77Oeafn9/fn9/fn9/f39/f39/f39/f39/');
    captureSound.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBgoaGZV9ZcJiln5NdMzBdoN3gr2QZBDqY2e/GdCEEKn3L8NuNOwcXZrrs6KFRDgtPp+LwtGAbBDmP1fDLeisFI3bF8N+PQQoRXLPp7KhTEgpJn9/zuGgiBS2A0O7aijcIGmu67ueegRANVKzm8bRfGwQ7ktXvzXsqBSR3xe/ejDwHGGe66+mgTw0NUrDl8bVgGwQ9k9bw0H4tBih5yO7eizgIGm266+ihUQ0NVLLl8rZgGwQ+lNfw0YAuBil7ye7eizgIHG267OqiUQ0OVbPl8rZhHARAldj/');
    clickSound.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACAf4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH8=');
  }, []);

  const playSound = useCallback((type: 'move' | 'capture' | 'click') => {
    const currentSettings = settingsRef.current;
    // Check if sounds are enabled
    if (!currentSettings.masterSound) return;
    if (type === 'move' && !currentSettings.moveSound) return;
    if (type === 'capture' && !currentSettings.captureSound) return;
    
    const sound = type === 'move' ? moveSound.current : type === 'capture' ? captureSound.current : clickSound.current;
    if (sound) {
      sound.currentTime = 0;
      sound.play().catch(() => {});
    }
  }, []);

  const makeMove = useCallback((from: Position, to: Position, promotedTo?: PieceType) => {
    setGameState(prev => {
      const piece = prev.board[from.row][from.col];
      if (!piece) return prev;

      // Check for pawn promotion
      if (piece.type === 'pawn' && !promotedTo) {
        const isPromotionRank = (piece.color === 'white' && to.row === 0) || (piece.color === 'black' && to.row === 7);
        if (isPromotionRank) {
          setPromotionState({ from, to });
          return prev;
        }
      }

      const capturedPiece = prev.board[to.row][to.col];
      const newBoard = prev.board.map(row => [...row]);
      
      const movingPiece = promotedTo ? { ...piece, type: promotedTo } : piece;
      newBoard[to.row][to.col] = movingPiece;
      newBoard[from.row][from.col] = null;

      // Update king position if king moved
      const newKingPositions = { ...prev.kingPositions };
      if (piece.type === 'king') {
        newKingPositions[piece.color] = to;
      }

      // Update captured pieces
      const newCapturedPieces = { ...prev.capturedPieces };
      if (capturedPiece) {
        newCapturedPieces[capturedPiece.color] = [...newCapturedPieces[capturedPiece.color], capturedPiece];
        playSound('capture');
      } else {
        playSound('move');
      }

      const nextPlayer = prev.currentPlayer === 'white' ? 'black' : 'white';
      const isCheck = isPositionUnderAttack(newBoard, newKingPositions[nextPlayer], nextPlayer);
      const hasLegal = hasLegalMoves(newBoard, nextPlayer, newKingPositions);

      const move: Move = {
        from,
        to,
        piece,
        capturedPiece,
        promotedTo,
      };

      return {
        board: newBoard,
        currentPlayer: nextPlayer,
        selectedSquare: null,
        legalMoves: [],
        bestMoves: [],
        moveHistory: [...prev.moveHistory.slice(0, historyIndexRef.current + 1), move],
        capturedPieces: newCapturedPieces,
        isCheck,
        isCheckmate: isCheck && !hasLegal,
        isStalemate: !isCheck && !hasLegal,
        isGameOver: (isCheck && !hasLegal) || (!isCheck && !hasLegal),
        gameOverReason: isCheck && !hasLegal 
          ? `${nextPlayer === 'white' ? 'Black' : 'White'} wins by checkmate!`
          : !isCheck && !hasLegal 
          ? 'Draw by stalemate!'
          : undefined,
        kingPositions: newKingPositions,
      };
    });

    setHistoryIndex(prev => {
      const next = prev + 1;
      historyIndexRef.current = next;
      return next;
    });

    // Auto-flip board in friends mode
    if (settingsRef.current.gameMode === 'friends') {
      setTimeout(() => setIsFlipped(prev => !prev), 300);
    }
  }, [playSound]);

  // AI Move effect
  useEffect(() => {
    if (aiTimeoutRef.current) {
      clearTimeout(aiTimeoutRef.current);
      aiTimeoutRef.current = null;
    }

    if (
      settingsRef.current.gameMode !== 'solo' ||
      gameState.currentPlayer !== 'black' ||
      gameState.isGameOver ||
      promotionState
    ) {
      return;
    }

    const delays: Record<Difficulty, number> = {
      '700': 500,
      '2000': 800,
      '3000': 1200,
      'grandmaster': 1500,
    };

    aiTimeoutRef.current = setTimeout(() => {
      const aiMove = getAIMove(
        gameState.board,
        'black',
        gameState.kingPositions,
        settingsRef.current.difficulty
      );

      if (aiMove) {
        makeMove(aiMove.from, aiMove.to);
      }

      aiTimeoutRef.current = null;
    }, delays[settingsRef.current.difficulty]);

    return () => {
      if (aiTimeoutRef.current) {
        clearTimeout(aiTimeoutRef.current);
        aiTimeoutRef.current = null;
      }
    };
  }, [gameState.currentPlayer, gameState.isGameOver, gameState.board, gameState.kingPositions, promotionState, makeMove]);

  const handlePromotion = useCallback((pieceType: PieceType) => {
    if (promotionState) {
      makeMove(promotionState.from, promotionState.to, pieceType);
      setPromotionState(null);
    }
  }, [promotionState, makeMove]);

  const handleSquareClick = useCallback((row: number, col: number) => {
    if (promotionState) return;

    playSound('click');

    const currentState = gameStateRef.current;
    if (currentState.isGameOver) return;

    if (settingsRef.current.gameMode === 'solo' && currentState.currentPlayer === 'black') {
      return;
    }

    const clickedPiece = currentState.board[row][col];

    if (currentState.selectedSquare) {
      const isLegal = currentState.legalMoves.some(m => m.row === row && m.col === col);

      if (isLegal) {
        makeMove(currentState.selectedSquare, { row, col });
        return;
      }

      if (clickedPiece && clickedPiece.color === currentState.currentPlayer) {
        const moves = getLegalMoves(currentState.board, { row, col }, currentState.kingPositions);
        const bestMoves = assistMode ? getBestMoves(currentState.board, { row, col }, moves, currentState.currentPlayer) : [];
        setGameState(prev => ({
          ...prev,
          selectedSquare: { row, col },
          legalMoves: moves,
          bestMoves,
        }));
        return;
      }

      setGameState(prev => ({
        ...prev,
        selectedSquare: null,
        legalMoves: [],
        bestMoves: [],
      }));
      return;
    }

    if (clickedPiece && clickedPiece.color === currentState.currentPlayer) {
      const moves = getLegalMoves(currentState.board, { row, col }, currentState.kingPositions);
      const bestMoves = assistMode ? getBestMoves(currentState.board, { row, col }, moves, currentState.currentPlayer) : [];
      setGameState(prev => ({
        ...prev,
        selectedSquare: { row, col },
        legalMoves: moves,
        bestMoves,
      }));
    }
  }, [makeMove, playSound, assistMode, promotionState]);

  const undo = useCallback(() => {
    if (historyIndexRef.current < 0) return;

    // In solo mode, undo two moves (player + AI)
    const currentIdx = historyIndexRef.current;
    const undoCount = settingsRef.current.gameMode === 'solo' && currentIdx >= 1 ? 2 : 1;
    const newIndex = Math.max(-1, currentIdx - undoCount);
    setHistoryIndex(newIndex);
    historyIndexRef.current = newIndex;

    setGameState(prev => {
      const board = initialBoard();
      const capturedPieces = { white: [] as Piece[], black: [] as Piece[] };
      let currentPlayer: 'white' | 'black' = 'white';

      // Replay moves up to newIndex
      for (let i = 0; i <= newIndex; i++) {
        const move = prev.moveHistory[i];
        if (!move || !move.to || !move.from) continue;

        board[move.to.row][move.to.col] = move.piece;
        board[move.from.row][move.from.col] = null;

        if (move.capturedPiece) {
          capturedPieces[move.capturedPiece.color].push(move.capturedPiece);
        }

        currentPlayer = currentPlayer === 'white' ? 'black' : 'white';
      }

      const kingPositions = {
        white: findKingPosition(board, 'white'),
        black: findKingPosition(board, 'black'),
      };

      const isCheck = isPositionUnderAttack(board, kingPositions[currentPlayer], currentPlayer);
      const hasLegal = hasLegalMoves(board, currentPlayer, kingPositions);

      return {
        ...prev,
        board,
        currentPlayer,
        capturedPieces,
        selectedSquare: null,
        legalMoves: [],
        bestMoves: [],
        kingPositions,
        isCheck,
        isCheckmate: isCheck && !hasLegal,
        isStalemate: !isCheck && !hasLegal,
        isGameOver: false,
        gameOverReason: undefined,
      };
    });
  }, []);

  const redo = useCallback(() => {
    if (historyIndexRef.current >= gameState.moveHistory.length - 1) return;

    const newIndex = historyIndexRef.current + 1;
    setHistoryIndex(newIndex);
    historyIndexRef.current = newIndex;

    setGameState(prev => {
      const move = prev.moveHistory[newIndex];
      if (!move || !move.to || !move.from) return prev;

      const newBoard = prev.board.map(row => [...row]);

      newBoard[move.to.row][move.to.col] = move.piece;
      newBoard[move.from.row][move.from.col] = null;

      const newCapturedPieces = { ...prev.capturedPieces };
      if (move.capturedPiece) {
        newCapturedPieces[move.capturedPiece.color] = [...newCapturedPieces[move.capturedPiece.color], move.capturedPiece];
      }

      const nextPlayer = prev.currentPlayer === 'white' ? 'black' : 'white';
      const kingPositions = {
        white: findKingPosition(newBoard, 'white'),
        black: findKingPosition(newBoard, 'black'),
      };

      const isCheck = isPositionUnderAttack(newBoard, kingPositions[nextPlayer], nextPlayer);
      const hasLegal = hasLegalMoves(newBoard, nextPlayer, kingPositions);

      return {
        ...prev,
        board: newBoard,
        currentPlayer: nextPlayer,
        capturedPieces: newCapturedPieces,
        selectedSquare: null,
        legalMoves: [],
        bestMoves: [],
        kingPositions,
        isCheck,
        isCheckmate: isCheck && !hasLegal,
        isStalemate: !isCheck && !hasLegal,
      };
    });
  }, [gameState.moveHistory.length]);

  const flip = useCallback(() => {
    setIsFlipped(prev => !prev);
  }, []);

  const resign = useCallback(() => {
    if (confirm('Are you sure you want to resign?')) {
      const winner = gameState.currentPlayer === 'white' ? 'Black' : 'White';
      setGameState(prev => ({
        ...prev,
        isGameOver: true,
        gameOverReason: `${winner} wins by resignation!`,
      }));
    }
  }, [gameState.currentPlayer]);

  const offerDraw = useCallback(() => {
    if (confirm('Are you sure you want to offer a draw?')) {
      setGameState(prev => ({
        ...prev,
        isGameOver: true,
        gameOverReason: 'Game drawn by agreement',
      }));
    }
  }, []);

  const toggleAssist = useCallback(() => {
    setAssistMode(prev => !prev);
  }, []);

  const handleTimeControlChange = useCallback((time: TimeControlOption) => {
    setTimeControl(time);
    resetClock(time);
  }, [resetClock]);

  const handleGameModeChange = useCallback((mode: GameMode) => {
    setGameMode(mode);
    if (mode === 'solo') {
      setIsFlipped(false);
    }
  }, []);

  const newGame = useCallback(() => {
    if (aiTimeoutRef.current) {
      clearTimeout(aiTimeoutRef.current);
      aiTimeoutRef.current = null;
    }

    const freshGameState = createInitialGameState();
    setGameState(freshGameState);
    setHistoryIndex(-1);
    historyIndexRef.current = -1;
    setPromotionState(null);
    setIsFlipped(false);

    resetClock(timeControl);
  }, [timeControl, resetClock]);

  return {
    gameState,
    handleSquareClick,
    undo,
    redo,
    flip,
    resign,
    offerDraw,
    toggleAssist,
    newGame,
    isFlipped,
    assistMode,
    canUndo: historyIndex >= 0,
    canRedo: historyIndex < gameState.moveHistory.length - 1,
    timeControl,
    whiteTime,
    blackTime,
    handleTimeControlChange,
    gameMode,
    handleGameModeChange,
    promotionState,
    handlePromotion,
    settings,
  };
};
