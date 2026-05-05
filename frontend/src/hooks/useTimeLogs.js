import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import API from '../services/api';

export const useTimeLogs = (taskId) => {
  const queryClient = useQueryClient();

  const timeLogsQuery = useQuery({
    queryKey: ['time-logs', taskId],
    queryFn: async () => {
      const { data } = await API.get(`/tasks/${taskId}/time-logs`);
      return data.data;
    },
    enabled: !!taskId,
  });

  const logTimeMutation = useMutation({
    mutationFn: async (timeData) => {
      const { data } = await API.post(`/tasks/${taskId}/log-time`, timeData);
      return data.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['time-logs', taskId]);
      queryClient.invalidateQueries(['tasks']);
      queryClient.invalidateQueries(['reports', 'time-logs']);
      queryClient.invalidateQueries(['project-detail']);
      return data;
    },
  });

  return {
    timeLogs: timeLogsQuery.data || [],
    isLoading: timeLogsQuery.isLoading,
    logTime: logTimeMutation.mutateAsync,
    isLogging: logTimeMutation.isLoading,
  };
};

export const useTimeReports = (userId = null) => {
  return useQuery({
    queryKey: ['reports', 'time-logs', userId],
    queryFn: async () => {
      const { data } = await API.get('/reports/time-logs', {
        params: userId ? { userId } : {}
      });
      return data.data;
    },
  });
};

export const useDetailedTimeLogs = ({ userId, from, to }) => {
  return useQuery({
    queryKey: ['reports', 'detailed-time-logs', userId, from, to],
    queryFn: async () => {
      const params = {};
      if (userId) params.userId = userId;
      if (from) params.from = from;
      if (to) params.to = to;
      const { data } = await API.get('/reports/detailed-time-logs', { params });
      return data.data;
    },
  });
};

export const useBulkDeleteDetailedLogs = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, from, to }) => {
      const params = {};
      if (userId) params.userId = userId;
      if (from) params.from = from;
      if (to) params.to = to;
      const { data } = await API.delete('/reports/detailed-time-logs', { params });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['reports', 'detailed-time-logs']);
      queryClient.invalidateQueries(['reports', 'time-logs']);
      queryClient.invalidateQueries(['tasks']);
      queryClient.invalidateQueries(['project-detail']);
    },
  });
};

export const useDeleteTimeLog = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (logId) => {
      const { data } = await API.delete(`/reports/time-logs/${logId}`);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['reports', 'detailed-time-logs']);
      queryClient.invalidateQueries(['reports', 'time-logs']);
      queryClient.invalidateQueries(['tasks']);
      queryClient.invalidateQueries(['project-detail']);
    },
  });
};
