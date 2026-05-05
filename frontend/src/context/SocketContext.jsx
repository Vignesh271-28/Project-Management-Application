import React, { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';
import { useSelector } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';

const SocketContext = createContext(null);

export const useSocket = () => {
  return useContext(SocketContext);
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const queryClient = useQueryClient();

  useEffect(() => {
    // Only connect if the user is authenticated 
    if (isAuthenticated && user) {
      const socketInstance = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001', {
        withCredentials: true,
        transports: ['websocket'],
      });

      setSocket(socketInstance);

      socketInstance.on('connect', () => {
        setIsConnected(true);
        // Join personal room for targeted notifications
        socketInstance.emit('join-user-room', user._id || user.id);
      });

      // Listen for project membership changes
      socketInstance.on('project-added', (newProject) => {
        queryClient.invalidateQueries(['projects']);
      });

      socketInstance.on('project-removed', (projectId) => {
        queryClient.invalidateQueries(['projects']);
        queryClient.invalidateQueries(['project', projectId]);
      });

      socketInstance.on('disconnect', () => {
        setIsConnected(false);
      });

      return () => {
        socketInstance.off('project-added');
        socketInstance.off('project-removed');
        socketInstance.disconnect();
      };
    } else if (socket) {
      // If user logs out, disconnect socket
      socket.disconnect();
      setSocket(null);
      setIsConnected(false);
    }
  }, [isAuthenticated, user?.id, user?._id]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};
