import React, { useRef, useState } from 'react';
import { Bot, Send, Loader2, ShieldAlert, Sparkles, Terminal, BookOpen, Lightbulb, Wrench } from 'lucide-react';
import { tutorChat } from '../../lib/academyApi';
import { useLocale } from '../../i18n';
import type { TutorResponse } from '../../types/academy';

interface AcademyTutorPanelProps {
  courseId?: string;
  lessonId?: string;
  labId?: string;
  sessionId?: string;
  compact?: boolean;
  initialQuestion?: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  response?: TutorResponse;
}

const MODES = [
  { id: 'general', label: 'Ask', icon: Sparkles },
  { id: 'explain', label: 'Explain', icon: BookOpen },
  { id: 'hint', label: 'Hint', icon: Lightbulb },
  { id: 'debug', label: 'Debug', icon: Wrench },
  { id: 'exercise', label: 'Exercise', icon: Terminal },
  { id: 'review', label: 'Review config', icon: BookOpen },
  { id: 'practice_exam', label: 'Practice exam', icon: Sparkles },
  { id: 'diagram', label: 'Diagram', icon: Sparkles },
  { id: 'recommend', label: 'Next step', icon: Sparkles },
];

const riskClass = (risk: string): string => {
  switch (risk) {
    case 'destructive':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-300';
    case 'resource_intensive':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-300';
    case 'reversible':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-300';
    default:
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
  }
};

export const AcademyTutorPanel: React.FC<AcademyTutorPanelProps> = ({
  courseId,
  lessonId,
  labId,
  sessionId,
  compact = false,
  initialQuestion,
}) => {
  const { locale } = useLocale();
  const [mode, setMode] = useState('general');
  const [question, setQuestion] = useState(initialQuestion ?? '');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const send = async (override?: string, selectedMode?: string) => {
    const text = (override ?? question).trim();
    const activeMode = selectedMode ?? mode;
    if (!text && activeMode === 'general') return;
    setLoading(true);
    setError('');
    const history = messages.slice(-8).map((message) => ({ role: message.role, content: message.content }));
    setMessages((current) => [...current, { role: 'user', content: text || `Give me a ${activeMode}.` }]);
    setQuestion('');
    try {
      const response = await tutorChat({
        mode: activeMode,
        message: text,
        course_id: courseId,
        lesson_id: lessonId,
        lab_id: labId,
        session_id: sessionId,
        history,
        language: locale,
      });
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: response.answer,
          response: {
            ...response,
            suggested_commands: response.suggested_commands ?? [],
            diagnostics: response.diagnostics ?? [],
          },
        },
      ]);
      setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }), 30);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The tutor could not answer right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`rounded-xl border border-zinc-800 bg-zinc-950/80 ${compact ? '' : 'h-[620px]'} flex flex-col overflow-hidden`}>
      <div className="flex items-center justify-between border-b border-zinc-800 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 flex items-center justify-center">
            <Bot className="w-4 h-4 text-cyan-300" />
          </div>
          <div>
            <p className="text-xs font-semibold text-white">AI Infrastructure Tutor</p>
            <p className="text-[10px] text-zinc-500">Context-aware · never executes commands</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button onClick={() => setMessages([])} className="text-[10px] text-zinc-500 hover:text-zinc-300">
            Clear
          </button>
        )}
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-zinc-800 px-2 py-1.5">
        {MODES.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setMode(item.id)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[10px] ${
                mode === item.id ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30' : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
              }`}
            >
              <Icon className="w-3 h-3" /> {item.label}
            </button>
          );
        })}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
        {messages.length === 0 && (
          <div className="text-[11px] text-zinc-500 space-y-2">
            <p>
              Ask about the current lesson, your lab diagnostics, a failing service, or request a progressive hint. The tutor reads only your
              authorized course and lab context.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Why is my systemd service failing?',
                'Explain the current lesson',
                'Give me a hint without the answer',
                'Create a practice exercise',
              ].map((example) => (
                <button
                  key={example}
                  onClick={() => send(example)}
                  className="rounded-md border border-zinc-800 bg-zinc-900/50 px-2 py-1 text-[10px] text-zinc-400 hover:border-cyan-500/30 hover:text-cyan-300"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((message, index) => (
          <div key={index} className={message.role === 'user' ? 'flex justify-end' : ''}>
            <div
              className={
                message.role === 'user'
                  ? 'max-w-[85%] rounded-lg rounded-br-sm bg-cyan-500/15 border border-cyan-500/20 px-3 py-2 text-[11px] text-cyan-100 whitespace-pre-wrap'
                  : 'max-w-[95%] rounded-lg rounded-bl-sm bg-zinc-900/70 border border-zinc-800 px-3 py-2 text-[11px] text-zinc-300 whitespace-pre-wrap'
              }
            >
              {message.content}
              {message.response && (message.response.suggested_commands ?? []).length > 0 && (
                <div className="mt-2 space-y-1.5 border-t border-zinc-800 pt-2">
                  <p className="text-[10px] uppercase tracking-wide text-zinc-500">Classified commands</p>
                  {(message.response.suggested_commands ?? []).slice(0, 6).map((command) => (
                    <div key={command.command} className={`rounded border px-2 py-1 font-mono text-[10px] ${riskClass(command.risk)}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate">{command.command}</span>
                        <span className="shrink-0 uppercase text-[9px]">{command.risk.replace('_', ' ')}</span>
                      </div>
                      <p className="mt-0.5 font-sans text-[9px] opacity-80">{command.reason}</p>
                    </div>
                  ))}
                </div>
              )}
              {(message.response?.diagnostics ?? []).length > 0 && (
                <div className="mt-2 space-y-1 border-t border-zinc-800 pt-2">
                  {(message.response?.diagnostics ?? []).slice(0, 4).map((diagnostic, diagIndex) => (
                    <p key={diagIndex} className="text-[10px] text-zinc-400">
                      <span className="uppercase text-[9px] text-zinc-500">{diagnostic.category}:</span> {diagnostic.summary}
                    </p>
                  ))}
                </div>
              )}
              {message.response && (
                <p className="mt-2 flex items-start gap-1 border-t border-zinc-800 pt-2 text-[9px] text-zinc-500">
                  <ShieldAlert className="w-3 h-3 shrink-0 mt-0.5" /> {message.response.safety_notice}
                </p>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="inline-flex items-center gap-2 text-[11px] text-zinc-500">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Analyzing authorized context…
          </div>
        )}
        {error && <p className="text-[11px] text-rose-400">{error}</p>}
      </div>

      <div className="border-t border-zinc-800 p-2.5">
        <div className="flex items-end gap-2">
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                send();
              }
            }}
            rows={2}
            placeholder={mode === 'hint' ? 'Optional: which task are you stuck on?' : 'Ask the infrastructure tutor…'}
            className="flex-1 resize-none rounded-md border border-zinc-800 bg-zinc-900/60 px-2.5 py-2 text-[11px] text-zinc-200 outline-none focus:border-cyan-500/40"
          />
          <button
            onClick={() => send()}
            disabled={loading}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/30 disabled:opacity-40"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};