import React, { createContext, useContext, useState, useCallback } from 'react';
import { GameSettings, defaultSettings, GameMode, TimeControlOption, Difficulty, BoardTheme, PieceStyle } from '@/types/gameSettings';

interface GameSettingsContextType {
  settings: GameSettings;
  updateSettings: (updates: Partial<GameSettings>) => void;
  resetSettings: () => void;
  
  // Convenience setters
  setGameMode: (mode: GameMode) => void;
  setTimeControl: (time: TimeControlOption) => void;
  setDifficulty: (difficulty: Difficulty) => void;
  setBoardTheme: (theme: BoardTheme) => void;
  setPieceStyle: (style: PieceStyle) => void;
  setHighlightLegalMoves: (enabled: boolean) => void;
  setMasterSound: (enabled: boolean) => void;
  setMoveSound: (enabled: boolean) => void;
  setCaptureSound: (enabled: boolean) => void;
  setTipsEnabled: (enabled: boolean) => void;
}

const GameSettingsContext = createContext<GameSettingsContextType | null>(null);

export const GameSettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<GameSettings>(defaultSettings);

  const updateSettings = useCallback((updates: Partial<GameSettings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(defaultSettings);
  }, []);

  // Convenience setters
  const setGameMode = useCallback((mode: GameMode) => updateSettings({ gameMode: mode }), [updateSettings]);
  const setTimeControl = useCallback((time: TimeControlOption) => updateSettings({ timeControl: time }), [updateSettings]);
  const setDifficulty = useCallback((difficulty: Difficulty) => updateSettings({ difficulty }), [updateSettings]);
  const setBoardTheme = useCallback((theme: BoardTheme) => updateSettings({ boardTheme: theme }), [updateSettings]);
  const setPieceStyle = useCallback((style: PieceStyle) => updateSettings({ pieceStyle: style }), [updateSettings]);
  const setHighlightLegalMoves = useCallback((enabled: boolean) => updateSettings({ highlightLegalMoves: enabled }), [updateSettings]);
  const setMasterSound = useCallback((enabled: boolean) => updateSettings({ masterSound: enabled }), [updateSettings]);
  const setMoveSound = useCallback((enabled: boolean) => updateSettings({ moveSound: enabled }), [updateSettings]);
  const setCaptureSound = useCallback((enabled: boolean) => updateSettings({ captureSound: enabled }), [updateSettings]);
  const setTipsEnabled = useCallback((enabled: boolean) => updateSettings({ tipsEnabled: enabled }), [updateSettings]);

  return (
    <GameSettingsContext.Provider value={{
      settings,
      updateSettings,
      resetSettings,
      setGameMode,
      setTimeControl,
      setDifficulty,
      setBoardTheme,
      setPieceStyle,
      setHighlightLegalMoves,
      setMasterSound,
      setMoveSound,
      setCaptureSound,
      setTipsEnabled,
    }}>
      {children}
    </GameSettingsContext.Provider>
  );
};

export const useGameSettings = () => {
  const context = useContext(GameSettingsContext);
  if (!context) {
    throw new Error('useGameSettings must be used within a GameSettingsProvider');
  }
  return context;
};
