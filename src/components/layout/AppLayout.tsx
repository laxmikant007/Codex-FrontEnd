import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChatStore } from '@/stores/chat';
import { useConversations } from '@/hooks/useConversations';
import { useTheme } from '@/hooks/useTheme';
import { Sidebar } from './Sidebar';
import { cn } from '@/lib/utils';

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const navigate = useNavigate();
  const sidebarOpen = useChatStore(s => s.sidebarOpen);
  const setSidebarOpen = useChatStore(s => s.setSidebarOpen);
  const setActiveConversation = useChatStore(s => s.setActiveConversation);

  // Initialize theme
  useTheme();

  // Load conversations on mount (hook handles this internally)
  useConversations();

  const handleNewChat = () => {
    setActiveConversation(null);
    navigate('/');
    // Close sidebar on mobile
    if (window.innerWidth < 1024) setSidebarOpen(false);
  };

  // Close sidebar on mobile when clicking outside
  const handleOverlayClick = () => {
    if (window.innerWidth < 1024) setSidebarOpen(false);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().includes('MAC');
      const mod = isMac ? e.metaKey : e.ctrlKey;

      if (mod && e.shiftKey && e.key === 'o') {
        e.preventDefault();
        handleNewChat();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      {/* Sidebar — desktop persistent, mobile overlay */}
      <div className={cn(
        'shrink-0 overflow-hidden transition-all duration-250 ease-out',
        // Desktop
        'hidden lg:block',
        sidebarOpen ? 'lg:w-[280px]' : 'lg:w-0',
      )}>
        <div className="h-full w-[280px]">
          <Sidebar onNewChat={handleNewChat} />
        </div>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={handleOverlayClick}
          />
          <div className="relative z-50 w-[280px] max-w-[85vw] h-full animate-slide-in">
            <Sidebar
              onNewChat={handleNewChat}
              onClose={() => setSidebarOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {children}
      </main>
    </div>
  );
}
