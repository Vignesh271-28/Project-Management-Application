import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import API from '../services/api';

export const useReports = () => {
  const { user } = useSelector(state => state.auth);

  const summaryQuery = useQuery({
    queryKey: ['reports', 'summary'],
    queryFn: async () => {
      const { data } = await API.get('/reports/summary');
      return data.data;
    },
  });

  const velocityQuery = useQuery({
    queryKey: ['reports', 'velocity'],
    queryFn: async () => {
      const { data } = await API.get('/reports/velocity');
      return data.data;
    },
  });

  const distributionQuery = useQuery({
    queryKey: ['reports', 'distribution'],
    queryFn: async () => {
      const { data } = await API.get('/reports/distribution');
      return data.data;
    },
  });

  const timeLogsQuery = useQuery({
    queryKey: ['reports', 'time-logs'],
    queryFn: async () => {
      const { data } = await API.get('/reports/time-logs');
      return data.data;
    },
  });

  const adminDashboardQuery = useQuery({
    queryKey: ['reports', 'admin-dashboard'],
    queryFn: async () => {
      const { data } = await API.get('/reports/admin-dashboard');
      return data.data;
    },
    enabled: user?.role === 'admin',
  });

  const managerDashboardQuery = useQuery({
    queryKey: ['reports', 'manager-dashboard'],
    queryFn: async () => {
      const { data } = await API.get('/reports/manager-dashboard');
      return data.data;
    },
    enabled: user?.role === 'manager',
  });

  const getProjectStats = (projectId) => {
    return useQuery({
      queryKey: ['reports', 'project', projectId],
      queryFn: async () => {
        const { data } = await API.get(`/reports/project/${projectId}/stats`);
        return data.data;
      },
      enabled: !!projectId
    });
  };

  return {
    summary: summaryQuery.data,
    velocity: velocityQuery.data,
    distribution: distributionQuery.data,
    timeLogs: timeLogsQuery.data,
    adminData: adminDashboardQuery.data,
    managerData: managerDashboardQuery.data,
    isLoading: summaryQuery.isLoading || velocityQuery.isLoading || distributionQuery.isLoading || timeLogsQuery.isLoading,
    isAdminLoading: adminDashboardQuery.isLoading,
    isManagerLoading: managerDashboardQuery.isLoading,
    getProjectStats
  };
};
