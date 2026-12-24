import { useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MatchChat, ChatMessage } from './MatchChat';

const mocks = vi.hoisted(() => ({
  insert: vi.fn(), from: vi.fn(), channel: vi.fn(), removeChannel: vi.fn(), toast: vi.fn(),
  event: null as null | ((payload: { new: ChatMessage }) => void),
  resolveLoad: null as null | ((value: unknown) => void),
}));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'player' }, profile: { display_name: 'Player' } }) }));
vi.mock('sonner', () => ({ toast: { error: mocks.toast } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: mocks }));

beforeEach(() => {
  vi.clearAllMocks();
  HTMLElement.prototype.scrollTo = vi.fn();
  const channel = { on: vi.fn((_event, _filter, cb) => { mocks.event = cb; return channel; }), subscribe: vi.fn(() => channel) };
  mocks.channel.mockReturnValue(channel);
  mocks.from.mockReturnValue({
    select: () => ({ eq: () => ({ order: () => new Promise(resolve => { mocks.resolveLoad = resolve; }) }) }),
    insert: mocks.insert,
  });
  mocks.insert.mockReturnValue({ select: () => ({ single: async () => ({ data: null, error: { message: 'offline' } }) }) });
});

describe('match chat', () => {
  it('lets both friends send temporary same-device messages', () => {
    function LocalChat() {
      const [messages, setMessages] = useState<ChatMessage[]>([]);
      return <MatchChat canSend localMessages={messages} onLocalSend={(content, sender) => setMessages(prev => [...prev, {
        id: String(prev.length), user_id: sender, display_name: sender, content, created_at: '',
      }])} />;
    }
    render(<LocalChat />);
    fireEvent.change(screen.getByLabelText('Chat message'), { target: { value: 'Good luck!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(screen.getByText('Good luck!')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Send as'), { target: { value: 'black' } });
    fireEvent.change(screen.getByLabelText('Chat message'), { target: { value: 'You too!' } });
    fireEvent.keyDown(screen.getByLabelText('Chat message'), { key: 'Enter' });
    expect(screen.getByText('You too!')).toBeInTheDocument();
    expect(screen.getByText('black')).toBeInTheDocument();
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it('keeps spectators read-only', () => {
    render(<MatchChat matchId="room" canSend={false} />);
    expect(screen.getByLabelText('Chat message')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
  });
  it('keeps realtime arrivals when history loads and removes duplicate deliveries', async () => {
    render(<MatchChat matchId="room" canSend />);
    const message = { id: 'one', content: 'Live hello', display_name: 'Friend', user_id: 'friend', created_at: '2026-01-01' };
    act(() => { mocks.event?.({ new: message }); mocks.event?.({ new: message }); });
    await act(async () => mocks.resolveLoad?.({ data: [message], error: null }));
    expect(screen.getAllByText('Live hello')).toHaveLength(1);
  });
  it('restores a failed message for retry instead of losing it', async () => {
    render(<MatchChat matchId="room" canSend />);
    fireEvent.change(screen.getByLabelText('Chat message'), { target: { value: 'Please retry' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() => expect(screen.getByLabelText('Chat message')).toHaveValue('Please retry'));
    expect(mocks.toast).toHaveBeenCalledWith('Message not sent. Please try again.');
  });
});