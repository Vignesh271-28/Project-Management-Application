import React, { useState } from 'react';
import { 
  Plus, 
  Calendar, 
  Play, 
  CheckCircle2, 
  ChevronRight,
  Target,
  Clock,
  MoreVertical,
  Trash2,
  Edit2
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { format } from 'date-fns';

const SprintManager = ({ 
  projectId, 
  sprints = [], 
  tasks = [], 
  onCreateSprint, 
  onUpdateSprint,
  onDeleteSprint,
  onStartSprint, 
  onCompleteSprint,
  onTaskClick,
  onSprintClick
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSprint, setEditingSprint] = useState(null);
  const [formData, setFormData] = useState({
    title: '', goal: '', startDate: '', endDate: ''
  });

  const activeSprint = sprints.find(s => s.status === 'active');
  const plannedSprints = sprints.filter(s => s.status === 'planning');
  const completedSprints = sprints.filter(s => s.status === 'completed');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingSprint) {
      onUpdateSprint(editingSprint._id, formData);
    } else {
      onCreateSprint(formData);
    }
    closeModal();
  };

  const openCreateModal = () => {
    setEditingSprint(null);
    setFormData({ title: '', goal: '', startDate: '', endDate: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (sprint) => {
    setEditingSprint(sprint);
    setFormData({
      title: sprint.title,
      goal: sprint.goal || '',
      startDate: format(new Date(sprint.startDate), 'yyyy-MM-dd'),
      endDate: format(new Date(sprint.endDate), 'yyyy-MM-dd')
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingSprint(null);
    setFormData({ title: '', goal: '', startDate: '', endDate: '' });
  };

  const SprintCard = ({ sprint, isActive = false }) => {
    const sprintTasks = tasks.filter(t => t.sprint === sprint._id || t.sprint?._id === sprint._id);
    const completedTasks = sprintTasks.filter(t => t.status === 'done').length;
    const progress = sprintTasks.length > 0 ? Math.round((completedTasks / sprintTasks.length) * 100) : 0;

    const isOverdue = sprint.status === 'active' && new Date(sprint.endDate) < new Date();
    const isPastStart = sprint.status === 'planning' && new Date(sprint.startDate) < new Date();

    return (
      <div 
        onClick={() => onSprintClick(sprint)}
        className={cn(
          "border rounded-md p-6 transition-all hover:opacity-90 cursor-pointer group/card relative overflow-hidden",
          isActive && "ring-2 ring-primary/40 border-primary/30 shadow-2xl shadow-primary/10",
          isOverdue && "border-rose-500/30 ring-1 ring-rose-500/20"
        )}
        style={{ backgroundColor: 'var(--subtle-bg)', borderColor: isOverdue ? undefined : 'var(--border-color)' }}
      >
        {isOverdue && (
          <div className="absolute top-0 right-0 px-3 py-1 bg-rose-500 text-[8px] font-black uppercase tracking-widest text-white rounded-bl-xl shadow-lg">
            Overdue
          </div>
        )}
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-3 mb-1">
              <h3 className="text-lg font-black truncate" style={{ color: 'var(--text-primary)' }}>{sprint.title}</h3>
              <span className={cn(
                "px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest border shrink-0",
                sprint.status === 'active' ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : 
                isPastStart ? "bg-amber-500/10 text-amber-500 border-amber-500/20" :
                "px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest border shrink-0"
              )}
              style={{ 
                backgroundColor: (sprint.status === 'active' || isPastStart) ? undefined : 'var(--subtle-bg)', 
                color: (sprint.status === 'active' || isPastStart) ? undefined : 'var(--text-secondary)',
                borderColor: (sprint.status === 'active' || isPastStart) ? undefined : 'var(--border-color)'
              }}
              >
                {isOverdue ? 'Delayed' : isPastStart ? 'Ready to Start' : sprint.status}
              </span>
            </div>
            <p className="text-xs line-clamp-1" style={{ color: 'var(--text-secondary)' }}>{sprint.goal || 'No goal set for this sprint'}</p>
          </div>
          <div className="flex items-center space-x-1 ml-4">
            {sprint.status === 'planning' && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onStartSprint(sprint._id);
                }}
                className={cn(
                  "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all",
                  isPastStart ? "bg-amber-500 text-white shadow-lg shadow-amber-500/20" : "bg-primary/10 text-primary hover:bg-primary hover:text-white"
                )}
              >
                <Play size={10} />
                <span>Start</span>
              </button>
            )}
            {sprint.status === 'active' && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onCompleteSprint(sprint._id);
                }}
                className={cn(
                  "flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all",
                  isOverdue ? "bg-rose-500 text-white shadow-lg shadow-rose-500/20" : "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white"
                )}
              >
                <CheckCircle2 size={10} />
                <span>Complete</span>
              </button>
            )}
            
            <div className="flex items-center rounded-md border p-0.5 opacity-0 group-hover/card:opacity-100 transition-all shadow-sm" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  openEditModal(sprint);
                }}
                className="p-1.5 transition-all rounded-md hover:bg-primary/10"
                style={{ color: 'var(--text-secondary)' }}
                title="Edit Sprint"
              >
                <Edit2 size={12} />
              </button>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  if(window.confirm('Delete this sprint?')) onDeleteSprint(sprint._id);
                }}
                className="p-1.5 transition-all rounded-md hover:bg-rose-500/10"
                style={{ color: 'var(--text-secondary)' }}
                title="Delete Sprint"
              >
                <Trash2 size={12} />
              </button>
            </div>

            <button 
              onClick={(e) => {
                e.stopPropagation();
                onSprintClick(sprint);
              }}
              className="p-1.5 text-slate-500 hover:text-primary transition-all"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="p-3 border rounded-md" style={{ backgroundColor: 'var(--ui-bg)', borderColor: isOverdue ? 'rgba(244, 63, 94, 0.2)' : 'var(--border-color)' }}>
            <div className="flex items-center text-[9px] font-black uppercase tracking-widest mb-1" style={{ color: isOverdue ? 'var(--rose-500)' : 'var(--text-secondary)' }}>
              <Calendar size={10} className="mr-1.5" />
              Duration
            </div>
            <div className={cn("text-xs font-bold", isOverdue ? "text-rose-500" : "")} style={{ color: isOverdue ? undefined : 'var(--text-primary)' }}>
              {format(new Date(sprint.startDate), 'MMM d')} - {format(new Date(sprint.endDate), 'MMM d, yyyy')}
            </div>
          </div>
          <div className="p-3 border rounded-md" style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)' }}>
            <div className="flex items-center text-[9px] font-black uppercase tracking-widest mb-1" style={{ color: 'var(--text-secondary)' }}>
              <Target size={10} className="mr-1.5" />
              Tasks
            </div>
            <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
              {completedTasks}/{sprintTasks.length} Completed
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-[10px] font-black text-slate-500 uppercase tracking-widest">
            <span>Progress</span>
            <span>{progress}%</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--ui-bg)' }}>
            <div 
              className={cn("h-full transition-all duration-500", isActive ? "bg-primary" : "bg-slate-400")} 
              style={{ width: `${progress}%` }} 
            />
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800/50">
          <div className="flex items-center justify-between text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">
            <span>Sprint Tasks</span>
            <button className="text-primary hover:underline lowercase tracking-normal font-bold">View all</button>
          </div>
          <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
            {sprintTasks.map(task => (
              <div 
                key={task._id} 
                onClick={() => onTaskClick(task)}
                className="flex items-center justify-between p-2 rounded-md transition-all cursor-pointer group"
                style={{ backgroundColor: 'var(--ui-bg)' }}
              >
                <span className="text-[11px] font-bold truncate pr-4 group-hover:text-primary transition-colors" style={{ color: 'var(--text-secondary)' }}>{task.title}</span>
                <span className={cn(
                  "px-1.5 py-0.5 rounded text-[8px] font-black uppercase text-white shrink-0",
                  task.status === 'done' ? "bg-emerald-500/20 text-emerald-500" : "bg-slate-800"
                )}>{task.status}</span>
              </div>
            ))}
            {sprintTasks.length === 0 && (
              <div className="text-center py-4 text-[10px] text-slate-600 italic">No tasks assigned to this sprint</div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 font-sans">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black flex items-center" style={{ color: 'var(--text-primary)' }}>
          <Clock className="mr-3 text-primary" size={24} />
          Sprint Cycles
        </h2>
        <button 
          onClick={openCreateModal}
          className="bg-primary hover:bg-blue-600 text-white px-5 py-2.5 rounded-md text-xs font-bold transition-all shadow-lg shadow-primary/20 flex items-center"
        >
          <Plus size={14} className="mr-2" />
          Plan New Sprint
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Active Sprint Section */}
        <div className="space-y-4">
          <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Active Iteration</div>
          {activeSprint ? (
            <SprintCard sprint={activeSprint} isActive={true} />
          ) : (
            <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-md text-center" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
              <Play className="text-slate-700 mb-4 opacity-20" size={40} />
              <p className="text-sm font-medium italic" style={{ color: 'var(--text-secondary)' }}>No active sprint currently. Start one from planning.</p>
            </div>
          )}
        </div>

        {/* Planned Sprints Section */}
        <div className="space-y-4">
          <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Planned Sprints</div>
          <div className="space-y-4">
            {plannedSprints.map(s => (
              <SprintCard key={s._id} sprint={s} />
            ))}
            {plannedSprints.length === 0 && !isModalOpen && (
              <div className="flex flex-col items-center justify-center p-8 border border-dashed rounded-md text-center" style={{ borderColor: 'var(--border-color)' }}>
                <p className="text-xs text-slate-600 font-bold uppercase tracking-widest">No planned sprints</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sprint History Section */}
      <div className="space-y-4 pt-8 border-t" style={{ borderColor: 'var(--border-color)' }}>
        <div className="flex items-center justify-between">
           <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Sprint History</div>
           <div className="text-[10px] font-bold text-slate-500">{completedSprints.length} Cycles Completed</div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {completedSprints.map(s => (
            <div 
              key={s._id}
              onClick={() => onSprintClick(s)}
              className="p-4 rounded-md border border-dashed transition-all hover:border-solid hover:bg-primary/5 cursor-pointer group"
              style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-bold truncate group-hover:text-primary transition-colors" style={{ color: 'var(--text-primary)' }}>{s.title}</h4>
                <div className="px-2 py-0.5 bg-slate-800 text-slate-500 rounded text-[8px] font-black uppercase">Completed</div>
              </div>
              <div className="flex items-center justify-between text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                <span className="flex items-center"><Calendar size={10} className="mr-1" /> {format(new Date(s.endDate), 'MMM d, yyyy')}</span>
                <ChevronRight size={12} className="opacity-0 group-hover:opacity-100 transition-all" />
              </div>
            </div>
          ))}
          {completedSprints.length === 0 && (
             <div className="col-span-full py-8 text-center border border-dashed rounded-md" style={{ borderColor: 'var(--border-color)' }}>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest italic">No completed cycles yet</p>
             </div>
          )}
        </div>
      </div>

      {/* Create/Edit Sprint Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" onClick={closeModal} />
          <div className="relative border w-full max-w-md rounded-md shadow-2xl p-8 animate-in zoom-in-95 duration-300" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>
                {editingSprint ? 'Edit Sprint' : 'Plan Sprint'}
              </h3>
              <button onClick={closeModal} className="p-2 text-slate-500 hover:text-rose-500 transition-all"><Plus size={20} className="rotate-45" /></button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Sprint Title</label>
                <input 
                  required
                  placeholder="e.g., Sprint 24 - Core Features"
                  className="w-full border px-5 py-3.5 rounded-md focus:ring-2 focus:ring-primary/50 outline-none transition-all font-bold"
                  style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Sprint Goal</label>
                <textarea 
                  placeholder="What should be achieved?"
                  className="w-full border px-5 py-3.5 rounded-md focus:ring-2 focus:ring-primary/50 outline-none transition-all resize-none h-24 font-bold"
                  style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  value={formData.goal}
                  onChange={e => setFormData({ ...formData, goal: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Start Date</label>
                  <input 
                    type="date"
                    required
                    className="w-full border px-5 py-3.5 rounded-md focus:ring-2 focus:ring-primary/50 outline-none transition-all font-bold"
                    style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)', colorScheme: 'light' }}
                    value={formData.startDate}
                    onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">End Date</label>
                  <input 
                    type="date"
                    required
                    className="w-full border px-5 py-3.5 rounded-md focus:ring-2 focus:ring-primary/50 outline-none transition-all font-bold"
                    style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)', colorScheme: 'light' }}
                    value={formData.endDate}
                    onChange={e => setFormData({ ...formData, endDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex space-x-4 pt-4">
                <button 
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-5 py-4 bg-slate-800 hover:bg-slate-700 text-white rounded-md font-bold transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-5 py-4 bg-primary hover:bg-blue-600 text-white rounded-md font-bold transition-all shadow-lg shadow-primary/20 active:scale-95"
                >
                  {editingSprint ? 'Save Changes' : 'Create Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SprintManager;
