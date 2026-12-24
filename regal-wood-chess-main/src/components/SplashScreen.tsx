import { useState, useEffect } from 'react';
import { Crown } from 'lucide-react';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen = ({ onFinish }: SplashScreenProps) => {
  const [progress, setProgress] = useState(0);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setFadeOut(true);
          setTimeout(onFinish, 600);
          return 100;
        }
        return prev + Math.random() * 15 + 5;
      });
    }, 200);

    return () => clearInterval(interval);
  }, [onFinish]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background transition-opacity duration-500 ${
        fadeOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-4 animate-fade-in">
        <div className="relative">
          <Crown className="w-20 h-20 sm:w-28 sm:h-28 text-primary animate-pulse" />
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: 'radial-gradient(circle, hsl(var(--primary) / 0.2), transparent 70%)',
              filter: 'blur(20px)',
            }}
          />
        </div>

        <h1 className="text-4xl sm:text-6xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
          Luxury Chess
        </h1>

        <p className="text-muted-foreground text-sm tracking-widest uppercase mt-2">
          Premium Chess Experience
        </p>
      </div>

      <div className="mt-12 w-64 sm:w-80">
        <div className="h-1 w-full rounded-full bg-secondary overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300 ease-out"
            style={{
              width: `${Math.min(progress, 100)}%`,
              background: 'linear-gradient(90deg, hsl(var(--primary)), hsl(var(--accent)))',
            }}
          />
        </div>
        <p className="text-center text-xs text-muted-foreground mt-3">
          {progress < 30
            ? 'Preparing board...'
            : progress < 60
            ? 'Loading pieces...'
            : progress < 90
            ? 'Setting up game...'
            : 'Ready!'}
        </p>
      </div>
    </div>
  );
};