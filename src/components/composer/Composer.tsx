import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useChatStore } from '@/stores/chat';

interface ComposerProps {
  onSend: (message: string, model?: string) => void;
  onStop: () => void;
  isStreaming: boolean;
  initialValue?: string;
  onClearInitial?: () => void;
}

export function Composer({
  onSend,
  onStop,
  isStreaming,
  initialValue,
  onClearInitial,
}: ComposerProps) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const models = useChatStore(s => s.models);
  const preferences = useChatStore(s => s.preferences);
  const [selectedModel, setSelectedModel] = useState<string>(
    preferences?.default_model ?? 'grok-3-mini'
  );

  useEffect(() => {
    if (preferences?.default_model) setSelectedModel(preferences.default_model);
  }, [preferences?.default_model]);

  useEffect(() => {
    if (initialValue) {
      setText(initialValue);
      onClearInitial?.();
      textareaRef.current?.focus();
    }
  }, [initialValue, onClearInitial]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  }, [text]);

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;
    onSend(trimmed, selectedModel);
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [text, isStreaming, onSend, selectedModel]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    if (e.key === 'Escape' && isStreaming) {
      onStop();
    }
  };

  const canSend = text.trim().length > 0 && !isStreaming;

  return (
    <div className="px-4 pb-4 pt-2 safe-bottom">
      <div
        className={cn(
          'max-w-chat mx-auto rounded-2xl border border-border bg-background/80 glass',
          'shadow-[0_2px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_2px_20px_rgba(0,0,0,0.3)]',
          'transition-shadow duration-200',
          'focus-within:shadow-[0_4px_24px_rgba(0,0,0,0.12)] dark:focus-within:shadow-[0_4px_24px_rgba(0,0,0,0.4)]'
        )}
      >
        <textarea
          ref={textareaRef}
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything…"
          rows={1}
          disabled={isStreaming}
          className={cn(
            'w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm leading-relaxed',
            'placeholder:text-muted-foreground/60 focus:outline-none',
            'disabled:cursor-not-allowed',
            'max-h-[200px] overflow-y-auto scrollbar-none'
          )}
        />
        <div className="flex items-center justify-between px-3 pb-2.5">
          <div className="flex items-center">
            {models.length > 0 ? (
              <select
                value={selectedModel}
                onChange={e => setSelectedModel(e.target.value)}
                className="text-xs text-muted-foreground bg-transparent border-none outline-none cursor-pointer hover:text-foreground transition-colors pr-1 py-1"
                aria-label="Select model"
              >
                {models.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs text-muted-foreground">Grok</span>
            )}
          </div>

          <div className="flex items-center">
            {isStreaming ? (
              <button
                onClick={onStop}
                className="h-8 w-8 rounded-lg flex items-center justify-center bg-foreground text-background hover:bg-foreground/80 transition-colors"
                aria-label="Stop generation"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                onClick={handleSend}
                disabled={!canSend}
                className={cn(
                  'h-8 w-8 rounded-lg flex items-center justify-center transition-all duration-150',
                  canSend
                    ? 'bg-foreground text-background hover:bg-foreground/80'
                    : 'bg-muted text-muted-foreground cursor-not-allowed'
                )}
                aria-label="Send message"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
      <p className="text-center text-[11px] text-muted-foreground/40 mt-1.5">
        AI can make mistakes. Verify important information.
      </p>
    </div>
  );
}
