import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function formatRelativeDate(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays <= 7) return 'Previous 7 days';
  if (diffDays <= 30) return 'Previous 30 days';
  return 'Older';
}

export function groupConversationsByDate<T extends { id: string; updated_at: string }>(
  conversations: T[]
): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const conv of conversations) {
    const label = formatRelativeDate(conv.updated_at);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label)!.push(conv);
  }
  return groups;
}

export function truncateTitle(title: string, maxLen = 40): string {
  return title.length > maxLen ? title.slice(0, maxLen - 1) + '…' : title;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function debounce<A extends any[]>(
  fn: (...args: A) => unknown,
  delay: number
): (...args: A) => void {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: A) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
