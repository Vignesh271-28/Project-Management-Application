import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Bell, User, LogOut, ChevronDown, Menu, CheckSquare } from 'lucide-react';
import { setSidebarOpen } from '../../store/slices/uiSlice';
import NotificationPanel from '../notifications/NotificationPanel';
import { useNotifications } from '../../hooks/useNotifications';

const Navbar = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const { unreadCount } = useNotifications();
  const notificationRef = useRef(null);

  // Close notifications on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setIsNotificationOpen(false);
      }
    };

    if (isNotificationOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isNotificationOpen]);
  
  // Search states and functions removed as per request
  
  return (
    <header 
      className="h-16 backdrop-blur-md flex items-center justify-between px-4 sm:px-6 md:px-8 sticky top-0 z-40 font-sans"
      style={{ 
        backgroundColor: 'rgba(var(--ui-bg-rgb, 15, 23, 42), 0.8)', 
        borderBottom: '1px solid var(--border-color)' 
      }}
    >
      {/* Mobile hamburger */}
      <button 
        onClick={() => dispatch(setSidebarOpen(true))}
        className="md:hidden p-2 rounded-md transition-all hover:bg-white/10"
        style={{ color: 'var(--text-secondary)' }}
      >
        <Menu size={22} />
      </button>

      {/* Spacer to push actions to the right */}
      <div className="flex-1" />

      {/* Actions */}
      <div className="flex items-center space-x-2 md:space-x-5">
        <div className="relative" ref={notificationRef}>
          <button 
            onClick={() => setIsNotificationOpen(!isNotificationOpen)}
            className="p-2.5 bg-slate-800 rounded-md border transition-all relative group"
            style={{ 
              backgroundColor: 'rgba(var(--ui-bg-rgb, 15, 23, 42), 0.5)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-secondary)'
            }}
          >
            <Bell size={20} className="group-hover:rotate-12 transition-transform" />
            {unreadCount > 0 && (
              <span 
                className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-primary text-white text-[9px] font-black rounded-full border-2 shadow-[0_0_12px_rgba(59,130,246,0.8)] flex items-center justify-center animate-in zoom-in duration-300" 
                style={{ borderColor: 'var(--ui-bg)' }}
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
          <NotificationPanel 
            isOpen={isNotificationOpen} 
            onClose={() => setIsNotificationOpen(false)} 
          />
        </div>
        
        <div className="h-8 w-[1px] mx-2 hidden sm:block" style={{ backgroundColor: 'var(--border-color)' }}></div>

        <div className="flex items-center space-x-3 ml-2 group cursor-pointer sm:pl-6" style={{ borderLeft: window.innerWidth >= 640 ? '1px solid var(--border-color)' : 'none' }}>
          <Link to="/profile" className="flex items-center space-x-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold group-hover:text-primary transition-colors" style={{ color: 'var(--text-primary)' }}>{user?.name || 'User'}</p>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{user?.role || 'Member'}</p>
            </div>
            <div className="w-10 h-10 rounded-md border overflow-hidden group-hover:border-primary transition-all" style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)' }}>
              {user?.avatar ? (
                <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-500">
                  <User size={20} />
                </div>
              )}
            </div>
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
