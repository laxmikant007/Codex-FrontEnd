import { useEffect, useState, useCallback } from 'react';
import { useChatStore } from '@/stores/chat';
import { api } from '@/lib/api';

// Module-level guard so the hook can be called from multiple components
// without triggering duplicate API fetches
let bootstrapPromise: Promise<void> | null = null;

export function useConversations() {
  const setConversations = useChatStore((s) => s.setConversations);
  const conversations = useChatStore((s) => s.conversations);
  const updateConv = useChatStore((s) => s.updateConversation);
  const removeConv = useChatStore((s) => s.removeConversation);
  const setPreferences = useChatStore((s) => s.setPreferences);
  const setModels = useChatStore((s) => s.setModels);
  const [loading, setLoading] = useState(!bootstrapPromise);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [convs, settings] = await Promise.all([
        api.conversations.list(),
        api.settings.get(),
      ]);
      setConversations(convs);
      setPreferences(settings.preferences);
      setModels(settings.models);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [setConversations, setPreferences, setModels]);

  useEffect(() => {
    if (!bootstrapPromise) {
      bootstrapPromise = load().catch(() => { bootstrapPromise = null; });
    }
  }, [load]);

  const renameConversation = async (id: string, title: string) => {
    const updated = await api.conversations.update(id, { title });
    updateConv(id, { title: updated.title });
    return updated;
  };

  const deleteConversation = async (id: string) => {
    await api.conversations.delete(id);
    removeConv(id);
  };

  const archiveConversation = async (id: string, archive: boolean) => {
    const archived_at = archive ? new Date().toISOString() : null;
    const updated = await api.conversations.update(id, { archived_at });
    updateConv(id, { archived_at: updated.archived_at });
    return updated;
  };

  return {
    conversations,
    loading,
    error,
    refetch: load,
    renameConversation,
    deleteConversation,
    archiveConversation,
  };
}
