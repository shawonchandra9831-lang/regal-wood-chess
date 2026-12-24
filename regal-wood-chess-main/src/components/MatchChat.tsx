import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send, MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { LocalChatPairing } from './LocalChatPairing';
import { LocalChatConnection } from '@/hooks/useLocalChatConnection';

export type ChatMessage = { id: string; user_id: string; display_name: string; content: string; created_at: string };
type Msg = ChatMessage;

interface Props {
  matchId?: string;
  canSend: boolean;
  spectatorCount?: number;
  localMessages?: ChatMessage[];
  onLocalSend?: (content: string, sender: 'white' | 'black') => void;
  localConnection?: LocalChatConnection;
}

export const MatchChat = ({ matchId, canSend, spectatorCount, localMessages, onLocalSend, localConnection }: Props) => {
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sender, setSender] = useState<'white' | 'black'>('white');
  const sendingRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const shownMessages = matchId ? messages : localMessages ?? [];

  useEffect(() => {
    if (!matchId) return;
    let active = true;
    setMessages([]);
    const merge = (incoming: Msg[]) => setMessages(prev => {
      const byId = new Map(prev.map(message => [message.id, message]));
      incoming.forEach(message => byId.set(message.id, message));
      return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));
    });
    const load = async () => {
      const { data, error } = await supabase
        .from('match_messages')
        .select('*')
        .eq('match_id', matchId)
        .order('created_at', { ascending: true });
      if (!active) return;
      if (error) toast.error('Could not load chat. Please reconnect.');
      else merge((data ?? []) as Msg[]);
    };
    load();

    const channel = supabase
      .channel(`chat:${matchId}:${crypto.randomUUID()}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'match_messages', filter: `match_id=eq.${matchId}` },
        (payload) => { if (active) merge([payload.new as Msg]); })
      .subscribe(status => {
        if (status === 'SUBSCRIBED') load();
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') toast.error('Chat disconnected. Reconnecting…');
      });

    return () => { active = false; supabase.removeChannel(channel); };
  }, [matchId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [shownMessages.length]);

  const send = async () => {
    if (!text.trim() || !canSend || sendingRef.current) return;
    const content = text.trim().slice(0, 500);
    if (!matchId) {
      onLocalSend?.(content, sender);
      setText('');
      return;
    }
    if (!user || !profile) {
      toast.error('Sign in before sending a message.');
      return;
    }
    sendingRef.current = true;
    setSending(true);
    setText('');
    try {
    const { data, error } = await supabase.from('match_messages').insert({
      match_id: matchId,
      user_id: user.id,
      display_name: profile.display_name,
      content,
    }).select('*').single();
    if (error) throw error;
    if (data) setMessages(prev => prev.some(m => m.id === data.id) ? prev : [...prev, data as Msg]);
    } catch {
      setText(content);
      toast.error('Message not sent. Please try again.');
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  return (
    <div className="glass-panel rounded-2xl border border-border/40 flex flex-col h-[420px] sm:h-[500px]">
      <div className="px-4 py-3 border-b border-border/40 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <MessageCircle className="w-4 h-4 text-primary" /> Match Chat
        </div>
        {typeof spectatorCount === 'number' && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            LIVE • {spectatorCount} watching
          </div>
        )}
      </div>

      {!matchId && <div className="px-3 py-2 border-b border-border/40 text-xs text-muted-foreground flex items-center justify-between gap-2">
        <span>{localConnection?.status === 'Connected locally' ? 'Offline • connected locally' : 'Offline • this device only'}</span>
        <select aria-label="Send as" value={sender} onChange={e => setSender(e.target.value as 'white' | 'black')} className="rounded bg-secondary text-foreground px-2 py-1">
          <option value="white">White</option><option value="black">Black</option>
        </select>
      </div>}
      {!matchId && localConnection && <LocalChatPairing connection={localConnection} />}

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
        {shownMessages.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">No messages yet. Say hello!</p>
        ) : shownMessages.map(m => {
          const mine = matchId ? m.user_id === user?.id : m.user_id === sender;
          return (
            <div key={m.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
              <span className="text-[10px] text-muted-foreground/70 px-1">{m.display_name}</span>
              <div className={cn(
                'max-w-[85%] px-3 py-1.5 rounded-2xl text-sm break-words',
                mine ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-secondary text-foreground rounded-bl-sm'
              )}>
                {m.content}
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-2 border-t border-border/40 flex gap-2">
        <Input
          aria-label="Chat message"
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder={canSend ? 'Type a message…' : 'Spectator — chat is read-only'}
          disabled={!canSend || sending}
          maxLength={500}
        />
        <Button aria-label="Send message" size="icon" onClick={send} disabled={!canSend || !text.trim() || sending}>
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};
