import { create } from 'zustand';
import type { Conversation, Message, UserPreferences, GrokModel } from '@/types';

interface ChatState {
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: Record<string, Message[]>;
  streamingMessageId: string | null;
  isStreaming: boolean;
  sidebarOpen: boolean;
  preferences: UserPreferences | null;
  models: GrokModel[];

  setConversations: (convs: Conversation[]) => void;
  addConversation: (conv: Conversation) => void;
  updateConversation: (id: string, partial: Partial<Conversation>) => void;
  removeConversation: (id: string) => void;
  setActiveConversation: (id: string | null) => void;
  setMessages: (convId: string, msgs: Message[]) => void;
  addMessage: (convId: string, msg: Message) => void;
  updateMessage: (convId: string, msgId: string, partial: Partial<Message>) => void;
  appendMessageContent: (convId: string, msgId: string, chunk: string) => void;
  setStreaming: (val: boolean) => void;
  setStreamingMessageId: (id: string | null) => void;
  setSidebarOpen: (val: boolean) => void;
  toggleSidebar: () => void;
  setPreferences: (prefs: UserPreferences) => void;
  setModels: (models: GrokModel[]) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  conversations: [],
  activeConversationId: null,
  messages: {},
  streamingMessageId: null,
  isStreaming: false,
  sidebarOpen: true,
  preferences: null,
  models: [],

  setConversations: (convs) => set({ conversations: convs }),
  addConversation: (conv) => set((s) => ({ conversations: [conv, ...s.conversations] })),
  updateConversation: (id, partial) =>
    set((s) => ({
      conversations: s.conversations.map((c) => (c.id === id ? { ...c, ...partial } : c)),
    })),
  removeConversation: (id) =>
    set((s) => ({
      conversations: s.conversations.filter((c) => c.id !== id),
      messages: Object.fromEntries(Object.entries(s.messages).filter(([k]) => k !== id)),
      activeConversationId: s.activeConversationId === id ? null : s.activeConversationId,
    })),

  setActiveConversation: (id) => set({ activeConversationId: id }),

  setMessages: (convId, msgs) =>
    set((s) => ({ messages: { ...s.messages, [convId]: msgs } })),
  addMessage: (convId, msg) =>
    set((s) => ({
      messages: { ...s.messages, [convId]: [...(s.messages[convId] ?? []), msg] },
    })),
  updateMessage: (convId, msgId, partial) =>
    set((s) => ({
      messages: {
        ...s.messages,
        [convId]: (s.messages[convId] ?? []).map((m) =>
          m.id === msgId ? { ...m, ...partial } : m
        ),
      },
    })),
  appendMessageContent: (convId, msgId, chunk) =>
    set((s) => ({
      messages: {
        ...s.messages,
        [convId]: (s.messages[convId] ?? []).map((m) =>
          m.id === msgId ? { ...m, content: m.content + chunk } : m
        ),
      },
    })),

  setStreaming: (val) => set({ isStreaming: val }),
  setStreamingMessageId: (id) => set({ streamingMessageId: id }),
  setSidebarOpen: (val) => set({ sidebarOpen: val }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setPreferences: (prefs) => set({ preferences: prefs }),
  setModels: (models) => set({ models }),
}));
