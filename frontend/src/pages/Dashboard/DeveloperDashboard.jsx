import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts';
import { 
  FolderKanban, 
  CheckSquare, 
  Clock, 
  AlertCircle,
  TrendingUp,
  Loader2,
  CalendarDays,
  LayoutDashboard,
  Activity,
  ArrowRight
} from 'lucide-react';
import { format, isPast, isToday, startOfDay } from 'date-fns';
import { cn } from '../../utils/cn';

const priorityConfig = {
  low: { label: 'Low', pill: 'text-black bg-white border-slate-300', dot: 'bg-slate-400' },
  medium: { label: 'Medium', pill: 'text-black bg-white border-slate-300', dot: 'bg-blue-400' },
  high: { label: 'High', pill: 'text-black bg-white border-slate-300', dot: 'bg-orange-400' },
  critical: { label: 'Critical', pill: 'text-black bg-white border-slate-300', dot: 'bg-rose-500' },
};

const statusColors = {
  'todo': '#94a3b8',
  'in-progress': '#3b82f6',
  'review': '#fbbf24',
  'done': '#10b981',
  'closed': '#f43f5e'
};

const DeveloperDashboard = ({ tasks, tasksLoading, timeLogs, reportsLoading, user }) => {
  const [activeTab, setActiveTab] = useState('overview');

  const myTasks = tasks || [];
  
  // Calculate stats
  const totalTasks = myTasks.length;
  const pendingTasks = myTasks.filter(t => ['todo', 'in-progress', 'review'].includes(t.status)).length;
  const completedTasks = myTasks.filter(t => t.status === 'done').length;
  
  const todayStart = startOfDay(new Date());
  
  // Overdue: dueDate is past AND not today AND not completed
  const overdueTasks = myTasks.filter(t => {
    if (!t.dueDate || ['done', 'closed'].includes(t.status)) return false;
    const due = new Date(t.dueDate);
    return isPast(due) && !isToday(due);
  });

  const dueTodayTasks = myTasks.filter(t => {
    if (!t.dueDate || ['done', 'closed'].includes(t.status)) return false;
    return isToday(new Date(t.dueDate));
  });

  const upcomingTasks = myTasks.filter(t => {
    if (!t.dueDate || ['done', 'closed'].includes(t.status)) return false;
    const due = new Date(t.dueDate);
    return due >= todayStart && !isToday(due);
  }).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  // Pie Chart Data
  const statusCounts = myTasks.reduce((acc, t) => {
    const status = t.status || 'todo';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});

  const pieData = Object.keys(statusCounts).map(key => ({
    name: key.replace('-', ' ').toUpperCase(),
    value: statusCounts[key],
    color: statusColors[key] || statusColors['todo']
  })).filter(d => d.value > 0);

  // Time Logs Data (Line Graph)
  const dailyTimeData = useMemo(() => {
    if (!timeLogs?.daily) return [];
    // The backend returns { name: 'YYYY-MM-DD', hours: X }
    // Sort chronologically and take last 7 to 10 entries for a clean chart
    const sorted = [...timeLogs.daily].sort((a, b) => new Date(a.name) - new Date(b.name));
    return sorted.slice(-10).map(d => ({
      name: format(new Date(d.name), 'MMM d'),
      hours: d.hours
    }));
  }, [timeLogs]);

  const stats = [
    { label: 'Assigned Tasks', value: totalTasks, icon: CheckSquare, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Pending Tasks', value: pendingTasks, icon: Activity, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { label: 'Overdue Tasks', value: overdueTasks.length, icon: AlertCircle, color: 'text-rose-500', bg: 'bg-rose-500/10' },
    { label: 'Completed Tasks', value: completedTasks, icon: FolderKanban, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  ];

  const renderTaskTable = (title, taskList, emptyMessage) => (
    <div className="p-6 rounded-md border shadow-xl flex flex-col h-full" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
      <h3 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>{title}</h3>
      <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-3">
        {taskList.length === 0 ? (
          <div className="text-center py-8 italic text-sm" style={{ color: 'var(--text-secondary)' }}>{emptyMessage}</div>
        ) : (
          taskList.map(task => (
            <Link 
              key={task._id} 
              to={task.project ? `/projects/${task.project?._id || task.project}?tab=tasks&taskId=${task._id}` : `/tasks?taskId=${task._id}`}
              className="flex items-center justify-between p-3 rounded-md transition-all border border-transparent hover:border-primary/20 group"
              style={{ backgroundColor: 'var(--subtle-bg)' }}
            >
              <div className="flex-1 min-w-0 pr-4">
                <p className="text-sm font-bold truncate group-hover:text-primary transition-colors" style={{ color: 'var(--text-primary)' }}>{task.title}</p>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{task.ticketId}</span>
                  <span className="text-slate-600">·</span>
                  <span className={cn("text-[10px] font-bold uppercase tracking-widest", (isPast(new Date(task.dueDate)) && !isToday(new Date(task.dueDate))) ? "text-rose-500" : "text-amber-500")}>
                    {format(new Date(task.dueDate), 'MMM d, yyyy')}
                  </span>
                </div>
              </div>
              <div className={cn("flex items-center space-x-1.5 px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-widest border shrink-0", priorityConfig[task.priority]?.pill || priorityConfig.medium.pill)}>
                <div className={cn("w-1.5 h-1.5 rounded-full", priorityConfig[task.priority]?.dot || 'bg-blue-400')} />
                <span>{priorityConfig[task.priority]?.label || 'Medium'}</span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );

  if (tasksLoading || reportsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans pb-10">
      {/* Header & Tabs */}
      <div className="flex flex-col space-y-4">
        <div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)' }} className="mt-1">Here is your developer workspace overview.</p>
        </div>
        
        <div className="flex items-center space-x-2 border-b overflow-x-auto scrollbar-hide" style={{ borderColor: 'var(--border-color)' }}>
          {[
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'schedule', label: 'Schedule', icon: CalendarDays },
            { id: 'time', label: 'Time Tracking', icon: Clock }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center space-x-2 px-4 py-3 text-sm font-bold transition-all border-b-2",
                activeTab === tab.id ? "border-primary text-primary" : "border-transparent text-slate-500 hover:text-slate-300"
              )}
            >
              <tab.icon size={16} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="mt-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {stats.map((stat, i) => (
                <div 
                  key={i} 
                  className="p-6 rounded-md border shadow-xl transition-all group hover:-translate-y-1"
                  style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`${stat.bg} p-3 rounded-md transition-transform group-hover:scale-110`}>
                      <stat.icon className={`${stat.color} w-6 h-6`} />
                    </div>
                  </div>
                  <p style={{ color: 'var(--text-secondary)' }} className="text-xs font-black uppercase tracking-widest">{stat.label}</p>
                  <h3 className="text-4xl font-black mt-2 tracking-tighter" style={{ color: 'var(--text-primary)' }}>{stat.value}</h3>
                </div>
              ))}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-6 rounded-md border shadow-xl" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                <h3 className="text-lg font-bold mb-6" style={{ color: 'var(--text-primary)' }}>Task Status Distribution</h3>
                <div className="h-[250px] w-full flex items-center justify-center">
                  {pieData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke="rgba(0,0,0,0.1)" />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ backgroundColor: 'var(--card-bg)', border: `1px solid var(--border-color)`, borderRadius: '12px', color: 'var(--text-primary)' }}
                          itemStyle={{ fontWeight: 'bold' }}
                        />
                        <Legend verticalAlign="bottom" height={36} iconType="circle" />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-slate-500 italic text-sm">No tasks assigned to you yet.</p>
                  )}
                </div>
              </div>

              {/* Quick glance Due today */}
              {renderTaskTable('Due Today', dueTodayTasks, 'You have no tasks due today! 🎉')}
            </div>
          </div>
        )}

        {/* SCHEDULE TAB */}
        {activeTab === 'schedule' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {renderTaskTable('Action Required (Overdue & Due Today)', [...overdueTasks, ...dueTodayTasks], 'No pending deadlines right now.')}
            {renderTaskTable('Upcoming Deadlines', upcomingTasks, 'No upcoming deadlines scheduled.')}
          </div>
        )}

        {/* TIME TRACKING TAB */}
        {activeTab === 'time' && (
          <div className="p-8 rounded-md border shadow-xl" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
            <h3 className="text-lg font-bold mb-6" style={{ color: 'var(--text-primary)' }}>Hours Logged Per Day</h3>
            <div className="h-[350px] w-full">
              {dailyTimeData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyTimeData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} dy={10} />
                    <YAxis stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'var(--card-bg)', border: `1px solid var(--border-color)`, borderRadius: '12px', color: 'var(--text-primary)' }}
                      itemStyle={{ color: 'var(--primary-color)', fontWeight: 'bold' }}
                    />
                    <Line type="monotone" dataKey="hours" stroke="var(--primary-color)" strokeWidth={4} activeDot={{ r: 8 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-500">
                  <Clock size={48} className="mb-4 opacity-20" />
                  <p className="italic text-sm">No time logs recorded yet.</p>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default DeveloperDashboard;
