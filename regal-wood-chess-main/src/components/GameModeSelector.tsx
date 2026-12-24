import { Users, Cpu } from 'lucide-react';

export type GameMode = 'solo' | 'friends';

interface GameModeSelectorProps {
  selectedMode: GameMode;
  onModeSelect: (mode: GameMode) => void;
}

export const GameModeSelector = ({
  selectedMode,
  onModeSelect,
}: GameModeSelectorProps) => {
  return (
    <div className="glass-panel p-3 sm:p-4">
      <h3 className="text-sm font-semibold text-center mb-3">Game Mode</h3>
      
      <div className="flex gap-2 justify-center">
        <button
          onClick={() => onModeSelect('solo')}
          className={`control-button text-xs sm:text-sm px-3 sm:px-4 py-2 flex-1 ${
            selectedMode === 'solo' ? 'bg-primary/20 border-primary' : ''
          }`}
        >
          <Cpu className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 inline" />
          Solo
        </button>
        <button
          onClick={() => onModeSelect('friends')}
          className={`control-button text-xs sm:text-sm px-3 sm:px-4 py-2 flex-1 ${
            selectedMode === 'friends' ? 'bg-primary/20 border-primary' : ''
          }`}
        >
          <Users className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 inline" />
          With Friends
        </button>
      </div>
    </div>
  );
};
