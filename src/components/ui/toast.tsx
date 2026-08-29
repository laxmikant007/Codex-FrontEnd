import * as React from 'react';
import * as ToastPrimitive from '@radix-ui/react-toast';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ToastData {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'destructive';
}

export const toast = {
  success: (title: string, description?: string) => {
    window.dispatchEvent(
      new CustomEvent('codex-toast', { detail: { title, description, variant: 'default' } })
    );
  },
  error: (title: string, description?: string) => {
    window.dispatchEvent(
      new CustomEvent('codex-toast', { detail: { title, description, variant: 'destructive' } })
    );
  },
};

export function Toaster() {
  const [toasts, setToasts] = React.useState<ToastData[]>([]);

  const addToast = React.useCallback((t: Omit<ToastData, 'id'>) => {
    const id = crypto.randomUUID();
    setToasts(prev => [...prev, { ...t, id }]);
    setTimeout(() => setToasts(prev => prev.filter(x => x.id !== id)), 4000);
  }, []);

  React.useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<Omit<ToastData, 'id'>>).detail;
      addToast(detail);
    };
    window.addEventListener('codex-toast', handler);
    return () => window.removeEventListener('codex-toast', handler);
  }, [addToast]);

  return (
    <ToastPrimitive.Provider swipeDirection="right">
      {toasts.map(t => (
        <ToastPrimitive.Root
          key={t.id}
          open={true}
          className={cn(
            'flex items-start gap-3 rounded-xl border border-border bg-background p-4 shadow-lg animate-fade-in min-w-[280px]',
            t.variant === 'destructive' && 'border-destructive/30 bg-destructive/5'
          )}
        >
          <div className="flex-1 min-w-0">
            <ToastPrimitive.Title
              className={cn(
                'text-sm font-medium',
                t.variant === 'destructive' && 'text-destructive'
              )}
            >
              {t.title}
            </ToastPrimitive.Title>
            {t.description && (
              <ToastPrimitive.Description className="mt-0.5 text-xs text-muted-foreground">
                {t.description}
              </ToastPrimitive.Description>
            )}
          </div>
          <ToastPrimitive.Close className="shrink-0 text-muted-foreground hover:text-foreground transition-colors mt-0.5">
            <X className="h-3.5 w-3.5" />
          </ToastPrimitive.Close>
        </ToastPrimitive.Root>
      ))}
      <ToastPrimitive.Viewport className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-[320px]" />
    </ToastPrimitive.Provider>
  );
}
