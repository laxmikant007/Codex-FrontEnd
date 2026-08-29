export type MessageRole = 'system' | 'user' | 'assistant' | 'tool';
export type MessageStatus = 'pending' | 'streaming' | 'completed' | 'error' | 'cancelled';
export type Theme = 'light' | 'dark' | 'system';

export interface Message {
  id: string;
  conversation_id: string;
  role: MessageRole;
  content: string;
  model: string | null;
  status: MessageStatus;
  metadata: {
    finish_reason?: string;
    input_tokens?: number;
    output_tokens?: number;
    model?: string;
  } | null;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  user_id: string | null;
  title: string;
  model: string;
  system_prompt: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface UserPreferences {
  id: string;
  user_id: string | null;
  theme: Theme;
  default_model: string;
  temperature: number;
  stream_responses: boolean;
  created_at: string;
  updated_at: string;
}

export interface GrokModel {
  id: string;
  name: string;
  description: string;
}

export interface SearchResult {
  conversation_id: string;
  conversation_title: string;
  message_excerpt: string | null;
  created_at: string;
}

export interface StreamEvent {
  type: 'meta' | 'chunk' | 'done' | 'error';
  conversation_id?: string;
  message_id?: string;
  user_message_id?: string;
  content?: string;
  message?: string;
}

export interface OptimisticMessage extends Omit<Message, 'id'> {
  id: string;
  isOptimistic?: boolean;
}
