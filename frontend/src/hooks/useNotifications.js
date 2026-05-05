import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import toast from 'react-hot-toast';
import { useSocket } from '../context/SocketContext';
import API from '../services/api';

export const useNotifications = () => {
  const queryClient = useQueryClient();
  const { socket } = useSocket();

  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await API.get('/notifications');
      return data.data;
    },
    // Polling removed as we handle realtime updates now gracefully
  });

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification) => {
      let isNew = false;
      // Update cache with duplicate prevention
      queryClient.setQueryData(['notifications'], (oldData) => {
        if (!oldData) {
          isNew = true;
          return [notification];
        }
        // Prevent duplicate if multiple listeners are active
        if (oldData.find(n => n._id === notification._id)) return oldData;
        
        isNew = true;
        return [notification, ...oldData];
      });

      // Only proceed with toast and side effects if this instance was the one to add it
      if (!isNew) return;

      // Update my tasks list instantly if assigned
      if (notification.type === 'task_assigned') {
        queryClient.invalidateQueries(['my-tasks']);
      }

      // Show toast
      toast.success(notification.message, {
        icon: '🔔',
        style: {
          borderRadius: '10px',
          background: '#1e293b',
          color: '#fff',
          border: '1px solid #334155',
        },
      });
    };

    socket.on('new-notification', handleNewNotification);

    return () => {
      socket.off('new-notification', handleNewNotification);
    };
  }, [socket, queryClient]);

  const markAsReadMutation = useMutation({
    mutationFn: async (id) => {
      const { data } = await API.patch(`/notifications/${id}/read`);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const { data } = await API.patch('/notifications/read-all');
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    },
  });

  const deleteNotificationMutation = useMutation({
    mutationFn: async (id) => {
      await API.delete(`/notifications/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    },
  });

  const clearAllMutation = useMutation({
    mutationFn: async () => {
      await API.delete('/notifications/clear-all');
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    },
  });

  return {
    notifications: notificationsQuery.data || [],
    unreadCount: (notificationsQuery.data || []).filter(n => !n.isRead).length,
    isLoading: notificationsQuery.isLoading,
    markAsRead: markAsReadMutation.mutate,
    markAllAsRead: markAllAsReadMutation.mutate,
    deleteNotification: deleteNotificationMutation.mutate,
    clearAllNotifications: clearAllMutation.mutate,
  };
};
