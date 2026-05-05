import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  X, Calendar, Type, AlertCircle, Users, CheckCircle2, 
  ChevronDown, Loader2, Search, Plus, UserPlus, Check, Edit3
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { useAuth } from '../../hooks/useAuth';

const TaskModal = ({ isOpen, onClose, onCreate, onUpdate, editTask = null, initialStatus = 'todo', initialSprintId = null, project, members = [] }) => {
  const { user: currentUser } = useAuth();
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    type: 'task',
    dueDate: '',
    assignees: [],
    status: initialStatus,
    sprint: initialSprintId
  });

  const isManagerOrOwner = project?.owner?._id === currentUser?._id || 
                           ['admin', 'manager'].includes(currentUser?.role);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMembersOpen, setIsMembersOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (editTask) {
      setFormData({
        title: editTask.title || '',
        description: editTask.description || '',
        priority: editTask.priority || 'medium',
        type: editTask.type || 'task',
        dueDate: editTask.dueDate ? new Date(editTask.dueDate).toISOString().split('T')[0] : '',
        assignees: editTask.assignees?.map(a => a._id || a) || [],
        status: editTask.status || 'todo',
        sprint: editTask.sprint?._id || editTask.sprint || null
      });
    } else {
      setFormData({
        title: '',
        description: '',
        priority: 'medium',
        type: 'task',
        dueDate: '',
        assignees: [],
        status: initialStatus,
        sprint: initialSprintId
      });
    }
  }, [editTask, initialStatus, initialSprintId, isOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsMembersOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editTask) {
        await onUpdate(editTask._id, formData);
      } else {
        await onCreate(formData);
      }
      onClose();
    } catch (err) {
      console.error('Failed to process task:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleAssignee = (memberId) => {
    setFormData(prev => ({
      ...prev,
      assignees: prev.assignees.includes(memberId)
        ? prev.assignees.filter(id => id !== memberId)
        : [...prev.assignees, memberId]
    }));
  };

  const priorities = [
    { value: 'low', color: 'text-slate-400 bg-slate-400/10' },
    { value: 'medium', color: 'text-blue-400 bg-blue-400/10' },
    { value: 'high', color: 'text-orange-400 bg-orange-400/10' },
    { value: 'critical', color: 'text-rose-400 bg-rose-400/10' },
  ];

  const types = ['task', 'bug', 'feature', 'refactor'];

  const projectMembers = useMemo(() => {
    const all = [];
    const getUserData = (userData) => {
      if (!userData) return null;
      if (typeof userData === 'object') return userData;
      if (userData === currentUser?._id) return currentUser;
      return { _id: userData, name: 'Loading...', role: 'member' };
    };
    if (project?.owner) {
      const owner = getUserData(project.owner);
      if (owner) all.push({ ...owner, name: owner.name || 'Project Owner', role: 'owner' });
    }
    if (members && Array.isArray(members)) {
      members.forEach(m => {
        const u = getUserData(m.user);
        if (u && u._id && !all.some(e => e._id === u._id)) {
          all.push({ ...u, name: u.name || 'Team Member', role: m.role || 'member' });
        }
      });
    }
    if (all.length === 0 && currentUser) all.push({ ...currentUser, role: 'owner' });
    return all;
  }, [project, members, currentUser]);

  const filteredMembers = projectMembers.filter(u => 
    (u.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedAssignees = projectMembers.filter(u => formData.assignees.includes(u._id));
  const isClosed = editTask?.status === 'closed';
  const canEdit = isManagerOrOwner || !isClosed;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-300 overflow-y-auto">
      <div className="w-full max-w-lg rounded-md border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 flex flex-col my-auto" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
        
        {/* Header */}
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-md bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
              {editTask ? <Edit3 size={18} strokeWidth={2} /> : <Plus size={18} strokeWidth={2.5} />}
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight uppercase" style={{ color: 'var(--text-primary)' }}>
                {editTask ? 'Edit Task' : (isManagerOrOwner ? 'Create New Task' : 'Request Task Approval')}
              </h2>
              <p className="text-slate-400 text-[10px] font-bold tracking-widest uppercase opacity-60">
                {editTask ? 'Update task details' : (isManagerOrOwner ? 'Project Management Hub' : 'Manager Review Required')}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 rounded-md transition-all border border-transparent hover:bg-rose-500/10 hover:text-rose-500"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X size={18} />
          </button>
        </div>

        {isClosed && !isManagerOrOwner && (
          <div className="bg-rose-500/10 border-b border-rose-500/20 px-6 py-2 flex items-center space-x-2 text-rose-500">
            <AlertCircle size={14} />
            <p className="text-[10px] font-black uppercase tracking-widest">
              Task is Closed. Only administrators can modify this entry.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-5">
          {/* Title */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] px-1 flex items-center">
              <Type size={11} className="mr-2 text-primary" />
              Task Title
            </label>
            <input
              required
              disabled={!canEdit}
              type="text"
              placeholder="What needs to be done?"
              className="w-full border px-4 py-3 rounded-md focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-base font-bold tracking-tight shadow-inner disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Type */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] px-1 flex items-center">
                <CheckCircle2 size={11} className="mr-2 text-emerald-500" />
                Context
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-md border shadow-inner" style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)' }}>
                {types.map(type => (
                  <button
                    key={type}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setFormData({ ...formData, type })}
                    className={cn(
                      "py-2 rounded-md text-[9px] font-black uppercase tracking-widest transition-all",
                      formData.type === type 
                        ? "bg-primary text-white shadow-lg shadow-primary/30 active:scale-95" 
                        : "text-slate-500 hover:text-slate-300 hover:bg-white/5",
                      !canEdit && "opacity-50 cursor-not-allowed"
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Priority */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] px-1 flex items-center">
                <AlertCircle size={11} className="mr-2 text-rose-500" />
                Impact
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-md border shadow-inner" style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)' }}>
                {priorities.map(p => (
                  <button
                    key={p.value}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setFormData({ ...formData, priority: p.value })}
                    className={cn(
                      "py-2 rounded-md text-[9px] font-black uppercase tracking-widest transition-all",
                      formData.priority === p.value 
                        ? cn("text-white shadow-lg shadow-black/20 active:scale-95", 
                             p.value === 'critical' ? 'bg-rose-500' : 
                             p.value === 'high' ? 'bg-orange-500' : 
                             p.value === 'medium' ? 'bg-primary' : 'bg-slate-500')
                        : "text-slate-500 hover:text-slate-300 hover:bg-white/5",
                      !canEdit && "opacity-50 cursor-not-allowed"
                    )}
                  >
                    {p.value}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] px-1 flex items-center">
              <X size={11} className="mr-2 text-primary rotate-45" />
              Guidelines
            </label>
            <textarea
              placeholder="Outline the scope and requirements..."
              disabled={!canEdit}
              className="w-full border px-4 py-3 rounded-md h-24 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-none text-sm leading-relaxed shadow-inner disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Due Date */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] px-1 flex items-center">
                <Calendar size={11} className="mr-2 text-primary" />
                Due Goal
              </label>
              <input
                type="date"
                disabled={!canEdit}
                className="w-full border px-4 py-2.5 rounded-md focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all font-bold text-sm shadow-inner disabled:opacity-50 disabled:cursor-not-allowed appearance-none"
                style={{ 
                  backgroundColor: 'var(--ui-bg)', 
                  borderColor: 'var(--border-color)', 
                  color: 'var(--text-primary)',
                  colorScheme: 'light'
                }}
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              />
            </div>

            {/* Assignees */}
            <div className="space-y-2 relative" ref={dropdownRef}>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] px-1 flex items-center">
                <Users size={11} className="mr-2 text-indigo-400" />
                Assign
              </label>
              
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => setIsMembersOpen(!isMembersOpen)}
                className={cn(
                  "w-full border rounded-md px-3 py-2.5 flex items-center flex-wrap gap-1.5 transition-all min-h-[42px] hover:opacity-80 text-left group shadow-inner",
                  isMembersOpen && "border-primary ring-2 ring-primary/10",
                  selectedAssignees.length === 0 && "text-slate-600 italic text-sm",
                  !canEdit && "opacity-50 cursor-not-allowed"
                )}
                style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)' }}
              >
                {selectedAssignees.length > 0 ? (
                  selectedAssignees.map(u => (
                    <div key={u._id} className="bg-primary/10 border border-primary/20 text-primary-light px-2 py-1 rounded-md flex items-center space-x-1.5 animate-in zoom-in-95 duration-200">
                      <div className="w-4 h-4 rounded-md bg-slate-800 overflow-hidden border border-primary/20 flex items-center justify-center text-[9px] font-bold">
                        {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" /> : (u.name)?.[0]}
                      </div>
                      <span className="text-[9px] font-black uppercase tracking-tight truncate max-w-[60px]">{u.name}</span>
                      <X 
                        size={10} 
                        className="hover:text-white cursor-pointer text-slate-500" 
                        onClick={(e) => { e.stopPropagation(); toggleAssignee(u._id); }} 
                      />
                    </div>
                  ))
                ) : (
                  <div className="flex items-center space-x-2 text-slate-600 px-1">
                    <UserPlus size={14} />
                    <span className="text-xs font-bold tracking-tight">Assign members...</span>
                  </div>
                )}
                <ChevronDown className={cn("ml-auto text-slate-600 transition-transform", isMembersOpen && "rotate-180")} size={14} />
              </button>

              {isMembersOpen && (
                <div className="absolute top-full left-0 right-0 mt-2 border rounded-md shadow-2xl overflow-hidden z-20 animate-in slide-in-from-top-2 duration-300 shadow-black/50" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                  <div className="p-3 border-b" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={13} />
                      <input 
                        autoFocus
                        type="text"
                        placeholder="Search colleagues..."
                        className="w-full border pl-8 pr-4 py-2 rounded-md text-xs focus:ring-2 focus:ring-primary focus:outline-none"
                        style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="max-h-[200px] overflow-y-auto custom-scrollbar p-2">
                    {filteredMembers.length > 0 ? filteredMembers.map((user) => {
                      const isSelected = formData.assignees.includes(user._id);
                      return (
                        <button
                          key={user._id}
                          type="button"
                          onClick={() => toggleAssignee(user._id)}
                          className={cn(
                            "w-full p-2.5 flex items-center justify-between rounded-md transition-all group mb-1 last:mb-0",
                            isSelected ? "bg-primary/20 border border-primary/20" : "hover:bg-white/5 border border-transparent"
                          )}
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-7 h-7 rounded-md bg-slate-800 overflow-hidden border border-slate-700 flex items-center justify-center text-xs font-bold text-primary">
                              {user.avatar ? <img src={user.avatar} className="w-full h-full object-cover" /> : (user.name)?.[0]}
                            </div>
                            <div className="text-left">
                              <div className={cn("text-xs font-bold", isSelected ? "text-primary" : "")} style={{ color: !isSelected ? 'var(--text-primary)' : undefined }}>
                                {user.name}
                              </div>
                              <div className="text-[9px] text-slate-500 font-bold uppercase tracking-[0.2em]">{user.role || 'Member'}</div>
                            </div>
                          </div>
                          {isSelected && (
                            <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center shadow-lg shadow-primary/40 animate-in zoom-in-50">
                              <Check className="text-white" size={11} strokeWidth={4} />
                            </div>
                          )}
                        </button>
                      );
                    }) : (
                      <div className="py-8 text-center">
                        <p className="text-xs text-slate-600 font-bold uppercase tracking-widest italic">No match found</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="px-6 py-4 border-t flex items-center justify-end space-x-4" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-[10px] font-black transition-all uppercase tracking-[0.3em] font-mono hover:text-rose-500"
            style={{ color: 'var(--text-secondary)' }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !formData.title || !canEdit}
            className="bg-primary hover:bg-blue-600 disabled:opacity-50 disabled:hover:bg-primary text-white px-8 py-3 rounded-md font-black transition-all shadow-xl shadow-primary/30 flex items-center text-[10px] uppercase tracking-[0.3em] transform active:scale-95 group"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="mr-2 animate-spin" />
                Synching...
              </>
            ) : (
              <>
                {editTask ? 'Save Changes' : (isManagerOrOwner ? 'Create Task' : 'Push for Review')}
                <Check className="ml-2 group-hover:translate-x-1 transition-transform" size={14} strokeWidth={3} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskModal;