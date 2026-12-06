import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface MessageContentProps {
  content: string;
  className?: string;
}

interface Segment {
  kind: 'text' | 'code';
  lang?: string;
  body: string;
}

function splitCodeBlocks(raw: string): Segment[] {
  const segments: Segment[] = [];
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: 'text', body: raw.slice(lastIndex, match.index) });
    }
    segments.push({ kind: 'code', lang: match[1] || 'text', body: match[2].replace(/\n$/, '') });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < raw.length) {
    segments.push({ kind: 'text', body: raw.slice(lastIndex) });
  }
  return segments;
}

const CodeBlock: React.FC<{ lang: string; body: string }> = ({ lang, body }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(body);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="my-2 rounded-[6px] border border-[var(--nc-border)] bg-[var(--nc-bg-app)] overflow-hidden">
      <div className="px-3 py-1.5 border-b border-[var(--nc-border-subtle)] bg-[var(--nc-bg-secondary)] flex items-center justify-between text-[11px] font-mono text-[var(--nc-text-muted)]">
        <span>{lang}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 hover:text-[var(--nc-text-primary)] transition-colors cursor-pointer"
          aria-label="Copy code block"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-[var(--nc-success)]" />
              <span className="text-[var(--nc-success)]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto font-mono text-[12px] leading-relaxed text-[var(--nc-text-primary)]">
        <code>{body}</code>
      </pre>
    </div>
  );
};

export const MessageContent: React.FC<MessageContentProps> = ({ content, className = '' }) => {
  const segments = splitCodeBlocks(content || '');

  return (
    <div className={`space-y-1.5 text-[13px] leading-relaxed break-words ${className}`}>
      {segments.map((seg, idx) =>
        seg.kind === 'code' ? (
          <CodeBlock key={idx} lang={seg.lang || 'text'} body={seg.body} />
        ) : (
          <div key={idx} className="whitespace-pre-wrap">
            {seg.body}
          </div>
        )
      )}
    </div>
  );
};
