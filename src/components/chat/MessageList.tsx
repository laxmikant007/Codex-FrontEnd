import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ChevronDown } from 'lucide-react';
import { MessageItem } from './MessageItem';
import type { Message } from '@/types';
import { cn } from '@/lib/utils';

interface MessageListProps {
  messages: Message[];
  isStreaming: boolean;
  loadingMessages?: boolean;
  onRegenerate?: () => void;
}

function MessageSkeleton() {
  return (
    <div className="py-4 px-4 md:px-0 max-w-chat mx-auto space-y-3 animate-pulse">
      <div className="h-4 bg-surface-muted rounded w-3/4" />
      <div className="h-4 bg-surface-muted rounded w-full" />
      <div className="h-4 bg-surface-muted rounded w-5/6" />
    </div>
  );
}

export function MessageList({
  messages,
  isStreaming,
  loadingMessages,
  onRegenerate,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const isNearBottomRef = useRef(true);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    bottomRef.current?.scrollIntoView({ behavior, block: 'end' });
  }, []);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distFromBottom < 80;
    setShowScrollButton(distFromBottom > 200 && isStreaming);
  }, [isStreaming]);

  useEffect(() => {
    if (isNearBottomRef.current) {
      scrollToBottom('smooth');
    }
  }, [messages, scrollToBottom]);

  useEffect(() => {
    scrollToBottom('instant' as ScrollBehavior);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nonSystemMessages = messages.filter(m => m.role !== 'system');

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto scrollbar-none pb-4"
    >
      <div className="max-w-chat mx-auto w-full">
        {loadingMessages ? (
          <div className="pt-8">
            <MessageSkeleton />
            <MessageSkeleton />
          </div>
        ) : (
          <div className="pt-4">
            {nonSystemMessages.map((msg, i) => (
              <MessageItem
                key={msg.id}
                message={msg}
                isLast={i === nonSystemMessages.length - 1}
                onRegenerate={msg.role === 'assistant' ? onRegenerate : undefined}
              />
            ))}
          </div>
        )}
        <div ref={bottomRef} className="h-1" />
      </div>

      {showScrollButton && (
        <button
          onClick={() => {
            scrollToBottom();
            setShowScrollButton(false);
          }}
          className={cn(
            'fixed bottom-28 left-1/2 -translate-x-1/2 flex items-center gap-1.5',
            'text-xs font-medium bg-background border border-border rounded-full px-3 py-1.5 shadow-md',
            'hover:bg-accent transition-colors animate-fade-in z-10'
          )}
        >
          <ChevronDown className="h-3.5 w-3.5" />
          Latest response
        </button>
      )}
    </div>
  );
}
