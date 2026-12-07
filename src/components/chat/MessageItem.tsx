import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Components } from 'react-markdown';
import { Copy, Check, RefreshCw, AlertCircle } from 'lucide-react';
import { cn, copyToClipboard } from '@/lib/utils';
import { CodeBlock } from './CodeBlock';
import { randomBuzzword } from '@/lib/buzzwords';
import type { Message } from '@/types';

interface MessageItemProps {
  message: Message;
  onRegenerate?: () => void;
  isLast?: boolean;
}

function ThinkingIndicator() {
  const [word, setWord] = useState(() => randomBuzzword());
  useEffect(() => {
    const id = setInterval(() => setWord(randomBuzzword()), 1400);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="flex items-center gap-2 h-6 py-1 text-sm text-muted-foreground select-none">
      <span key={word} className="animate-fade-in font-medium">{word}…</span>
      <span className="flex items-center gap-1">
        <span className="thinking-dot w-1.5 h-1.5 bg-muted-foreground rounded-full inline-block" />
        <span className="thinking-dot w-1.5 h-1.5 bg-muted-foreground rounded-full inline-block" />
        <span className="thinking-dot w-1.5 h-1.5 bg-muted-foreground rounded-full inline-block" />
      </span>
    </div>
  );
}

const markdownComponents: Components = {
  code({ className, children, ...props }) {
    const match = /language-(\w+)/.exec(className ?? '');
    const isBlock = match != null;
    const codeStr = String(children).replace(/\n$/, '');

    if (isBlock) {
      return <CodeBlock code={codeStr} language={match?.[1]} />;
    }
    return (
      <code
        className="bg-surface-muted text-foreground px-1.5 py-0.5 rounded text-[0.85em] font-mono"
        {...props}
      >
        {children}
      </code>
    );
  },
  pre({ children }) {
    return <>{children}</>;
  },
  table({ children }) {
    return (
      <div className="overflow-x-auto my-3">
        <table className="border-collapse w-full text-sm">{children}</table>
      </div>
    );
  },
};

export function MessageItem({ message, onRegenerate, isLast }: MessageItemProps) {
  const [copied, setCopied] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const isUser = message.role === 'user';
  const isStreaming = message.status === 'streaming';
  const isError = message.status === 'error';
  const isCancelled = message.status === 'cancelled';

  const handleCopy = async () => {
    const ok = await copyToClipboard(message.content);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="group relative py-2 px-4 md:px-0 animate-fade-in"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div
        className={cn(
          'max-w-chat mx-auto',
          isUser ? 'flex justify-end' : 'flex justify-start'
        )}
      >
        <div
          className={cn(
            'relative',
            isUser
              ? 'max-w-[85%] md:max-w-[75%] bg-surface-muted rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed'
              : 'w-full text-sm'
          )}
        >
          {isUser && (
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          )}

          {!isUser && (
            <>
              {isStreaming && !message.content && <ThinkingIndicator />}
              {(message.content || (!isStreaming && !isCancelled) || isError) && (
                <div className="message-prose">
                  {isError && (
                    <div className="flex items-center gap-2 text-destructive text-sm mb-3">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>Something went wrong generating this response.</span>
                    </div>
                  )}
                  {isCancelled && !message.content && (
                    <span className="text-muted-foreground text-sm italic">
                      Generation stopped.
                    </span>
                  )}
                  {message.content && (
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={markdownComponents}
                    >
                      {message.content}
                    </ReactMarkdown>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {!isUser && message.content && (
        <div
          className={cn(
            'flex items-center gap-1 mt-1.5 max-w-chat mx-auto transition-opacity duration-150 px-4 md:px-0',
            showActions || isLast ? 'opacity-100' : 'opacity-0'
          )}
        >
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-md hover:bg-accent"
            aria-label="Copy message"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? 'Copied' : 'Copy'}
          </button>
          {onRegenerate && (isError || isLast) && (
            <button
              onClick={onRegenerate}
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-md hover:bg-accent"
              aria-label="Regenerate response"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate
            </button>
          )}
        </div>
      )}
    </div>
  );
}
