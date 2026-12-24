import { useEffect, useState } from 'react';
import { Crown, AlertCircle } from 'lucide-react';

interface TurnNotificationProps {
  currentPlayer: 'white' | 'black';
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
}

export const TurnNotification = ({ currentPlayer, isCheck, isCheckmate, isStalemate }: TurnNotificationProps) => {
  const [show, setShow] = useState(false);
  const [prevPlayer, setPrevPlayer] = useState(currentPlayer);

  useEffect(() => {
    if (currentPlayer !== prevPlayer || isCheck || isCheckmate || isStalemate) {
      setShow(true);
      setPrevPlayer(currentPlayer);
      const timer = setTimeout(() => setShow(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [currentPlayer, isCheck, isCheckmate, isStalemate, prevPlayer]);

  const getMessage = () => {
    if (isCheckmate) {
      return {
        text: `Checkmate! ${currentPlayer === 'white' ? 'Black' : 'White'} Wins!`,
        icon: <Crown className="w-5 h-5" />,
        color: 'text-destructive'
      };
    }
    if (isStalemate) {
      return {
        text: 'Stalemate - Draw!',
        icon: <AlertCircle className="w-5 h-5" />,
        color: 'text-accent'
      };
    }
    if (isCheck) {
      return {
        text: `${currentPlayer === 'white' ? 'White' : 'Black'} to Move - King in Check!`,
        icon: <AlertCircle className="w-5 h-5" />,
        color: 'text-check-warning'
      };
    }
    return {
      text: `${currentPlayer === 'white' ? 'White' : 'Black'} to Move`,
      icon: null,
      color: 'text-foreground'
    };
  };

  const message = getMessage();

  return (
    <div
      className={`fixed top-4 sm:top-8 left-1/2 -translate-x-1/2 z-50 transition-all duration-500 px-2 ${
        show ? 'translate-y-0 opacity-100' : '-translate-y-20 opacity-0'
      }`}
    >
      <div className="glass-panel px-3 sm:px-6 py-2 sm:py-3 shadow-2xl backdrop-blur-lg">
        <div className={`flex items-center gap-2 sm:gap-3 font-semibold text-sm sm:text-lg ${message.color}`}>
          {message.icon}
          <span className="text-xs sm:text-base">{message.text}</span>
        </div>
      </div>
    </div>
  );
};
