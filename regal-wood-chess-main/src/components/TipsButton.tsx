import { useState, useEffect } from 'react';
import { Lightbulb, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useGameSettings } from '@/contexts/GameSettingsContext';
import { GameState } from '@/types/chess';
import { cn } from '@/lib/utils';

interface TipsButtonProps {
  gameState: GameState;
  onToggleAssist: () => void;
  assistMode: boolean;
}

const chessTips = [
  "Control the center of the board early in the game.",
  "Develop your knights and bishops before moving the same piece twice.",
  "Castle early to protect your king and connect your rooks.",
  "Don't move your queen out too early - it can be chased by enemy pieces.",
  "Knights are stronger in closed positions, bishops in open positions.",
  "Look for pins, forks, and skewers - these tactics win material.",
  "When ahead in material, trade pieces. When behind, avoid trades.",
  "Rooks belong on open files and the 7th rank.",
  "A passed pawn is a powerful asset in the endgame.",
  "Always check if your king is safe before making a move.",
  "Doubled pawns are usually a weakness.",
  "The knight on the rim is dim - keep knights centralized.",
  "When in doubt, make a move that improves your worst-placed piece.",
  "Watch out for back-rank mate threats.",
  "In the endgame, the king becomes a fighting piece - activate it!",
];

export const TipsButton = ({ gameState, onToggleAssist, assistMode }: TipsButtonProps) => {
  const { settings } = useGameSettings();
  const [showTip, setShowTip] = useState(false);
  const [currentTip, setCurrentTip] = useState('');

  // Auto-close tip after 5 seconds
  useEffect(() => {
    if (showTip) {
      const timer = setTimeout(() => setShowTip(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [showTip]);

  // Always render the component, but show disabled state if tips are off
  const handleShowTip = () => {
    if (!settings.tipsEnabled) return;
    
    // Generate contextual tip based on game state
    let tip = '';
    
    if (gameState.isCheck) {
      tip = "Your king is in check! You must block, capture, or move the king.";
    } else if (gameState.moveHistory.length < 4) {
      tip = "Opening tip: Focus on controlling the center and developing your pieces.";
    } else if (gameState.moveHistory.length < 10) {
      tip = "Development phase: Try to castle and connect your rooks before attacking.";
    } else {
      // Random tip
      tip = chessTips[Math.floor(Math.random() * chessTips.length)];
    }
    
    setCurrentTip(tip);
    setShowTip(true);
  };

  return (
    <div className="relative">
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleShowTip}
          disabled={!settings.tipsEnabled}
          className={cn(
            "bg-secondary/80 backdrop-blur-sm border-border hover:bg-secondary",
            showTip && "border-primary text-primary",
            !settings.tipsEnabled && "opacity-50 cursor-not-allowed"
          )}
        >
          <Lightbulb className="w-4 h-4 mr-1" />
          Tip
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onToggleAssist}
          disabled={!settings.tipsEnabled}
          className={cn(
            "bg-secondary/80 backdrop-blur-sm border-border hover:bg-secondary",
            assistMode && "border-primary bg-primary/10 text-primary",
            !settings.tipsEnabled && "opacity-50 cursor-not-allowed"
          )}
        >
          <Lightbulb className={cn("w-4 h-4 mr-1", assistMode && "text-primary")} />
          {assistMode ? 'Hints On' : 'Hints'}
        </Button>
      </div>

      {/* Tip Popup */}
      {showTip && settings.tipsEnabled && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 sm:w-80 p-4 rounded-xl bg-background/95 backdrop-blur-sm border border-primary/30 shadow-xl shadow-primary/10 animate-fade-in z-50">
          <button
            onClick={() => setShowTip(false)}
            className="absolute top-2 right-2 p-1 rounded-full hover:bg-secondary/50 transition-colors"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
          <div className="flex items-start gap-3">
            <Lightbulb className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
            <p className="text-sm text-foreground leading-relaxed pr-4">{currentTip}</p>
          </div>
        </div>
      )}
    </div>
  );
};
