import { useCallback, useEffect, useRef, useState } from 'react';

type PeerMessage = { type: 'chat'; content: string; sender: 'white' | 'black' };
export function parsePeerMessage(value: string): PeerMessage | null {
  try {
    const message = JSON.parse(value);
    return message?.type === 'chat' && typeof message.content === 'string' && message.content.trim().length > 0 &&
      message.content.length <= 500 && (message.sender === 'white' || message.sender === 'black') ? message : null;
  } catch { return null; }
}

async function gather(peer: RTCPeerConnection) {
  if (peer.iceGatheringState === 'complete') return;
  await new Promise<void>((resolve, reject) => {
    const finish = () => {
      if (peer.iceGatheringState !== 'complete') return;
      clearTimeout(timer); peer.removeEventListener('icegatheringstatechange', finish); resolve();
    };
    const timer = setTimeout(() => {
      peer.removeEventListener('icegatheringstatechange', finish);
      reject(new Error('Could not prepare a local connection. Try again.'));
    }, 15000);
    peer.addEventListener('icegatheringstatechange', finish);
  });
}

export function useLocalChatConnection(onMessage: (content: string, sender: 'white' | 'black') => void) {
  const [status, setStatus] = useState('Not connected');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const peer = useRef<RTCPeerConnection | null>(null);
  const channel = useRef<RTCDataChannel | null>(null);
  const receive = useRef(onMessage);
  receive.current = onMessage;

  const disconnect = useCallback(() => {
    channel.current?.close(); peer.current?.close();
    channel.current = null; peer.current = null;
    setStatus('Not connected'); setCode(''); setError('');
  }, []);
  useEffect(() => () => { channel.current?.close(); peer.current?.close(); }, []);

  const attach = (data: RTCDataChannel) => {
    channel.current = data;
    data.onopen = () => setStatus('Connected locally');
    data.onclose = () => setStatus('Disconnected');
    data.onerror = () => setError('Local chat disconnected. Pair the devices again.');
    data.onmessage = event => {
      if (typeof event.data !== 'string' || event.data.length > 4096) return;
      const message = parsePeerMessage(event.data);
      if (message) receive.current(message.content, message.sender);
    };
  };
  const createPeer = () => {
    disconnect();
    if (!window.RTCPeerConnection) throw new Error('This browser does not support local pairing. Use online chat instead.');
    // Host candidates only: no internet signaling, STUN, TURN, or public relay.
    const connection = new RTCPeerConnection({ iceServers: [] });
    peer.current = connection;
    connection.ondatachannel = event => attach(event.channel);
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === 'failed') {
        setStatus('Connection failed');
        setError('Use the same Wi-Fi with device-to-device access enabled, then pair again.');
      }
    };
    return connection;
  };
  const readCode = (input: string, type: 'offer' | 'answer'): RTCSessionDescriptionInit => {
    let value: RTCSessionDescriptionInit;
    try { value = JSON.parse(input); } catch { throw new Error('Paste the complete connection code.'); }
    if (value?.type !== type || typeof value.sdp !== 'string' || value.sdp.length > 100000) throw new Error(`Paste the ${type === 'offer' ? 'invite' : 'reply'} code from the other device.`);
    return value;
  };
  const run = async (action: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await action(); } catch (e) { setError(e instanceof Error ? e.message : 'Could not connect. Try pairing again.'); }
    finally { setBusy(false); }
  };
  const createInvite = () => run(async () => {
    const connection = createPeer();
    attach(connection.createDataChannel('chess-chat'));
    await connection.setLocalDescription(await connection.createOffer());
    await gather(connection);
    setCode(JSON.stringify(connection.localDescription)); setStatus('Waiting for reply');
  });
  const replyToInvite = (input: string) => run(async () => {
    const invite = readCode(input, 'offer');
    const connection = createPeer();
    await connection.setRemoteDescription(invite);
    await connection.setLocalDescription(await connection.createAnswer());
    await gather(connection);
    setCode(JSON.stringify(connection.localDescription)); setStatus('Waiting for host');
  });
  const finishPairing = (input: string) => run(async () => {
    if (!peer.current) throw new Error('Create an invite first.');
    await peer.current.setRemoteDescription(readCode(input, 'answer'));
    setStatus('Connecting locally');
  });
  const send = (content: string, sender: 'white' | 'black') => {
    if (channel.current?.readyState !== 'open') return false;
    try { channel.current.send(JSON.stringify({ type: 'chat', content, sender })); return true; }
    catch { setError('Message not delivered. Reconnect the devices.'); return false; }
  };
  return { status, code, error, busy, createInvite, replyToInvite, finishPairing, disconnect, send };
}

export type LocalChatConnection = ReturnType<typeof useLocalChatConnection>;