export type GameMode = 'solo' | 'friends';
export type TimeControlOption = '5min' | '10min' | 'unlimited';
export type Difficulty = '700' | '2000' | '3000' | 'grandmaster';
export type BoardTheme = 'classic' | 'wood' | 'emerald' | 'midnight';
export type PieceStyle = 'standard' | 'modern' | 'minimal';

export interface GameSettings {
  // Game Mode
  gameMode: GameMode;
  
  // Time Control
  timeControl: TimeControlOption;
  
  // Board Settings
  boardTheme: BoardTheme;
  pieceStyle: PieceStyle;
  highlightLegalMoves: boolean;
  
  // Sound Settings
  masterSound: boolean;
  moveSound: boolean;
  captureSound: boolean;
  
  // Tips & Hints
  tipsEnabled: boolean;
  
  // Difficulty (Solo Mode)
  difficulty: Difficulty;
}

export const defaultSettings: GameSettings = {
  gameMode: 'solo',
  timeControl: 'unlimited',
  boardTheme: 'classic',
  pieceStyle: 'standard',
  highlightLegalMoves: true,
  masterSound: true,
  moveSound: true,
  captureSound: true,
  tipsEnabled: true,
  difficulty: '2000',
};
