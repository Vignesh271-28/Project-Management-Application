import React from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, Trash2, Clock, Info, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '../../utils/cn';

const NotificationPanel = ({ isOpen, onClose }) => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, isLoading } = useNotifications();

  if (!isOpen) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'task_assigned': return <CheckCircle2 className="text-emerald-500" size={18} />;
      case 'comment_added': return <Bell className="text-blue-500" size={18} />;
      case 'project_update': return <Info className="text-amber-500" size={18} />;
      default: return <AlertCircle className="text-slate-400" size={18} />;
    }
  };

  return (
    <div className="fixed right-2 left-2 sm:left-auto sm:absolute sm:right-0 mt-3 sm:w-96 top-16 sm:top-auto rounded-md border shadow-2xl z-[100] overflow-hidden font-sans" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
      <div className="p-5 border-b flex justify-between items-center" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
        <div>
          <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Notifications</h3>
          <p className="text-[10px] font-bold uppercase tracking-widest mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            You have {unreadCount} unread messages
          </p>
        </div>
        <button 
          onClick={() => markAllAsRead()}
          className="text-[10px] text-primary hover:opacity-80 font-black uppercase tracking-widest transition-all"
        >
          Mark all as read
        </button>
      </div>

      <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
        {isLoading ? (
          <div className="p-10 text-center text-slate-500">
            <Clock className="animate-spin mx-auto mb-2" size={24} />
            <p className="text-xs">Loading notifications...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            <Bell className="mx-auto mb-2 opacity-20" size={40} />
            <p className="text-xs">No notifications yet</p>
          </div>
        ) : (
          notifications.map((notification) => (
            <div 
              key={notification._id}
              onClick={() => !notification.isRead && markAsRead(notification._id)}
              className={cn(
                "p-5 border-b flex items-start space-x-4 transition-all cursor-pointer group hover:bg-primary/5",
                !notification.isRead && "bg-primary/5 border-l-2 border-l-primary"
              )}
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="mt-1">
                {getIcon(notification.type)}
              </div>
              <div className="flex-1">
                <p className={cn(
                  "text-sm leading-relaxed",
                  notification.isRead ? "opacity-60" : "font-medium"
                )} style={{ color: 'var(--text-primary)' }}>
                  {notification.message}
                </p>
                <div className="flex items-center mt-2 space-x-3 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  <span>{formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}</span>
                  {!notification.isRead && (
                    <span className="flex items-center text-emerald-500">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                      New
                    </span>
                  )}
                </div>
              </div>
              {/* <button className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-rose-400 transition-all">
                <Trash2 size={14} />
              </button> */}
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t text-center" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
        <Link 
          to="/notifications" 
          onClick={onClose}
          className="text-xs font-bold uppercase tracking-widest transition-all inline-block hover:text-primary"
          style={{ color: 'var(--text-secondary)' }}
        >
          View all notifications
        </Link>
      </div>
    </div>
  );
};

export default NotificationPanel;
