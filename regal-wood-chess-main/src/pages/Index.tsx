import { useState, useCallback, useRef, useEffect } from 'react';
import { ChessBoard } from '@/components/ChessBoard';
import { GameControls } from '@/components/GameControls';
import { CapturedPieces } from '@/components/CapturedPieces';
import { TurnNotification } from '@/components/TurnNotification';
import { GameOverDialog } from '@/components/GameOverDialog';
import { PromotionDialog } from '@/components/PromotionDialog';
import { TimeControl } from '@/components/TimeControl';
import { MusicPlayer } from '@/components/MusicPlayer';
import { PreGameSettings } from '@/components/PreGameSettings';
import { TipsButton } from '@/components/TipsButton';
import { MoveHistoryPanel } from '@/components/MoveHistoryPanel';
import { SplashScreen } from '@/components/SplashScreen';
import { MatchChat, ChatMessage } from '@/components/MatchChat';
import { useLocalChatConnection, LocalChatConnection } from '@/hooks/useLocalChatConnection';
import { GameSettingsProvider, useGameSettings } from '@/contexts/GameSettingsContext';
import { useChessGame } from '@/hooks/useChessGame';
import type { SavedGameSession } from '@/hooks/useChessGame';
import { RotateCcw, Settings } from 'lucide-react';

const GameScreen = ({ onBackToSettings, gameStateRef, messages, onLocalSend, clearMessages, localConnection }: {
  onBackToSettings: () => void; gameStateRef?: React.MutableRefObject<SavedGameSession>;
  messages: ChatMessage[]; onLocalSend: (content: string, sender: 'white' | 'black') => void; clearMessages: () => void;
  localConnection: LocalChatConnection;
}) => {
  const { settings } = useGameSettings();
  const {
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
    canUndo,
    canRedo,
    timeControl,
    whiteTime,
    blackTime,
    handleTimeControlChange,
    promotionState,
    handlePromotion,
  } = useChessGame(settings, gameStateRef?.current ?? null);
  const startNewGame = () => { clearMessages(); newGame(); };

  // Keep ref updated for save/restore functionality
  useEffect(() => {
    if (gameStateRef) {
      gameStateRef.current = {
        gameState,
        timeControl,
        whiteTime,
        blackTime,
        isFlipped,
        assistMode,
        promotionState,
        historyIndex: gameState.moveHistory.length - 1,
      };
    }
  }, [gameState, gameStateRef, timeControl, whiteTime, blackTime, isFlipped, assistMode, promotionState]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-2 sm:p-4 bg-gradient-to-br from-background via-background to-muted">
      <TurnNotification 
        currentPlayer={gameState.currentPlayer}
        isCheck={gameState.isCheck}
        isCheckmate={gameState.isCheckmate}
        isStalemate={gameState.isStalemate}
      />

      <GameOverDialog
        isGameOver={gameState.isGameOver}
        gameOverReason={gameState.gameOverReason}
        onNewGame={startNewGame}
      />

      <PromotionDialog
        isOpen={promotionState !== null}
        color={gameState.currentPlayer}
        onSelect={handlePromotion}
      />
      
      <div className="w-full max-w-6xl">
        {/* Header */}
        <div className="text-center mb-3 sm:mb-6">
          <div className="flex items-center justify-center gap-2 sm:gap-3 mb-2">
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              Luxury Chess
            </h1>
            <button
              onClick={startNewGame}
              className="control-button text-xs sm:text-sm px-3 py-2"
              title="New Game"
            >
              <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4 mr-1 inline" />
              <span className="hidden sm:inline">New Game</span>
            </button>
            <button
              onClick={onBackToSettings}
              className="control-button text-xs sm:text-sm px-3 py-2"
              title="Settings"
            >
              <Settings className="w-3 h-3 sm:w-4 sm:h-4" />
            </button>
            <MusicPlayer />
          </div>
          
          {/* Tips Button */}
          <div className="flex justify-center mt-2">
            <TipsButton 
              gameState={gameState}
              onToggleAssist={toggleAssist}
              assistMode={assistMode}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:gap-4">
          {/* Mobile Layout - Captured pieces at top */}
          <div className="flex sm:hidden justify-between gap-2">
            <div className="flex-1">
              <CapturedPieces pieces={gameState.capturedPieces.black} color="black" />
            </div>
            <div className="flex-1">
              <CapturedPieces pieces={gameState.capturedPieces.white} color="white" />
            </div>
          </div>

          {/* Desktop Layout - 3 column grid */}
          <div className="hidden sm:grid md:grid-cols-[1fr_auto_1fr] gap-4 items-start">
            {/* Left Side - White Captured & Move History */}
            <div className="flex flex-col gap-4">
              <CapturedPieces pieces={gameState.capturedPieces.white} color="white" />
              <MoveHistoryPanel moves={gameState.moveHistory} />
            </div>

            {/* Center - Chess Board */}
            <div className="flex justify-center">
              <ChessBoard
                board={gameState.board}
                selectedSquare={gameState.selectedSquare}
                legalMoves={settings.highlightLegalMoves ? gameState.legalMoves : []}
                bestMoves={settings.highlightLegalMoves ? gameState.bestMoves : []}
                onSquareClick={handleSquareClick}
                isFlipped={isFlipped}
                isCheck={gameState.isCheck}
                kingPositions={gameState.kingPositions}
                currentPlayer={gameState.currentPlayer}
                boardTheme={settings.boardTheme}
              />
            </div>

            {/* Right Side - Black Captured */}
            <div className="flex flex-col gap-4">
              <CapturedPieces pieces={gameState.capturedPieces.black} color="black" />
              <TimeControl
                selectedTime={timeControl}
                onTimeSelect={handleTimeControlChange}
                whiteTime={whiteTime}
                blackTime={blackTime}
                currentPlayer={gameState.currentPlayer}
              />
              {settings.gameMode === 'friends' && <MatchChat canSend localMessages={messages} onLocalSend={onLocalSend} localConnection={localConnection} />}
            </div>
          </div>

          {/* Mobile Board - Full Width */}
          <div className="sm:hidden flex justify-center">
            <ChessBoard
              board={gameState.board}
              selectedSquare={gameState.selectedSquare}
              legalMoves={settings.highlightLegalMoves ? gameState.legalMoves : []}
              bestMoves={settings.highlightLegalMoves ? gameState.bestMoves : []}
              onSquareClick={handleSquareClick}
              isFlipped={isFlipped}
              isCheck={gameState.isCheck}
              kingPositions={gameState.kingPositions}
              currentPlayer={gameState.currentPlayer}
              boardTheme={settings.boardTheme}
            />
          </div>
          
          {/* Mobile Move History */}
          <div className="sm:hidden">
            <MoveHistoryPanel moves={gameState.moveHistory} />
            {settings.gameMode === 'friends' && <div className="mt-3"><MatchChat canSend localMessages={messages} onLocalSend={onLocalSend} localConnection={localConnection} /></div>}
          </div>
        </div>

        {/* Game Settings and Controls */}
        <div className="mt-3 sm:mt-6 flex flex-col gap-3">
          <div className="flex justify-center sm:hidden">
            <TimeControl
              selectedTime={timeControl}
              onTimeSelect={handleTimeControlChange}
              whiteTime={whiteTime}
              blackTime={blackTime}
              currentPlayer={gameState.currentPlayer}
            />
          </div>
          <GameControls
            onUndo={undo}
            onRedo={redo}
            onFlip={flip}
            onResign={resign}
            onDraw={offerDraw}
            onToggleAssist={toggleAssist}
            canUndo={canUndo}
            canRedo={canRedo}
            assistMode={assistMode}
          />
        </div>
      </div>
    </div>
  );
};

