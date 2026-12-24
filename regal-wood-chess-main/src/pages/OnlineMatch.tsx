import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ChessBoard } from '@/components/ChessBoard';
import { CapturedPieces } from '@/components/CapturedPieces';
import { TurnNotification } from '@/components/TurnNotification';
import { GameOverDialog } from '@/components/GameOverDialog';
import { MatchChat } from '@/components/MatchChat';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Copy, Eye, Crown, Clock } from 'lucide-react';
import { toast } from 'sonner';
import {
  initialBoard, getLegalMoves, findKingPosition, isPositionUnderAttack, hasLegalMoves,
} from '@/utils/chessLogic';
import { Piece, Position } from '@/types/chess';
import { recordOutcome, recordSpectated } from '@/lib/achievements';
import { cn } from '@/lib/utils';
import type { Database, Json } from '@/integrations/supabase/types';

type MatchMove = {
  from: Position;
  to: Position;
  piece: Piece;
  capturedPiece?: Piece | null;
  promotedTo?: Piece['type'];
};

type Match = {
  id: string;
  host_id: string;
  guest_id: string | null;
  white_id: string | null;
  black_id: string | null;
  status: 'waiting' | 'active' | 'finished';
  result: string | null;
  winner_id: string | null;
  board_state: (Piece | null)[][];
  move_history: MatchMove[];
  current_player: 'white' | 'black';
  white_time: number;
  black_time: number;
  time_control: number;
  last_move_at: string | null;
};

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;

