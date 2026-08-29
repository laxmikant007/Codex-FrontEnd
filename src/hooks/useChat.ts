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
      const activeModel = model ?? store.preferences?.default_model ?? 'groq/compound';

      const userMsg = makeOptimisticMessage(tempConvId, text);
      store.addMessage(tempConvId, userMsg);
      store.setStreaming(true);

      let placeholderMsg = makePlaceholderMessage(tempConvId, activeModel);
      let resolvedConvId = tempConvId;
      let placeholderAdded = false;
      let doneReceived = false;
      // Prevent finally from double-handling after catch already ran
      let terminalHandled = false;

      // Typewriter queue — drips characters at ~60fps so text appears like typing
      const tokenQueue: string[] = [];
      let displayedContent = '';
      let rafId: number | null = null;

      const drip = () => {
        if (tokenQueue.length === 0) { rafId = null; return; }
        const batch = Math.min(Math.max(Math.ceil(tokenQueue.length / 4), 3), 16);
        for (let i = 0; i < batch && tokenQueue.length > 0; i++) {
          displayedContent += tokenQueue.shift()!;
        }
        store.updateMessage(resolvedConvId, placeholderMsg.id, {
          content: displayedContent,
          status: 'streaming',
        });
        rafId = requestAnimationFrame(drip);
      };

      const enqueueText = (text: string) => {
        for (const ch of text) tokenQueue.push(ch);
        if (rafId === null) rafId = requestAnimationFrame(drip);
      };

      const flushQueue = () => {
        if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
        while (tokenQueue.length > 0) displayedContent += tokenQueue.shift()!;
      };

      // Add an error bubble — works whether or not placeholder was already added
      const showError = () => {
        if (placeholderAdded) {
          store.updateMessage(resolvedConvId, placeholderMsg.id, {
            content: displayedContent,
            status: 'error',
          });
        } else {
          store.addMessage(resolvedConvId, {
            ...placeholderMsg,
            conversation_id: resolvedConvId,
            content: displayedContent,
            status: 'error',
          });
        }
      };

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
                  store.setMessages(resolvedConvId, currentMsgs.map(m => ({ ...m, conversation_id: resolvedConvId })));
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
            onChunk: (text) => {
              enqueueText(text);
            },
            onDone: (e) => {
              doneReceived = true;
              flushQueue();
              store.updateMessage(resolvedConvId, placeholderMsg.id, {
                id: e.message_id ?? placeholderMsg.id,
                content: displayedContent,
                status: 'completed',
              });
              store.updateConversation(resolvedConvId, { updated_at: new Date().toISOString() });
              api.conversations.list().then(store.setConversations).catch(() => {});
            },
            onError: () => {
              terminalHandled = true;
              flushQueue();
              showError();
            },
          },
          controller.signal
        );
      } catch (err) {
        terminalHandled = true;
        flushQueue();
        if (err instanceof Error && err.name === 'AbortError') {
          if (placeholderAdded) {
            store.updateMessage(resolvedConvId, placeholderMsg.id, {
              content: displayedContent,
              status: 'cancelled',
            });
          }
        } else {
          showError();
        }
      } finally {
        flushQueue();
        // Only finalize if neither onDone nor a terminal error already handled it
        if (!doneReceived && !terminalHandled) {
          if (placeholderAdded) {
            // Stream ended without done or error (timeout / connection drop) — keep what we have
            store.updateMessage(resolvedConvId, placeholderMsg.id, {
              content: displayedContent,
              status: displayedContent ? 'completed' : 'error',
            });
          } else {
            // Never got meta OR done — backend timed out before responding
            store.addMessage(resolvedConvId, {
              ...placeholderMsg,
              conversation_id: resolvedConvId,
              content: '',
              status: 'error',
            });
          }
        }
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
      store.conversations.find((c) => c.id === conversationId)?.model ?? 'groq/compound';
    const placeholderMsg = makePlaceholderMessage(conversationId, activeModel);
    store.addMessage(conversationId, placeholderMsg);

    let currentMsgId = placeholderMsg.id;
    let doneReceived = false;
    let terminalHandled = false;

    const tokenQueue: string[] = [];
    let displayedContent = '';
    let rafId: number | null = null;

    const drip = () => {
      if (tokenQueue.length === 0) { rafId = null; return; }
      const batch = Math.min(Math.max(Math.ceil(tokenQueue.length / 4), 3), 16);
      for (let i = 0; i < batch && tokenQueue.length > 0; i++) {
        displayedContent += tokenQueue.shift()!;
      }
      store.updateMessage(conversationId, currentMsgId, { content: displayedContent });
      rafId = requestAnimationFrame(drip);
    };

    const enqueueText = (text: string) => {
      for (const ch of text) tokenQueue.push(ch);
      if (rafId === null) rafId = requestAnimationFrame(drip);
    };

    const flushQueue = () => {
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
      while (tokenQueue.length > 0) displayedContent += tokenQueue.shift()!;
    };

    try {
      await api.chat.regenerate(
        conversationId,
        {
          onMeta: (e) => {
            if (e.message_id) {
              store.updateMessage(conversationId, currentMsgId, { id: e.message_id });
              currentMsgId = e.message_id;
            }
          },
          onChunk: (text) => { enqueueText(text); },
          onDone: () => {
            doneReceived = true;
            flushQueue();
            store.updateMessage(conversationId, currentMsgId, { content: displayedContent, status: 'completed' });
          },
          onError: () => {
            terminalHandled = true;
            flushQueue();
            store.updateMessage(conversationId, currentMsgId, { content: displayedContent, status: 'error' });
          },
        },
        controller.signal
      );
    } catch (err) {
      terminalHandled = true;
      flushQueue();
      if (!(err instanceof Error && err.name === 'AbortError')) {
        store.updateMessage(conversationId, currentMsgId, { content: displayedContent, status: 'error' });
      } else {
        store.updateMessage(conversationId, currentMsgId, { content: displayedContent, status: 'cancelled' });
      }
    } finally {
      flushQueue();
      if (!doneReceived && !terminalHandled) {
        store.updateMessage(conversationId, currentMsgId, {
          content: displayedContent,
          status: displayedContent ? 'completed' : 'error',
        });
      }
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
