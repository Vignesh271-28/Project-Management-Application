import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend, AreaChart, Area
} from 'recharts';
import { 
  FolderKanban, CheckSquare, Clock, AlertCircle, TrendingUp, Users, Plus, 
  Loader2, LayoutDashboard, Briefcase, Activity, FileText, UserPlus, Target, Archive
} from 'lucide-react';
import { format, isPast, isToday } from 'date-fns';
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

const ManagerDashboard = ({ managerData, isLoading, user }) => {
  const [activeTab, setActiveTab] = useState('overview');

  if (isLoading || !managerData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  const { overview, charts, tables } = managerData;

  const stats = [
    { label: 'Total Projects', value: overview.totalProjects, icon: FolderKanban, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Active Projects', value: overview.activeProjects || 0, icon: Activity, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
    { label: 'Inactive Projects', value: overview.inactiveProjects || 0, icon: Archive, color: 'text-slate-500', bg: 'bg-slate-500/10' },
    { label: 'Team Members', value: overview.teamMembers, icon: Users, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { label: 'Active Tasks', value: overview.activeTasks, icon: Activity, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
    { label: 'Completed Tasks', value: overview.completedTasks, icon: CheckSquare, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { label: 'Pending Tasks', value: overview.pendingTasks, icon: Clock, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { label: 'Overdue Tasks', value: overview.overdueTasks, icon: AlertCircle, color: 'text-rose-500', bg: 'bg-rose-500/10' },
    { label: 'Team Productivity', value: charts.dailyWorkLogs.reduce((acc, curr) => acc + curr.hours, 0) + ' hrs', icon: TrendingUp, color: 'text-cyan-500', bg: 'bg-cyan-500/10' },
  ];

  const pieData = charts.taskStatusPie.map(d => ({
    ...d, 
    name: d.name.toUpperCase(), 
    color: statusColors[d.name] || statusColors['todo']
  })).filter(d => d.value > 0);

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
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{task.project?.title || 'No Project'}</span>
                  <span className="text-slate-600">·</span>
                  <span className={cn("text-[10px] font-bold uppercase tracking-widest", (task.dueDate && isPast(new Date(task.dueDate)) && !isToday(new Date(task.dueDate))) ? "text-rose-500" : "text-amber-500")}>
                    {task.dueDate ? format(new Date(task.dueDate), 'MMM d, yyyy') : 'No Date'}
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

  return (
    <div className="space-y-6 font-sans pb-10">
      {/* Header & Tabs */}
      <div className="flex flex-col space-y-4">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>Manager Dashboard</h1>
            <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-sm">Oversee your team's projects, tasks, and performance.</p>
          </div>
          <div className="flex space-x-3">
            <Link to="/tasks" className="bg-primary text-white px-4 py-2 rounded-md font-bold flex items-center shadow-lg shadow-primary/20 hover:scale-105 transition-all text-sm whitespace-nowrap">
              <CheckSquare size={16} className="mr-2" /> Assign Task
            </Link>
            <Link to="/reports" className="bg-slate-800 border border-slate-700 text-white px-4 py-2 rounded-md font-bold flex items-center hover:bg-slate-700 transition-all text-sm whitespace-nowrap">
              <FileText size={16} className="mr-2" /> View Reports
            </Link>
          </div>
        </div>
        
        <div className="flex items-center gap-2 border-b overflow-x-auto scrollbar-hide" style={{ borderColor: 'var(--border-color)' }}>
          {[
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'tasks', label: 'Team Tasks', icon: Target },
            { id: 'projects', label: 'Projects', icon: FolderKanban },
            { id: 'analytics', label: 'Analytics', icon: TrendingUp },
            { id: 'reports', label: 'Reports', icon: FileText }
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

      <div className="mt-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {stats.map((stat, i) => (
                <div key={i} className="p-6 rounded-md border shadow-xl transition-all group hover:-translate-y-1" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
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

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Task Status Pie Chart */}
              <div className="p-6 rounded-md border shadow-xl lg:col-span-1" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                <h3 className="text-lg font-bold mb-6" style={{ color: 'var(--text-primary)' }}>Team Task Statuses</h3>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={5} dataKey="value">
                        {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} stroke="rgba(0,0,0,0.1)" />)}
                      </Pie>
                      <RechartsTooltip contentStyle={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', borderRadius: '12px' }} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* User-wise Upcoming Deadlines */}
              <div className="p-6 rounded-md border shadow-xl lg:col-span-2 overflow-x-auto" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                <h3 className="text-lg font-bold mb-6" style={{ color: 'var(--text-primary)' }}>User-wise Upcoming Deadlines</h3>
                {tables.upcomingDeadlines.length === 0 ? (
                  <div className="text-center py-8 italic text-sm" style={{ color: 'var(--text-secondary)' }}>No upcoming deadlines for your team.</div>
                ) : (
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="text-[10px] uppercase tracking-widest text-slate-500 border-b" style={{ borderColor: 'var(--border-color)' }}>
                      <tr>
                        <th className="pb-3 px-4">Developer</th>
                        <th className="pb-3 px-4">Task Name</th>
                        <th className="pb-3 px-4">Priority</th>
                        <th className="pb-3 px-4">Due Date</th>
                        <th className="pb-3 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                      {tables.upcomingDeadlines.map(task => (
                        <tr key={task._id} className="hover:bg-primary/5 transition-colors cursor-pointer" onClick={() => {
                          const url = task.project ? `/projects/${task.project?._id || task.project}?tab=tasks&taskId=${task._id}` : `/tasks?taskId=${task._id}`;
                          window.location.href = url;
                        }}>
                          <td className="py-3 px-4 font-bold text-slate-300">
                            {task.assignees && task.assignees.length > 0 ? (
                              <div className="flex items-center gap-2">
                                {task.assignees[0].avatar ? (
                                  <img src={task.assignees[0].avatar} className="w-6 h-6 rounded-full object-cover" />
                                ) : (
                                  <div className="w-6 h-6 rounded-full bg-slate-700 flex items-center justify-center text-[10px] font-bold">{task.assignees[0].name[0]}</div>
                                )}
                                <span>{task.assignees[0].name}</span>
                              </div>
                            ) : <span className="text-slate-500 italic">Unassigned</span>}
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-300 max-w-[200px] truncate">{task.title}</td>
                          <td className="py-3 px-4">
                            <span className={cn("px-2 py-0.5 rounded-md text-[10px] font-bold uppercase", priorityConfig[task.priority]?.pill || priorityConfig.medium.pill)}>
                              {task.priority}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-400 font-bold">{format(new Date(task.dueDate), 'MMM d')}</td>
                          <td className="py-3 px-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">{task.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TEAM TASKS TAB */}
        {activeTab === 'tasks' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {renderTaskTable('Delayed / Overdue Tasks', tables.delayedTasks, 'No delayed tasks in your projects.')}
            
            <div className="p-6 rounded-md border shadow-xl flex flex-col h-full" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
              <h3 className="text-lg font-bold mb-6" style={{ color: 'var(--text-primary)' }}>Team Workload Distribution</h3>
              <div className="flex-1 min-h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.workloadDistribution} margin={{ top: 20, right: 30, left: 0, bottom: 5 }} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
                    <XAxis type="number" stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} width={100} />
                    <RechartsTooltip contentStyle={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', borderRadius: '12px' }} cursor={{fill: 'var(--hover-bg)'}} />
                    <Bar dataKey="pending" fill="var(--primary-color)" radius={[0, 4, 4, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-2">
              {renderTaskTable('Recently Assigned Tasks', tables.recentlyAssignedTasks, 'No tasks created recently.')}
            </div>
          </div>
        )}

        {/* PROJECTS TAB */}
        {activeTab === 'projects' && (
          <div className="space-y-6">
            <div className="p-6 rounded-md border shadow-xl" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Your Managed Projects</h3>
                <Link to="/projects" className="text-xs font-bold text-primary hover:underline">View All Projects</Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-[10px] uppercase tracking-widest text-slate-500 border-b" style={{ borderColor: 'var(--border-color)' }}>
                    <tr>
                      <th className="pb-3 px-4">Project Name</th>
                      <th className="pb-3 px-4">Status</th>
                      <th className="pb-3 px-4">Priority</th>
                      <th className="pb-3 px-4 w-1/3">Progress</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                    {tables.recentProjects.map(proj => (
                      <tr key={proj._id} className="hover:bg-primary/5 transition-colors group cursor-pointer" onClick={() => window.location.href=`/projects/${proj._id}`}>
                        <td className="py-4 px-4 font-bold text-slate-300 group-hover:text-primary transition-colors">{proj.title}</td>
                        <td className="py-4 px-4">
                          <span className={cn("px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest", proj.status === 'active' ? "bg-indigo-500/10 text-indigo-400" : "bg-slate-500/10 text-slate-400")}>
                            {proj.status}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span className={cn("px-2 py-0.5 rounded-md text-[10px] font-bold uppercase", priorityConfig[proj.priority]?.pill || priorityConfig.medium.pill)}>
                            {proj.priority}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center space-x-3">
                            <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${proj.progress || 0}%` }}></div>
                            </div>
                            <span className="text-[10px] font-bold text-slate-400 w-8">{proj.progress || 0}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ANALYTICS TAB */}
        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-md border shadow-xl lg:col-span-2" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
              <h3 className="text-lg font-bold mb-6" style={{ color: 'var(--text-primary)' }}>Team Productivity (Logged Hours)</h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.dailyWorkLogs} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--primary-color)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="var(--primary-color)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} dy={10} tickFormatter={(val) => format(new Date(val), 'MMM d')} />
                    <YAxis stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} />
                    <RechartsTooltip contentStyle={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', borderRadius: '12px' }} />
                    <Area type="monotone" dataKey="hours" stroke="var(--primary-color)" strokeWidth={3} fillOpacity={1} fill="url(#colorHours)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-6 rounded-md border shadow-xl" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
              <h3 className="text-lg font-bold mb-6" style={{ color: 'var(--text-primary)' }}>Top Performing Developers</h3>
              <div className="space-y-4">
                {tables.topDevelopers.length > 0 ? tables.topDevelopers.map((dev, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-md border bg-slate-900/40" style={{ borderColor: 'var(--border-color)' }}>
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center font-bold text-lg overflow-hidden border border-slate-700">
                        {dev.avatar ? <img src={dev.avatar} className="w-full h-full object-cover" /> : dev.name[0]}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-200">{dev.name}</p>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Developer</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-black text-emerald-400">{dev.completed}</p>
                      <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">Tasks Done</p>
                    </div>
                  </div>
                )) : <div className="text-slate-500 italic text-sm text-center py-10">No completed tasks recorded yet.</div>}
              </div>
            </div>
          </div>
        )}

        {/* REPORTS TAB */}
        {activeTab === 'reports' && (
          <div className="p-10 rounded-md border shadow-xl text-center flex flex-col items-center justify-center min-h-[400px]" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
            <FileText size={48} className="text-primary mb-4 opacity-50" />
            <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Manager Reports Dashboard</h3>
            <p className="text-slate-500 max-w-md mb-6">Access full-scale reports on team performance, project timelines, and historical time logs.</p>
            <Link to="/reports" className="bg-primary text-white px-6 py-2.5 rounded-md font-bold hover:bg-blue-600 transition-all shadow-lg shadow-primary/20">
              Open Full Reports
            </Link>
          </div>
        )}

      </div>
    </div>
  );
};

export default ManagerDashboard;
