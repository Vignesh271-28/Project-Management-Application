import React from 'react';
import { 
  Users, 
  Calendar, 
  Clock, 
  Target, 
  TrendingUp, 
  Activity,
  UserPlus,
  Shield, 
  User as UserIcon, 
  Loader2,
  PieChart as ChartIcon,
  AlertTriangle
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { format, differenceInDays } from 'date-fns';
import { cn } from '../../utils/cn';
import { useAuth } from '../../hooks/useAuth';
import { useTeam } from '../../hooks/useTeam';

const COLORS = {
  'todo': '#94a3b8',
  'in-progress': '#3b82f6',
  'review': '#fbbf24',
  'done': '#10b981',
  'closed': '#f43f5e'
};

const ProjectOverview = ({ project, tasks = [], onUpdate }) => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { data: users, isLoading: usersLoading } = useTeam();
  const [isEditingManager, setIsEditingManager] = React.useState(false);
  const [isUpdating, setIsUpdating] = React.useState(false);

  const isAdmin = currentUser?.role === 'admin';
  const managers = users?.filter(u => u.role === 'manager' || u.role === 'admin') || [];

  if (!project) return null;

  const handleManagerChange = async (newManagerId) => {
    if (!onUpdate) return;
    setIsUpdating(true);
    try {
      await onUpdate({ owner: newManagerId });
      setIsEditingManager(false);
    } catch (err) {
      console.error('Failed to update project manager:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'done').length;
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Calculate status distribution for the chart
  const statusStats = tasks.reduce((acc, task) => {
    const status = task.status || 'todo';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});

  const pieData = Object.entries(statusStats).map(([name, value]) => ({
    name: name.replace('-', ' ').toUpperCase(),
    value,
    color: COLORS[name] || COLORS['todo']
  })).filter(d => d.value > 0);

  // Calculate real days left
  const calculateDaysLeft = () => {
    if (!project.dueDate) return '—';
    const days = differenceInDays(new Date(project.dueDate), new Date());
    return days > 0 ? days : 0;
  };

  const stats = [
    { label: 'Total Tasks', value: totalTasks, icon: Target, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Completed', value: completedTasks, icon: TrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { label: 'Team Members', value: project.members?.length || 0, icon: Users, color: 'text-purple-500', bg: 'bg-purple-500/10' },
    { label: 'Days Left', value: calculateDaysLeft(), icon: Clock, color: 'text-rose-500', bg: 'bg-rose-500/10' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 font-sans">
      {/* Overdue Alert Banner */}
      {project.dueDate && new Date(project.dueDate) < new Date() && project.status === 'active' && (
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between p-4 rounded-md border border-rose-200 bg-rose-50/50">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-600 shadow-sm">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-rose-900">Project Deadline Reached</h4>
                <p className="text-xs text-rose-700">The scheduled completion date for this project was {format(new Date(project.dueDate), 'MMMM d, yyyy')}.</p>
              </div>
            </div>
            {(isAdmin || currentUser?._id === project.owner?._id) && (
              <button 
                onClick={() => navigate(`/projects/${project._id}?tab=settings`)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-md transition-all shadow-md shadow-rose-600/20"
              >
                Manage Schedule
              </button>
            )}
          </div>
        </div>
      )}

      {/* Left Column: Details & Progress */}
      <div className="lg:col-span-2 space-y-8">
        
        {/* Analytics Card */}
        <div className="p-8 rounded-md border shadow-xl flex flex-col md:flex-row gap-8" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
          <div className="flex-1 space-y-6">
            {/* <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Project Progress</h3>
              <span className="text-primary font-black text-3xl">{progress}%</span>
            </div>
            
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-4 overflow-hidden border" style={{ borderColor: 'var(--border-color)' }}>
              <div 
                className="bg-primary h-full rounded-full transition-all duration-1000 shadow-[0_0_12px_rgba(59,130,246,0.3)]" 
                style={{ width: `${progress}%` }} 
              />
            </div> */}

            <div className="grid grid-cols-2 gap-4">
              {stats.map((stat, i) => (
                <div key={i} className="p-4 rounded-md border transition-all hover:scale-[1.02] cursor-default group" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                  <div className={cn("w-10 h-10 rounded-md flex items-center justify-center mb-3 group-hover:scale-110 transition-transform shadow-sm", stat.bg)}>
                    <stat.icon size={18} className={stat.color} />
                  </div>
                  <div className="text-2xl font-black mb-1" style={{ color: 'var(--text-primary)' }}>{stat.value}</div>
                  <div className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="w-full md:w-64 h-64 flex flex-col items-center justify-center border-l pl-8" style={{ borderColor: 'var(--border-color)' }}>
             <h4 className="text-[10px] font-black uppercase tracking-widest text-center mb-4" style={{ color: 'var(--text-secondary)' }}>Status Distribution</h4>
             {pieData.length > 0 ? (
               <div className="w-full h-full">
                 <ResponsiveContainer width="100%" height="100%">
                   <PieChart>
                     <Pie
                       data={pieData}
                       innerRadius={60}
                       outerRadius={80}
                       paddingAngle={5}
                       dataKey="value"
                       stroke="none"
                     >
                       {pieData.map((entry, index) => (
                         <Cell key={`cell-${index}`} fill={entry.color} />
                       ))}
                     </Pie>
                     <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'var(--card-bg)', 
                          borderColor: 'var(--border-color)',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: 'bold'
                        }}
                     />
                   </PieChart>
                 </ResponsiveContainer>
               </div>
             ) : (
               <div className="flex-1 flex flex-col items-center justify-center text-slate-500 italic text-[11px] text-center">
                 <ChartIcon size={32} className="mb-2 opacity-20" />
                 No task data available
               </div>
             )}
          </div>
        </div>

        {/* Description Section */}
        <div className="p-8 rounded-md border shadow-xl" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>About the Project</h3>
          </div>

          {isEditingManager ? (
            <div className="mb-6 p-4 rounded-md border space-y-4" style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--primary)' }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>Select New Project Manager</span>
                <button 
                  onClick={() => setIsEditingManager(false)}
                  className="text-xs hover:text-primary transition-colors"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Cancel
                </button>
              </div>
              <div className="flex gap-2">
                <select 
                  defaultValue={project.owner?._id}
                  onChange={(e) => handleManagerChange(e.target.value)}
                  disabled={isUpdating}
                  className="flex-1 border px-4 py-2 rounded-md text-sm focus:ring-1 focus:ring-primary outline-none"
                  style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                >
                  {managers.map(m => (
                    <option key={m._id} value={m._id}>{m.name} ({m.role})</option>
                  ))}
                </select>
                {isUpdating && <Loader2 className="animate-spin text-primary self-center" size={20} />}
              </div>
            </div>
          ) : null}

          <p className="leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>
            {project.description || 'No description provided for this project.'}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 pt-8 border-t" style={{ borderColor: 'var(--border-color)' }}>
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-md flex items-center justify-center shadow-sm" style={{ backgroundColor: 'var(--subtle-bg)', color: 'var(--text-secondary)' }}>
                <Calendar size={20} />
              </div>
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Start Date</div>
                <div className="text-sm font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>{project.startDate ? format(new Date(project.startDate), 'MMMM d, yyyy') : 'Not set'}</div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-md flex items-center justify-center shadow-sm" style={{ backgroundColor: 'var(--subtle-bg)', color: 'var(--text-secondary)' }}>
                <Clock size={20} className="text-rose-500" />
              </div>
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Due Date</div>
                <div className="text-sm font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>{project.dueDate ? format(new Date(project.dueDate), 'MMMM d, yyyy') : 'Not set'}</div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-md flex items-center justify-center shadow-sm" style={{ backgroundColor: 'var(--subtle-bg)', color: 'var(--text-secondary)' }}>
                <UserIcon size={20} className="text-primary" />
              </div>
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Project Manager</div>
                <div className="text-sm font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>{project.owner?.name || 'Not assigned'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Team & Activity */}
      <div className="space-y-8">
        {/* Team Members */}
        <div className="p-8 rounded-md border shadow-xl" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Project Team</h3>
            <div className="p-2 rounded-md bg-primary/10 text-primary">
              <Users size={18} />
            </div>
          </div>
          
          <div className="space-y-3">
            {/* Show Project Manager First */}
            {project.owner && (
              <div className="flex items-center space-x-3 p-3 rounded-md border transition-all hover:border-primary/30 group" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                <div className="w-10 h-10 rounded-md flex items-center justify-center text-xs font-black uppercase overflow-hidden shadow-inner" style={{ backgroundColor: 'var(--card-bg)', color: 'var(--primary)' }}>
                  {project.owner.avatar ? <img src={project.owner.avatar} alt={project.owner.name} className="w-full h-full object-cover" /> : project.owner.name?.charAt(0)}
                </div>
                <div>
                  <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{project.owner.name}</div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-primary">
                    {project.owner.role || 'Project Manager'}
                  </div>
                </div>
              </div>
            )}

            {/* Show Other Members */}
            {project.members?.filter(m => m.user?._id !== project.owner?._id && m.user !== project.owner?._id).length > 0 ? (
              project.members
                .filter(m => m.user?._id !== project.owner?._id && m.user !== project.owner?._id)
                .map((member, i) => (
                <div key={i} className="flex items-center space-x-3 p-3 rounded-md border transition-all hover:border-primary/30 group" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                  <div className="w-10 h-10 rounded-md flex items-center justify-center text-xs font-black uppercase overflow-hidden shadow-inner" style={{ backgroundColor: 'var(--card-bg)', color: 'var(--primary)' }}>
                    {(member.user?.avatar || member.avatar) ? <img src={member.user?.avatar || member.avatar} alt={member.user?.name || member.name} className="w-full h-full object-cover" /> : (member.user?.name || member.name)?.charAt(0)}
                  </div>
                  <div>
                    <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{member.user?.name || member.name}</div>
                    <div className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
                      {member.user?.role || member.role || 'Member'}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-slate-500 italic text-sm border-2 border-dashed rounded-md" style={{ borderColor: 'var(--border-color)' }}>
                 No other members assigned yet.
              </div>
            )}
          </div>
        </div>

        {/* Timeline Log */}
        <div className="p-8 rounded-md border shadow-xl" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
          <div className="flex items-center space-x-3 mb-6">
            <Activity className="text-primary" size={20} />
            <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Project History</h3>
          </div>
          
          <div className="space-y-6 relative before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px]" style={{ before: { backgroundColor: 'var(--border-color)' } }}>
            {project.createdAt && (
              <div className="relative pl-8">
                <div className="absolute left-0 top-1.5 w-4 h-4 rounded-full border-2 border-emerald-500" style={{ backgroundColor: 'var(--card-bg)' }} />
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Project Created</span>
                </div>
                <div className="text-[10px] font-black mt-1 uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
                  {format(new Date(project.createdAt), 'MMM d, yyyy')}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectOverview;
