import { useCallback, useEffect, useRef, useState } from 'react';
import { useChatStore } from '@/stores/chat';
import { api } from '@/lib/api';
import type { Message } from '@/types';

function makeOptimisticMessage(convId: string, content: string): Message {
  return {
    id: `optimistic-${crypto.randomUUID()}`,
    conversation_id: convId,
    role: 'user',
    content,
    model: null,
    status: 'completed',
    metadata: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

function makePlaceholderMessage(convId: string, model: string): Message {
  return {
    id: `streaming-${crypto.randomUUID()}`,
    conversation_id: convId,
    role: 'assistant',
    content: '',
    model,
    status: 'streaming',
    metadata: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function useChat(conversationId: string | null) {
  const store = useChatStore();
  const abortRef = useRef<AbortController | null>(null);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const messages = conversationId ? (store.messages[conversationId] ?? []) : [];

  useEffect(() => {
    if (!conversationId) return;
    if (store.messages[conversationId]) return;

    setLoadingMessages(true);
    api.conversations
      .messages(conversationId)
      .then(({ messages: msgs }) => {
        store.setMessages(conversationId, msgs);
      })
      .catch(console.error)
      .finally(() => setLoadingMessages(false));
  }, [conversationId]); // eslint-disable-line react-hooks/exhaustive-deps

  const sendMessage = useCallback(
    async (text: string, model?: string) => {
      if (store.isStreaming) return;

      const controller = new AbortController();
      abortRef.current = controller;

      const tempConvId = conversationId ?? `temp-${crypto.randomUUID()}`;
      const activeModel =
        model ?? store.preferences?.default_model ?? 'grok-3-mini';

      const userMsg = makeOptimisticMessage(tempConvId, text);
      store.addMessage(tempConvId, userMsg);
      store.setStreaming(true);

      let placeholderMsg = makePlaceholderMessage(tempConvId, activeModel);
      let resolvedConvId = tempConvId;
      let placeholderAdded = false;

      try {
        await api.chat.stream(
          {
            conversation_id: conversationId ?? undefined,
            message: text,
            model: activeModel,
          },
          {
            onMeta: (e) => {
              if (e.conversation_id) {
                resolvedConvId = e.conversation_id;
                if (tempConvId !== resolvedConvId) {
                  const currentMsgs = store.messages[tempConvId] ?? [];
                  const migratedMsgs = currentMsgs.map((m) => ({
                    ...m,
                    conversation_id: resolvedConvId,
                  }));
                  store.setMessages(resolvedConvId, migratedMsgs);
                  store.setActiveConversation(resolvedConvId);
                }
              }
              placeholderMsg = {
                ...placeholderMsg,
                conversation_id: resolvedConvId,
                id: e.message_id ?? placeholderMsg.id,
              };
              store.addMessage(resolvedConvId, placeholderMsg);
              placeholderAdded = true;
            },
            onChunk: (_, accumulated) => {
              store.updateMessage(resolvedConvId, placeholderMsg.id, {
                content: accumulated,
                status: 'streaming',
              });
            },
            onDone: (e) => {
              store.updateMessage(resolvedConvId, placeholderMsg.id, {
                id: e.message_id ?? placeholderMsg.id,
                status: 'completed',
              });
              store.updateConversation(resolvedConvId, {
                updated_at: new Date().toISOString(),
              });
              api.conversations.list().then(store.setConversations).catch(() => {});
            },
            onError: () => {
              if (placeholderAdded) {
                store.updateMessage(resolvedConvId, placeholderMsg.id, {
                  status: 'error',
                });
              }
            },
          },
          controller.signal
        );
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          if (placeholderAdded) {
            store.updateMessage(resolvedConvId, placeholderMsg.id, {
              status: 'cancelled',
            });
          }
        } else {
          if (placeholderAdded) {
            store.updateMessage(resolvedConvId, placeholderMsg.id, {
              status: 'error',
            });
          }
        }
      } finally {
        store.setStreaming(false);
        store.setStreamingMessageId(null);
        abortRef.current = null;
      }
    },
    [conversationId, store]
  );

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const regenerate = useCallback(async () => {
    if (!conversationId || store.isStreaming) return;

    const controller = new AbortController();
    abortRef.current = controller;
    store.setStreaming(true);

    const activeModel =
      store.conversations.find((c) => c.id === conversationId)?.model ??
      'grok-3-mini';
    const placeholderMsg = makePlaceholderMessage(conversationId, activeModel);
    store.addMessage(conversationId, placeholderMsg);

    try {
      await api.chat.regenerate(
        conversationId,
        {
          onMeta: (e) => {
            if (e.message_id) {
              store.updateMessage(conversationId, placeholderMsg.id, {
                id: e.message_id,
              });
            }
          },
          onChunk: (_, accumulated) => {
            store.updateMessage(conversationId, placeholderMsg.id, {
              content: accumulated,
            });
          },
          onDone: () => {
            store.updateMessage(conversationId, placeholderMsg.id, {
              status: 'completed',
            });
          },
          onError: () => {
            store.updateMessage(conversationId, placeholderMsg.id, {
              status: 'error',
            });
          },
        },
        controller.signal
      );
    } catch {
      store.updateMessage(conversationId, placeholderMsg.id, { status: 'error' });
    } finally {
      store.setStreaming(false);
      abortRef.current = null;
    }
  }, [conversationId, store]);

  return {
    messages,
    isStreaming: store.isStreaming,
    loadingMessages,
    sendMessage,
    stopGeneration,
    regenerate,
  };
}
