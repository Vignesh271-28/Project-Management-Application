import { useQuery } from '@tanstack/react-query';
import API from '../services/api';

export const useMyTasks = () => {
  return useQuery({
    queryKey: ['my-tasks'],
    queryFn: async () => {
      const { data } = await API.get('/tasks/my-tasks');
      return data.data;
    },
  });
};
