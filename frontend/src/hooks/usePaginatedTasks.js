import { useState, useEffect, useCallback } from 'react';
import API from '../services/api';

export const usePaginatedTasks = (projectId, params = {}) => {
  const [data, setData] = useState({
    tasks: [],
    pagination: {
      totalTasks: 0,
      totalPages: 0,
      currentPage: 1,
      limit: 10
    }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchTasks = useCallback(async () => {
    if (!projectId || projectId === 'null' || projectId === 'undefined') return;
    setIsLoading(true);
    setError(null);
    try {
      const { data: res } = await API.get(`/tasks/project/${projectId}/paginated`, { params });
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch paginated tasks');
    } finally {
      setIsLoading(false);
    }
  }, [projectId, JSON.stringify(params)]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return {
    ...data,
    isLoading,
    error,
    refetch: fetchTasks
  };
};
