import React from 'react';
import { Menu } from 'lucide-react';
import { useChatStore } from '@/stores/chat';
import { truncateTitle, cn } from '@/lib/utils';

interface ChatHeaderProps {
  title?: string;
}

export function ChatHeader({ title }: ChatHeaderProps) {
  const toggleSidebar = useChatStore(s => s.toggleSidebar);
  const sidebarOpen = useChatStore(s => s.sidebarOpen);

  return (
    <header className={cn(
      'flex items-center h-12 px-4 border-b border-border shrink-0',
      'bg-background/80 glass sticky top-0 z-10'
    )}>
      {/* Mobile menu toggle */}
      <button
        onClick={toggleSidebar}
        className={cn(
          'h-8 w-8 flex items-center justify-center rounded-md mr-2',
          'text-muted-foreground hover:text-foreground hover:bg-accent transition-colors',
          'lg:hidden'
        )}
        aria-label="Toggle sidebar"
      >
        <Menu className="h-4 w-4" />
      </button>

      {/* Desktop sidebar toggle */}
      <button
        onClick={toggleSidebar}
        className={cn(
          'h-8 w-8 items-center justify-center rounded-md mr-2',
          'text-muted-foreground hover:text-foreground hover:bg-accent transition-colors',
          'hidden lg:flex',
          sidebarOpen && 'lg:hidden'
        )}
        aria-label="Open sidebar"
      >
        <Menu className="h-4 w-4" />
      </button>

      {/* Title */}
      <div className="flex-1 min-w-0">
        {title ? (
          <h1 className="text-sm font-medium text-foreground truncate">
            {truncateTitle(title, 60)}
          </h1>
        ) : (
          <span className="text-sm font-semibold text-foreground">Codex</span>
        )}
      </div>
    </header>
  );
}
