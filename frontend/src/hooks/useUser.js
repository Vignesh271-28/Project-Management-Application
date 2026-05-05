import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import API from '../services/api';
import { useDispatch } from 'react-redux';
import { updateUser } from '../store/slices/authSlice';

export const useUser = () => {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();

  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const { data } = await API.get('/users/me');
      return data.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (profileData) => {
      const { data } = await API.patch('/users/me', profileData);
      return data.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['profile'], data);
      dispatch(updateUser(data));
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (passwordData) => {
      const { data } = await API.patch('/users/me/password', passwordData);
      return data;
    },
  });

  const updateEmailPrefsMutation = useMutation({
    mutationFn: async (prefs) => {
      const { data } = await API.patch('/users/me/email-preferences', prefs);
      return data.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['profile'], data);
    },
  });

  return {
    profile: profileQuery.data,
    isLoading: profileQuery.isLoading,
    updateProfile: updateProfileMutation.mutateAsync,
    isUpdating: updateProfileMutation.isLoading,
    changePassword: changePasswordMutation.mutateAsync,
    isChangingPassword: changePasswordMutation.isLoading,
    updateEmailPreferences: updateEmailPrefsMutation.mutateAsync,
    isUpdatingEmailPrefs: updateEmailPrefsMutation.isLoading,
  };
};
