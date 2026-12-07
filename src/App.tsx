import React, { useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { useChatStore } from '@/stores/chat';
import { AppLayout } from '@/components/layout/AppLayout';
import { ChatPage } from '@/pages/ChatPage';
import { SettingsPanel } from '@/components/settings/SettingsPanel';
import { useAuth } from '@/lib/auth';
import { LoginGate } from '@/components/LoginGate';

// Watch the activeConversationId in the store and navigate to it
// This is needed when a new conversation is created during a chat
function NavigationSync() {
  const navigate = useNavigate();
  const activeConversationId = useChatStore(s => s.activeConversationId);

  useEffect(() => {
    if (activeConversationId) {
      navigate(`/c/${activeConversationId}`, { replace: true });
    }
  }, [activeConversationId, navigate]);

  return null;
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }
  if (!user) return <LoginGate />;

  return (
    <>
      <NavigationSync />
      <Routes>
        <Route
          path="/"
          element={
            <AppLayout>
              <ChatPage />
            </AppLayout>
          }
        />
        <Route
          path="/c/:id"
          element={
            <AppLayout>
              <ChatPage />
            </AppLayout>
          }
        />
        <Route
          path="/settings"
          element={
            <AppLayout>
              <SettingsPanel />
            </AppLayout>
          }
        />
        <Route
          path="*"
          element={
            <AppLayout>
              <ChatPage />
            </AppLayout>
          }
        />
      </Routes>
    </>
  );
}