const IndexContent = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [gameStarted, setGameStarted] = useState(false);
  const [hasPlayedBefore, setHasPlayedBefore] = useState(false);
  const lastGameStateRef = useRef<SavedGameSession>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const appendMessage = (content: string, sender: 'white' | 'black') => setMessages(prev => [...prev, {
    id: crypto.randomUUID(), user_id: sender, display_name: sender === 'white' ? 'White' : 'Black',
    content, created_at: new Date().toISOString(),
  }]);
  const localConnection = useLocalChatConnection(appendMessage);
  const onLocalSend = (content: string, sender: 'white' | 'black') => {
    appendMessage(content, sender);
    if (localConnection.status === 'Connected locally') localConnection.send(content, sender);
  };

  const handleSplashFinish = useCallback(() => setShowSplash(false), []);

  if (showSplash) {
    return <SplashScreen onFinish={handleSplashFinish} />;
  }

  if (!gameStarted) {
    return (
      <PreGameSettings
        onStartGame={() => {
          lastGameStateRef.current = null;
          setMessages([]);
          setGameStarted(true);
          setHasPlayedBefore(true);
        }}
        onResumeGame={hasPlayedBefore ? () => setGameStarted(true) : undefined}
        currentGameState={lastGameStateRef.current?.gameState ?? null}
      />
    );
  }

  return <GameScreen onBackToSettings={() => setGameStarted(false)} gameStateRef={lastGameStateRef}
    messages={messages} onLocalSend={onLocalSend} clearMessages={() => setMessages([])} localConnection={localConnection} />;
};

const Index = () => {
  return (
    <GameSettingsProvider>
      <IndexContent />
    </GameSettingsProvider>
  );
};

export default Index;
