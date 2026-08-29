import React, { useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useChatStore } from '@/stores/chat';
import { useChat } from '@/hooks/useChat';
import { ChatHeader } from '@/components/layout/ChatHeader';
import { MessageList } from '@/components/chat/MessageList';
import { WelcomeScreen } from '@/components/chat/WelcomeScreen';
import { Composer } from '@/components/composer/Composer';

export function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const conversations = useChatStore(s => s.conversations);

  const conversationId = id ?? null;
  const activeConversation = conversations.find(c => c.id === conversationId);

  const { messages, isStreaming, loadingMessages, sendMessage, stopGeneration, regenerate } = useChat(conversationId);

  const [initialComposerValue, setInitialComposerValue] = useState('');

  const handleSend = useCallback(async (text: string, model?: string) => {
    if (!conversationId) {
      // Will create a new conversation on first message
      await sendMessage(text, model);
      // The useChat hook updates activeConversationId; we need to navigate to the new conv
      // This is handled in useChat via store state change + useEffect in App
    } else {
      await sendMessage(text, model);
    }
  }, [conversationId, sendMessage]);

  const handleSuggestion = useCallback((prompt: string) => {
    setInitialComposerValue(prompt);
  }, []);

  const showWelcome = messages.length === 0 && !loadingMessages && !isStreaming;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <ChatHeader title={activeConversation?.title} />

      <div className="flex-1 flex flex-col min-h-0">
        {showWelcome ? (
          <div className="flex-1 flex flex-col">
            <WelcomeScreen onSuggestion={handleSuggestion} />
          </div>
        ) : (
          <MessageList
            messages={messages}
            isStreaming={isStreaming}
            loadingMessages={loadingMessages}
            onRegenerate={regenerate}
          />
        )}
      </div>

      <Composer
        onSend={handleSend}
        onStop={stopGeneration}
        isStreaming={isStreaming}
        initialValue={initialComposerValue}
        onClearInitial={() => setInitialComposerValue('')}
      />
    </div>
  );
}
