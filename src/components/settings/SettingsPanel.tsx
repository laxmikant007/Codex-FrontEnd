import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Sun, Moon, Monitor, Trash2 } from 'lucide-react';
import { useChatStore } from '@/stores/chat';
import { useTheme } from '@/hooks/useTheme';
import { api } from '@/lib/api';
import { toast } from '@/components/ui/toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const THEME_OPTIONS = [
  { id: 'light' as const, label: 'Light', icon: Sun },
  { id: 'dark' as const, label: 'Dark', icon: Moon },
  { id: 'system' as const, label: 'System', icon: Monitor },
];

export function SettingsPanel() {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const preferences = useChatStore(s => s.preferences);
  const models = useChatStore(s => s.models);
  const setPreferences = useChatStore(s => s.setPreferences);
  const setConversations = useChatStore(s => s.setConversations);
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);

  const handleModelChange = async (model: string) => {
    try {
      const updated = await api.settings.update({ default_model: model });
      setPreferences(updated);
    } catch {
      toast.error('Failed to update settings');
    }
  };

  const handleDeleteAll = async () => {
    setDeletingAll(true);
    try {
      const convs = await api.conversations.list();
      await Promise.all(convs.map(c => api.conversations.delete(c.id)));
      setConversations([]);
      toast.success('All conversations deleted');
      navigate('/');
    } catch {
      toast.error('Failed to delete conversations');
    } finally {
      setDeletingAll(false);
      setShowDeleteAll(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center h-12 px-4 border-b border-border shrink-0 bg-background/80 glass">
        <button
          onClick={() => navigate(-1)}
          className="h-8 w-8 flex items-center justify-center rounded-md mr-3 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          aria-label="Go back"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-sm font-medium">Settings</h1>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-lg mx-auto space-y-8">

          {/* Appearance */}
          <section>
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Appearance</h2>
            <div className="space-y-3">
              <div className="bg-surface rounded-xl p-4 border border-border">
                <p className="text-sm font-medium mb-3">Theme</p>
                <div className="flex gap-2">
                  {THEME_OPTIONS.map(opt => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => setTheme(opt.id)}
                        className={cn(
                          'flex-1 flex flex-col items-center gap-1.5 py-2.5 rounded-lg border text-xs font-medium transition-colors',
                          theme === opt.id
                            ? 'border-foreground/50 bg-accent text-foreground'
                            : 'border-border text-muted-foreground hover:text-foreground hover:border-border/80'
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Chat */}
          <section>
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Chat</h2>
            <div className="bg-surface rounded-xl border border-border divide-y divide-border">
              {/* Default model */}
              <div className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm font-medium">Default model</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Used for new conversations</p>
                </div>
                <select
                  value={preferences?.default_model ?? 'grok-3-mini'}
                  onChange={e => handleModelChange(e.target.value)}
                  className="text-sm bg-surface-muted border border-border rounded-lg px-2 py-1.5 outline-none focus:ring-1 focus:ring-ring"
                >
                  {models.map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Data */}
          <section>
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Data</h2>
            <div className="bg-surface rounded-xl border border-border">
              <div className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm font-medium">Delete all conversations</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Permanently remove all chat history</p>
                </div>
                <button
                  onClick={() => setShowDeleteAll(true)}
                  className="flex items-center gap-1.5 text-sm text-destructive hover:bg-destructive/10 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete all
                </button>
              </div>
            </div>
          </section>

          {/* About */}
          <section>
            <div className="text-center text-xs text-muted-foreground space-y-1">
              <p className="font-semibold text-foreground">Codex</p>
              <p>AI chat powered by Grok · Built on Cloudflare Workers</p>
            </div>
          </section>
        </div>
      </div>

      <Dialog open={showDeleteAll} onOpenChange={setShowDeleteAll}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete all conversations?</DialogTitle>
            <DialogDescription>
              All your conversations and messages will be permanently deleted. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 mt-2">
            <button
              onClick={() => setShowDeleteAll(false)}
              className="px-4 py-2 text-sm rounded-lg border border-border hover:bg-accent transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleDeleteAll}
              disabled={deletingAll}
              className="px-4 py-2 text-sm rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors disabled:opacity-60"
            >
              {deletingAll ? 'Deleting…' : 'Delete all'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
