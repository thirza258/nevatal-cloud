import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { Plus, X, Wifi, WifiOff, RotateCw } from 'lucide-react';
import { getTerminalInfo } from '../../lib/academyApi';

interface LabTerminalProps {
  sessionId: string;
  onActivity?: () => void;
  heightClass?: string;
}

const PROMPT = '\x1b[32mubuntu@lab-node\x1b[0m:\x1b[34m~\x1b[0m$ ';
const COLORS = {
  banner: '\x1b[36m',
  dim: '\x1b[90m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  reset: '\x1b[0m',
};

export const LabTerminal: React.FC<LabTerminalProps> = ({ sessionId, onActivity, heightClass = 'h-[420px]' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const bufferRef = useRef('');
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef(-1);
  const [status, setStatus] = useState<'connecting' | 'connected' | 'closed' | 'error'>('connecting');
  const [note, setNote] = useState('');
  const [generation, setGeneration] = useState(0);

  const write = useCallback((value: string) => {
    terminalRef.current?.write(value);
  }, []);

  const prompt = useCallback(() => {
    write(PROMPT);
  }, [write]);

  useEffect(() => {
    if (!containerRef.current) return;
    const terminal = new Terminal({
      cursorBlink: true,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
      fontSize: 13,
      lineHeight: 1.35,
      scrollback: 2000,
      convertEol: true,
      theme: {
        background: '#09090b',
        foreground: '#e4e4e7',
        cursor: '#22d3ee',
        selectionBackground: '#164e63',
        black: '#18181b',
        red: '#f87171',
        green: '#4ade80',
        yellow: '#facc15',
        blue: '#60a5fa',
        magenta: '#c084fc',
        cyan: '#22d3ee',
        white: '#f4f4f5',
      },
    });
    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.open(containerRef.current);
    terminalRef.current = terminal;
    fitRef.current = fit;
    setTimeout(() => fit.fit(), 40);
    terminal.focus();

    write(`${COLORS.banner}Nevatal Academy Terminal${COLORS.reset}\r\n`);
    write(`${COLORS.dim}Session ${sessionId.slice(0, 8)} · isolated lab environment · commands affect only this lab${COLORS.reset}\r\n\r\n`);
    setStatus('connecting');
    setNote('');

    let disposed = false;
    getTerminalInfo(sessionId)
      .then((info) => {
        if (disposed) return;
        setNote(info.note);
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const socketPath = info.path.split('?')[0];
        const socket = new WebSocket(`${proto}//${window.location.host}${socketPath}`, ['nevatal.tty', info.token]);
        socketRef.current = socket;
        socket.onopen = () => {
          if (disposed) return;
          setStatus('connected');
          write(`${COLORS.green}Connected${COLORS.reset} ${COLORS.dim}(${info.kind})${COLORS.reset}\r\n\r\n`);
          prompt();
        };
        socket.onmessage = (event) => {
          if (disposed) return;
          try {
            const message = JSON.parse(event.data);
            if (message.type === 'output') {
              const data = String(message.data ?? '');
              if (data) write(data.replace(/\n/g, '\r\n') + '\r\n');
              prompt();
            } else if (message.type === 'error') {
              write(`${COLORS.red}${message.message}${COLORS.reset}\r\n`);
              prompt();
            } else if (message.type === 'connected') {
              if (message.message) write(`${COLORS.dim}${message.message}${COLORS.reset}\r\n`);
            }
          } catch {
            write(`${COLORS.red}Invalid terminal message${COLORS.reset}\r\n`);
            prompt();
          }
          onActivity?.();
        };
        socket.onerror = () => {
          if (disposed) return;
          setStatus('error');
          write(`\r\n${COLORS.red}Terminal connection failed.${COLORS.reset}\r\n`);
        };
        socket.onclose = () => {
          if (disposed) return;
          setStatus('closed');
          write(`\r\n${COLORS.yellow}Terminal disconnected.${COLORS.reset} Use Reconnect to continue.\r\n`);
        };
      })
      .catch((error) => {
        if (disposed) return;
        setStatus('error');
        write(`${COLORS.red}${error instanceof Error ? error.message : 'Terminal unavailable'}${COLORS.reset}\r\n`);
      });

    const dataDisposable = terminal.onData((data) => {
      if (status === 'closed') return;
      if (data === '\r') {
        const line = bufferRef.current;
        write('\r\n');
        bufferRef.current = '';
        historyIndexRef.current = -1;
        if (!line.trim()) {
          prompt();
          return;
        }
        historyRef.current = [...historyRef.current.slice(-99), line];
        const socket = socketRef.current;
        if (socket && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'cmd', data: line }));
        } else {
          write(`${COLORS.red}Terminal is not connected.${COLORS.reset}\r\n`);
          prompt();
        }
        return;
      }
      if (data === '\u0003') {
        bufferRef.current = '';
        write('^C\r\n');
        prompt();
        return;
      }
      if (data === '\u007f') {
        if (bufferRef.current.length > 0) {
          bufferRef.current = bufferRef.current.slice(0, -1);
          write('\b \b');
        }
        return;
      }
      if (data === '\u001b[A' || data === '\u001b[B') {
        const history = historyRef.current;
        if (history.length === 0) return;
        let index = historyIndexRef.current;
        if (data === '\u001b[A') index = index <= 0 ? history.length - 1 : index - 1;
        else index = index + 1 >= history.length ? -1 : index + 1;
        historyIndexRef.current = index;
        const next = index === -1 ? '' : history[index];
        const clear = '\b \b'.repeat(bufferRef.current.length);
        write(clear + next);
        bufferRef.current = next;
        return;
      }
      if (data === '\t') {
        write('  ');
        bufferRef.current += '  ';
        return;
      }
      if (data >= ' ' || data === '\n') {
        bufferRef.current += data;
        write(data);
      }
    });

    const observer = new ResizeObserver(() => {
      try {
        fit.fit();
      } catch {
        /* terminal not measured yet */
      }
    });
    observer.observe(containerRef.current);

    return () => {
      disposed = true;
      dataDisposable.dispose();
      observer.disconnect();
      socketRef.current?.close();
      terminal.dispose();
      terminalRef.current = null;
      fitRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, generation]);

  const reconnect = () => {
    setGeneration((value) => value + 1);
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800 bg-zinc-900/60">
        <div className="flex items-center gap-2 text-[11px] font-mono">
          {status === 'connected' ? <Wifi className="w-3.5 h-3.5 text-emerald-400" /> : <WifiOff className="w-3.5 h-3.5 text-zinc-500" />}
          <span className={status === 'connected' ? 'text-emerald-400' : status === 'error' ? 'text-rose-400' : 'text-zinc-400'}>
            {status}
          </span>
          {note && <span className="hidden md:inline text-zinc-500 truncate max-w-[520px]">{note}</span>}
        </div>
        <button onClick={reconnect} className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400 hover:text-white">
          <RotateCw className="w-3.5 h-3.5" /> Reconnect
        </button>
      </div>
      <div ref={containerRef} className={`${heightClass} w-full p-2 bg-zinc-950`} />
    </div>
  );
};

