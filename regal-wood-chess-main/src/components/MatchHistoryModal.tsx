import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { Trash2, Eye, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SavedGame {
  id: string;
  game_name: string;
  game_mode: string;
  current_player: string;
  result: string | null;
  total_moves: number;
  created_at: string;
  updated_at: string;
}

interface MatchHistoryModalProps {
  open: boolean;
  onClose: () => void;
  onLoadGame?: (id: string) => void;
}

export const MatchHistoryModal = ({ open, onClose, onLoadGame }: MatchHistoryModalProps) => {
  const [games, setGames] = useState<SavedGame[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) fetchGames();
  }, [open]);

  const fetchGames = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('saved_games')
      .select('id, game_name, game_mode, current_player, result, total_moves, created_at, updated_at')
      .order('updated_at', { ascending: false });
    setGames(data || []);
    setLoading(false);
  };

  const deleteGame = async (id: string) => {
    await supabase.from('saved_games').delete().eq('id', id);
    setGames(prev => prev.filter(g => g.id !== id));
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const resultLabel = (g: SavedGame) => {
    if (!g.result) return 'In Progress';
    if (g.result === 'draw') return 'Draw';
    return `${g.result === 'white' ? 'White' : 'Black'} Won`;
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg bg-card border-border/50">
        <DialogHeader>
          <DialogTitle className="text-foreground">Match History</DialogTitle>
        </DialogHeader>
        
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : games.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No saved games yet.</p>
        ) : (
          <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
            {games.map((game) => (
              <div
                key={game.id}
                className="flex items-center justify-between p-3 rounded-xl bg-secondary/30 border border-border/30"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{game.game_name}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="capitalize">{game.game_mode}</span>
                    <span>•</span>
                    <span>{game.total_moves} moves</span>
                    <span>•</span>
                    <span className={cn(
                      !game.result && "text-primary",
                      game.result === 'draw' && "text-accent",
                      game.result && game.result !== 'draw' && "text-green-400"
                    )}>
                      {resultLabel(game)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground/60 mt-0.5">{formatDate(game.updated_at)}</p>
                </div>
                <div className="flex items-center gap-1 ml-2">
                  {onLoadGame && !game.result && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onLoadGame(game.id)}
                      className="text-primary hover:bg-primary/10"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteGame(game.id)}
                    className="text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
