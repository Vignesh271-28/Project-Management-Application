import React, { useState, useMemo, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter as FilterIcon,
  Calendar, 
  User, 
  Clock,
  ArrowRight,
  Package,
  ChevronDown
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { format } from 'date-fns';

import { usePaginatedTasks } from '../../hooks/usePaginatedTasks';

const BacklogView = ({ projectId, tasks = [], sprints = [], projectMembers = [], onTaskClick, onUpdateTask, onOpenAddTask }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [activeMenu, setActiveMenu] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const tasksPerPage = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, priorityFilter, assigneeFilter]);

  const { tasks: remoteTasks, pagination, isLoading, refetch } = usePaginatedTasks(projectId, {
    page: currentPage,
    limit: tasksPerPage,
    status: statusFilter,
    priority: priorityFilter,
    assignee: assigneeFilter,
    search: searchTerm,
    sprint: 'null', // filter only backlog
  });

  const backlogTasks = tasks.filter(t => !t.sprint);

  const allAssignees = useMemo(() => {
    // Collect users from project members
    const members = projectMembers.map(m => m.user).filter(Boolean);
    
    // Also include any assignees from backlog tasks that might not be in official members (fallback)
    const taskAssignees = [];
    backlogTasks.forEach(t => {
      (t.assignees || []).forEach(a => {
        if (a && a._id) taskAssignees.push(a);
      });
    });

    const combined = [...members, ...taskAssignees];
    const map = new Map();
    combined.forEach(u => {
      if (u._id && !map.has(u._id)) {
        map.set(u._id, u);
      }
    });
    
    return Array.from(map.values()).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [projectMembers, backlogTasks]);

  const paginatedTasks = remoteTasks || [];
  const totalPages = pagination?.totalPages || 1;
  const totalTasks = pagination?.totalTasks || 0;

  const planningSprints = sprints.filter(s => s.status === 'planning');

  const handleMoveToSprint = async (taskId, sprintId) => {
    await onUpdateTask(taskId, { sprint: sprintId });
    setActiveMenu(null);
    refetch();
  };

  return (
    <div className="flex flex-col h-full font-sans">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
            <input 
              type="text" 
              placeholder="Search backlog..."
              className="w-full border pl-9 pr-4 py-2 rounded-md text-xs focus:ring-1 focus:ring-primary/50 outline-none transition-all"
              style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <FilterIcon size={14} className="text-slate-500" />
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border rounded-md px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider outline-none cursor-pointer"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', backgroundColor: 'var(--card-bg)' }}
            >
              <option value="all">Status</option>
              {['todo', 'in-progress', 'review', 'done'].map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select 
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="bg-transparent border rounded-md px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider outline-none cursor-pointer"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', backgroundColor: 'var(--card-bg)' }}
            >
              <option value="all">Priority</option>
              {['low', 'medium', 'high', 'critical'].map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>

            <select 
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="bg-transparent border rounded-md px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider outline-none cursor-pointer max-w-[100px]"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', backgroundColor: 'var(--card-bg)' }}
            >
              <option value="all">Assignee</option>
              {allAssignees.map(u => (
                <option key={u._id} value={u._id}>{u.name}</option>
              ))}
            </select>
            
            {(statusFilter !== 'all' || priorityFilter !== 'all' || assigneeFilter !== 'all') && (
              <button onClick={() => {setStatusFilter('all'); setPriorityFilter('all'); setAssigneeFilter('all');}} className="text-[10px] font-black text-rose-500 hover:text-rose-400 uppercase ml-1">Clear</button>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-visible space-y-2 pb-20">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed rounded-md" style={{ color: 'var(--text-secondary)', borderColor: 'var(--border-color)' }}>
            <p className="text-sm font-medium italic">Loading backlog...</p>
          </div>
        ) : paginatedTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed rounded-md" style={{ color: 'var(--text-secondary)', borderColor: 'var(--border-color)' }}>
            <Package size={40} className="mb-4 opacity-20" />
            <p className="text-sm font-medium italic">No matching tasks in backlog</p>
          </div>
        ) : (
          paginatedTasks.map((task) => (
            <div 
              key={task._id}
              className="group flex items-center justify-between p-3 border rounded-md transition-all cursor-pointer relative z-10 hover:z-20"
              style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}
              onClick={() => onTaskClick(task)}
            >
              <div className="flex items-center space-x-4 min-w-0">
                <div className="text-[10px] font-mono text-primary font-bold w-16 shrink-0">
                  {task.ticketId}
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold truncate group-hover:text-primary transition-colors" style={{ color: 'var(--text-primary)' }}>
                    {task.title}
                  </h4>
                  <div className="flex items-center space-x-3 mt-1">
                    <span className={cn(
                      "text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border",
                      task.priority === 'critical' ? "text-rose-400 border-rose-500/20 bg-rose-500/5 transition-colors" : ""
                    )} style={{ 
                      backgroundColor: task.priority === 'critical' ? undefined : 'var(--card-bg)',
                      color: task.priority === 'critical' ? undefined : 'var(--text-secondary)', 
                      borderColor: task.priority === 'critical' ? undefined : 'var(--border-color)' 
                    }}>
                      {task.priority || 'medium'}
                    </span>
                    {task.dueDate && (
                      <div className="flex items-center text-[10px] text-slate-500">
                        <Clock size={10} className="mr-1" />
                        {format(new Date(task.dueDate), 'MMM d')}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="flex -space-x-2">
                  {task.assignees?.slice(0, 3).map((a, i) => (
                    <div key={i} className="w-6 h-6 rounded-md border-2 bg-slate-700 flex items-center justify-center text-[8px] font-black overflow-hidden ring-1 ring-white/10 shadow-lg" style={{ borderColor: 'var(--ui-bg)' }}>
                      {a.avatar ? <img src={a.avatar} alt="" className="w-full h-full object-cover" /> : a.name?.[0]}
                    </div>
                  ))}
                </div>
                
                {/* <div className="relative">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveMenu(activeMenu === task._id ? null : task._id);
                    }}
                    className={cn(
                      "p-1.5 rounded-md transition-all border",
                      activeMenu === task._id ? "bg-primary text-white border-primary" : "text-slate-500 hover:text-primary hover:bg-primary/10 border-transparent"
                    )}
                  >
                    <ArrowRight size={16} />
                  </button>
                  
                  {activeMenu === task._id && (
                    <div className="absolute right-0 top-full mt-2 w-48 border rounded-md shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-200 outline-none" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                      <div className="p-1.5">
                        <div className="px-3 py-2 text-[10px] font-black uppercase tracking-widest border-b mb-1" style={{ color: 'var(--text-secondary)', borderColor: 'var(--border-color)' }}>
                          Move to Sprint
                        </div>
                        {planningSprints.length === 0 ? (
                          <div className="px-3 py-2 text-[10px] text-slate-600 italic">No sprints in planning</div>
                        ) : (
                          planningSprints.map(sprint => (
                            <button
                              key={sprint._id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveToSprint(task._id, sprint._id);
                              }}
                              className="w-full text-left px-3 py-2 text-xs font-bold hover:bg-primary hover:text-white rounded-md transition-all"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {sprint.title}
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div> */}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between p-4 mt-2 border rounded-md" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--subtle-bg)' }}>
          <div className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
            Showing {totalTasks === 0 ? 0 : (currentPage - 1) * tasksPerPage + 1} to {Math.min(currentPage * tasksPerPage, totalTasks)} of {totalTasks}
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 rounded-md border text-[10px] font-bold uppercase tracking-widest disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:bg-primary/10 hover:text-primary"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
            >
              Prev
            </button>
            <div className="flex items-center space-x-1">
              {Array.from({ length: totalPages }).map((_, i) => {
                if (i === 0 || i === totalPages - 1 || Math.abs(currentPage - 1 - i) <= 1) {
                  return (
                    <button
                      key={i}
                      onClick={() => setCurrentPage(i + 1)}
                      className={cn(
                        "w-7 h-7 rounded-md text-[10px] font-bold transition-all flex items-center justify-center",
                        currentPage === i + 1 ? "bg-primary text-white shadow-md shadow-primary/20" : "hover:bg-primary/10 hover:text-primary"
                      )}
                      style={{ color: currentPage === i + 1 ? '#fff' : 'var(--text-secondary)' }}
                    >
                      {i + 1}
                    </button>
                  );
                } else if (i === 1 && currentPage > 3) {
                  return <span key={i} className="text-[10px] text-slate-500">...</span>;
                } else if (i === totalPages - 2 && currentPage < totalPages - 2) {
                  return <span key={i} className="text-[10px] text-slate-500">...</span>;
                }
                return null;
              })}
            </div>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 rounded-md border text-[10px] font-bold uppercase tracking-widest disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:bg-primary/10 hover:text-primary"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BacklogView;
