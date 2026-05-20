import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ChatThreadListResponse,
  ChatThreadMessage,
  ChatThreadMessagesResponse,
} from '@car/shared';

import { apiRequest } from './api';

export type ThreadItem = ChatThreadListResponse['items'][number];

export type ChatMessageItem = ChatThreadMessage;

function createClientMessageId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (token) => {
    const randomValue = Math.floor(Math.random() * 16);
    const value = token === 'x' ? randomValue : (randomValue & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function useThreads() {
  return useQuery<ChatThreadListResponse>({
    queryKey: ['chat', 'threads'],
    queryFn: () => apiRequest('/chat/threads'),
  });
}

export function useThreadMessages(threadId: string) {
  return useQuery<ChatThreadMessagesResponse>({
    queryKey: ['chat', 'threads', threadId, 'messages'],
    queryFn: () => apiRequest(`/chat/threads/${threadId}/messages`),
    enabled: Boolean(threadId),
  });
}

export function useSendMessage(threadId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (text: string) =>
      apiRequest<{ item: ChatMessageItem }>(`/chat/threads/${threadId}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          clientMessageId: createClientMessageId(),
          messageType: 'text',
          text,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat', 'threads', threadId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['chat', 'threads'] });
    },
  });
}
