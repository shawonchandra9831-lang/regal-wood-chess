import { Piece } from '@/types/chess';

interface ChessPieceProps {
  piece: Piece;
  size?: number;
}

const pieceSymbols: Record<string, string> = {
  'white-king': '♔',
  'white-queen': '♕',
  'white-rook': '♖',
  'white-bishop': '♗',
  'white-knight': '♘',
  'white-pawn': '♙',
  'black-king': '♚',
  'black-queen': '♛',
  'black-rook': '♜',
  'black-bishop': '♝',
  'black-knight': '♞',
  'black-pawn': '♟',
};

export const ChessPiece = ({ piece, size = 48 }: ChessPieceProps) => {
  const key = `${piece.color}-${piece.type}`;
  const symbol = pieceSymbols[key];
  
  // Responsive size based on screen width
  const responsiveSize = typeof window !== 'undefined' && window.innerWidth < 640 ? size * 0.7 : size;

  return (
    <div
      className="select-none pointer-events-none relative"
      style={{
        fontSize: `${responsiveSize}px`,
        lineHeight: 1,
      }}
    >
      <span
        style={{
          color: piece.color === 'white' ? '#ffffff' : '#2d2d2d',
          textShadow: piece.color === 'white'
            ? `
              0 0 1px #000000,
              0 0 2px #000000,
              -1px -1px 0 #000000,
              1px -1px 0 #000000,
              -1px 1px 0 #000000,
              1px 1px 0 #000000,
              0 2px 4px rgba(0, 0, 0, 0.5)
            `
            : `
              0 0 1px #000000,
              0 0 2px #ffffff,
              -1px -1px 0 #000000,
              1px -1px 0 #000000,
              -1px 1px 0 #000000,
              1px 1px 0 #000000,
              0 2px 4px rgba(0, 0, 0, 0.3)
            `,
          fontWeight: 700,
          display: 'inline-block',
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        }}
      >
        {symbol}
      </span>
    </div>
  );
};
