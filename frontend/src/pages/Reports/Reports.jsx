import React, { useState, useMemo, useRef, useEffect } from 'react';
import MainLayout from '../../components/layout/MainLayout';
import { useReports } from '../../hooks/useReports';
import { useTimeReports, useDetailedTimeLogs, useBulkDeleteDetailedLogs, useDeleteTimeLog } from '../../hooks/useTimeLogs';
import { useTeam } from '../../hooks/useTeam';
import { useUser } from '../../hooks/useUser';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area,
  ScatterChart, Scatter, ZAxis
} from 'recharts';
import { 
  TrendingUp, BarChart3, PieChart as PieIcon, Download, Calendar, ChevronDown,
  Clock, Briefcase, User, Users, Plus as PlusIcon, Search, X as CloseIcon,
  LineChart as LineIcon, LayoutGrid, Activity, Zap, Target, FileText,
  Filter, ChevronRight, ArrowUpRight, Hash, Layers, Check, Trash2, Loader2
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { cn } from '../../utils/cn';
import toast from 'react-hot-toast';

const PRIORITY_COLORS = {
  low: 'text-black bg-white border-slate-300',
  medium: 'text-black bg-white border-slate-300',
  high: 'text-black bg-white border-slate-300',
  critical: 'text-black bg-white border-slate-300',
};

const Reports = () => {
  const { theme } = useTheme();
  const [timeView, setTimeView] = useState('daily');
  const [selectedDevId, setSelectedDevId] = useState(null);
  const [isDevDropdownOpen, setIsDevDropdownOpen] = useState(false);
  const [devSearch, setDevSearch] = useState('');
  const [chartType, setChartType] = useState('area');

  // Employee Time Logs state
  const [logUserId, setLogUserId] = useState('');
  const [logFrom, setLogFrom] = useState('');
  const [logTo, setLogTo] = useState('');
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const userDropdownRef = useRef(null);

  const { profile: currentUser } = useUser();
  const { summary, velocity, distribution, isLoading: reportsLoading } = useReports();
  const { data: timeStats, isLoading: timeLoading } = useTimeReports(selectedDevId);
  const { data: teamMembers = [] } = useTeam();

  const { data: detailedLogs = [], isLoading: logsLoading } = useDetailedTimeLogs({
    userId: logUserId || undefined,
    from: logFrom || undefined,
    to: logTo || undefined,
  });

  const { mutateAsync: bulkDelete, isLoading: isDeleting } = useBulkDeleteDetailedLogs();
  const { mutateAsync: deleteSingleLog, isLoading: isDeletingSingle } = useDeleteTimeLog();

  const isAdminOrManager = ['admin', 'manager'].includes(currentUser?.role?.toLowerCase());
  const isAdmin = currentUser?.role?.toLowerCase() === 'admin';

  // Force developer to see only their own logs
  useEffect(() => {
    if (currentUser && !isAdminOrManager) {
      setLogUserId(currentUser._id || currentUser.id);
      setSelectedDevId(currentUser._id || currentUser.id);
    }
  }, [currentUser, isAdminOrManager]);

  const developers = teamMembers;
  const selectedDev = developers.find(d => d._id === selectedDevId);
  const filteredDevs = developers.filter(d =>
    d.name.toLowerCase().includes(devSearch.toLowerCase()) ||
    d.email?.toLowerCase().includes(devSearch.toLowerCase())
  );

  const selectedLogUser = developers.find(d => d._id === logUserId);
  const filteredLogUsers = developers.filter(d =>
    d.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    d.email?.toLowerCase().includes(userSearch.toLowerCase())
  );

  const projectStatusData = distribution || [];
  const velocityData = velocity || [];
  const timeChartData = timeStats ? timeStats[timeView] : [];

  // Group detailed logs by date
  const groupedLogs = useMemo(() => {
    const groups = {};
    detailedLogs.forEach(log => {
      const dateKey = format(new Date(log.date), 'yyyy-MM-dd');
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(log);
    });
    return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a));
  }, [detailedLogs]);

  const totalLoggedHours = Number(detailedLogs?.reduce((acc, l) => acc + (l.hours || 0), 0) || 0);
  const activeDays = Object.keys(groupedLogs || {}).length;
  const avgPerDay = activeDays > 0 ? (totalLoggedHours / activeDays).toFixed(1) : '0.0';

  // Close user dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
        setIsUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const [deleteModal, setDeleteModal] = useState({ isOpen: false, type: 'single', logId: null, count: 0, hours: 0, params: null });

  const clearFilters = () => {
    setLogUserId('');
    setLogFrom('');
    setLogTo('');
    setUserSearch('');
  };

  const openBulkDeleteModal = () => {
    if (!isAdmin) return;
    if (!logFrom && !logTo && !logUserId) {
      return toast.error('Please apply some filters before deleting');
    }
    const count = detailedLogs.length;
    if (count === 0) return toast.error('No logs found to delete with these filters');
    setDeleteModal({ isOpen: true, type: 'bulk', count, params: { userId: logUserId, from: logFrom, to: logTo } });
  };

  const openSingleDeleteModal = (logId, hours) => {
    if (!isAdmin) return;
    setDeleteModal({ isOpen: true, type: 'single', logId, hours });
  };

  const confirmDelete = async () => {
    try {
      if (deleteModal.type === 'bulk') {
        await bulkDelete(deleteModal.params);
        toast.success(`Successfully deleted ${deleteModal.count} time log(s)`);
      } else {
        await deleteSingleLog(deleteModal.logId);
        toast.success('Time log deleted successfully');
      }
      setDeleteModal({ isOpen: false });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div 
          className="border p-4 rounded-md shadow-2xl"
          style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
        >
          <p className="text-[10px] font-black uppercase tracking-widest mb-2 border-b pb-2" style={{ color: 'var(--text-secondary)', borderColor: 'var(--border-color)' }}>{label}</p>
          <div className="flex items-center space-x-3">
            <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <p className="font-black text-lg" style={{ color: 'var(--text-primary)' }}>{payload[0].value}<span className="text-xs font-bold uppercase ml-1" style={{ color: 'var(--text-secondary)' }}>Hours</span></p>
          </div>
        </div>
      );
    }
    return null;
  };

  const renderChart = () => {
    switch (chartType) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={timeChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} dy={15} fontWeight={700} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} fontWeight={700} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="hours" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        );
      case 'line':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} dy={15} fontWeight={700} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} fontWeight={700} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="hours" stroke="#3b82f6" strokeWidth={4} dot={{ r: 4, fill: '#3b82f6', strokeWidth: 2, stroke: '#0f172a' }} />
            </LineChart>
          </ResponsiveContainer>
        );
      case 'pie':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={timeChartData} cx="50%" cy="50%" innerRadius={80} outerRadius={120} paddingAngle={5} dataKey="hours" stroke="none">
                {timeChartData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={['#3b82f6', '#10b981', '#f59e0b', '#6366f1', '#ec4899', '#06b6d4', '#f43f5e'][index % 7]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        );
      case 'scatter':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} dy={15} fontWeight={700} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} fontWeight={700} />
              <Tooltip content={<CustomTooltip />} />
              <Scatter name="Work Hours" data={timeChartData} fill="#3b82f6" />
            </ScatterChart>
          </ResponsiveContainer>
        );
      case 'heatmap':
        return (
          <div className="w-full h-full flex items-center justify-center">
            <div className="grid grid-cols-7 gap-2 p-4 bg-slate-900/50 rounded-md border border-slate-800">
              {timeChartData.map((d, i) => {
                const intensity = Math.min(9, Math.floor((d.hours / 8) * 10));
                return (
                  <div key={i} className={cn(
                    "w-10 h-10 rounded-md flex items-center justify-center text-[10px] font-bold transition-all hover:scale-110 cursor-default group relative",
                    intensity === 0 ? "bg-slate-800 text-slate-600" :
                    intensity < 3 ? "bg-emerald-950 text-emerald-500 border border-emerald-500/20" :
                    intensity < 6 ? "bg-emerald-800 text-emerald-200 border border-emerald-500/30" :
                    "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                  )}>
                    {d.hours > 0 ? d.hours : ''}
                    <div className="absolute bottom-full mb-2 hidden group-hover:block bg-[#1e293b] border border-slate-700 px-2 py-1 rounded text-[8px] whitespace-nowrap z-50">
                      {d.name}: {d.hours}h
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      case 'area':
      default:
        return (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timeChartData}>
              <defs>
                <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} dy={15} fontWeight={700} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} fontWeight={700} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="hours" stroke="#f59e0b" strokeWidth={4} fillOpacity={1} fill="url(#colorHours)" animationDuration={1500} />
            </AreaChart>
          </ResponsiveContainer>
        );
    }
  };

  return (
    <MainLayout>
      <div className="space-y-10 font-sans max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pt-4">
          <div className="animate-in fade-in slide-in-from-left-4 duration-500">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black flex items-center tracking-tight" style={{ color: 'var(--text-primary)' }}>
              <BarChart3 className="mr-3 sm:mr-4 text-primary" size={28} />
              show log time for each project.
            </h1>
            <p className="mt-2 font-medium" style={{ color: 'var(--text-secondary)' }}>Deep dive into your team's performance and project health.</p>
          </div>
          {/* <div className="flex items-center space-x-3 animate-in fade-in slide-in-from-right-4 duration-500">
            <button 
              className="flex items-center px-5 py-3 rounded-md border transition-all font-bold text-xs uppercase tracking-widest"
              style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
            >
              <Calendar size={16} className="mr-2" />
              Download CSV
            </button>
            <button className="bg-primary hover:bg-blue-600 text-white px-8 py-3 rounded-md font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-primary/20 flex items-center transform active:scale-95">
              <Download size={16} className="mr-2" />
              Export PDF
            </button>
          </div> */}
        </div>

        {/* ─────────────────────────────────────────
            SECTION 1 — Employee Time Logs (NEW)
        ───────────────────────────────────────── */}
        <div 
          className="rounded-md border shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-700 relative"
          style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
        >
          {/* Section Header */}
          <div 
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 sm:px-6 md:px-8 py-5 sm:py-6 border-b rounded-t-[2.5rem]"
            style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-center space-x-4">
              <div className="w-11 h-11 rounded-md bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <Clock size={22} className="text-emerald-400" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>User Time Logs</h2>
                <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>Daily task-level time entries for every team member</p>
              </div>
            </div>
            {/* Summary stats */}
            <div className="flex items-center space-x-6">
              {[
                { label: 'Total Hours', value: totalLoggedHours.toFixed(1) + 'h', color: 'text-emerald-400' },
                { label: 'Active Days', value: activeDays, color: 'text-blue-400' },
                // { label: 'Avg/Day', value: avgPerDay + 'h', color: 'text-amber-400' },
              ].map((stat, i) => (
                <div key={i} className="text-right hidden sm:block">
                  <div className={cn("text-lg font-black", stat.color)}>{stat.value}</div>
                  <div className="text-[9px] font-black uppercase tracking-widest opacity-60" style={{ color: 'var(--text-secondary)' }}>{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div 
            className="px-4 sm:px-6 md:px-8 py-4 sm:py-5 border-b"
            style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}
          >
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="flex items-center space-x-1.5 text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
                <Filter size={12} />
                <span>Filters</span>
              </div>

              {/* User Dropdown */}
              <div className="relative" ref={userDropdownRef}>
                <button
                  onClick={() => isAdminOrManager && setIsUserDropdownOpen(!isUserDropdownOpen)}
                  className={cn(
                    "flex items-center space-x-2 px-4 py-2 rounded-md border text-[11px] font-black uppercase tracking-widest transition-all",
                    logUserId
                      ? "bg-blue-500/10 border-blue-500/30 text-blue-400"
                      : "bg-black/5 border-transparent text-slate-400 hover:text-primary",
                    !isAdminOrManager && "opacity-80 cursor-default"
                  )}
                  style={{ 
                    backgroundColor: logUserId ? undefined : 'rgba(0,0,0,0.05)',
                    borderColor: logUserId ? undefined : 'var(--border-color)'
                  }}
                >
                  <User size={13} />
                  <span>{selectedLogUser ? selectedLogUser.name : 'All Users'}</span>
                  {isAdminOrManager && <ChevronDown size={12} className={cn("transition-transform", isUserDropdownOpen && "rotate-180")} />}
                </button>

                {isUserDropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsUserDropdownOpen(false)} />
                    <div 
                      className="absolute top-full left-0 mt-2 w-64 border rounded-md shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150"
                      style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                    >
                      <div className="p-3 border-b" style={{ borderColor: 'var(--border-color)' }}>
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={12} />
                          <input
                            autoFocus
                            placeholder="Search users..."
                            className="w-full bg-black/5 pl-8 pr-3 py-2 rounded-md text-[11px] focus:outline-none border"
                            style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                            value={userSearch}
                            onChange={e => setUserSearch(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="max-h-56 overflow-y-auto custom-scrollbar p-1.5 space-y-0.5">
                        <button
                          onClick={() => { setLogUserId(''); setIsUserDropdownOpen(false); }}
                          className={cn("w-full flex items-center justify-between px-3 py-2.5 rounded-md text-[11px] font-bold transition-all", !logUserId ? "bg-blue-500/10 text-blue-400" : "text-slate-400 hover:bg-primary/5 hover:text-primary")}
                        >
                          <div className="flex items-center space-x-2.5">
                            <div className="w-6 h-6 rounded-md bg-black/5 border flex items-center justify-center" style={{ borderColor: 'var(--border-color)' }}><Users size={12} /></div>
                            <span>All Users</span>
                          </div>
                          {!logUserId && <Check size={12} />}
                        </button>
                        {filteredLogUsers.length > 0 ? (
                          filteredLogUsers.map(user => (
                            <button
                              key={user._id}
                              onClick={() => { setLogUserId(user._id); setIsUserDropdownOpen(false); setUserSearch(''); }}
                              className={cn("w-full flex items-center justify-between px-3 py-2.5 rounded-md text-[11px] font-bold transition-all", logUserId === user._id ? "bg-blue-500/10 text-blue-400" : "text-slate-400 hover:bg-primary/5 hover:text-primary")}
                            >
                              <div className="flex items-center space-x-2.5">
                                <div className="w-6 h-6 rounded-md bg-black/5 border overflow-hidden flex items-center justify-center text-[10px] font-black" style={{ borderColor: 'var(--border-color)' }}>
                                  {user.avatar ? <img src={user.avatar} className="w-full h-full object-cover" /> : user.name?.[0] || '?'}
                                </div>
                                <div className="text-left">
                                  <div style={{ color: 'var(--text-primary)' }}>{user.name}</div>
                                  <div className="text-[9px] text-slate-500 font-bold capitalize">{user.role}</div>
                                </div>
                              </div>
                              {logUserId === user._id && <Check size={12} />}
                            </button>
                          ))
                        ) : (
                          <div className="p-4 text-center text-[10px] font-bold text-slate-500 italic">No users found</div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center space-x-2 border rounded-md px-3 py-2" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                <Calendar size={12} className="text-slate-500 shrink-0" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 shrink-0">From</span>
                <input
                  type="date"
                  value={logFrom}
                  onChange={e => setLogFrom(e.target.value)}
                  className="bg-transparent text-[11px] font-bold focus:outline-none min-w-[110px] date-input"
                  style={{ color: 'var(--text-primary)', colorScheme: theme.id === 'light' ? 'light' : 'dark' }}
                />
              </div>

              <div className="flex items-center space-x-2 border rounded-md px-3 py-2" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                <Calendar size={12} className="text-slate-500 shrink-0" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 shrink-0">To</span>
                <input
                  type="date"
                  value={logTo}
                  onChange={e => setLogTo(e.target.value)}
                  className="bg-transparent text-[11px] font-bold focus:outline-none min-w-[110px] date-input"
                  style={{ color: 'var(--text-primary)', colorScheme: theme.id === 'light' ? 'light' : 'dark' }}
                />
              </div>

              {/* Actions Group */}
              <div className="flex items-center flex-wrap gap-2">
                {/* Clear */}
                {(logUserId || logFrom || logTo) && (
                  <button
                    onClick={clearFilters}
                    className="flex items-center space-x-1.5 px-3 py-2 rounded-md border transition-all text-[11px] font-black uppercase tracking-widest"
                    style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                  >
                    <CloseIcon size={12} />
                    <span>Clear</span>
                  </button>
                )}

                {/* Bulk Delete - Admin Only */}
                {isAdmin && (
                  <button
                    disabled={isDeleting || logsLoading || detailedLogs.length === 0}
                    onClick={openBulkDeleteModal}
                    className={cn(
                      "flex items-center space-x-1.5 px-3 sm:px-4 py-2 rounded-md transition-all text-[10px] sm:text-[11px] font-black uppercase tracking-widest shadow-lg border",
                      !(logUserId || logFrom || logTo) ? "bg-slate-800 text-slate-500 border-slate-700 opacity-50 cursor-not-allowed" :
                      isDeleting ? "bg-slate-800 text-slate-500" : "bg-rose-500/10 border-rose-500/20 text-rose-500 hover:bg-rose-500 hover:text-white shadow-rose-500/10"
                    )}
                  >
                    {isDeleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                    <span className="hidden sm:inline">{isDeleting ? 'Deleting...' : 'Delete Logged Range'}</span>
                    <span className="sm:hidden">{isDeleting ? '...' : 'Delete'}</span>
                  </button>
                )}
              </div>

              <div className="w-full sm:w-auto sm:ml-auto text-[10px] font-black uppercase tracking-widest mt-1 sm:mt-0" style={{ color: 'var(--text-secondary)' }}>
                {logsLoading ? 'Loading…' : `${detailedLogs.length} entr${detailedLogs.length === 1 ? 'y' : 'ies'}`}
              </div>
            </div>
          </div>

          {/* Logs Table Body */}
          <div className="divide-y rounded-b-[2.5rem] overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
            {logsLoading ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <div className="w-12 h-12 rounded-full border-2 border-t-emerald-500 animate-spin" style={{ borderColor: 'var(--border-color)' }} />
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Loading entries…</span>
              </div>
            ) : (
              groupedLogs.map(([dateKey, logs]) => {
                const dayTotal = logs.reduce((acc, l) => acc + l.hours, 0);
                const dayDate = parseISO(dateKey);
                return (
                  <div key={dateKey}>
                    {/* Date Group Header */}
                    <div 
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 sm:px-6 md:px-8 py-3 sticky top-0"
                      style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <div className="w-1.5 h-6 bg-emerald-500 rounded-full shrink-0" />
                        <div className="min-w-0">
                          <span className="text-xs sm:text-sm font-black block truncate" style={{ color: 'var(--text-primary)' }}>{format(dayDate, 'EEEE, MMMM d, yyyy')}</span>
                          <span className="text-[10px] font-bold" style={{ color: 'var(--text-secondary)' }}>
                            {formatDistanceToNow(dayDate, { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 border rounded-md px-3 py-1" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                        <Clock size={11} className="text-emerald-400" />
                        <span className="text-[11px] font-black text-emerald-400">{dayTotal.toFixed(1)}h logged</span>
                      </div>
                    </div>

                    {/* Log Rows */}
                    {logs.map((log, i) => (
                      <div key={log._id || i} className="flex items-center gap-2 sm:gap-4 px-4 sm:px-6 md:px-8 py-3 sm:py-4 hover:bg-primary/5 transition-all group">
                        {/* Employee */}
                        <div className="flex items-center space-x-2 sm:space-x-3 sm:w-44 shrink-0">
                          <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-md border overflow-hidden flex items-center justify-center text-[9px] sm:text-[11px] font-black shrink-0" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
                            {log.user?.avatar ? <img src={log.user.avatar} className="w-full h-full object-cover" /> : log.user?.name?.[0] || '?'}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] sm:text-xs font-black truncate" style={{ color: 'var(--text-primary)' }}>{log.user?.name || 'Unknown'}</div>
                            <div className="text-[8px] sm:text-[9px] font-bold capitalize hidden sm:block" style={{ color: 'var(--text-secondary)' }}>{log.user?.role || ''}</div>
                          </div>
                        </div>

                        {/* Task */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-1.5 sm:space-x-2">
                            {log.task?.ticketId && (
                              <span className="text-[8px] sm:text-[9px] font-black font-mono border px-1 sm:px-1.5 py-0.5 rounded shrink-0" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                                {log.task.ticketId}
                              </span>
                            )}
                            <span className="text-[11px] sm:text-sm font-bold truncate group-hover:text-primary transition-colors" style={{ color: 'var(--text-primary)' }}>
                              {log.task?.title || 'Unknown Task'}
                            </span>
                          </div>
                          {log.description && (
                            <p className="text-[10px] mt-0.5 truncate hidden sm:block" style={{ color: 'var(--text-secondary)' }}>{log.description}</p>
                          )}
                        </div>

                        {/* Project */}
                        <div className="w-36 shrink-0 hidden md:block">
                          <div className="flex items-center space-x-1.5">
                            <Layers size={11} className="text-slate-400 shrink-0" />
                            <span className="text-[11px] font-bold truncate" style={{ color: 'var(--text-secondary)' }}>{log.project?.title || '—'}</span>
                          </div>
                        </div>

                        {/* Type badge */}
                        <div className="w-20 shrink-0 hidden lg:block">
                          {log.task?.type && (
                            <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                              {log.task.type}
                            </span>
                          )}
                        </div>
                      <div className="w-12 sm:w-20 shrink-0 text-right flex items-center justify-end space-x-1 sm:space-x-4">
                          <div className="text-right">
                            <span className="text-sm sm:text-base font-black" style={{ color: 'var(--text-primary)' }}>{log.hours}</span>
                            <span className="text-[9px] sm:text-[10px] font-bold ml-0.5 sm:ml-1" style={{ color: 'var(--text-secondary)' }}>h</span>
                          </div>
                          
                          {isAdmin && (
                            <div className="w-8 flex justify-end shrink-0">
                              <button
                                onClick={() => openSingleDeleteModal(log._id, log.hours)}
                                disabled={isDeletingSingle}
                                className="p-1.5 sm:p-2 text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 rounded-md transition-all sm:opacity-0 sm:group-hover:opacity-100"
                                title="Delete this time log"
                              >
                                <Trash2 size={12} className="sm:w-3.5 sm:h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ─────────────────────────────────────────
            SECTION 2 — Work Hours Chart (existing)
        ───────────────────────────────────────── */}
        {/* <div className="bg-[#1e293b] p-8 rounded-md border border-slate-700/50 shadow-2xl relative overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-700">
          <div className="relative z-10">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
              <div className="flex items-center space-x-6">
                <div className="w-14 h-14 rounded-md bg-amber-500/10 flex items-center justify-center text-amber-500 border border-amber-500/20">
                  <Clock size={28} />
                </div>
                <div>
                  <div className="flex items-center space-x-3">
                    <h3 className="text-2xl font-black text-white tracking-tight">Work Hours Chart</h3>
                    {isAdminOrManager && (
                      <div className="relative">
                        <button
                          onClick={() => setIsDevDropdownOpen(!isDevDropdownOpen)}
                          className={cn(
                            "flex items-center space-x-2 px-3 py-1.5 rounded-md border transition-all text-[10px] font-black uppercase tracking-widest",
                            selectedDevId ? "bg-primary/20 border-primary/40 text-primary" : "bg-slate-800/50 border-slate-700 text-slate-400 hover:text-white"
                          )}
                        >
                          <PlusIcon size={12} />
                          <span>{selectedDev ? selectedDev.name : 'All Developers'}</span>
                          <ChevronDown size={12} className={cn("transition-transform", isDevDropdownOpen && "rotate-180")} />
                        </button>
                        {isDevDropdownOpen && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setIsDevDropdownOpen(false)} />
                            <div className="absolute top-full left-0 mt-3 w-64 bg-[#1e293b] border border-slate-700 rounded-md shadow-2xl overflow-hidden z-50 animate-in slide-in-from-top-2 duration-200">
                              <div className="p-3 border-b border-slate-700/50">
                                <div className="relative">
                                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={12} />
                                  <input autoFocus type="text" placeholder="Search developers..." className="w-full bg-slate-900 border border-slate-800 text-white pl-8 pr-3 py-1.5 rounded-md text-[10px] focus:ring-1 focus:ring-primary focus:outline-none" value={devSearch} onChange={e => setDevSearch(e.target.value)} />
                                </div>
                              </div>
                              <div className="max-h-56 overflow-y-auto custom-scrollbar p-1">
                                <button onClick={() => { setSelectedDevId(null); setIsDevDropdownOpen(false); }} className={cn("w-full p-2 flex items-center space-x-3 rounded-md transition-all", !selectedDevId ? "bg-primary/10 text-primary" : "hover:bg-slate-800 text-slate-400")}>
                                  <div className="w-7 h-7 rounded-md bg-slate-800 flex items-center justify-center border border-slate-700"><Users size={14} /></div>
                                  <span className="text-[10px] font-black uppercase tracking-widest">All Developers</span>
                                </button>
                                {filteredDevs.map(dev => (
                                  <button key={dev._id} onClick={() => { setSelectedDevId(dev._id); setIsDevDropdownOpen(false); }} className={cn("w-full p-2 flex items-center space-x-3 rounded-md transition-all", selectedDevId === dev._id ? "bg-primary/10 text-primary" : "hover:bg-slate-800 text-slate-400")}>
                                    <div className="w-7 h-7 rounded-md bg-slate-800 overflow-hidden border border-slate-700">
                                      {dev.avatar ? <img src={dev.avatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center font-bold text-[10px]">{dev.name[0]}</div>}
                                    </div>
                                    <div className="text-left">
                                      <div className="text-[10px] font-black uppercase">{dev.name}</div>
                                      <div className="text-[8px] text-slate-600 font-bold capitalize">{dev.role}</div>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <p className="text-slate-500 text-sm font-medium mt-1">
                    {selectedDev ? `Performance metrics for ${selectedDev.name}` : 'Total development time logged across projects'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="flex p-1 bg-slate-900 shadow-inner rounded-md border border-slate-800">
                  {[{ id: 'area', icon: Activity }, { id: 'bar', icon: BarChart3 }, { id: 'line', icon: LineIcon }, { id: 'pie', icon: PieIcon }, { id: 'scatter', icon: Target }, { id: 'heatmap', icon: LayoutGrid }].map(type => (
                    <button key={type.id} onClick={() => setChartType(type.id)} className={cn("p-2 rounded-md transition-all", chartType === type.id ? "bg-primary text-white shadow-lg shadow-primary/30" : "text-slate-600 hover:text-slate-400 hover:bg-white/5")} title={type.id}>
                      <type.icon size={18} />
                    </button>
                  ))}
                </div>
                <div className="flex p-1 bg-slate-900 shadow-inner rounded-md border border-slate-800">
                  {['daily', 'weekly', 'monthly'].map(v => (
                    <button key={v} onClick={() => setTimeView(v)} className={cn("px-6 py-2 rounded-md text-[10px] font-black uppercase tracking-[0.2em] transition-all", timeView === v ? "bg-amber-500 text-white shadow-lg shadow-amber-500/20" : "text-slate-500 hover:text-slate-300")}>
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
              {[
                { label: 'Total Hours', value: timeChartData.reduce((acc, c) => acc + c.hours, 0).toFixed(1), icon: Clock, color: 'text-amber-500' },
                { label: 'Avg / Period', value: (timeChartData.reduce((acc, c) => acc + c.hours, 0) / (timeChartData.length || 1)).toFixed(1), icon: Zap, color: 'text-blue-500' },
                { label: 'Peak Work', value: Math.max(...timeChartData.map(d => d.hours), 0).toFixed(1), icon: TrendingUp, color: 'text-emerald-500' },
                { label: 'Active Days', value: timeChartData.filter(d => d.hours > 0).length, icon: Calendar, color: 'text-purple-500' },
              ].map((stat, i) => (
                <div key={i} className="bg-slate-900/40 border border-slate-800/50 p-4 rounded-md hover:border-slate-700 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <div className={cn("p-2 rounded-md", stat.color.replace('text-', 'bg-') + '/10')}><stat.icon size={16} className={stat.color} /></div>
                    <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest">{stat.label}</span>
                  </div>
                  <div className="text-xl font-black text-white">{stat.value}</div>
                </div>
              ))}
            </div>

            <div className="h-[400px] w-full">
              {timeLoading ? (
                <div className="w-full h-full flex items-center justify-center">
                  <div className="flex flex-col items-center space-y-4">
                    <div className="w-16 h-16 rounded-full border-2 border-slate-800 border-t-amber-500 animate-spin" />
                    <span className="text-slate-500 font-bold uppercase tracking-widest text-xs animate-pulse">Analyzing logs…</span>
                  </div>
                </div>
              ) : timeChartData.length > 0 ? renderChart() : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900/20 rounded-md border border-dashed border-slate-800">
                  <div className="w-20 h-20 rounded-full bg-slate-800/50 flex items-center justify-center mb-6"><Clock className="text-slate-700" size={40} /></div>
                  <p className="text-slate-500 font-black uppercase tracking-widest text-sm">No activity records found</p>
                  <p className="text-slate-700 text-xs mt-2 font-medium">Try selecting a different time range or developer.</p>
                </div>
              )}
            </div>
          </div>
        </div> */}

      </div>

      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setDeleteModal({ ...deleteModal, isOpen: false })} />
          <div 
            className="w-full max-w-md rounded-md border shadow-2xl p-8 relative z-10 animate-in zoom-in-95 duration-300"
            style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
          >
            <div className="w-16 h-16 rounded-md bg-rose-500/10 flex items-center justify-center text-rose-500 mb-6 font-bold">
              <Trash2 size={32} />
            </div>
            
            <h3 className="text-2xl font-black mb-2" style={{ color: 'var(--text-primary)' }}>
              Confirm Deletion
            </h3>
            
            <p className="text-sm font-medium mb-8 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {deleteModal.type === 'bulk' 
                ? `Are you sure you want to permanently delete these ${deleteModal.count} time log(s)? This action will also revert the hours recorded on their respective tasks and cannot be undone.`
                : `Are you sure you want to delete this ${deleteModal.hours}h time log entry? The task's total logged hours will be updated accordingly.`
              }
            </p>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => setDeleteModal({ ...deleteModal, isOpen: false })}
                className="flex-1 px-6 py-3 rounded-md border font-bold text-xs uppercase tracking-widest transition-all"
                style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
              >
                Go Back
              </button>
              <button
                onClick={confirmDelete}
                disabled={isDeleting || isDeletingSingle}
                className="flex-[2] bg-rose-600 hover:bg-rose-700 text-white px-6 py-3 rounded-md font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-rose-600/20 flex items-center justify-center disabled:opacity-50"
              >
                {(isDeleting || isDeletingSingle) ? <Loader2 size={16} className="animate-spin mr-2" /> : <Trash2 size={16} className="mr-2" />}
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
};

export default Reports;
