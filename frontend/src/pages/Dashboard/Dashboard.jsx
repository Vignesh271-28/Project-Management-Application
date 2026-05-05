import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import MainLayout from '../../components/layout/MainLayout';
import ProjectModal from '../../components/projects/ProjectModal';
import DeveloperDashboard from './DeveloperDashboard';
import AdminDashboard from './AdminDashboard';
import ManagerDashboard from './ManagerDashboard';
import { useProjects } from '../../hooks/useProjects';
import { useMyTasks } from '../../hooks/useMyTasks';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { 
  FolderKanban, 
  CheckSquare, 
  Clock, 
  AlertCircle,
  TrendingUp,
  Users,
  Plus,
  ChevronDown,
  Loader2
} from 'lucide-react';

import { useReports } from '../../hooks/useReports';
import { useNotifications } from '../../hooks/useNotifications';
import { useTheme } from '../../context/ThemeContext';

const Dashboard = () => {
  const { theme } = useTheme();
  const { user } = useSelector((state) => state.auth);
  const { projects, isLoading: projectsLoading, createProject } = useProjects();
  const { data: tasks, isLoading: tasksLoading } = useMyTasks();
  const { summary, velocity, timeLogs, adminData, managerData, isLoading: reportsLoading, isAdminLoading, isManagerLoading } = useReports();
  const { notifications } = useNotifications();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleCreateProject = async (projectData) => {
    try {
      await createProject(projectData);
      setIsModalOpen(false);
    } catch (err) {
      console.error('Failed to create project:', err);
    }
  };

  const velocityData = velocity || [];

  const stats = [
    { label: 'Total Projects', value: summary?.projectCount || 0, icon: FolderKanban, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Active Tasks', value: summary?.taskCount || 0, icon: CheckSquare, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { label: 'Upcoming Deadlines', value: summary?.deadlineCount || 0, icon: Clock, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { label: 'Unread Alerts', value: notifications?.filter(n => !n.isRead).length || 0, icon: AlertCircle, color: 'text-rose-500', bg: 'bg-rose-500/10' },
  ];

  return (
    <MainLayout>
      {user?.role === 'admin' ? (
        <AdminDashboard 
          adminData={adminData} 
          isLoading={isAdminLoading} 
          user={user} 
        />
      ) : user?.role === 'manager' ? (
        <ManagerDashboard 
          managerData={managerData} 
          isLoading={isManagerLoading} 
          user={user} 
        />
      ) : user?.role === 'developer' ? (
        <DeveloperDashboard 
          tasks={tasks} 
          tasksLoading={tasksLoading} 
          timeLogs={timeLogs} 
          reportsLoading={reportsLoading}
          user={user}
        />
      ) : (
      <div className="space-y-8 font-sans">
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>Welcome back, {user?.name || 'User'}!</h1>
            <p style={{ color: 'var(--text-secondary)' }} className="mt-2">Here's what's happening with your projects today.</p>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-primary hover:bg-blue-600 text-white px-6 py-2.5 rounded-md font-bold transition-all shadow-lg shadow-primary/20 flex items-center"
          >
            <Plus size={20} className="mr-2" />
            New Project
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <div 
              key={i} 
              className="p-6 rounded-md border shadow-xl transition-all group"
              style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${stat.bg} p-3 rounded-md transition-transform group-hover:scale-110`}>
                  <stat.icon className={`${stat.color} w-6 h-6`} />
                </div>
                <div className="flex items-center text-emerald-400 text-xs font-bold bg-emerald-400/10 px-2 py-1 rounded-full uppercase tracking-wider">
                  <TrendingUp size={12} className="mr-1" />
                </div>
              </div>
              <p style={{ color: 'var(--text-secondary)' }} className="text-sm font-medium">{stat.label}</p>
              <h3 className="text-3xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{stat.value}</h3>
            </div>
          ))}
        </div>

        {/* Progress Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 p-8 rounded-md border shadow-xl" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Project Velocity</h3>
                <div 
                  className="flex items-center text-xs px-3 py-1.5 rounded-md border"
                  style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                >
                <span>Last 7 Days</span>
                <ChevronDown size={14} className="ml-2" />
              </div>
            </div>
            
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={velocityData}>
                  <defs>
                    <linearGradient id="colorTasksDash" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={theme.primaryColor} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={theme.primaryColor} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} dy={10} />
                    <YAxis stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'var(--card-bg)', border: `1px solid var(--border-color)`, borderRadius: '12px', color: 'var(--text-primary)' }}
                      itemStyle={{ color: 'var(--primary-color)', fontWeight: 'bold' }}
                    />
                    <Area type="monotone" dataKey="tasks" stroke="var(--primary-color)" strokeWidth={3} fillOpacity={1} fill="url(#colorTasksDash)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-8 rounded-md border shadow-xl" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
            <h2 className="text-xl font-bold mb-6" style={{ color: 'var(--text-primary)' }}>Recent Projects</h2>
            <div className="space-y-4 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
              {projectsLoading ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="animate-spin text-primary" size={24} />
                </div>
              ) : projects?.length === 0 ? (
                <div className="text-center py-10 italic text-sm" style={{ color: 'var(--text-secondary)' }}>No projects created yet.</div>
              ) : (
                projects?.slice(0, 5).map((proj) => (
                  <Link 
                    key={proj._id} 
                    to={`/projects/${proj._id}`}
                    className="flex items-center space-x-3 p-3 rounded-md transition-all border border-transparent hover:border-primary/20 group"
                    style={{ backgroundColor: 'var(--subtle-bg)' }}
                  >
                    <div className="w-10 h-10 rounded-md bg-primary/20 flex items-center justify-center text-primary group-hover:scale-110 transition-transform font-bold">
                      {proj.title?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate group-hover:text-primary transition-colors" style={{ color: 'var(--text-primary)' }}>{proj.title}</p>
                      <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>{proj.status}</p>
                    </div>
                  </Link>
                ))
              )}
            </div>
            <Link 
              to="/projects"
              className="w-full mt-6 py-2.5 rounded-md border text-[10px] font-bold transition-all uppercase tracking-widest block text-center"
              style={{ color: 'var(--text-secondary)', borderColor: 'var(--border-color)' }}
            >
              View All Projects
            </Link>
          </div>
        </div>

        <ProjectModal 
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onCreate={handleCreateProject}
        />
      </div>
      )}
    </MainLayout>
  );
};

export default Dashboard;
