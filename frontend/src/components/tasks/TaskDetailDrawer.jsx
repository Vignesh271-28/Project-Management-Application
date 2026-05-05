import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import {
  X,
  Clock,
  Users,
  Type,
  AlignLeft,
  CheckSquare,
  Paperclip,
  Calendar,
  Trash2,
  Edit2,
  ChevronDown,
  Plus,
  Send,
  MessageSquare,
  Loader2,
  Search,
  Check,
  FileText,
  Image as ImageIcon,
  Film,
  Download,
  ExternalLink,
  ArrowLeft,
  Activity,
  Zap,
  Lock
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import API from '../../services/api';
import { cn } from '../../utils/cn';
import { useComments } from '../../hooks/useComments';
import { useUser } from '../../hooks/useUser';
import { useTeam } from '../../hooks/useTeam';
import { useTaskMutations } from '../../hooks/useTaskMutations';
import { useTimeLogs } from '../../hooks/useTimeLogs';
import { useTheme } from '../../context/ThemeContext';

const statusConfig = {
  todo: { label: 'To Do', dot: 'bg-slate-400', pill: 'text-black bg-white border-slate-300' },
  'in-progress': { label: 'In Progress', dot: 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)] animate-pulse', pill: 'text-black bg-white border-slate-300' },
  review: { label: 'In Review', dot: 'bg-amber-400', pill: 'text-black bg-white border-slate-300' },
  done: { label: 'Done', dot: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]', pill: 'text-black bg-white border-slate-300' },
  closed: { label: 'Closed', dot: 'bg-rose-500', pill: 'text-black bg-white border-slate-300' },
};

const priorityConfig = {
  low: { label: 'Low', pill: 'text-black bg-white border-slate-300', dot: 'bg-slate-400' },
  medium: { label: 'Medium', pill: 'text-black bg-white border-slate-300', dot: 'bg-blue-400' },
  high: { label: 'High', pill: 'text-black bg-white border-slate-300', dot: 'bg-orange-400' },
  critical: { label: 'Critical', pill: 'text-black bg-white border-slate-300', dot: 'bg-rose-500' },
};

