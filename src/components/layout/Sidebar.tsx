import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Plus, Search, Settings, MoreHorizontal, Pencil, Archive, LogOut,
  Trash2, X,
} from 'lucide-react';
import { useChatStore } from '@/stores/chat';
import { useConversations } from '@/hooks/useConversations';
import { groupConversationsByDate, truncateTitle, debounce, cn } from '@/lib/utils';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { toast } from '@/components/ui/toast';
import type { Conversation } from '@/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

interface SidebarProps {
  onNewChat: () => void;
  onClose?: () => void;
}

function ConversationItem({
  conv,
  isActive,
  onSelect,
  onRename,
  onArchive,
  onDelete,
}: {
  conv: Conversation;
  isActive: boolean;
  onSelect: () => void;
  onRename: (title: string) => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(conv.title);
  const renameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isRenaming) {
      setRenameValue(conv.title);
      setTimeout(() => renameInputRef.current?.select(), 10);
    }
  }, [isRenaming, conv.title]);

  const handleRenameSubmit = () => {
    const trimmed = renameValue.trim();
    if (trimmed && trimmed !== conv.title) onRename(trimmed);
    setIsRenaming(false);
  };

  if (isRenaming) {
    return (
      <div className="px-2 py-0.5">
        <input
          ref={renameInputRef}
          value={renameValue}
          onChange={e => setRenameValue(e.target.value)}
          onBlur={handleRenameSubmit}
          onKeyDown={e => {
            if (e.key === 'Enter') handleRenameSubmit();
            if (e.key === 'Escape') setIsRenaming(false);
          }}
          className="w-full text-sm bg-surface border border-border rounded-md px-2 py-1.5 outline-none focus:ring-1 focus:ring-ring"
          aria-label="Rename conversation"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'group flex items-center gap-1 px-2 py-1.5 rounded-lg cursor-pointer transition-colors',
        'hover:bg-accent',
        isActive && 'bg-accent'
      )}
    >
      <button
        onClick={onSelect}
        className="flex-1 text-left truncate text-sm text-foreground/80 hover:text-foreground min-w-0"
        title={conv.title}
      >
        {truncateTitle(conv.title, 34)}
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className={cn(
              'shrink-0 h-6 w-6 flex items-center justify-center rounded-md',
              'text-muted-foreground hover:text-foreground hover:bg-surface-muted transition-colors',
              'opacity-0 group-hover:opacity-100',
              isActive && 'opacity-100'
            )}
            onClick={e => e.stopPropagation()}
            aria-label="Conversation options"
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start">
          <DropdownMenuItem onClick={() => setIsRenaming(true)}>
            <Pencil className="h-3.5 w-3.5" /> Rename
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onArchive}>
            <Archive className="h-3.5 w-3.5" /> Archive
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive onClick={onDelete}>
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function Sidebar({ onNewChat, onClose }: SidebarProps) {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { id: activeId } = useParams<{ id: string }>();
  const { conversations, renameConversation, deleteConversation, archiveConversation } = useConversations();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ conversation_id: string; conversation_title: string }>>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);

  const debouncedSearch = useCallback(
    debounce(async (q: string) => {
      if (!q.trim() || q.length < 2) { setSearchResults([]); setIsSearching(false); return; }
      setIsSearching(true);
      try {
        const results = await api.conversations.search(q);
        setSearchResults(results);
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300),
    []
  );

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    debouncedSearch(q);
  };

  const handleSelect = (id: string) => {
    navigate(`/c/${id}`);
    onClose?.();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteConversation(deleteTarget.id);
      if (activeId === deleteTarget.id) navigate('/');
      toast.success('Conversation deleted');
    } catch {
      toast.error('Failed to delete conversation');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleRename = async (id: string, title: string) => {
    try {
      await renameConversation(id, title);
      toast.success('Conversation renamed');
    } catch {
      toast.error('Failed to rename conversation');
    }
  };

  const handleArchive = async (conv: Conversation) => {
    try {
      await archiveConversation(conv.id, true);
      if (activeId === conv.id) navigate('/');
      toast.success('Conversation archived');
    } catch {
      toast.error('Failed to archive conversation');
    }
  };

  const displayConvs = searchQuery.length >= 2 ? searchResults.map(r => ({ id: r.conversation_id, title: r.conversation_title })) : null;
  const grouped = displayConvs ? null : groupConversationsByDate<Conversation>(conversations);

  const DATE_ORDER = ['Today', 'Yesterday', 'Previous 7 days', 'Previous 30 days', 'Older'];

  return (
    <>
      <aside className={cn(
        'flex flex-col h-full w-full bg-surface border-r border-border',
        'transition-all duration-250 ease-out'
      )}>
        {/* Header */}
        <div className="flex items-center justify-between px-3 pt-4 pb-2">
          <span className="font-semibold text-sm tracking-tight text-foreground">Codex</span>
          {onClose && (
            <button onClick={onClose} className="h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* New Chat */}
        <div className="px-2 pb-2">
          <button
            onClick={onNewChat}
            className="w-full flex items-center gap-2 text-sm px-3 py-2 rounded-lg text-foreground/80 hover:text-foreground hover:bg-accent transition-colors"
          >
            <Plus className="h-4 w-4" />
            New chat
          </button>
        </div>

        {/* Search */}
        <div className="px-2 pb-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <input
              value={searchQuery}
              onChange={e => handleSearchChange(e.target.value)}
              placeholder="Search conversations…"
              className="w-full pl-8 pr-3 py-1.5 text-sm bg-surface-muted border border-transparent rounded-lg placeholder:text-muted-foreground/60 focus:outline-none focus:border-border transition-colors"
              aria-label="Search conversations"
            />
            {searchQuery && (
              <button onClick={() => { setSearchQuery(''); setSearchResults([]); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto scrollbar-none px-2 pb-2">
          {displayConvs !== null ? (
            // Search results
            <div>
              {isSearching && <p className="text-xs text-muted-foreground px-2 py-2">Searching…</p>}
              {!isSearching && displayConvs.length === 0 && (
                <p className="text-xs text-muted-foreground px-2 py-4 text-center">No results found</p>
              )}
              {displayConvs.map(r => (
                <div
                  key={r.id}
                  onClick={() => handleSelect(r.id)}
                  className={cn(
                    'px-2 py-1.5 rounded-lg cursor-pointer text-sm text-foreground/80 hover:bg-accent transition-colors truncate',
                    activeId === r.id && 'bg-accent'
                  )}
                >
                  {truncateTitle(r.title, 34)}
                </div>
              ))}
            </div>
          ) : (
            // Grouped conversations
            grouped && DATE_ORDER.map(label => {
              const group = grouped.get(label);
              if (!group || group.length === 0) return null;
              return (
                <div key={label} className="mb-3">
                  <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide px-2 py-1.5">
                    {label}
                  </p>
                  {group.map(conv => (
                    <ConversationItem
                      key={conv.id}
                      conv={conv as Conversation}
                      isActive={activeId === conv.id}
                      onSelect={() => handleSelect(conv.id)}
                      onRename={(title) => handleRename(conv.id, title)}
                      onArchive={() => handleArchive(conv as Conversation)}
                      onDelete={() => setDeleteTarget(conv as Conversation)}
                    />
                  ))}
                </div>
              );
            })
          )}

          {!searchQuery && conversations.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-8">No conversations yet</p>
          )}
        </div>

        {/* Settings + account footer */}
        <div className="px-2 pb-3 border-t border-border pt-2 mt-auto">
          <button
            onClick={() => { navigate('/settings'); onClose?.(); }}
            className="w-full flex items-center gap-2 text-sm px-3 py-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <Settings className="h-4 w-4" />
            Settings
          </button>
          {user && (
            <div className="mt-1 flex items-center gap-2 px-3 py-2">
              {user.avatar_url ? (
                <img src={user.avatar_url} alt="" referrerPolicy="no-referrer" className="h-6 w-6 rounded-full" />
              ) : (
                <div className="grid h-6 w-6 place-items-center rounded-full bg-accent text-[11px] font-medium">
                  {(user.name ?? user.email ?? '?').slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="flex-1 truncate text-xs text-muted-foreground">{user.name ?? user.email}</span>
              <button
                onClick={() => signOut()}
                title="Sign out"
                className="rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete conversation?</DialogTitle>
            <DialogDescription>
              "{deleteTarget?.title}" and all its messages will be permanently deleted. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 mt-2">
            <button
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 text-sm rounded-lg border border-border hover:bg-accent transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              className="px-4 py-2 text-sm rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors"
            >
              Delete
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
