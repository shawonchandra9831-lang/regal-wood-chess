import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import * as Icons from 'lucide-react';
import { toast } from 'sonner';
import { ArrowLeft, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ComponentType } from 'react';
import type { Database } from '@/integrations/supabase/types';

type Stats = Database['public']['Tables']['user_stats']['Row'];

type Achievement = { code: string; title: string; description: string; icon: string; tier: string; sort_order: number };
type UserAchievement = { achievement_code: string; unlocked_at: string };

const tierStyles: Record<string, string> = {
  bronze: 'from-amber-700/30 to-amber-900/20 border-amber-700/40 text-amber-400',
  silver: 'from-slate-300/30 to-slate-500/20 border-slate-400/40 text-slate-200',
  gold: 'from-yellow-400/30 to-yellow-600/20 border-yellow-500/50 text-yellow-300',
};

export default function Profile() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats | null>(null);
  const [allAch, setAllAch] = useState<Achievement[]>([]);
  const [unlocked, setUnlocked] = useState<Record<string, string>>({});
  const [editingName, setEditingName] = useState('');
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
  }, [user, loading, navigate]);

  useEffect(() => {
    if (profile) setEditingName(profile.display_name);
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: s }, { data: a }, { data: ua }] = await Promise.all([
        supabase.from('user_stats').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('achievements').select('*').order('sort_order'),
        supabase.from('user_achievements').select('achievement_code, unlocked_at').eq('user_id', user.id),
      ]);
      setStats(s as Stats | null);
      setAllAch((a ?? []) as Achievement[]);
      const map: Record<string, string> = {};
      (ua ?? []).forEach((r: UserAchievement) => { map[r.achievement_code] = r.unlocked_at; });
      setUnlocked(map);
    })();
  }, [user]);

  const saveName = async () => {
    if (!user || !editingName.trim()) return;
    setSavingName(true);
    const { error } = await supabase.from('profiles').update({ display_name: editingName.trim() }).eq('user_id', user.id);
    if (error) toast.error('Failed to update name');
    else { toast.success('Profile updated'); await refreshProfile(); }
    setSavingName(false);
  };

  if (loading || !user) return null;

  const totalGames = (stats?.wins ?? 0) + (stats?.losses ?? 0) + (stats?.draws ?? 0);
  const winRate = totalGames > 0 ? Math.round(((stats?.wins ?? 0) / totalGames) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted p-4 sm:p-8">
      <div className="max-w-5xl mx-auto">
        <Button variant="ghost" onClick={() => navigate('/')} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>

        <Card className="glass-panel p-6 mb-6">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-3xl font-bold text-primary-foreground shadow-xl">
              {(profile?.display_name ?? '?').charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-[200px]">
              <div className="flex gap-2">
                <Input value={editingName} onChange={e => setEditingName(e.target.value)} maxLength={40} />
                <Button onClick={saveName} disabled={savingName || editingName === profile?.display_name}>Save</Button>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{user.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            <StatCard label="Wins" value={stats?.wins ?? 0} accent />
            <StatCard label="Losses" value={stats?.losses ?? 0} />
            <StatCard label="Draws" value={stats?.draws ?? 0} />
            <StatCard label="Win rate" value={`${winRate}%`} />
            <StatCard label="Current streak" value={stats?.current_streak ?? 0} />
            <StatCard label="Best streak" value={stats?.best_streak ?? 0} />
            <StatCard label="Checkmate wins" value={stats?.checkmate_wins ?? 0} />
            <StatCard label="Longest match" value={`${stats?.longest_match_moves ?? 0} mv`} />
          </div>
        </Card>

        <h2 className="text-xl font-bold mb-3 flex items-center gap-2">
          <Icons.Trophy className="w-5 h-5 text-primary" /> Achievements
          <Badge variant="outline" className="ml-2">{Object.keys(unlocked).length} / {allAch.length}</Badge>
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {allAch.map(a => {
            const unlockedAt = unlocked[a.code];
            const isUnlocked = Boolean(unlockedAt);
            const iconMap = Icons as unknown as Record<string, ComponentType<{ className?: string }>>;
            const Icon = iconMap[a.icon] ?? Icons.Award;
            return (
              <Card
                key={a.code}
                className={cn(
                  'p-4 relative overflow-hidden border bg-gradient-to-br transition-all',
                  isUnlocked ? tierStyles[a.tier] ?? tierStyles.bronze : 'from-muted/30 to-muted/10 border-border/40 grayscale opacity-60'
                )}
              >
                <div className="flex items-start gap-3">
                  <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center shrink-0',
                    isUnlocked ? 'bg-background/40' : 'bg-muted/40')}>
                    {isUnlocked ? <Icon className="w-6 h-6" /> : <Lock className="w-5 h-5 text-muted-foreground" />}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{a.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{a.description}</div>
                    {isUnlocked && (
                      <div className="text-[10px] text-muted-foreground/70 mt-2">
                        {new Date(unlockedAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const StatCard = ({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) => (
  <div className={cn(
    'p-3 rounded-xl border',
    accent ? 'border-primary/40 bg-primary/10' : 'border-border/40 bg-secondary/30'
  )}>
    <div className="text-xs text-muted-foreground">{label}</div>
    <div className="text-2xl font-bold mt-1">{value}</div>
  </div>
);
