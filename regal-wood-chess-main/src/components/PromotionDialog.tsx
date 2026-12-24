import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PieceType, PieceColor } from '@/types/chess';
import { ChessPiece } from './ChessPiece';

interface PromotionDialogProps {
  isOpen: boolean;
  color: PieceColor;
  onSelect: (pieceType: PieceType) => void;
}

export const PromotionDialog = ({ isOpen, color, onSelect }: PromotionDialogProps) => {
  const promotionOptions: PieceType[] = ['queen', 'rook', 'bishop', 'knight'];

  return (
    <Dialog open={isOpen}>
      <DialogContent className="promotion-dialog-animate sm:max-w-md bg-gradient-to-br from-card via-card to-card/95 backdrop-blur-xl border-2 border-primary/30 shadow-2xl shadow-primary/20">
        <DialogHeader>
          <DialogTitle className="text-center text-xl sm:text-2xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent animate-in fade-in duration-500">
            Promote Your Pawn
          </DialogTitle>
          <p className="text-center text-sm text-muted-foreground mt-2 animate-in fade-in duration-500 delay-100">
            Choose your new piece
          </p>
        </DialogHeader>
        <div className="grid grid-cols-4 gap-3 sm:gap-4 p-4">
          {promotionOptions.map((pieceType, index) => (
            <button
              key={pieceType}
              onClick={() => onSelect(pieceType)}
              className="group relative aspect-square flex items-center justify-center rounded-xl bg-gradient-to-br from-background/90 to-muted/90 border-2 border-border hover:border-primary transition-all duration-300 hover:scale-110 hover:shadow-2xl hover:shadow-primary/30 active:scale-95 animate-in fade-in zoom-in duration-300"
              style={{ animationDelay: `${index * 50}ms` }}
              title={`Promote to ${pieceType}`}
            >
              <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-primary/0 to-primary/0 group-hover:from-primary/15 group-hover:to-accent/15 transition-all duration-300" />
              <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{
                  background: 'radial-gradient(circle at center, hsl(var(--primary) / 0.2), transparent 70%)',
                  animation: 'pulse-glow 2s ease-in-out infinite',
                }}
              />
              <ChessPiece piece={{ type: pieceType, color }} size={60} />
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
