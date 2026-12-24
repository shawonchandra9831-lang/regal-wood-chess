import { Move } from '@/types/chess';
import { moveToAlgebraic } from '@/utils/chessLogic';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChessPiece } from './ChessPiece';

interface MoveHistoryPanelProps {
  moves: Move[];
}

export const MoveHistoryPanel = ({ moves }: MoveHistoryPanelProps) => {
  if (moves.length === 0) {
    return (
      <div className="glass-panel p-3 rounded-xl">
        <h3 className="text-sm font-semibold text-foreground mb-2">Move History</h3>
        <p className="text-xs text-muted-foreground">No moves yet</p>
      </div>
    );
  }

  // Group moves into pairs (white, black)
  const movePairs: { moveNumber: number; white?: Move; black?: Move }[] = [];
  
  for (let i = 0; i < moves.length; i += 2) {
    movePairs.push({
      moveNumber: Math.floor(i / 2) + 1,
      white: moves[i],
      black: moves[i + 1],
    });
  }

  return (
    <div className="glass-panel p-3 rounded-xl">
      <h3 className="text-sm font-semibold text-foreground mb-2">Move History</h3>
      <ScrollArea className="h-[200px] pr-2">
        <div className="space-y-1">
          {movePairs.map((pair, index) => (
            <div 
              key={index} 
              className="flex items-center gap-2 text-xs py-1 px-2 rounded hover:bg-secondary/30 transition-colors"
            >
              <span className="text-muted-foreground w-6 font-mono">{pair.moveNumber}.</span>
              
              {/* White's move */}
              {pair.white && (
                <div className="flex items-center gap-1 flex-1 min-w-0">
                  <span className="text-xs opacity-60">
                    <ChessPiece piece={pair.white.piece} size={14} />
                  </span>
                  <span className="text-foreground font-medium truncate">
                    {moveToAlgebraic(pair.white, [])}
                  </span>
                  {pair.white.capturedPiece && (
                    <span className="text-destructive text-[10px]">
                      ×<ChessPiece piece={pair.white.capturedPiece} size={12} />
                    </span>
                  )}
                </div>
              )}
              
              {/* Black's move */}
              {pair.black && (
                <div className="flex items-center gap-1 flex-1 min-w-0">
                  <span className="text-xs opacity-60">
                    <ChessPiece piece={pair.black.piece} size={14} />
                  </span>
                  <span className="text-foreground font-medium truncate">
                    {moveToAlgebraic(pair.black, [])}
                  </span>
                  {pair.black.capturedPiece && (
                    <span className="text-destructive text-[10px]">
                      ×<ChessPiece piece={pair.black.capturedPiece} size={12} />
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
};
