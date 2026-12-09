import { PvpServerMessage } from '../types/pvp';

type Listener = (msg: PvpServerMessage) => void;

class PvpClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<Listener>();
  public clientId: string | null = null;
  public connected = false;

  connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.connected = true;
        resolve();
      };

      ws.onerror = () => {
        this.connected = false;
        reject(new Error('Could not connect to Harvest Rush PvP server.'));
      };

      ws.onclose = () => {
        this.connected = false;
        this.ws = null;
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as PvpServerMessage;
          if (msg.type === 'welcome') {
            this.clientId = msg.clientId;
          }
          for (const fn of this.listeners) {
            fn(msg);
          }
        } catch {
          // ignore malformed messages
        }
      };
    });
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  send(payload: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  leaveRoom(): void {
    this.send({ type: 'leave_room' });
  }
}

export const pvpClient = new PvpClient();
