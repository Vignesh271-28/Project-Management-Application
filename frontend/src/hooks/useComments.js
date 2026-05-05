import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import API from '../services/api';

export const useComments = (taskId) => {
  const queryClient = useQueryClient();
  const { socket } = useSocket();

  const commentsQuery = useQuery({
    queryKey: ['comments', taskId],
    queryFn: async () => {
      const { data } = await API.get(`/tasks/${taskId}/comments`);
      return data.data;
    },
    enabled: !!taskId,
  });

  useEffect(() => {
    if (!socket || !taskId) return;

    // Listen for new comments broadcasted to the project room.
    // It emits { taskId, comment: populatedComment }
    const handleNewComment = (data) => {
      if (data.taskId === taskId) {
        // We can either optimistically update or simply invalidate to refetch
        queryClient.invalidateQueries(['comments', taskId]);
      }
    };

    socket.on('new-comment', handleNewComment);

    return () => {
      socket.off('new-comment', handleNewComment);
    };
  }, [socket, taskId, queryClient]);

  const addCommentMutation = useMutation({
    mutationFn: async (commentData) => {
      const { data } = await API.post(`/tasks/${taskId}/comments`, commentData);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['comments', taskId]);
    },
  });

  return {
    comments: commentsQuery.data || [],
    isLoading: commentsQuery.isLoading,
    addComment: addCommentMutation.mutateAsync,
    isAdding: addCommentMutation.isPending,
    refetch: commentsQuery.refetch,
  };
};
