import { useEffect, useState } from 'react';
import { useChatStore } from '@/stores/chat';
import { api } from '@/lib/api';

export type ResolvedTheme = 'light' | 'dark';

export function useTheme() {
  const preferences = useChatStore((s) => s.preferences);
  const setPreferences = useChatStore((s) => s.setPreferences);
  const theme = preferences?.theme ?? 'system';

  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) =>
      setSystemTheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: ResolvedTheme = theme === 'system' ? systemTheme : theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  const setTheme = async (newTheme: 'light' | 'dark' | 'system') => {
    if (!preferences) return;
    const updated = await api.settings.update({ theme: newTheme });
    setPreferences(updated);
  };

  return { theme, setTheme, resolvedTheme };
}
