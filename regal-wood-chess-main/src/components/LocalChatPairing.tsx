import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { LocalChatConnection } from '@/hooks/useLocalChatConnection';

export function LocalChatPairing({ connection }: { connection: LocalChatConnection }) {
  const [input, setInput] = useState('');
  return <details className="border-b border-border/40 px-3 py-2 text-xs">
    <summary className="cursor-pointer font-medium">Connect another device</summary>
    <div className="space-y-2 mt-2">
      <p className="text-muted-foreground">Open the app on both devices first. Use the same Wi-Fi. No internet is needed after pairing. This connects chat only.</p>
      <p role="status">{connection.status}</p>
      <Button size="sm" variant="outline" disabled={connection.busy} onClick={connection.createInvite}>Create invite code</Button>
      <p className="text-muted-foreground">1. Host creates an invite and transfers it to the other device. 2. Friend pastes it and creates a reply. 3. Host pastes the reply and finishes pairing. Codes contain local connection details; share only with your friend.</p>
      {connection.code && <label className="block">Your connection code
        <textarea aria-label="Your connection code" readOnly value={connection.code} onFocus={e => e.target.select()} className="block w-full h-20 mt-1 rounded bg-secondary p-2 text-foreground font-mono" />
      </label>}
      <label className="block">Code from other device
        <textarea aria-label="Code from other device" value={input} onChange={e => setInput(e.target.value)} className="block w-full h-20 mt-1 rounded bg-secondary p-2 text-foreground font-mono" />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={connection.busy || !input.trim()} onClick={() => connection.replyToInvite(input)}>Create reply code</Button>
        <Button size="sm" disabled={connection.busy || !input.trim()} onClick={() => connection.finishPairing(input)}>Finish pairing</Button>
        <Button size="sm" variant="ghost" disabled={connection.busy} onClick={connection.disconnect}>Disconnect</Button>
      </div>
      {connection.error && <p role="alert" className="text-destructive">{connection.error}</p>}
    </div>
  </details>;
}