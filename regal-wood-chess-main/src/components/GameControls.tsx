import { Undo2, Redo2, RotateCcw, Flag, FlipVertical2, Lightbulb } from 'lucide-react';

interface GameControlsProps {
  onUndo: () => void;
  onRedo: () => void;
  onFlip: () => void;
  onResign: () => void;
  onDraw: () => void;
  onToggleAssist: () => void;
  canUndo: boolean;
  canRedo: boolean;
  assistMode: boolean;
}

export const GameControls = ({
  onUndo,
  onRedo,
  onFlip,
  onResign,
  onDraw,
  onToggleAssist,
  canUndo,
  canRedo,
  assistMode,
}: GameControlsProps) => {
  return (
    <div className="glass-panel p-2 sm:p-4">
      <div className="flex flex-wrap gap-1.5 sm:gap-2 justify-center">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="control-button text-xs sm:text-sm px-2 sm:px-4 py-1.5 sm:py-2 disabled:opacity-30 disabled:cursor-not-allowed"
          title="Undo Move"
        >
          <Undo2 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-1.5 inline" />
          <span className="hidden xs:inline">Undo</span>
        </button>

        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="control-button text-xs sm:text-sm px-2 sm:px-4 py-1.5 sm:py-2 disabled:opacity-30 disabled:cursor-not-allowed"
          title="Redo Move"
        >
          <Redo2 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-1.5 inline" />
          <span className="hidden xs:inline">Redo</span>
        </button>

        <button
          onClick={onFlip}
          className="control-button text-xs sm:text-sm px-2 sm:px-4 py-1.5 sm:py-2"
          title="Flip Board"
        >
          <FlipVertical2 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-1.5 inline" />
          <span className="hidden xs:inline">Flip</span>
        </button>

        <button
          onClick={onToggleAssist}
          className={`control-button text-xs sm:text-sm px-2 sm:px-4 py-1.5 sm:py-2 ${assistMode ? 'bg-primary/20 border-primary' : ''}`}
          title="Toggle Assist Mode"
        >
          <Lightbulb className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-1.5 inline" />
          <span className="hidden xs:inline">Assist</span>
        </button>

        <button
          onClick={onDraw}
          className="control-button text-xs sm:text-sm px-2 sm:px-4 py-1.5 sm:py-2"
          title="Offer Draw"
        >
          <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-1.5 inline" />
          <span className="hidden xs:inline">Draw</span>
        </button>

        <button
          onClick={onResign}
          className="control-button text-xs sm:text-sm px-2 sm:px-4 py-1.5 sm:py-2 border-destructive/50 text-destructive hover:bg-destructive/10"
          title="Resign Game"
        >
          <Flag className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-1.5 inline" />
          <span className="hidden xs:inline">Resign</span>
        </button>
      </div>
    </div>
  );
};
