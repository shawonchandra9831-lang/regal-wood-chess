import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, Cpu, Clock, Infinity as InfinityIcon, Volume2, VolumeX, Lightbulb, 
  Play, Settings, Palette, Crown, Zap, Target, ChevronRight,
  Save, History, Database as DatabaseIcon, Globe
} from 'lucide-react';
import { useGameSettings } from '@/contexts/GameSettingsContext';
import { GameMode, TimeControlOption, Difficulty, BoardTheme, PieceStyle } from '@/types/gameSettings';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { MatchHistoryModal } from '@/components/MatchHistoryModal';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { UserMenu } from '@/components/UserMenu';
import type { GameState } from '@/types/chess';
import type { Database as SupabaseDatabase } from '@/integrations/supabase/types';

interface PreGameSettingsProps {
  onStartGame: () => void;
  onResumeGame?: () => void;
  currentGameState?: GameState | null;
}

export const PreGameSettings = ({ onStartGame, onResumeGame, currentGameState }: PreGameSettingsProps) => {
  const {
    settings,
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
  } = useGameSettings();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'game' | 'board' | 'sound' | 'tips' | 'data'>('game');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [creatingMatch, setCreatingMatch] = useState(false);

  const handlePlayOnline = async () => {
    if (!user) {
      toast.info('Sign in to play online');
      navigate('/auth');
      return;
    }
    setCreatingMatch(true);
    const time = settings.timeControl === '5min' ? 300 : settings.timeControl === '10min' ? 600 : 1800;
    const { data, error } = await supabase.from('online_matches').insert({
      host_id: user.id,
      time_control: time,
      white_time: time,
      black_time: time,
    }).select('id').single();
    setCreatingMatch(false);
    if (error || !data) {
      toast.error('Could not create match');
      return;
    }
    navigate(`/match/${data.id}`);
  };

  const handleSaveGame = async () => {
    if (!currentGameState) {
      toast.error('No active game to save');
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.from('saved_games').insert({
        game_name: `Game ${new Date().toLocaleDateString()}`,
        game_mode: settings.gameMode,
        board_state: JSON.parse(JSON.stringify(currentGameState.board)),
        move_history: JSON.parse(JSON.stringify(currentGameState.moveHistory || [])),
        current_player: currentGameState.currentPlayer || 'white',
        total_moves: currentGameState.moveHistory?.length || 0,
        result: currentGameState.isGameOver ? (currentGameState.gameOverReason?.includes('white') ? 'white' : currentGameState.gameOverReason?.includes('black') ? 'black' : 'draw') : null,
      });
      if (error) throw error;
      toast.success('Game saved successfully!');
    } catch (e) {
      toast.error('Failed to save game');
    }
    setSaving(false);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-background via-background to-muted">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <UserMenu />
      </div>
      <div className="w-full max-w-2xl animate-fade-in">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-3">
            <Crown className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
            <h1 className="text-3xl sm:text-5xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              Luxury Chess
            </h1>
          </div>
          <p className="text-muted-foreground text-sm sm:text-base">Configure your game settings</p>
        </div>

        {/* Settings Card */}
        <div className="glass-panel p-4 sm:p-6 rounded-2xl border border-border/50 shadow-2xl">
          {/* Tab Navigation */}
          <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
            {[
              { id: 'game', label: 'Game', icon: Settings },
              { id: 'board', label: 'Board', icon: Palette },
              { id: 'sound', label: 'Sound', icon: Volume2 },
              { id: 'tips', label: 'Tips', icon: Lightbulb },
              { id: 'data', label: 'Data', icon: DatabaseIcon },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-200 whitespace-nowrap",
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                    : "bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <tab.icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="min-h-[320px]">
            {/* Game Settings Tab */}
            {activeTab === 'game' && (
              <div className="space-y-6 animate-fade-in">
                {/* Game Mode */}
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" />
                    Game Mode
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <OptionButton
                      selected={settings.gameMode === 'solo'}
                      onClick={() => setGameMode('solo')}
                      icon={Cpu}
                      label="Solo"
                      description="Play against AI"
                    />
                    <OptionButton
                      selected={settings.gameMode === 'friends'}
                      onClick={() => setGameMode('friends')}
                      icon={Users}
                      label="With Friends"
                      description="Local multiplayer"
                    />
                  </div>
                </div>

                {/* Time Control */}
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" />
                    Time Control
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    {(['5min', '10min', 'unlimited'] as TimeControlOption[]).map((time) => (
                      <button
                        key={time}
                        onClick={() => setTimeControl(time)}
                        className={cn(
                          "flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all duration-200",
                          settings.timeControl === time
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border/50 bg-secondary/30 text-muted-foreground hover:border-primary/50 hover:bg-secondary/50"
                        )}
                      >
                        {time === 'unlimited' ? (
                          <InfinityIcon className="w-5 h-5 mb-1" />
                        ) : (
                          <Clock className="w-5 h-5 mb-1" />
                        )}
                        <span className="text-sm font-medium">
                          {time === '5min' ? '5 min' : time === '10min' ? '10 min' : 'Unlimited'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Strength (Solo Mode Only) */}
                {settings.gameMode === 'solo' && (
                  <div className="animate-fade-in">
                    <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                      <Target className="w-4 h-4 text-primary" />
                      Opponent Strength
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {([
                        { level: '700', label: 'Beginner', desc: 'Beginner' },
                        { level: '2000', label: 'Intermediate', desc: 'Club Player' },
                        { level: '3000', label: 'Advanced', desc: 'Master' },
                        { level: 'grandmaster', label: 'Grandmaster', desc: 'Grandmaster' },
                      ] as const).map((strength) => (
                        <button
                          key={strength.level}
                          onClick={() => setDifficulty(strength.level as Difficulty)}
                          className={cn(
                            "flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all duration-200",
                            settings.difficulty === strength.level
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border/50 bg-secondary/30 text-muted-foreground hover:border-primary/50 hover:bg-secondary/50"
                          )}
                        >
                          <Zap className="w-5 h-5 mb-1" />
                          <span className="text-sm font-medium">{strength.label}</span>
                          <span className="text-xs opacity-70">{strength.desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Board Settings Tab */}
            {activeTab === 'board' && (
              <div className="space-y-6 animate-fade-in">
                {/* Board Theme */}
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Board Theme</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {([
                      { id: 'classic', label: 'Classic', colors: ['#f0d9b5', '#b58863'] },
                      { id: 'wood', label: 'Wood', colors: ['#deb887', '#8b4513'] },
                      { id: 'emerald', label: 'Emerald', colors: ['#eeeed2', '#769656'] },
                      { id: 'midnight', label: 'Midnight', colors: ['#c8c8c8', '#4a4a4a'] },
                    ] as const).map((theme) => (
                      <button
                        key={theme.id}
                        onClick={() => setBoardTheme(theme.id)}
                        className={cn(
                          "flex flex-col items-center p-3 rounded-xl border-2 transition-all duration-200",
                          settings.boardTheme === theme.id
                            ? "border-primary bg-primary/10"
                            : "border-border/50 bg-secondary/30 hover:border-primary/50"
                        )}
                      >
                        <div className="w-12 h-12 rounded-lg overflow-hidden grid grid-cols-2 grid-rows-2 mb-2">
                          <div style={{ backgroundColor: theme.colors[0] }} />
                          <div style={{ backgroundColor: theme.colors[1] }} />
                          <div style={{ backgroundColor: theme.colors[1] }} />
                          <div style={{ backgroundColor: theme.colors[0] }} />
                        </div>
                        <span className="text-xs font-medium text-foreground">{theme.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Piece Style */}
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Piece Style</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {(['standard', 'modern', 'minimal'] as PieceStyle[]).map((style) => (
                      <button
                        key={style}
                        onClick={() => setPieceStyle(style)}
                        className={cn(
                          "flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all duration-200 capitalize",
                          settings.pieceStyle === style
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border/50 bg-secondary/30 text-muted-foreground hover:border-primary/50"
                        )}
                      >
                        <span className="text-3xl mb-1">♚</span>
                        <span className="text-xs font-medium">{style}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Highlight Legal Moves */}
                <SettingToggle
                  label="Highlight Legal Moves"
                  description="Show possible moves when selecting a piece"
                  checked={settings.highlightLegalMoves}
                  onCheckedChange={setHighlightLegalMoves}
                />
              </div>
            )}

            {/* Sound Settings Tab */}
            {activeTab === 'sound' && (
              <div className="space-y-4 animate-fade-in">
                <SettingToggle
                  label="Master Sound"
                  description="Enable or disable all game sounds"
                  checked={settings.masterSound}
                  onCheckedChange={setMasterSound}
                  icon={settings.masterSound ? Volume2 : VolumeX}
                />
                
                <div className={cn(
                  "space-y-4 transition-opacity duration-200",
                  !settings.masterSound && "opacity-50 pointer-events-none"
                )}>
                  <SettingToggle
                    label="Move Sounds"
                    description="Play sound when pieces move"
                    checked={settings.moveSound}
                    onCheckedChange={setMoveSound}
                  />
                  <SettingToggle
                    label="Capture & Check Sounds"
                    description="Play sounds for captures and checks"
                    checked={settings.captureSound}
                    onCheckedChange={setCaptureSound}
                  />
                </div>
              </div>
            )}

            {/* Tips Settings Tab */}
            {activeTab === 'tips' && (
              <div className="space-y-4 animate-fade-in">
                <SettingToggle
                  label="Enable Tips & Hints"
                  description="Show helpful tips and move suggestions during gameplay"
                  checked={settings.tipsEnabled}
                  onCheckedChange={setTipsEnabled}
                  icon={Lightbulb}
                />
                
                {settings.tipsEnabled && (
                  <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 animate-fade-in">
                    <h4 className="text-sm font-semibold text-primary mb-2 flex items-center gap-2">
                      <Lightbulb className="w-4 h-4" />
                      How Tips Work
                    </h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Click the Tips button during the game for suggestions</li>
                      <li>• Best moves will be highlighted with a glow effect</li>
                      <li>• Tips consider piece value and position</li>
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Game Data Tab */}
            {activeTab === 'data' && (
              <DataTab
                saving={saving}
                currentGameState={currentGameState}
                onSaveGame={handleSaveGame}
                onOpenHistory={() => setHistoryOpen(true)}
              />
            )}
          </div>

          {/* Start / Resume Buttons */}
          <div className="mt-6 pt-6 border-t border-border/50 flex flex-col sm:flex-row gap-3">
            {onResumeGame && (
              <Button
                variant="outline"
                size="lg"
                onClick={onResumeGame}
                className="w-full sm:w-1/2 border-primary/40 text-primary hover:bg-primary/10"
              >
                Resume Game
              </Button>
            )}
            <Button
              onClick={onStartGame}
              size="lg"
              className="w-full sm:flex-1 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-primary-foreground font-bold text-lg py-6 rounded-xl shadow-lg shadow-primary/25 transition-all duration-300 hover:shadow-xl hover:shadow-primary/30 hover:scale-[1.02]"
            >
              <Play className="w-5 h-5 mr-2" />
              Start Game
              <ChevronRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
          <Button
            onClick={handlePlayOnline}
            disabled={creatingMatch}
            size="lg"
            variant="outline"
            className="w-full mt-3 border-accent/50 text-accent hover:bg-accent/10"
          >
            <Globe className="w-5 h-5 mr-2" />
            {creatingMatch ? 'Creating match…' : 'Play Online (create room)'}
          </Button>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground/60 mt-4">
          Settings are saved for this session
        </p>
      </div>

      <MatchHistoryModal open={historyOpen} onClose={() => setHistoryOpen(false)} />
    </div>
  );
};

// Helper Components
interface OptionButtonProps {
  selected: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  description: string;
}

const OptionButton = ({ selected, onClick, icon: Icon, label, description }: OptionButtonProps) => (
  <button
    onClick={onClick}
    className={cn(
      "flex flex-col items-center p-4 rounded-xl border-2 transition-all duration-200",
      selected
        ? "border-primary bg-primary/10 text-primary shadow-lg shadow-primary/10"
        : "border-border/50 bg-secondary/30 text-muted-foreground hover:border-primary/50 hover:bg-secondary/50"
    )}
  >
    <Icon className="w-8 h-8 mb-2" />
    <span className="font-semibold">{label}</span>
    <span className="text-xs opacity-70">{description}</span>
  </button>
);

interface SettingToggleProps {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  icon?: React.ComponentType<{ className?: string }>;
}

const SettingToggle = ({ label, description, checked, onCheckedChange, icon: Icon }: SettingToggleProps) => (
  <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 border border-border/30">
    <div className="flex items-center gap-3">
      {Icon && <Icon className={cn("w-5 h-5", checked ? "text-primary" : "text-muted-foreground")} />}
      <div>
        <p className="font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
    <Switch checked={checked} onCheckedChange={onCheckedChange} />
  </div>
);

// Data Tab Component
interface DataTabProps {
  saving: boolean;
  currentGameState: GameState | null;
  onSaveGame: () => void;
  onOpenHistory: () => void;
}

const DataTab = ({ saving, currentGameState, onSaveGame, onOpenHistory }: DataTabProps) => {
  type SavedGameRow = SupabaseDatabase['public']['Tables']['saved_games']['Row'];
  const [recentGames, setRecentGames] = useState<Pick<SavedGameRow,
    'id' | 'game_name' | 'white_player' | 'black_player' | 'result' | 'total_moves' | 'created_at'>[]>([]);
  const [loadingGames, setLoadingGames] = useState(true);

  useEffect(() => {
    const fetchRecent = async () => {
      setLoadingGames(true);
      const { data } = await supabase
        .from('saved_games')
        .select('id, game_name, white_player, black_player, result, total_moves, created_at')
        .order('created_at', { ascending: false })
        .limit(5);
      setRecentGames(data || []);
      setLoadingGames(false);
    };
    fetchRecent();
  }, [saving]);

  const resultLabel = (r: string | null) => {
    if (!r) return 'In Progress';
    if (r === 'draw') return 'Draw';
    return `${r === 'white' ? 'White' : 'Black'} Won`;
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
        <DatabaseIcon className="w-4 h-4 text-primary" />
        Game Data
      </h3>

      <button
        onClick={onSaveGame}
        disabled={saving || !currentGameState}
        className={cn(
          "w-full flex items-center gap-3 p-4 rounded-xl border-2 transition-all duration-200",
          "border-border/50 bg-secondary/30 text-foreground hover:border-primary/50 hover:bg-secondary/50",
          (saving || !currentGameState) && "opacity-50 cursor-not-allowed"
        )}
      >
        <Save className="w-5 h-5 text-primary" />
        <div className="text-left">
          <p className="font-medium">{saving ? 'Saving...' : 'Save Current Game'}</p>
          <p className="text-xs text-muted-foreground">
            {currentGameState ? 'Save your current game progress' : 'Start a game first to save'}
          </p>
        </div>
      </button>

      <button
        onClick={onOpenHistory}
        className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-border/50 bg-secondary/30 text-foreground hover:border-primary/50 hover:bg-secondary/50 transition-all duration-200"
      >
        <History className="w-5 h-5 text-primary" />
        <div className="text-left">
          <p className="font-medium">Load Match History</p>
          <p className="text-xs text-muted-foreground">Browse and manage all saved games</p>
        </div>
      </button>

      {/* Inline Recent Games */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Recent Games</h4>
        {loadingGames ? (
          <p className="text-xs text-muted-foreground py-3 text-center">Loading...</p>
        ) : recentGames.length === 0 ? (
          <p className="text-xs text-muted-foreground py-3 text-center">No saved games yet.</p>
        ) : (
          <div className="space-y-1.5 max-h-[160px] overflow-y-auto">
            {recentGames.map((g) => (
              <div key={g.id} className="flex items-center justify-between p-2.5 rounded-lg bg-secondary/20 border border-border/20">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{g.white_player} vs {g.black_player}</p>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span>{g.total_moves} moves</span>
                    <span>•</span>
                    <span className={cn(
                      !g.result && "text-primary",
                      g.result === 'draw' && "text-accent",
                      g.result && g.result !== 'draw' && "text-accent"
                    )}>{resultLabel(g.result)}</span>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground/50 ml-2 shrink-0">
                  {new Date(g.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

