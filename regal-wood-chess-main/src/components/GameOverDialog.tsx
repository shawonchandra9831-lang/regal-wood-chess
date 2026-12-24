import { Crown, Handshake } from 'lucide-react';
import { Button } from './ui/button';

interface GameOverDialogProps {
  isGameOver: boolean;
  gameOverReason?: string;
  onNewGame: () => void;
}

export const GameOverDialog = ({ isGameOver, gameOverReason, onNewGame }: GameOverDialogProps) => {
  if (!isGameOver || !gameOverReason) return null;

  const isResignation = gameOverReason.includes('resignation');
  const isDraw = gameOverReason.includes('Draw') || gameOverReason.includes('drawn');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="glass-panel p-6 sm:p-8 max-w-md w-full mx-4 text-center space-y-3 sm:space-y-4">
        <div className="flex justify-center mb-3 sm:mb-4">
          {isDraw ? (
            <Handshake className="w-12 h-12 sm:w-16 sm:h-16 text-accent" />
          ) : (
            <Crown className="w-12 h-12 sm:w-16 sm:h-16 text-primary" />
          )}
        </div>
        
        <h2 className="text-xl sm:text-2xl font-bold text-foreground">
          Game Over
        </h2>
        
        <p className="text-base sm:text-lg text-muted-foreground">
          {gameOverReason}
        </p>
        
        <Button 
          onClick={onNewGame}
          className="w-full mt-4 sm:mt-6"
          size="lg"
        >
          New Game
        </Button>
      </div>
    </div>
  );
};