const TaskDetailDrawer = ({ isOpen, onClose, task, onUpdate, onDelete, onEdit, members = [], sprints = [] }) => {
  const { theme } = useTheme();
  const { sidebarOpen } = useSelector((state) => state.ui);
  const [commentText, setCommentText] = useState('');
  const [showMentions, setShowMentions] = useState(false);
  const [mentionFilter, setMentionFilter] = useState('');
  const [mentionedUsers, setMentionedUsers] = useState(new Set());
  const [isAssigneeOpen, setIsAssigneeOpen] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [isSprintOpen, setIsSprintOpen] = useState(false);
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const [timeLogFormData, setTimeLogFormData] = useState({
    hours: '', date: format(new Date(), 'yyyy-MM-dd'), description: ''
  });
  const [isLoggingOpen, setIsLoggingOpen] = useState(false);
  const [activeCommentTab, setActiveCommentTab] = useState('comments');

  const { profile: currentUser } = useUser();
  const { comments, isLoading, addComment, isAdding, refetch } = useComments(task?._id);
  const { data: allUsers = [] } = useTeam();
  const { updateTask, deleteTask, isUpdating: mutationLoading } = useTaskMutations();
  const { timeLogs, isLoading: isTimeLogsLoading, logTime, isLogging } = useTimeLogs(task?._id);

  const wrappedUpdate = async (taskId, data) => {
    await onUpdate(taskId, data);
    // Refresh activity feed after a tiny delay to ensure record consistency
    setTimeout(() => refetch(), 100);
  };

  const projectMembers = members.length > 0 ? members.map(m => m.user).filter(Boolean) : allUsers;

  const commentEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const assigneeDropdownRef = useRef(null);
  const statusDropdownRef = useRef(null);
  const sprintDropdownRef = useRef(null);

  const handleStatusChange = (newStatus) => {
    if (isStatusLocked) return;
    wrappedUpdate(task._id, { status: newStatus });
    setIsStatusOpen(false);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await API.post(`/tasks/${task._id}/attachments`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      wrappedUpdate(task._id, response.data.data);
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteAttachment = async (attachmentId) => {
    try {
      const response = await API.delete(`/tasks/${task._id}/attachments/${attachmentId}`);
      wrappedUpdate(task._id, response.data.data);
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const getFileIcon = (fileName) => {
    const ext = fileName.split('.').pop().toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return <ImageIcon size={14} />;
    if (['mp4', 'mov', 'webm', 'avi'].includes(ext)) return <Film size={14} />;
    return <FileText size={14} />;
  };

  useEffect(() => {
    if (commentEndRef.current) commentEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (assigneeDropdownRef.current && !assigneeDropdownRef.current.contains(event.target)) setIsAssigneeOpen(false);
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(event.target)) setIsStatusOpen(false);
      if (sprintDropdownRef.current && !sprintDropdownRef.current.contains(event.target)) setIsSprintOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!task) return null;

  const handleCommentChange = (e) => {
    const value = e.target.value;
    setCommentText(value);
    const words = value.split(/\s/);
    const lastWord = words[words.length - 1];
    if (lastWord.includes('@')) {
      const parts = lastWord.split('@');
      setShowMentions(true);
      setMentionFilter(parts[parts.length - 1].toLowerCase());
    } else {
      setShowMentions(false);
    }
  };

  const handleSelectMention = (user) => {
    const words = commentText.split(/\s/);
    words[words.length - 1] = `@${user.name} `;
    setCommentText(words.join(' '));
    setMentionedUsers(prev => new Set(prev).add(user._id));
    setShowMentions(false);
    inputRef.current?.focus();
  };

  const handleAddComment = async (e) => {
    if (e) e.preventDefault();
    if (!commentText.trim() || isAdding || mutationLoading) return;
    try {
      await addComment({
        text: commentText,
        projectId: task.project?._id || task.project,
        mentions: Array.from(mentionedUsers)
      });
      setCommentText('');
      setMentionedUsers(new Set());
    } catch (err) {
      console.error('Failed to add comment:', err);
    }
  };

  const handleToggleAssignee = (userId) => {
    const currentAssignees = (task.assignees || []).map(u => u._id || u);
    const isAssigned = currentAssignees.includes(userId);
    wrappedUpdate(task._id, { assignees: isAssigned ? currentAssignees.filter(id => id !== userId) : [...currentAssignees, userId] });
  };

  const filteredMembers = projectMembers.filter(u => u && u.name && u.name.toLowerCase().includes(mentionFilter));
  const filteredAssigneeMembers = projectMembers.filter(u =>
    u && u.name && (u.name.toLowerCase().includes(assigneeSearch.toLowerCase()) || (u.email && u.email.toLowerCase().includes(assigneeSearch.toLowerCase())))
  );

  const handleLogTime = async (e) => {
    if (e) e.preventDefault();
    if (!timeLogFormData.hours || Number(timeLogFormData.hours) <= 0) return;
    try {
      const response = await logTime({
        hours: Number(timeLogFormData.hours),
        date: timeLogFormData.date,
        description: timeLogFormData.description,
        isSubtask: false,
        subtaskId: null
      });

      // The hook now returns { timeLog, task }
      if (response && response.task && onUpdate) {
        // Update the parent state immediately
        onUpdate(task._id, response.task, true); // Pass skipRemote=true since backend already updated
      }

      setTimeLogFormData({ hours: '', date: format(new Date(), 'yyyy-MM-dd'), description: '' });
      setIsLoggingOpen(false);
      // Refetch comments to show log activity
      setTimeout(() => refetch(), 300);
    } catch (err) {
      console.error('Failed to log time:', err);
    }
  };

  const currentStatus = task.status || 'todo';
  const currentPriority = task.priority || 'medium';
  const currentTitle = task.title;
  const currentTicket = task.ticketId;
  const isAdmin = currentUser?.role === 'admin';
  const isAdminOrManager = ['admin', 'manager'].includes(currentUser?.role);
  const isDeveloper = currentUser?.role === 'developer';
  const isStatusLocked = task.status === 'closed' && isDeveloper;
  const logPct = Math.min(100, ((task.loggedHours || 0) / Math.max(task.estimatedHours || 1, 0.01)) * 100);
  const isOverLogged = (task.loggedHours || 0) > (task.estimatedHours || 0) && (task.estimatedHours || 0) > 0;

  const renderCommentText = (text) => {
    if (!text) return '';
    const parts = text.split(/(@\w+(?:\s\w+)?)/g);
    return parts.map((part, i) => {
      if (part.startsWith('@')) {
        return <span key={i} className="text-primary font-black">{part}</span>;
      }
      return part;
    });
  };

  return (
    <>
      <div
        className={cn(
          "fixed top-0 bottom-0 right-0 transition-all duration-500 font-sans",
          isOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0 translate-x-10",
          // Mobile: full width. Desktop: respect sidebar
          "w-full md:w-[calc(100%-5rem)]",
          sidebarOpen && "md:w-[calc(100%-16rem)]"
        )}
        style={{ zIndex: 9999 }}
      >
        <div
          className={cn(
            "relative h-full transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] shadow-[0_0_50px_rgba(0,0,0,0.5)] border-l flex flex-col pt-0",
            isOpen ? "translate-x-0" : "translate-x-full"
          )}
          style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)' }}
        >
          <div className="w-full h-full flex flex-col">
            {/* Top Header Bar */}
            <div
              className="flex items-center justify-between px-4 sm:px-6 md:px-8 py-4 md:py-5 border-b backdrop-blur-xl sticky top-0 z-50 shrink-0"
              style={{ backgroundColor: 'rgba(var(--ui-bg-rgb, 15, 23, 42), 0.9)', borderColor: 'var(--border-color)' }}
            >
              <div className="flex items-center space-x-5 flex-1 min-w-0">
                <button
                  onClick={onClose}
                  className="flex items-center space-x-2 px-3 py-2 rounded-md border transition-all shrink-0"
                  style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                >
                  <ArrowLeft size={16} />
                  <span className="text-[11px] font-bold uppercase tracking-widest hidden sm:inline">Back</span>
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600">Task</span>
                    <span className="text-slate-700">·</span>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-500/80">{currentTicket}</span>
                  </div>
                  <h1
                    className={cn(
                      "text-base sm:text-lg md:text-xl font-black tracking-tight leading-none outline-none border-b border-transparent transition-all cursor-text truncate max-w-2xl py-0.5",
                      (task.dueDate && new Date(task.dueDate) < new Date() && !['done', 'closed'].includes(task.status)) ? "text-rose-500" : ""
                    )}
                    style={{ color: (task.dueDate && new Date(task.dueDate) < new Date() && !['done', 'closed'].includes(task.status)) ? undefined : 'var(--text-primary)' }}
                    contentEditable={true}
                    suppressContentEditableWarning={true}
                    onBlur={(e) => {
                      const newTitle = e.target.innerText.trim();
                      if (!newTitle) return;
                      wrappedUpdate(task._id, { title: newTitle });
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }}
                  >
                    {currentTitle}
                  </h1>
                </div>
              </div>

              <div className="flex items-center space-x-2 sm:space-x-3 ml-3 sm:ml-6 shrink-0">
                <div className={cn(
                  "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest border",
                  priorityConfig[currentPriority]?.pill || priorityConfig.medium.pill
                )}>
                  <div className={cn("w-1.5 h-1.5 rounded-full", priorityConfig[currentPriority]?.dot || 'bg-blue-400')} />
                  <span>{priorityConfig[currentPriority]?.label || 'Medium'}</span>
                </div>

                <div className="relative" ref={statusDropdownRef}>
                  <button
                    onClick={() => !isStatusLocked && setIsStatusOpen(!isStatusOpen)}
                    className={cn(
                      "flex items-center space-x-2 px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest border transition-all",
                      isStatusLocked ? "opacity-60 cursor-not-allowed" : "hover:opacity-80 cursor-pointer",
                      statusConfig[currentStatus]?.pill || statusConfig.todo.pill
                    )}
                  >
                    <div className={cn("w-1.5 h-1.5 rounded-full", statusConfig[currentStatus]?.dot || 'bg-slate-400')} />
                    <span>{statusConfig[currentStatus]?.label || 'To Do'}</span>
                    {!isStatusLocked && <ChevronDown size={11} className={cn("transition-transform", isStatusOpen && "rotate-180")} />}
                    {isStatusLocked && <Lock className="text-rose-500 ml-1" size={10} />}
                  </button>

                  {isStatusOpen && (
                    <div
                      className="absolute top-full right-0 mt-2 w-48 border rounded-md shadow-2xl overflow-hidden z-[100] animate-in fade-in zoom-in-95 duration-150"
                      style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                    >
                      {Object.entries(statusConfig).filter(([status]) => !(currentUser?.role === 'developer' && status === 'closed')).map(([status, cfg]) => (
                        <button
                          key={status}
                          onClick={() => handleStatusChange(status)}
                          className={cn(
                            "w-full px-4 py-2.5 text-left text-[11px] font-bold flex items-center justify-between transition-all",
                            task.status === status ? "bg-primary/10 text-primary" : "hover:bg-primary/5"
                          )}
                          style={{ color: task.status === status ? 'var(--primary-color)' : 'var(--text-primary)' }}
                        >
                          <div className="flex items-center space-x-3">
                            <div className={cn("w-2 h-2 rounded-full", cfg.dot)} />
                            <span>{cfg.label}</span>
                          </div>
                          {task.status === status && <Check size={12} className="text-blue-400" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>


              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-hidden flex flex-col lg:flex-row min-h-0">
              {/* Left Column */}
              <div className="w-full lg:w-1/2 overflow-y-auto custom-scrollbar pb-12" style={{ backgroundColor: 'var(--subtle-bg)' }}>
                <div className="px-4 sm:px-6 md:px-8 pt-6 pb-6 border-b" style={{ borderColor: 'var(--border-color)' }}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-md p-4 border" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                      <div className="flex items-center space-x-1.5 mb-3">
                        <Users size={11} className="text-slate-600" />
                        <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-600">Assignees</span>
                      </div>
                      <div className="relative" ref={assigneeDropdownRef}>
                        <div className="flex items-center flex-wrap gap-1.5">
                          {(task.assignees || []).map((u, i) => {
                            const user = typeof u === 'string' ? projectMembers.find(m => m._id === u) : u;
                            if (!user) return null;
                            return (
                              <div key={i} title={user.name} className="flex items-center space-x-1.5 border rounded-md px-2 py-1" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                                <div className="w-4 h-4 rounded overflow-hidden text-[8px] font-bold flex items-center justify-center" style={{ backgroundColor: 'var(--card-bg)', color: 'var(--text-primary)' }}>
                                  {user.avatar ? <img src={user.avatar} className="w-full h-full object-cover" /> : user.name?.[0]}
                                </div>
                                <span className="text-[10px] font-bold" style={{ color: 'var(--text-secondary)' }}>{user.name}</span>
                              </div>
                            );
                          })}
                          <button onClick={() => setIsAssigneeOpen(!isAssigneeOpen)} className="flex items-center space-x-1 px-2 py-1 border border-dashed rounded-md transition-all" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                            <Plus size={11} />
                            <span className="text-[10px] font-bold">Add</span>
                          </button>
                        </div>
                        {isAssigneeOpen && (
                          <div
                            className="absolute top-full left-0 mt-2 w-64 border rounded-md shadow-2xl overflow-hidden z-[80] animate-in slide-in-from-top-1 duration-200"
                            style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                          >
                            <div className="p-2.5 border-b" style={{ borderColor: 'var(--border-color)' }}>
                              <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={11} />
                                <input
                                  autoFocus
                                  placeholder="Search members..."
                                  className="w-full pl-8 pr-3 py-2 rounded-md text-[11px] focus:outline-none border"
                                  style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                  value={assigneeSearch}
                                  onChange={e => setAssigneeSearch(e.target.value)}
                                />
                              </div>
                            </div>
                            <div className="max-h-48 overflow-y-auto custom-scrollbar p-1.5 space-y-0.5">
                              {filteredAssigneeMembers.map(user => {
                                const isAssigned = (task.assignees || []).some(a => (a._id || a) === user._id);
                                return (
                                  <button key={user._id} onClick={() => handleToggleAssignee(user._id)} className="w-full p-2 flex items-center justify-between rounded-md transition-all text-xs hover:bg-primary/5">
                                    <div className="flex items-center space-x-2.5">
                                      <div className="w-6 h-6 rounded-md overflow-hidden border flex items-center justify-center text-[10px] font-bold" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>{user.avatar ? <img src={user.avatar} className="w-full h-full object-cover" /> : user.name[0]}</div>
                                      <div className="text-left">
                                        <div className="font-bold text-[11px]" style={{ color: 'var(--text-primary)' }}>{user.name}</div>
                                      </div>
                                    </div>
                                    {isAssigned && <Check size={12} className="text-primary" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    {task.dueDate && (
                      <div className="rounded-md p-4 border" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                        <div className="flex items-center space-x-1.5 mb-3">
                          <Calendar size={11} className="text-primary" />
                          <span className="text-[9px] font-black uppercase tracking-[0.2em]" style={{ color: 'var(--text-secondary)' }}>Due Date</span>
                        </div>
                        <div className={cn(
                          "text-base font-black transition-colors",
                          (new Date(task.dueDate) < new Date() && !['done', 'closed'].includes(task.status)) ? "text-rose-500" : ""
                        )} style={{ color: (new Date(task.dueDate) < new Date() && !['done', 'closed'].includes(task.status)) ? undefined : 'var(--text-primary)' }}>
                          {format(new Date(task.dueDate), 'MMMM d, yyyy')}
                        </div>
                      </div>
                    )}

                    {/* ✅ Assigned By */}
{task.assignedBy && (
  <div
    className="rounded-md p-4 border"
    style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}
  >
    <div className="flex items-center space-x-1.5 mb-3">
      <Users size={11} className="text-slate-600" />
      <span
        className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-600"
      >
        Assigned By
      </span>
    </div>
    <div className="flex items-center space-x-2">
      <div
        className="w-6 h-6 rounded-md overflow-hidden border flex items-center justify-center text-[10px] font-bold shrink-0"
        style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
      >
        {task.assignedBy.avatar
          ? <img src={task.assignedBy.avatar} className="w-full h-full object-cover" alt={task.assignedBy.name} />
          : task.assignedBy.name?.[0]
        }
      </div>
      <span
        className="text-sm font-black truncate"
        style={{ color: 'var(--text-primary)' }}
      >
        {task.assignedBy.name}
      </span>
    </div>
  </div>
)}

                    {/* Sprint Selector */}
                    {/* {!isDeveloper && (
                      <div className="rounded-md p-4 border col-span-2 mt-2" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                        <div className="flex items-center space-x-1.5 mb-3">
                          <Zap size={11} className="text-primary" />
                          <span className="text-[9px] font-black uppercase tracking-[0.2em]" style={{ color: 'var(--text-secondary)' }}>Iteration (Sprint)</span>
                        </div>
                        <div className="relative" ref={sprintDropdownRef}>
                          <button
                            onClick={() => setIsSprintOpen(!isSprintOpen)}
                            className="flex items-center justify-between w-full px-3 py-2 border rounded-md text-xs font-bold transition-all"
                            style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                          >
                            <div className="flex items-center space-x-2">
                              <div className={cn("w-1.5 h-1.5 rounded-full", task.sprint ? "bg-primary" : "bg-slate-700")} />
                              <span>{sprints.find(s => (s._id || s) === (task.sprint?._id || task.sprint))?.title || 'Backlog (No Sprint)'}</span>
                            </div>
                            <ChevronDown size={14} className={cn("transition-transform", isSprintOpen && "rotate-180")} />
                          </button>

                          {isSprintOpen && (
                            <div className="absolute bottom-full left-0 right-0 mb-2 border rounded-md shadow-2xl overflow-hidden z-[100] animate-in fade-in slide-in-from-bottom-2 duration-200"
                              style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                              <div className="p-1 max-h-48 overflow-y-auto custom-scrollbar">
                                <button
                                  onClick={() => {
                                    wrappedUpdate(task._id, { sprint: null });
                                    setIsSprintOpen(false);
                                  }}
                                  className={cn(
                                    "w-full text-left px-3 py-2 text-[10px] font-bold uppercase tracking-widest rounded-md transition-all",
                                    !task.sprint ? "bg-primary/20 text-primary" : "text-slate-500 hover:bg-slate-800 hover:text-slate-300"
                                  )}
                                >
                                  Backlog
                                </button>
                                {sprints.filter(s => s.status !== 'completed').map(sprint => (
                                  <button
                                    key={sprint._id}
                                    onClick={() => {
                                      wrappedUpdate(task._id, { sprint: sprint._id });
                                      setIsSprintOpen(false);
                                    }}
                                    className={cn(
                                      "w-full text-left px-3 py-2 text-[10px] font-bold uppercase tracking-widest rounded-md transition-all mt-1",
                                      (task.sprint?._id || task.sprint) === sprint._id ? "bg-primary/20 text-primary" : "text-slate-500 hover:bg-slate-800 hover:text-slate-300"
                                    )}
                                  >
                                    {sprint.title}
                                    <span className="ml-2 text-[8px] opacity-50">({sprint.status})</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )} */}
                  </div>
                </div>

                <div className="px-4 sm:px-6 md:px-8 pt-6 pb-6 border-b" style={{ borderColor: 'var(--border-color)' }}>
                  <div className="flex items-center space-x-2 mb-4">
                    <AlignLeft size={14} className="text-slate-500" />
                    <span className="text-xs font-black uppercase tracking-[0.2em]" style={{ color: 'var(--text-secondary)' }}>Description</span>
                  </div>
                  <div className="relative">
                    <div
                      className="px-5 py-4 rounded-md border min-h-[120px] outline-none text-sm leading-relaxed whitespace-pre-wrap transition-all"
                      style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                      contentEditable={false}
                    >
                      {task.description || (
                        <span className="text-slate-500 italic">No description provided.</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-4 sm:px-6 md:px-8 pt-6 pb-8">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-2">
                      <Clock size={14} className="text-amber-500" />
                      <span className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Time Tracking</span>
                    </div>
                    <button
                      onClick={() => setIsLoggingOpen(!isLoggingOpen)}
                      className="flex items-center space-x-1.5 px-3 py-1.5 bg-white text-black border border-slate-300 rounded-md text-[10px] font-black tracking-widest uppercase hover:bg-slate-50 transition-all shadow-sm"
                    >
                      <Zap size={10} className="text-black" />
                      <span>Log Time</span>
                    </button>
                  </div>

                  {isLoggingOpen && (
                    <div className="mb-4 p-4 bg-slate-900/40 border border-slate-700/60 rounded-md space-y-3 animate-in slide-in-from-top-1">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-1.5">Hours</label>
                          <input
                            type="number"
                            step="0.5"
                            className="w-full bg-white border border-slate-300 text-black px-3 py-2 rounded-md text-sm focus:ring-1 focus:ring-primary focus:outline-none placeholder:text-slate-400"
                            value={timeLogFormData.hours}
                            onChange={e => setTimeLogFormData({ ...timeLogFormData, hours: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-1.5">Date</label>
                          <input
                            type="date"
                            className="w-full bg-white border border-slate-300 text-black px-3 py-2 rounded-md text-xs font-bold focus:ring-1 focus:ring-primary focus:outline-none"
                            style={{ colorScheme: 'light' }}
                            value={timeLogFormData.date}
                            onChange={e => setTimeLogFormData({ ...timeLogFormData, date: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="flex justify-end space-x-2">
                        <button onClick={() => setIsLoggingOpen(false)} className="px-4 py-2 text-[10px] font-black text-slate-500 hover:text-primary uppercase tracking-widest transition-all">Cancel</button>
                        <button
                          onClick={handleLogTime}
                          disabled={isLogging}
                          className="flex items-center space-x-1.5 px-5 py-2 bg-white text-black border border-slate-300 rounded-md text-[10px] font-black uppercase tracking-widest disabled:opacity-50 hover:bg-slate-50 transition-all shadow-sm"
                        >
                          {isLogging && <Loader2 size={12} className="animate-spin" />}
                          <span>Confirm</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col space-y-3 bg-slate-900/10 rounded-md border border-slate-800/40 p-6">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800/40">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Estimated</span>
                      <div className="flex items-baseline space-x-1">
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          defaultValue={task.estimatedHours || 0}
                          key={task._id + '-est'}
                          onBlur={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!isNaN(val) && val >= 0) wrappedUpdate(task._id, { estimatedHours: val });
                          }}
                          onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
                          className="w-12 bg-transparent text-lg font-black focus:outline-none focus:border-b focus:border-primary border-b border-transparent transition-colors text-right [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                          style={{ color: 'var(--text-primary)' }}
                        />
                        <span className="text-xs text-slate-500 font-bold">h</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800/40">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Logged</span>
                      <div className={cn("text-lg font-black", isOverLogged ? "text-rose-400" : "text-emerald-400")}>
                        {task.loggedHours || 0}<span className="text-xs text-slate-500 ml-1 font-bold">h</span>
                      </div>
                    </div>
                    {/* <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Progress</span>
                      <div className={cn("text-lg font-black", isOverLogged ? "text-rose-400" : "text-emerald-400")}>
                        {Math.round(logPct)}<span className="text-xs ml-0.5 font-bold">%</span>
                      </div>
                    </div> */}
                  </div>

                  {/* Log History */}
                  {timeLogs.length > 0 && (
                    <div className="mt-6 animate-in fade-in slide-in-from-top-2 duration-500">
                      <div className="flex items-center space-x-2 mb-3">
                        <Activity size={13} className="text-slate-500" />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Log History</span>
                      </div>
                      <div className="space-y-2">
                        {timeLogs.map((log) => (
                          <div
                            key={log._id}
                            className="bg-black/5 dark:bg-slate-900/40 border border-slate-800/40 rounded-md p-3 flex items-start justify-between group transition-all hover:border-slate-700"
                          >
                            <div className="flex items-start space-x-3">
                              <div className="w-7 h-7 rounded-md overflow-hidden border border-slate-800 shrink-0 mt-0.5" style={{ borderColor: 'var(--border-color)' }}>
                                {log.user?.avatar ? <img src={log.user.avatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-[10px] bg-slate-800 text-slate-400 font-black" style={{ backgroundColor: 'var(--subtle-bg)' }}>{log.user?.name?.[0]}</div>}
                              </div>
                              <div>
                                <div className="flex items-center space-x-2">
                                  <span className="text-[11px] font-black" style={{ color: 'var(--text-primary)' }}>{log.user?.name}</span>
                                  <span className="text-[9px] font-bold text-slate-600">{log.date ? format(new Date(log.date), 'MMM d, yyyy') : '—'}</span>
                                </div>
                                {log.description && <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{log.description}</p>}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-xs font-black text-amber-500">{log.hours}</span>
                              <span className="text-[9px] font-bold text-slate-600 ml-1">h</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column */}
              <div className="w-full lg:w-1/2 border-t lg:border-t-0 lg:border-l flex flex-col min-h-0 overflow-hidden" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-7">
                  {/* Attachments */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Paperclip size={13} className="text-violet-400" />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Attachments</span>
                        {task.attachments?.length > 0 && (
                          <span className="text-[9px] font-black text-slate-600 bg-slate-800 px-1.5 py-0.5 rounded-md border border-slate-700">{task.attachments.length}</span>
                        )}
                      </div>
                      <button onClick={() => fileInputRef.current?.click()} disabled={isUploading} className="w-6 h-6 flex items-center justify-center rounded-md text-slate-500 hover:text-white hover:bg-slate-800 transition-all border border-slate-800">
                        {isUploading ? <Loader2 size={12} className="animate-spin" /> : <Plus size={13} />}
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {task.attachments?.map(file => (
                        <div key={file._id} className="flex items-center justify-between p-2.5 border rounded-md group transition-all" style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)' }}>
                          <div className="flex items-center space-x-2.5 min-w-0">
                            <div className="shrink-0" style={{ color: 'var(--text-secondary)' }}>{getFileIcon(file.name)}</div>
                            <span className="text-[11px] font-bold truncate transition-colors" style={{ color: 'var(--text-primary)' }}>{file.name}</span>
                          </div>
                          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-all shrink-0">
                            <a href={file.url} target="_blank" rel="noopener" className="p-1 text-slate-500 hover:text-blue-400 transition-all"><ExternalLink size={11} /></a>
                            <button onClick={() => handleDeleteAttachment(file._id)} className="p-1 text-slate-500 hover:text-rose-400 transition-all"><Trash2 size={11} /></button>
                          </div>
                        </div>
                      ))}
                      {!task.attachments?.length && <div className="py-3 text-center text-[10px] text-slate-700 font-bold italic">No attachments</div>}
                    </div>
                  </div>

                  {/* Comments/Activity */}
                  <div className="flex-1 mt-5 flex flex-col min-h-0">
                    <div className="mb-4">
                      <form onSubmit={handleAddComment} className="relative group">
                        <div className="absolute left-4 top-4 text-slate-500 group-focus-within:text-primary">
                          <MessageSquare size={13} />
                        </div>
                        <textarea
                          ref={inputRef}
                          placeholder="Write a comment..."
                          className="w-full border rounded-md pl-11 pr-12 py-4 text-xs font-bold focus:ring-1 focus:ring-primary focus:outline-none transition-all resize-none min-h-[60px] custom-scrollbar"
                          style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                          value={commentText}
                          onChange={handleCommentChange}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleAddComment();
                            }
                          }}
                        />
                        <button
                          type="submit"
                          disabled={!commentText.trim() || isAdding}
                          className="absolute right-3 bottom-3 p-2 bg-primary text-white rounded-md shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 disabled:opacity-30 disabled:scale-100 transition-all"
                        >
                          <Send size={12} />
                        </button>

                        {showMentions && filteredMembers.length > 0 && (
                          <div className="absolute bottom-full left-0 w-64 mb-2 border rounded-md shadow-2xl overflow-hidden z-[100] animate-in fade-in slide-in-from-bottom-2 duration-200"
                            style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                            <div className="p-1 max-h-48 overflow-y-auto custom-scrollbar">
                              <div className="px-3 py-2 text-[10px] font-black uppercase tracking-widest border-b mb-1 text-slate-500" style={{ borderColor: 'var(--border-color)' }}>
                                Mention Someone
                              </div>
                              {filteredMembers.map(user => (
                                <button
                                  key={user._id}
                                  type="button"
                                  onClick={() => handleSelectMention(user)}
                                  className="w-full px-3 py-2.5 text-left text-[11px] font-bold flex items-center space-x-3 hover:bg-primary hover:text-white rounded-md transition-all"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  <div className="w-5 h-5 rounded-md overflow-hidden bg-slate-800 shrink-0">
                                    {user.avatar ? <img src={user.avatar} className="w-full h-full object-cover" /> : user.name?.[0]}
                                  </div>
                                  <span className="truncate">{user.name}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </form>
                    </div>

                    {/* Feed Tabs */}
                    <div className="flex items-center space-x-1 mb-4 p-1 rounded-md bg-slate-900/10 border border-slate-800/40" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                      <button
                        onClick={() => setActiveCommentTab('comments')}
                        className={cn(
                          "flex-1 flex items-center justify-center space-x-2 py-2 rounded-md text-[10px] font-black uppercase tracking-widest transition-all",
                          activeCommentTab === 'comments' ? "bg-white text-black shadow-sm" : "text-slate-500 hover:text-slate-300"
                        )}
                        style={{ backgroundColor: activeCommentTab === 'comments' ? 'var(--card-bg)' : 'transparent', color: activeCommentTab === 'comments' ? 'var(--text-primary)' : undefined }}
                      >
                        <MessageSquare size={12} />
                        <span>Comments</span>
                      </button>
                      <button
                        onClick={() => setActiveCommentTab('activity')}
                        className={cn(
                          "flex-1 flex items-center justify-center space-x-2 py-2 rounded-md text-[10px] font-black uppercase tracking-widest transition-all",
                          activeCommentTab === 'activity' ? "bg-white text-black shadow-sm" : "text-slate-500 hover:text-slate-300"
                        )}
                        style={{ backgroundColor: activeCommentTab === 'activity' ? 'var(--card-bg)' : 'transparent', color: activeCommentTab === 'activity' ? 'var(--text-primary)' : undefined }}
                      >
                        <Activity size={12} />
                        <span>Activity</span>
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pb-6 px-1">
                      {comments?.filter(c => activeCommentTab === 'activity' ? c.isSystem : !c.isSystem).map((comment) => (
                        <div key={comment._id} className={cn("flex space-x-3 group animate-in fade-in slide-in-from-bottom-2 duration-300", comment.isSystem && "items-center opacity-80")}>
                          {!comment.isSystem && (
                            <div className="w-8 h-8 rounded-md overflow-hidden shrink-0 border border-slate-800 bg-slate-900 flex items-center justify-center text-[10px] font-black uppercase text-white">
                              {comment.author?.avatar ? <img src={comment.author.avatar} alt={comment.author.name} className="w-full h-full object-cover" /> : comment.author?.name?.[0]}
                            </div>
                          )}
                          {comment.isSystem && (
                            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700/50 flex items-center justify-center shrink-0">
                              <Zap size={12} className="text-primary" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className={cn(
                              "border rounded-md px-4 py-3 group-hover:border-slate-700/60 transition-all",
                              comment.isSystem ? "bg-transparent border-dashed border-slate-800/40 py-2" : "border-slate-800/50 bg-black-900/40"
                            )} style={{ backgroundColor: comment.isSystem ? 'transparent' : 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                              <div className="flex items-center justify-between mb-1">
                                <span className={cn("font-black", comment.isSystem ? "text-[8px] text-slate-500 uppercase tracking-widest" : "text-[10px] text-slate-300")} style={{ color: comment.isSystem ? undefined : 'var(--text-secondary)' }}>
                                  {comment.author?.name} {comment.isSystem && 'updated task'}
                                </span>
                                <span className="text-[9px] font-bold text-slate-600">{formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}</span>
                              </div>
                              <p className={cn("leading-relaxed whitespace-pre-wrap", comment.isSystem ? "text-[10px] font-bold text-slate-500 italic" : "text-[11px] text-slate-400")} style={{ color: comment.isSystem ? undefined : 'var(--text-primary)' }}>
                                {renderCommentText(comment.text)}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                      <div ref={commentEndRef} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
    </>
  );
};

export default TaskDetailDrawer;
