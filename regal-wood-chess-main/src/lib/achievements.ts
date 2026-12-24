import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type AchievementCode =
  | 'first_win' | 'five_wins' | 'ten_wins' | 'streak_three'
  | 'checkmate_master' | 'marathon' | 'first_online' | 'first_spectator';

export type GameOutcome = {
  result: 'win' | 'loss' | 'draw';
  byCheckmate?: boolean;
  totalMoves?: number;
  online?: boolean;
};

const unlock = async (userId: string, codes: AchievementCode[]) => {
  if (!codes.length) return;
  const { data: existing } = await supabase
    .from('user_achievements')
    .select('achievement_code')
    .eq('user_id', userId)
    .in('achievement_code', codes);
  const have = new Set((existing ?? []).map(r => r.achievement_code));
  const fresh = codes.filter(c => !have.has(c));
  if (!fresh.length) return;
  await supabase.from('user_achievements').insert(fresh.map(c => ({ user_id: userId, achievement_code: c })));
  const { data: catalog } = await supabase.from('achievements').select('code, title').in('code', fresh);
  catalog?.forEach(a => toast.success(`Achievement unlocked: ${a.title}`, { duration: 4500 }));
};

export const recordOutcome = async (userId: string, outcome: GameOutcome) => {
  const { data: stats } = await supabase
    .from('user_stats').select('*').eq('user_id', userId).maybeSingle();
  if (!stats) return;

  const isWin = outcome.result === 'win';
  const isLoss = outcome.result === 'loss';
  const isDraw = outcome.result === 'draw';

  const wins = stats.wins + (isWin ? 1 : 0);
  const losses = stats.losses + (isLoss ? 1 : 0);
  const draws = stats.draws + (isDraw ? 1 : 0);
  const checkmate_wins = stats.checkmate_wins + (isWin && outcome.byCheckmate ? 1 : 0);
  const current_streak = isWin ? stats.current_streak + 1 : 0;
  const best_streak = Math.max(stats.best_streak, current_streak);
  const longest_match_moves = Math.max(stats.longest_match_moves, outcome.totalMoves ?? 0);

  await supabase.from('user_stats').update({
    wins, losses, draws, checkmate_wins, current_streak, best_streak, longest_match_moves,
  }).eq('user_id', userId);

  const codes: AchievementCode[] = [];
  if (wins >= 1) codes.push('first_win');
  if (wins >= 5) codes.push('five_wins');
  if (wins >= 10) codes.push('ten_wins');
  if (current_streak >= 3) codes.push('streak_three');
  if (checkmate_wins >= 1) codes.push('checkmate_master');
  if ((outcome.totalMoves ?? 0) >= 50) codes.push('marathon');
  if (outcome.online) codes.push('first_online');
  await unlock(userId, codes);
};

export const recordSpectated = async (userId: string) => {
  await unlock(userId, ['first_spectator']);
};
