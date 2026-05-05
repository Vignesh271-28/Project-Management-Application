import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import API from '../services/api';

export const useTeam = () => {
  const queryClient = useQueryClient();

  const teamQuery = useQuery({
    queryKey: ['team'],
    queryFn: async () => {
      const { data } = await API.get('/users');
      return data.data;
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const resp = await API.patch(`/users/${id}`, data);
      return resp.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['team']);
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (id) => {
      await API.delete(`/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['team']);
    },
  });

  return {
    data: teamQuery.data || [],
    isLoading: teamQuery.isLoading,
    updateUser: updateUserMutation.mutateAsync,
    isUpdating: updateUserMutation.isLoading,
    deleteUser: deleteUserMutation.mutateAsync,
    isDeleting: deleteUserMutation.isLoading,
  };
};