export default function OnlineMatch() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();

  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<Record<string, { display_name: string }>>({});
  const [selected, setSelected] = useState<Position | null>(null);
  const [legalMoves, setLegalMoves] = useState<Position[]>([]);
  const [spectatorCount, setSpectatorCount] = useState(0);
  const [displayWhiteTime, setDisplayWhiteTime] = useState(0);
  const [displayBlackTime, setDisplayBlackTime] = useState(0);
  const outcomeRecordedRef = useRef(false);
  const spectatorAchRef = useRef(false);

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth');
  }, [user, authLoading, navigate]);

  // Load match + subscribe
  useEffect(() => {
    if (!id) return;
    let active = true;

    const load = async () => {
      const { data, error } = await supabase.from('online_matches').select('*').eq('id', id).maybeSingle();
      if (!active) return;
      if (error || !data) { toast.error('Match not found'); navigate('/'); return; }
      setMatch(data as unknown as Match);
      setLoading(false);
    };
    load();

    const channel = supabase
      .channel(`match:${id}`)
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'online_matches', filter: `id=eq.${id}` },
        (payload) => setMatch(payload.new as unknown as Match))
      .subscribe();

    return () => { active = false; supabase.removeChannel(channel); };
  }, [id, navigate]);

  // Auto-join as guest if waiting and user is not host
  useEffect(() => {
    if (!match || !user || match.status !== 'waiting' || match.host_id === user.id || match.guest_id) return;
    (async () => {
      // Random color assignment
      const hostIsWhite = Math.random() < 0.5;
      const white_id = hostIsWhite ? match.host_id : user.id;
      const black_id = hostIsWhite ? user.id : match.host_id;
      const board = initialBoard();
      await supabase.from('online_matches').update({
        guest_id: user.id,
        white_id, black_id,
        status: 'active',
        board_state: JSON.parse(JSON.stringify(board)) as Json,
        last_move_at: new Date().toISOString(),
      }).eq('id', match.id);
    })();
  }, [match, user]);

  // Load profiles for both players
  useEffect(() => {
    if (!match) return;
    const ids = [match.host_id, match.guest_id, match.white_id, match.black_id].filter(Boolean) as string[];
    if (!ids.length) return;
    (async () => {
      const { data } = await supabase.from('profiles').select('user_id, display_name').in('user_id', ids);
      const map: Record<string, { display_name: string }> = {};
      (data ?? []).forEach((p) => { map[p.user_id] = { display_name: p.display_name }; });
      setProfiles(map);
    })();
  }, [match?.host_id, match?.guest_id, match?.white_id, match?.black_id]);

  const role: 'white' | 'black' | 'spectator' = useMemo(() => {
    if (!match || !user) return 'spectator';
    if (match.white_id === user.id) return 'white';
    if (match.black_id === user.id) return 'black';
    return 'spectator';
  }, [match, user]);

  const isPlayer = role !== 'spectator';
  const isFlipped = role === 'black';

  // Spectator achievement
  useEffect(() => {
    if (!user || !match || isPlayer || spectatorAchRef.current) return;
    if (match.status === 'active' || match.status === 'finished') {
      spectatorAchRef.current = true;
      recordSpectated(user.id);
    }
  }, [user, match, isPlayer]);

  // Presence (spectator count)
  useEffect(() => {
    if (!id || !user) return;
    const ch = supabase.channel(`presence:${id}`, { config: { presence: { key: user.id } } });
    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState();
      const count = Object.values(state).reduce((acc: number, v: unknown) => {
        const presence = v as Array<{ role?: string }> | undefined;
        return acc + (presence?.[0]?.role === 'spectator' ? 1 : 0);
      }, 0);
      setSpectatorCount(count);
    });
    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') await ch.track({ role });
    });
    return () => { supabase.removeChannel(ch); };
  }, [id, user, role]);

  // Local timer ticks
  useEffect(() => {
    if (!match) return;
    const compute = () => {
      if (match.status !== 'active' || !match.last_move_at) {
        setDisplayWhiteTime(match.white_time);
        setDisplayBlackTime(match.black_time);
        return;
      }
      const elapsed = Math.floor((Date.now() - new Date(match.last_move_at).getTime()) / 1000);
      if (match.current_player === 'white') {
        setDisplayWhiteTime(Math.max(0, match.white_time - elapsed));
        setDisplayBlackTime(match.black_time);
      } else {
        setDisplayWhiteTime(match.white_time);
        setDisplayBlackTime(Math.max(0, match.black_time - elapsed));
      }
    };
    compute();
    const t = setInterval(compute, 500);
    return () => clearInterval(t);
  }, [match]);

  const board = match?.board_state ?? initialBoard();
  const kingPositions = useMemo(() => ({
    white: findKingPosition(board, 'white'),
    black: findKingPosition(board, 'black'),
  }), [board]);
  const isCheck = isPositionUnderAttack(board, kingPositions[match?.current_player ?? 'white'], match?.current_player ?? 'white');

  const myTurn = isPlayer && match?.status === 'active' && match.current_player === role;

  const handleSquareClick = useCallback(async (row: number, col: number) => {
    if (!match || !myTurn) return;
    const piece = board[row][col];

    if (selected) {
      const isLegal = legalMoves.some(m => m.row === row && m.col === col);
      if (isLegal) {
        const movingPiece = board[selected.row][selected.col];
        if (!movingPiece) return;
        const newBoard = board.map(r => [...r]);
        const captured = newBoard[row][col];
        let placed = movingPiece;
        // Auto-promote to queen
        if (movingPiece.type === 'pawn' && (row === 0 || row === 7)) {
          placed = { ...movingPiece, type: 'queen' };
        }
        newBoard[row][col] = placed;
        newBoard[selected.row][selected.col] = null;

        const newKings = { ...kingPositions };
        if (movingPiece.type === 'king') newKings[movingPiece.color] = { row, col };

        const next = match.current_player === 'white' ? 'black' : 'white';
        const nextCheck = isPositionUnderAttack(newBoard, newKings[next], next);
        const nextHasMoves = hasLegalMoves(newBoard, next, newKings);
        const finished = !nextHasMoves;
        const isCheckmate = finished && nextCheck;

        // Time accounting
        const elapsed = match.last_move_at
          ? Math.floor((Date.now() - new Date(match.last_move_at).getTime()) / 1000)
          : 0;
        const newWhiteTime = match.current_player === 'white' ? Math.max(0, match.white_time - elapsed) : match.white_time;
        const newBlackTime = match.current_player === 'black' ? Math.max(0, match.black_time - elapsed) : match.black_time;

        const moveEntry = {
          from: selected, to: { row, col },
          piece: movingPiece, capturedPiece: captured ?? null,
          promotedTo: placed.type !== movingPiece.type ? placed.type : undefined,
        };

        const update: Database['public']['Tables']['online_matches']['Update'] = {
          board_state: JSON.parse(JSON.stringify(newBoard)) as Json,
          move_history: JSON.parse(JSON.stringify([...(match.move_history ?? []), moveEntry])) as Json,
          current_player: next,
          white_time: newWhiteTime,
          black_time: newBlackTime,
          last_move_at: new Date().toISOString(),
        };

        if (finished) {
          update.status = 'finished';
          if (isCheckmate) {
            update.result = `${match.current_player}_checkmate`;
            update.winner_id = match.current_player === 'white' ? match.white_id : match.black_id;
          } else {
            update.result = 'stalemate';
          }
        }

        setSelected(null);
        setLegalMoves([]);
        await supabase.from('online_matches').update(update).eq('id', match.id);
        return;
      }

      if (piece && piece.color === role) {
        setSelected({ row, col });
        setLegalMoves(getLegalMoves(board, { row, col }, kingPositions));
        return;
      }
      setSelected(null);
      setLegalMoves([]);
      return;
    }

    if (piece && piece.color === role) {
      setSelected({ row, col });
      setLegalMoves(getLegalMoves(board, { row, col }, kingPositions));
    }
  }, [match, myTurn, board, selected, legalMoves, kingPositions, role]);

  // Record achievements when finished
  useEffect(() => {
    if (!match || !user || match.status !== 'finished' || outcomeRecordedRef.current || !isPlayer) return;
    outcomeRecordedRef.current = true;
    const totalMoves = (match.move_history ?? []).length;
    const byCheckmate = match.result?.includes('checkmate') ?? false;
    let result: 'win' | 'loss' | 'draw' = 'draw';
    if (match.winner_id === user.id) result = 'win';
    else if (match.winner_id) result = 'loss';
    recordOutcome(user.id, { result, byCheckmate, totalMoves, online: true });
  }, [match, user, isPlayer]);

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Match link copied');
  };

  if (loading || authLoading || !match) return <div className="min-h-screen flex items-center justify-center">Loading match…</div>;

  const whiteName = match.white_id ? profiles[match.white_id]?.display_name ?? 'White' : 'Waiting…';
  const blackName = match.black_id ? profiles[match.black_id]?.display_name ?? 'Black' : 'Waiting…';

  const captured = { white: [] as Piece[], black: [] as Piece[] };
  (match.move_history ?? []).forEach((m) => {
    if (m?.capturedPiece) captured[m.capturedPiece.color as 'white' | 'black'].push(m.capturedPiece);
  });

  const gameOverReason = match.status === 'finished'
    ? match.result === 'stalemate' ? 'Draw by stalemate'
      : match.result?.includes('checkmate')
        ? `${match.winner_id === match.white_id ? whiteName : blackName} wins by checkmate`
        : 'Game over'
    : undefined;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted p-3 sm:p-6">
      <TurnNotification
        currentPlayer={match.current_player}
        isCheck={isCheck}
        isCheckmate={match.status === 'finished' && Boolean(match.result?.includes('checkmate'))}
        isStalemate={match.result === 'stalemate'}
      />
      <GameOverDialog
        isGameOver={match.status === 'finished'}
        gameOverReason={gameOverReason}
        onNewGame={() => navigate('/')}
      />

      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
            <ArrowLeft className="w-4 h-4 mr-1" /> Home
          </Button>
          <div className="flex items-center gap-2">
            {!isPlayer && <Badge variant="outline" className="gap-1"><Eye className="w-3 h-3" /> Spectator</Badge>}
            <Badge variant="outline">{match.status}</Badge>
            <Button variant="outline" size="sm" onClick={copyLink}><Copy className="w-3 h-3 mr-1" /> Share</Button>
          </div>
        </div>

        {match.status === 'waiting' && (
          <div className="glass-panel p-6 rounded-2xl mb-4 text-center">
            <Crown className="w-10 h-10 text-primary mx-auto mb-2" />
            <h2 className="text-xl font-bold mb-1">Waiting for opponent…</h2>
            <p className="text-sm text-muted-foreground mb-3">Share this link to invite a player.</p>
            <Button onClick={copyLink}><Copy className="w-4 h-4 mr-2" /> Copy invite link</Button>
          </div>
        )}

        <div className="grid lg:grid-cols-[1fr_360px] gap-4">
          <div>
            <PlayerStrip name={blackName} time={fmt(displayBlackTime)} active={match.current_player === 'black'} color="black" />
            <div className="my-3 flex justify-center">
              <ChessBoard
                board={board}
                selectedSquare={selected}
                legalMoves={legalMoves}
                bestMoves={[]}
                onSquareClick={handleSquareClick}
                isFlipped={isFlipped}
                isCheck={isCheck}
                kingPositions={kingPositions}
                currentPlayer={match.current_player}
                boardTheme="classic"
              />
            </div>
            <PlayerStrip name={whiteName} time={fmt(displayWhiteTime)} active={match.current_player === 'white'} color="white" />

            <div className="grid grid-cols-2 gap-3 mt-3">
              <CapturedPieces pieces={captured.white} color="white" />
              <CapturedPieces pieces={captured.black} color="black" />
            </div>
          </div>

          <div>
            <MatchChat matchId={match.id} canSend={isPlayer || match.host_id === user?.id || match.guest_id === user?.id} spectatorCount={spectatorCount} />
          </div>
        </div>
      </div>
    </div>
  );
}

const PlayerStrip = ({ name, time, active, color }: { name: string; time: string; active: boolean; color: 'white' | 'black' }) => (
  <div className={cn(
    'flex items-center justify-between px-4 py-2.5 rounded-xl border transition-all',
    active ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10' : 'border-border/40 bg-secondary/30'
  )}>
    <div className="flex items-center gap-2">
      <div className={cn('w-3 h-3 rounded-full', color === 'white' ? 'bg-white border border-border' : 'bg-foreground')} />
      <span className="font-semibold">{name}</span>
    </div>
    <div className="flex items-center gap-1.5 font-mono text-lg">
      <Clock className="w-4 h-4 text-muted-foreground" /> {time}
    </div>
  </div>
);
