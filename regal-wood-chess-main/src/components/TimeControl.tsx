import { Clock } from 'lucide-react';

export type TimeControlOption = '5min' | '10min' | 'unlimited';

interface TimeControlProps {
  selectedTime: TimeControlOption;
  onTimeSelect: (time: TimeControlOption) => void;
  whiteTime: number | null;
  blackTime: number | null;
  currentPlayer: 'white' | 'black';
}

const formatTime = (seconds: number): string => {
  seconds = Math.ceil(Math.max(0, seconds));
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const TimeControl = ({
  selectedTime,
  onTimeSelect,
  whiteTime,
  blackTime,
  currentPlayer,
}: TimeControlProps) => {
  return (
    <div className="glass-panel p-3 sm:p-4">
      <div className="flex items-center justify-center gap-2 mb-3">
        <Clock className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold">Time Control</h3>
      </div>
      
      <div className="flex gap-2 justify-center mb-3">
        <button
          onClick={() => onTimeSelect('5min')}
          className={`control-button text-xs px-3 py-1.5 ${
            selectedTime === '5min' ? 'bg-primary/20 border-primary' : ''
          }`}
        >
          5 min
        </button>
        <button
          onClick={() => onTimeSelect('10min')}
          className={`control-button text-xs px-3 py-1.5 ${
            selectedTime === '10min' ? 'bg-primary/20 border-primary' : ''
          }`}
        >
          10 min
        </button>
        <button
          onClick={() => onTimeSelect('unlimited')}
          className={`control-button text-xs px-3 py-1.5 ${
            selectedTime === 'unlimited' ? 'bg-primary/20 border-primary' : ''
          }`}
        >
          Unlimited
        </button>
      </div>

      {selectedTime !== 'unlimited' && whiteTime !== null && blackTime !== null && (
        <div className="flex justify-between gap-4 text-sm">
          <div className={`flex-1 text-center p-2 rounded ${
            currentPlayer === 'white' ? 'bg-primary/20 border border-primary' : 'bg-muted'
          }`}>
            <div className="text-xs text-muted-foreground mb-1">White</div>
            <div className={`font-mono font-bold ${whiteTime < 60 ? 'text-destructive' : ''}`}>
              {formatTime(whiteTime)}
            </div>
          </div>
          <div className={`flex-1 text-center p-2 rounded ${
            currentPlayer === 'black' ? 'bg-primary/20 border border-primary' : 'bg-muted'
          }`}>
            <div className="text-xs text-muted-foreground mb-1">Black</div>
            <div className={`font-mono font-bold ${blackTime < 60 ? 'text-destructive' : ''}`}>
              {formatTime(blackTime)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
