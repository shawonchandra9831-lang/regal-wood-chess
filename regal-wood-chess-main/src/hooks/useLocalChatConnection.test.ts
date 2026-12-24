import { describe, expect, it } from 'vitest';
import { parsePeerMessage } from './useLocalChatConnection';

describe('local chat messages', () => {
  it('accepts a friend message from either side', () => {
    for (const sender of ['white', 'black']) expect(parsePeerMessage(JSON.stringify({ type: 'chat', sender, content: 'Hello' }))?.content).toBe('Hello');
  });
  it('rejects invalid senders, blank messages, and oversized messages', () => {
    for (const message of [{ sender: 'admin', content: 'Hi' }, { sender: 'white', content: '   ' }, { sender: 'black', content: 'x'.repeat(501) }]) {
      expect(parsePeerMessage(JSON.stringify({ type: 'chat', ...message }))).toBeNull();
    }
    expect(parsePeerMessage('not JSON')).toBeNull();
  });
});