import React, { useState } from 'react';
import { 
  Bell, 
  Search, 
  Trash2, 
  CheckCircle2, 
  MessageSquare, 
  Info, 
  AlertCircle,
  MoreVertical,
  Filter,
  CheckCircle,
  Loader2,
  Calendar,
  ChevronRight
} from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { formatDistanceToNow, format } from 'date-fns';
import { cn } from '../../utils/cn';
import MainLayout from '../../components/layout/MainLayout';

const Notifications = () => {
  const { 
    notifications, 
    markAsRead, 
    markAllAsRead, 
    deleteNotification, 
    clearAllNotifications,
    isLoading 
  } = useNotifications();

  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all'); // all, unread, read

  const filteredNotifications = notifications.filter(n => {
    const matchesSearch = n.message.toLowerCase().includes(searchTerm.toLowerCase());
    if (filter === 'unread') return matchesSearch && !n.isRead;
    if (filter === 'read') return matchesSearch && n.isRead;
    return matchesSearch;
  });

  const getIcon = (type) => {
    switch (type) {
      case 'task_assigned': 
      case 'task_approved':
        return (
          <div className="w-10 h-10 rounded-md bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
            <CheckCircle2 size={20} />
          </div>
        );
      case 'comment_added': 
        return (
          <div className="w-10 h-10 rounded-md bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500">
            <MessageSquare size={20} />
          </div>
        );
      case 'project_update': 
      case 'team_update':
        return (
          <div className="w-10 h-10 rounded-md bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
            <Info size={20} />
          </div>
        );
      case 'task_approval_request':
        return (
          <div className="w-10 h-10 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <AlertCircle size={20} />
          </div>
        );
      default: 
        return (
          <div className="w-10 h-10 rounded-md bg-slate-500/10 border border-slate-500/20 flex items-center justify-center text-slate-400">
            <Bell size={20} />
          </div>
        );
    }
  };

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to delete all notifications? This cannot be undone.')) {
      clearAllNotifications();
    }
  };

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>Notifications</h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>Stay updated with your team's latest activities and task progress.</p>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-3">
            <button 
              onClick={() => markAllAsRead()}
              className="flex items-center space-x-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-md text-xs sm:text-sm font-bold transition-all border shadow-sm group"
              style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            >
              <CheckCircle size={14} className="text-emerald-500" />
              <span className="hidden sm:inline">Mark all as Read</span>
              <span className="sm:hidden">Read All</span>
            </button>
            <button 
              onClick={handleClearAll}
              className="flex items-center space-x-2 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-md text-xs sm:text-sm font-bold transition-all border border-rose-500/20"
            >
              <Trash2 size={14} />
              <span className="hidden sm:inline">Clear All</span>
            </button>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="border p-4 rounded-md mb-8 flex flex-col md:flex-row gap-4 shadow-sm" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input 
              type="text" 
              placeholder="Search notifications..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border rounded-md py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm font-medium"
              style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="flex items-center border rounded-md p-1" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
            <button 
              onClick={() => setFilter('all')}
              className={cn(
                "px-6 py-2 rounded-md text-xs font-bold uppercase tracking-widest transition-all",
                filter === 'all' ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-slate-500 hover:text-primary"
              )}
            >
              All
            </button>
            <button 
              onClick={() => setFilter('unread')}
              className={cn(
                "px-6 py-2 rounded-md text-xs font-bold uppercase tracking-widest transition-all",
                filter === 'unread' ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-slate-500 hover:text-primary"
              )}
            >
              Unread
            </button>
            <button 
              onClick={() => setFilter('read')}
              className={cn(
                "px-6 py-2 rounded-md text-xs font-bold uppercase tracking-widest transition-all",
                filter === 'read' ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-slate-500 hover:text-primary"
              )}
            >
              Read
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="py-32 flex flex-col items-center justify-center text-slate-500 bg-slate-900/30 rounded-md border border-slate-800 border-dashed">
              <Loader2 className="animate-spin text-primary mb-4" size={40} />
              <p className="font-medium">Loading your notifications...</p>
            </div>
          ) : filteredNotifications.length > 0 ? (
            filteredNotifications.map((notification) => (
              <div 
                key={notification._id}
                className={cn(
                  "group border p-6 rounded-md flex items-start gap-6 hover:shadow-xl hover:scale-[1.01] transition-all relative overflow-hidden",
                  !notification.isRead ? "bg-primary/5 border-primary/20 ring-1 ring-primary/20" : "bg-white"
                )}
                style={{ backgroundColor: !notification.isRead ? undefined : 'var(--card-bg)', borderColor: 'var(--border-color)' }}
              >
                {!notification.isRead && (
                  <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
                )}
                
                <div className="flex-shrink-0">
                  {getIcon(notification.type)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                      {notification.type?.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <h3 className={cn(
                    "text-base leading-relaxed break-words pr-12",
                    notification.isRead ? "text-slate-500" : "font-semibold"
                  )} style={{ color: notification.isRead ? 'var(--text-secondary)' : 'var(--text-primary)' }}>
                    {notification.message}
                  </h3>
                  {/* <div className="mt-3 flex items-center space-x-4">
                    <div className="flex items-center text-[10px] text-slate-500 space-x-1">
                      <Calendar size={12} />
                      <span>{format(new Date(notification.createdAt), 'MMM d, h:mm a')}</span>
                    </div>
                    {notification.link && (
                      <a 
                        href={notification.link} 
                        className="flex items-center text-[10px] text-primary hover:underline font-bold uppercase tracking-widest group/link"
                      >
                        View Details
                        <ChevronRight size={10} className="ml-0.5 group-hover/link:translate-x-0.5 transition-transform" />
                      </a>
                    )}
                  </div> */}
                </div>

                <div className="flex flex-col gap-2">
                  {!notification.isRead && (
                    <button 
                      onClick={() => markAsRead(notification._id)}
                      className="p-2.5 text-slate-500 hover:text-emerald-500 rounded-md border transition-all shadow-sm"
                      style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                      title="Mark as read"
                    >
                      <CheckCircle2 size={16} />
                    </button>
                  )}
                  <button 
                    onClick={() => deleteNotification(notification._id)}
                    className="p-2.5 text-slate-500 hover:text-rose-500 rounded-md border transition-all opacity-0 group-hover:opacity-100 shadow-sm"
                    style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                    title="Delete notification"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="py-32 flex flex-col items-center justify-center text-center px-6 rounded-md border border-dashed animate-in fade-in zoom-in-95 duration-500" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
              <div className="w-20 h-20 rounded-md flex items-center justify-center text-slate-400 mb-6 border shadow-inner" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                <Bell size={40} />
              </div>
              <h3 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>No notifications {filter !== 'all' ? `found for this filter` : ''}</h3>
              <p className="max-w-sm" style={{ color: 'var(--text-secondary)' }}>Everything is quiet for now. We'll alert you when something important happens.</p>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default Notifications;
