import { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import { useSelector } from 'react-redux';
import API from '../services/api';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';

import { useSocket } from '../context/SocketContext';

export const useChat = (projectId) => {
  const { user } = useSelector((state) => state.auth);
  const [messages, setMessages] = useState([]);
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    if (!projectId || !user) return;

    // Fetch initial messages
    const fetchMessages = async () => {
      try {
        const { data } = await API.get(`/messages/${projectId}`);
        setMessages(data.data);
      } catch (err) {
        console.error('Failed to fetch messages:', err);
      }
    };
    fetchMessages();

    if (socket && isConnected) {
      console.log('Syncing chat connection for project:', projectId);
      socket.emit('join-project', projectId);

      const handleReceiveMessage = (message) => {
        setMessages((prev) => {
          // If we find a temp message from us with the same content, replace it
          if (message.sender?._id === user?._id || (message.sender === user?._id)) {
            const hasTemp = prev.some(m => m.isTemp && m.content === message.content);
            if (hasTemp) {
              return prev.map(m => (m.isTemp && m.content === message.content) ? message : m);
            }
          }
          
          // Prevent duplicates
          if (prev.some(m => m._id === message._id)) return prev;
          return [...prev, message];
        });
      };

      socket.on('receive-message', handleReceiveMessage);

      return () => {
        socket.off('receive-message', handleReceiveMessage);
      };
    }
  }, [projectId, user, socket, isConnected]);

  const sendMessage = async (content) => {
    if (!content.trim() || !socket) return;

    // Optimistically create a temporary message for the sender
    const tempMessage = {
      _id: Date.now().toString(),
      content,
      sender: {
        _id: user._id,
        name: user.name,
        avatar: user.avatar
      },
      createdAt: new Date().toISOString(),
      isTemp: true
    };

    setMessages(prev => [...prev, tempMessage]);

    try {
      const { data } = await API.post('/messages', {
        projectId,
        content,
      });
      
      // We don't need to do anything here because the real message 
      // will come through 'receive-message' and replace/stay
      // But we should remove the temp message once the real one arrives
      // The socket handler handles that by checking _id or content
    } catch (err) {
      console.error('Failed to save message to DB:', err);
      // Remove temp message on failure
      setMessages(prev => prev.filter(m => !m.isTemp));
    }
  };

  return {
    messages,
    isConnected,
    sendMessage,
  };
};
