import { useDispatch, useSelector } from 'react-redux';
import { loginUser, registerUser, logout, updateUser, setFetchingProfile } from '../store/slices/authSlice';
import { useEffect } from 'react';
import API from '../services/api';

export const useAuth = () => {
  const dispatch = useDispatch();
  const { user, isAuthenticated, loading, isFetchingProfile, error } = useSelector((state) => state.auth);

  const login = async (credentials) => {
    return await dispatch(loginUser(credentials)).unwrap();
  };

  const register = async (userData) => {
    return await dispatch(registerUser(userData)).unwrap();
  };

  const handleLogout = async () => {
    try {
      await API.post('/auth/logout');
    } finally {
      dispatch(logout());
    }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      if (isAuthenticated && !user && !isFetchingProfile) {
        try {
          dispatch(setFetchingProfile(true));
          const { data } = await API.get('/users/me');
          dispatch(updateUser(data.data));
        } catch (err) {
          console.error('Failed to fetch user profile:', err);
          dispatch(setFetchingProfile(false));
          if (err.response?.status === 401) {
            dispatch(logout());
          }
        }
      }
    };

    fetchProfile();
  }, [isAuthenticated, user, isFetchingProfile, dispatch]);

  return {
    user,
    isAuthenticated,
    loading,
    error,
    login,
    register,
    logout: handleLogout,
  };
};
