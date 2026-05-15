import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { apiRequest } from './api';

export type ThreadItem = {
  id: string;
  participantId: string;
  participantName: string;
  participantInitials: string;
  lastMessage: string;
  lastMessageTime: string;
  unread: boolean;
  tripId: string;
};

export type ChatMessageItem = {
  id: string;
  threadId: string;
  text: string;
  fromMe: boolean;
  time: string;
};

export function useThreads() {
  return useQuery<{ items: ThreadItem[]; total: number }>({
    queryKey: ['chat', 'threads'],
    queryFn: () => apiRequest('/chat/threads'),
  });
}

export function useThreadMessages(threadId: string) {
  return useQuery<{ items: ChatMessageItem[]; total: number }>({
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
        body: JSON.stringify({ text }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat', 'threads', threadId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['chat', 'threads'] });
    },
  });
}
