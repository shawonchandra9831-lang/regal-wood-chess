import { Piece } from '@/types/chess';
import { ChessPiece } from './ChessPiece';

interface CapturedPiecesProps {
  pieces: Piece[];
  color: 'white' | 'black';
}

export const CapturedPieces = ({ pieces, color }: CapturedPiecesProps) => {
  return (
    <div className="glass-panel p-2 sm:p-3 min-h-[60px] sm:min-h-[80px]" style={{ backgroundColor: 'hsl(40, 20%, 50%)' }}>
      <div className="text-[10px] sm:text-xs font-medium mb-1 sm:mb-2 uppercase tracking-wider" style={{ color: 'hsl(0, 0%, 95%)' }}>
        {color === 'white' ? 'White' : 'Black'}
      </div>
      <div className="flex flex-wrap gap-0.5 sm:gap-1">
        {pieces.map((piece, index) => (
          <div key={index}>
            <ChessPiece piece={piece} size={20} />
          </div>
        ))}
      </div>
    </div>
  );
};