interface TerminalPanelProps {
  sessionId: string;
  onActivity?: () => void;
}

export const LabTerminalPanel: React.FC<TerminalPanelProps> = ({ sessionId, onActivity }) => {
  const [tabs, setTabs] = useState<{ id: number; label: string }[]>([{ id: 1, label: 'Terminal 1' }]);
  const [active, setActive] = useState(1);
  const nextId = useRef(2);

  const addTab = () => {
    const id = nextId.current++;
    setTabs((current) => [...current, { id, label: `Terminal ${current.length + 1}` }]);
    setActive(id);
  };
  const closeTab = (id: number) => {
    setTabs((current) => {
      const next = current.filter((tab) => tab.id !== id);
      if (next.length === 0) return current;
      if (active === id) setActive(next[next.length - 1].id);
      return next;
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 overflow-x-auto">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-mono ${
              active === tab.id ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300' : 'border-zinc-800 text-zinc-400'
            }`}
          >
            <button onClick={() => setActive(tab.id)}>{tab.label}</button>
            {tabs.length > 1 && (
              <button onClick={() => closeTab(tab.id)} className="text-zinc-500 hover:text-rose-400">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
        <button onClick={addTab} className="inline-flex items-center gap-1 rounded-md border border-zinc-800 px-2 py-1 text-[11px] text-zinc-400 hover:text-white">
          <Plus className="w-3 h-3" /> Tab
        </button>
      </div>
      <LabTerminal key={active} sessionId={sessionId} onActivity={onActivity} />
    </div>
  );
};
