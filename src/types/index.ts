export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  metadata?: {
    model?: string;
    tokens?: number;
    latency?: number;
  };
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
  model: string;
}

export interface Model {
  id: string;
  name: string;
  description: string;
  maxTokens: number;
  capabilities: ('text' | 'code' | 'analysis' | 'vision')[];
}

export type ArtifactType = 'code' | 'document' | 'preview' | 'image';

export interface Artifact {
  id: string;
  type: ArtifactType;
  title: string;
  content: string;
  language?: string;
  conversationId: string;
}

export interface StreamingState {
  isActive: boolean;
  content: string;
  messageId: string | null;
}
