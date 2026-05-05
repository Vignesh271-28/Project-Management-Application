import React, { useState, useEffect } from 'react';
import MainLayout from '../../components/layout/MainLayout';
import { useUser } from '../../hooks/useUser';
import { useTheme } from '../../context/ThemeContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import TaskDetailDrawer from '../../components/tasks/TaskDetailDrawer';
import { useTaskMutations } from '../../hooks/useTaskMutations';
import API from '../../services/api';
import {
  User,
  Mail,
  Shield,
  Camera,
  Save,
  Loader2,
  Lock,
  Bell,
  Monitor,
  Palette,
  CheckCircle2,
  Smartphone,
  Globe,
  Trash2,
  AlertTriangle,
  Moon,
  Sun,
  Layout,
  MousePointer2,
  Volume2,
  Clock,
  Timer,
  Ticket,
  Send,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Tag,
  Users,
  Plus,
  Search,
  CheckSquare,
  X,
  AlertCircle,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';

const ACCENT_COLORS = [
  { name: 'Blue', value: '#3b82f6', class: 'bg-blue-500' },
  { name: 'Rose', value: '#f43f5e', class: 'bg-rose-500' },
  { name: 'Emerald', value: '#10b981', class: 'bg-emerald-500' },
  { name: 'Indigo', value: '#6366f1', class: 'bg-indigo-500' },
  { name: 'Amber', value: '#f59e0b', class: 'bg-amber-500' },
  { name: 'Violet', value: '#8b5cf6', class: 'bg-violet-500' },
];

const CATEGORY_CONFIG = {
  bug: { label: 'Bug', color: 'text-rose-400 bg-rose-500/10 border-rose-500/20' },
  feature_request: { label: 'Feature Request', color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
  improvement: { label: 'Improvement', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
  question: { label: 'Question', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  other: { label: 'Other', color: 'text-slate-400 bg-slate-500/10 border-slate-500/20' },
};

const STATUS_CONFIG = {
  open: { label: 'Open', color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
  in_progress: { label: 'In Progress', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  resolved: { label: 'Resolved', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
  closed: { label: 'Closed', color: 'text-slate-400 bg-slate-500/10 border-slate-500/20' },
};

// ── Raise Ticket Tab Component ───────────────────────────────────────────────
const RaiseTicketTab = ({ profile }) => {
  const queryClient = useQueryClient();
  const isManagerOrAdmin = ['admin', 'manager'].includes(profile?.role);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'bug',
    assignedTo: '',
  });
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [isAssigneeOpen, setIsAssigneeOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Fetch admins/managers to assign to
  const { data: adminUsers = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const { data } = await API.get('/users')
      return data.data || [];
    },
  });

  const filteredAdmins = adminUsers.filter(u =>
    u.name?.toLowerCase().includes(assigneeSearch.toLowerCase())
  );

  const { mutate: raiseTicket, isLoading: isRaising } = useMutation({
    mutationFn: async (ticketData) => {
      const { data } = await API.post('/tickets', ticketData);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['tickets']);
      setForm({ title: '', description: '', category: 'bug', assignedTo: '' });
      setSubmitted(true);
      toast.success('Ticket raised successfully!');
      setTimeout(() => setSubmitted(false), 3000);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to raise ticket');
    },
  });

  const selectedAssignee = adminUsers.find(u => u._id === form.assignedTo);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    raiseTicket({
      title: form.title,
      description: form.description,
      category: form.category,
      assignedTo: form.assignedTo || undefined,
    });
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">

      {/* ── Raise Ticket Form ── */}
      <div
        className="rounded-md border shadow-2xl"
        style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
      >
        {/* Header */}
        <div className="p-8 border-b rounded-t-md" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
          <div className="flex items-center space-x-5">
            <div className="w-14 h-14 rounded-md bg-violet-500/10 flex items-center justify-center text-violet-500 border border-violet-500/20 shadow-lg shadow-violet-500/5">
              <Ticket size={28} />
            </div>
            <div>
              <h3 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                Raise a Ticket
              </h3>
              <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                {/* Report an issue or request something outside of a project. */}
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Brief summary of the issue or request..."
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full border px-5 py-4 rounded-md focus:ring-2 focus:ring-primary/50 focus:border-primary focus:outline-none transition-all text-sm font-medium"
              style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">
              Description
            </label>
            <textarea
              rows={5}
              placeholder="Provide detailed context, steps to reproduce, or expected outcome..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full border px-5 py-4 rounded-md focus:ring-2 focus:ring-primary/50 focus:border-primary focus:outline-none transition-all resize-none text-sm leading-relaxed"
              style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Category */}
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">
                Category
              </label>
              <div className="relative">
                <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full border pl-12 pr-4 py-4 rounded-md focus:ring-2 focus:ring-primary/50 focus:border-primary focus:outline-none transition-all font-medium text-sm appearance-none cursor-pointer"
                  style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                >
                  {Object.entries(CATEGORY_CONFIG).map(([val, cfg]) => (
                    <option key={val} value={val}>{cfg.label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={16} />
              </div>
            </div>

            {/* Assign To */}
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">
                Assign To
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsAssigneeOpen(!isAssigneeOpen)}
                  className="w-full border px-4 py-4 rounded-md flex items-center justify-between transition-all text-sm font-medium focus:ring-2 focus:ring-primary/50 focus:outline-none"
                  style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                >
                  <div className="flex items-center gap-2">
                    {selectedAssignee ? (
                      <>
                        <div className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[9px] font-black">
                          {selectedAssignee.name?.charAt(0).toUpperCase()}
                        </div>
                        <span>{selectedAssignee.name}</span>
                      </>
                    ) : (
                      <>
                        <Users size={16} className="text-slate-500" />
                        <span className="text-slate-500">Select admin / manager</span>
                      </>
                    )}
                  </div>
                  <ChevronDown size={16} className={cn('text-slate-500 transition-transform', isAssigneeOpen && 'rotate-180')} />
                </button>

                {isAssigneeOpen && (
                  <div
                    className="absolute top-full left-0 right-0 mt-2 border rounded-md shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-200"
                    style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                  >
                    <div className="p-2 border-b" style={{ borderColor: 'var(--border-color)' }}>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={13} />
                        <input
                          autoFocus
                          placeholder="Search..."
                          value={assigneeSearch}
                          onChange={(e) => setAssigneeSearch(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-md focus:outline-none border"
                          style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                        />
                      </div>
                    </div>
                    <div className="max-h-44 overflow-y-auto p-1.5 space-y-0.5">
                      {/* Unassigned option */}
                      <button
                        type="button"
                        onClick={() => { setForm({ ...form, assignedTo: '' }); setIsAssigneeOpen(false); }}
                        className="w-full px-3 py-2.5 text-left text-xs rounded-md flex items-center gap-2 hover:bg-primary/5 transition-all"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <X size={12} />
                        <span>Unassigned (notify all admins)</span>
                      </button>
                      {filteredAdmins.map(u => (
                        <button
                          key={u._id}
                          type="button"
                          onClick={() => { setForm({ ...form, assignedTo: u._id }); setIsAssigneeOpen(false); setAssigneeSearch(''); }}
                          className="w-full px-3 py-2.5 text-left text-xs rounded-md flex items-center justify-between hover:bg-primary/5 transition-all"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-md bg-primary/20 text-primary flex items-center justify-center text-[9px] font-black">
                              {u.name?.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-bold">{u.name}</div>
                              <div className="text-[10px] text-slate-500 capitalize">{u.role}</div>
                            </div>
                          </div>
                          {form.assignedTo === u._id && <CheckCircle2 size={13} className="text-primary" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Category preview badge */}
          {form.category && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Preview:</span>
              <span className={cn('px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-wider border', CATEGORY_CONFIG[form.category]?.color)}>
                {CATEGORY_CONFIG[form.category]?.label}
              </span>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="p-8 border-t flex justify-end rounded-b-md" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
          <button
            onClick={handleSubmit}
            disabled={isRaising || !form.title.trim()}
            className="bg-primary hover:bg-blue-600 active:scale-95 disabled:opacity-50 disabled:scale-100 text-white px-12 py-4 rounded-md font-bold transition-all shadow-xl shadow-primary/20 flex items-center justify-center min-w-[200px]"
          >
            {isRaising
              ? <Loader2 className="animate-spin mr-3" size={20} />
              : submitted
                ? <CheckCircle2 className="mr-3 text-emerald-300" size={20} />
                : <Send className="mr-3" size={20} />
            }
            {submitted ? 'Ticket Raised!' : 'Submit Ticket'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── My Tickets Tab Component ─────────────────────────────────────────────────
const MyTicketsTab = ({ profile }) => {
  const queryClient = useQueryClient();
  const isManagerOrAdmin = ['admin', 'manager'].includes(profile?.role);
  const { updateTask, deleteTask } = useTaskMutations();

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const [selectedTask, setSelectedTask] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFetchingTask, setIsFetchingTask] = useState(false);

  const handleTicketClick = async (ticket) => {
    if (!ticket.taskId) return;

    setIsFetchingTask(true);
    try {
      const { data } = await API.get(`/tasks/${ticket.taskId}`);
      setSelectedTask(data.data);
      setIsDrawerOpen(true);
    } catch (err) {
      console.error('Failed to load task:', err);
    } finally {
      setIsFetchingTask(false);
    }
  };

  const { data: tickets = [], isLoading: ticketsLoading } = useQuery({
    queryKey: ['tickets'],
    queryFn: async () => {
      const { data } = await API.get('/tickets');
      return data.data || [];
    },
  });

  const { mutate: updateTicket } = useMutation({
    mutationFn: async ({ id, status }) => {
      const { data } = await API.patch(`/tickets/${id}`, { status });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['tickets']);
      toast.success('Ticket updated');
    },
    onError: () => toast.error('Failed to update ticket'),
  });

  const totalPages = Math.max(1, Math.ceil(tickets.length / itemsPerPage));
  const paginatedTickets = tickets.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <div
        className="rounded-md border shadow-2xl overflow-hidden"
        style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
      >
        <div className="p-6 border-b flex items-center justify-between" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
          <div className="flex items-center gap-3">
            <CheckSquare size={16} className="text-primary" />
            <span className="font-black text-sm" style={{ color: 'var(--text-primary)' }}>
              My Tickets
            </span>
            <span className="text-[10px] font-black bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20">
              {tickets.length}
            </span>
          </div>
        </div>

        <div className="divide-y max-h-[600px] overflow-y-auto" style={{ borderColor: 'var(--border-color)' }}>
          {ticketsLoading ? (
            <div className="p-10 flex items-center justify-center">
              <Loader2 className="animate-spin text-primary" size={24} />
            </div>
          ) : tickets.length === 0 ? (
            <div className="p-12 flex flex-col items-center text-slate-500 gap-3">
              <AlertCircle size={32} className="opacity-20" />
              <p className="text-sm italic">No tickets yet</p>
            </div>
          ) : (
            paginatedTickets.map((ticket) => (
              <div 
                key={ticket._id} 
                onClick={() => handleTicketClick(ticket)}
                className={cn(
                  "p-5 flex items-start justify-between gap-4 transition-all group",
                  ticket.taskId ? "hover:bg-primary/5 cursor-pointer" : "opacity-60"
                )}
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span className="text-sm font-bold line-clamp-1" style={{ color: 'var(--text-primary)' }}>
                      {ticket.title}
                    </span>
                    <span className={cn('px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border', CATEGORY_CONFIG[ticket.category]?.color)}>
                      {CATEGORY_CONFIG[ticket.category]?.label}
                    </span>
                    <span className={cn('px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border', STATUS_CONFIG[ticket.status]?.color)}>
                      {STATUS_CONFIG[ticket.status]?.label}
                    </span>
                  </div>

                  {ticket.description && (
                    <p className="text-xs line-clamp-2 mb-2" style={{ color: 'var(--text-secondary)' }}>
                      {ticket.description}
                    </p>
                  )}

                  <div className="flex items-center gap-3 text-[10px] text-slate-500 flex-wrap">
                    <span>Raised by <span className="font-bold text-slate-400">{ticket.raisedBy?.name}</span></span>
                    {ticket.assignedTo && (
                      <span>→ <span className="font-bold text-slate-400">{ticket.assignedTo?.name}</span></span>
                    )}
                    <span>{format(new Date(ticket.createdAt), 'MMM d, yyyy')}</span>
                  </div>
                </div>

                {isManagerOrAdmin && (
                  <select
                    value={ticket.status}
                    onChange={(e) => updateTicket({ id: ticket._id, status: e.target.value })}
                    onClick={(e) => e.stopPropagation()}
                    className="text-[10px] font-black uppercase tracking-wider border rounded-md px-3 py-2 cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary shrink-0 appearance-none"
                    style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  >
                    {Object.entries(STATUS_CONFIG).map(([val, cfg]) => (
                      <option key={val} value={val}>{cfg.label}</option>
                    ))}
                  </select>
                )}
              </div>
            ))
          )}
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t flex items-center justify-between text-xs font-bold" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', backgroundColor: 'var(--subtle-bg)' }}>
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => p - 1)}
              className="flex items-center hover:text-primary disabled:opacity-30 transition-colors"
            >
              <ChevronLeft size={14} className="mr-1" />
              Prev
            </button>
            <span className="opacity-70">Page {currentPage} of {totalPages}</span>
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(p => p + 1)}
              className="flex items-center hover:text-primary disabled:opacity-30 transition-colors"
            >
              Next
              <ChevronRight size={14} className="ml-1" />
            </button>
          </div>
        )}
      </div>

      <TaskDetailDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        task={selectedTask}
        onUpdate={async (id, data, skipRemote = false) => {
          setSelectedTask(prev => prev && prev._id === id ? { ...prev, ...data } : prev);
          if (!skipRemote) {
            await updateTask({ taskId: id, data });
          }
        }}
        onDelete={async (id) => {
          await deleteTask(id);
          setIsDrawerOpen(false);
          queryClient.invalidateQueries(['tickets']);
        }}
      />

      {isFetchingTask && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/20 backdrop-blur-[2px]">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      )}
    </div>
  );
};

// ── Main Profile Component ───────────────────────────────────────────────────
const Profile = () => {
  const {
    profile,
    isLoading,
    updateProfile,
    isUpdating,
    changePassword,
    isChangingPassword,
    updateEmailPreferences,
    isUpdatingEmailPrefs
  } = useUser();

  const [activeTab, setActiveTab] = useState('general');
  const [formData, setFormData] = useState({ name: '', email: '', role: '', bio: '' });
  const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const { theme, applyTemplate, resetTheme } = useTheme();
  const [isCompact, setIsCompact] = useState(localStorage.getItem('isCompact') === 'true');
  const [hasGlass, setHasGlass] = useState(localStorage.getItem('hasGlass') !== 'false');

  const [notifSettings, setNotifSettings] = useState({
    emailTasks: true, emailMentions: true, pushTasks: true, pushChat: true,
    systemSounds: false, frequency: 'on', preferredHour: 10, preferredMinute: 0,
    preferredDays: [0, 1, 2, 3, 4, 5, 6]
  });

  const DAYS = [
    { label: 'S', value: 0, full: 'Sunday' },
    { label: 'M', value: 1, full: 'Monday' },
    { label: 'T', value: 2, full: 'Tuesday' },
    { label: 'W', value: 3, full: 'Wednesday' },
    { label: 'T', value: 4, full: 'Thursday' },
    { label: 'F', value: 5, full: 'Friday' },
    { label: 'S', value: 6, full: 'Saturday' },
  ];

  const toggleDay = (dayValue) => {
    setNotifSettings(prev => {
      const currentDays = [...prev.preferredDays];
      if (currentDays.includes(dayValue)) {
        return { ...prev, preferredDays: currentDays.filter(d => d !== dayValue) };
      } else {
        return { ...prev, preferredDays: [...currentDays, dayValue].sort() };
      }
    });
  };

  useEffect(() => {
    if (profile) {
      setFormData({ name: profile.name || '', email: profile.email || '', role: profile.role || '', bio: profile.bio || '' });
      if (profile.emailPreferences) {
        setNotifSettings(prev => ({
          ...prev,
          frequency: profile.emailPreferences.frequency || 'on',
          preferredHour: profile.emailPreferences.preferredHour ?? 10,
          preferredMinute: profile.emailPreferences.preferredMinute ?? 0,
          preferredDays: profile.emailPreferences.preferredDays || [0, 1, 2, 3, 4, 5, 6]
        }));
      }
    }
  }, [profile]);

  const to24Hour = (h12, p) => {
    let h24 = parseInt(h12);
    if (p === 'PM' && h24 !== 12) h24 += 12;
    if (p === 'AM' && h24 === 12) h24 = 0;
    return h24;
  };

  const from24Hour = (h24) => {
    let p = h24 >= 12 ? 'PM' : 'AM';
    let h12 = h24 % 12;
    if (h12 === 0) h12 = 12;
    return { h12, p };
  };

  const { h12: displayHour, p: displayPeriod } = from24Hour(notifSettings.preferredHour);

  useEffect(() => { localStorage.setItem('isCompact', isCompact); }, [isCompact]);
  useEffect(() => { localStorage.setItem('hasGlass', hasGlass); }, [hasGlass]);

  const handleGeneralSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateProfile(formData);
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error('Failed to update profile');
    }
  };

  const handleSecuritySubmit = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    try {
      await changePassword({ currentPassword: passwordData.currentPassword, newPassword: passwordData.newPassword });
      toast.success('Password changed successfully');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    }
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="h-full flex items-center justify-center">
          <Loader2 className="animate-spin text-primary" size={40} />
        </div>
      </MainLayout>
    );
  }

  const tabs = [
    { id: 'general', label: 'General', icon: User },
    { id: 'appearance', label: 'Appearance', icon: Monitor },
    { id: 'raise-ticket', label: 'Raise Ticket', icon: Ticket },
    { id: 'my-tickets', label: 'My Tickets', icon: CheckSquare },
  ];

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-8 font-sans pb-12 animate-in fade-in duration-500">
        {/* Header */}
        <div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>Settings</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>Manage your account settings and preferences.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-10 items-start">
          {/* Side Nav — horizontal on mobile, vertical on desktop */}
          <div className="flex lg:flex-col gap-2 overflow-x-auto scrollbar-hide lg:overflow-visible pb-2 lg:pb-0">
            {tabs.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "flex items-center space-x-2 lg:space-x-3 px-4 lg:px-5 py-3 lg:py-4 rounded-md transition-all font-bold text-xs sm:text-sm group whitespace-nowrap shrink-0 lg:w-full",
                  activeTab === item.id
                    ? "bg-primary text-white shadow-xl shadow-primary/30 scale-[1.02]"
                    : "hover:bg-primary/5"
                )}
                style={{ color: activeTab === item.id ? 'white' : 'var(--text-secondary)' }}
              >
                <item.icon size={18} className={cn(activeTab === item.id ? "animate-pulse" : "group-hover:scale-110 transition-transform")} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="lg:col-span-2 space-y-6">

            {/* ── General ── */}
            {activeTab === 'general' && (
              <form onSubmit={handleGeneralSubmit} className="rounded-md border shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-500" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                <div className="p-8 border-b" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                  <div className="flex items-center space-x-6">
                    <div className="relative">
                      <div className="w-24 h-24 rounded-md overflow-hidden border-2 transition-all shadow-inner" style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)' }}>
                        {profile?.avatar
                          ? <img src={profile.avatar} alt="Profile" className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center" style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--ui-bg)' }}><User size={40} /></div>
                        }
                      </div>
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>{profile?.name}</h3>
                      <p className="text-[10px] text-primary font-black uppercase tracking-[0.2em] mt-1.5 bg-primary/10 border border-primary/20 px-3 py-1 rounded-full inline-block">
                        {profile?.role || 'Team Member'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="p-8 space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Display Name</label>
                      <div className="relative group">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors" size={18} />
                        <input
                          type="text" value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full border pl-12 pr-4 py-4 rounded-md focus:ring-2 focus:ring-primary/50 focus:border-primary focus:outline-none transition-all font-medium"
                          style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Email Address</label>
                      <div className="relative group opacity-60">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                        <input
                          type="email" readOnly value={formData.email}
                          className="w-full border pl-12 pr-4 py-4 rounded-md cursor-not-allowed italic font-medium"
                          style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Short Bio</label>
                    <textarea
                      rows="4" value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      className="w-full border px-5 py-4 rounded-md focus:ring-2 focus:ring-primary/50 focus:border-primary focus:outline-none transition-all resize-none text-sm leading-relaxed"
                      style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                      placeholder="Tell us a bit about your role or interests..."
                    />
                  </div>
                </div>
                <div className="p-8 border-t flex justify-end" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                  <button type="submit" disabled={isUpdating} className="bg-primary hover:bg-blue-600 active:scale-95 text-white px-12 py-4 rounded-md font-bold transition-all shadow-xl shadow-primary/20 flex items-center justify-center min-w-[200px]">
                    {isUpdating ? <Loader2 className="animate-spin mr-3" size={20} /> : <Save className="mr-3" size={20} />}
                    Update Profile
                  </button>
                </div>
              </form>
            )}

            {/* ── Appearance ── */}
            {activeTab === 'appearance' && (
              <div className="rounded-md border shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-500" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                <div className="p-8 border-b" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                  <div className="flex items-center space-x-5">
                    <div className="w-14 h-14 rounded-md bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-lg shadow-primary/5">
                      <Palette size={28} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>Professional Templates</h3>
                      <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Choose from curated, high-performance design systems.</p>
                    </div>
                  </div>
                </div>
                <div className="p-8 space-y-6">
                  {[
                    { id: 'default', name: 'Deep Space', desc: 'The original professional slate & blue interface.', primary: '#3b82f6', sidebar: '#1e293b', bg: '#0f172a' },
                    { id: 'midnight', name: 'Midnight Elite', desc: 'Ultra-dark contrast for focused development.', primary: '#6366f1', sidebar: '#09090b', bg: '#020617' },
                    { id: 'nordic', name: 'Nordic Steel', desc: 'Modern charcoal & cyan for a fresh, clean look.', primary: '#06b6d4', sidebar: '#1e1e1e', bg: '#121212' },
                    { id: 'light', name: 'Snow White', desc: 'Minimalist light theme for bright environments.', primary: '#2563eb', sidebar: '#ffffff', bg: '#f8fafc' },
                  ].map((tmpl) => (
                    <button key={tmpl.id} onClick={() => applyTemplate(tmpl.id)}
                      className={cn("flex items-center justify-between p-6 rounded-md border transition-all text-left group w-full",
                        theme.id === tmpl.id ? "bg-primary/5 border-primary shadow-xl ring-1 ring-primary/20" : "hover:bg-black/5 dark:hover:bg-white/5"
                      )}
                      style={{ backgroundColor: theme.id === tmpl.id ? undefined : 'var(--subtle-bg)', borderColor: theme.id === tmpl.id ? 'var(--primary-color)' : 'var(--border-color)' }}
                    >
                      <div className="flex items-center space-x-6">
                        <div className="w-24 h-16 rounded-md overflow-hidden border border-slate-700 shrink-0 flex items-stretch shadow-lg">
                          <div className="w-1/3" style={{ backgroundColor: tmpl.sidebar }} />
                          <div className="flex-1 p-2 relative" style={{ backgroundColor: tmpl.bg }}>
                            <div className="w-full h-1 rounded-full mb-1" style={{ backgroundColor: tmpl.primary }} />
                            <div className="w-2/3 h-1 rounded-full bg-slate-800 opacity-50" />
                            <div className="absolute bottom-2 right-2 w-3 h-3 rounded-full shadow-lg" style={{ backgroundColor: tmpl.primary }} />
                          </div>
                        </div>
                        <div>
                          <div className="text-base font-black flex items-center" style={{ color: 'var(--text-primary)' }}>
                            {tmpl.name}
                            {theme.id === tmpl.id && <CheckCircle2 size={16} className="ml-2 text-primary" />}
                          </div>
                          <div className="text-xs font-medium mt-1" style={{ color: 'var(--text-secondary)' }}>{tmpl.desc}</div>
                        </div>
                      </div>
                      <div className={cn("px-6 py-2 rounded-md text-[10px] font-black uppercase tracking-widest transition-all",
                        theme.id === tmpl.id ? "bg-primary text-white" : "border group-hover:bg-primary group-hover:text-white"
                      )}
                        style={{ borderColor: theme.id === tmpl.id ? 'transparent' : 'var(--border-color)', color: theme.id === tmpl.id ? 'white' : 'var(--text-secondary)' }}
                      >
                        {theme.id === tmpl.id ? 'Active' : 'Apply'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ✅ Raise Ticket */}
            {activeTab === 'raise-ticket' && <RaiseTicketTab profile={profile} />}

            {/* ✅ My Tickets */}
            {activeTab === 'my-tickets' && <MyTicketsTab profile={profile} />}

          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default Profile;