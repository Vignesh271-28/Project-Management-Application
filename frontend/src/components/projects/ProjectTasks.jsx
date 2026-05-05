import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  MoreHorizontal,
  Plus,
  Edit2,
  Trash2,
  X,
  AlertTriangle,
  XCircle,
  User
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../../utils/cn';
import { useAuth } from '../../hooks/useAuth';
import { usePaginatedTasks } from '../../hooks/usePaginatedTasks';

// ── Small avatar helper (matches your existing avatar style) ─────────────────
const UserAvatar = ({ user }) => {
  if (!user) return (
    <div className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center shrink-0">
      <User size={9} className="text-slate-500" />
    </div>
  );
  return user.avatar ? (
    <img
      src={user.avatar}
      alt={user.name}
      className="w-5 h-5 rounded-full object-cover ring-1 ring-slate-700 shrink-0"
    />
  ) : (
    <div className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[9px] font-black ring-1 ring-primary/30 shrink-0">
      {user.name?.charAt(0).toUpperCase()}
    </div>
  );
};

// ────────────────────────────────────────────────────────────────────────────

const ProjectTasks = ({ projectId, tasks = [], onTaskClick, onTaskEdit, onAddTask, onDeleteTask, searchTerm = '', isManagerOrOwner = false, members = [], owner = null }) => {
  const { user } = useAuth();
  const [activeMenu, setActiveMenu] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const menuRef = useRef(null);
  const menuRefMobile = useRef(null);
  
  const isAdminOrManager = ['admin', 'manager'].includes(user?.role);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    const handleClickOutside = (event) => {
      const isInsideDesktop = menuRef.current && menuRef.current.contains(event.target);
      const isInsideMobile = menuRefMobile.current && menuRefMobile.current.contains(event.target);
      if (!isInsideDesktop && !isInsideMobile) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [assignedByFilter, setAssignedByFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const tasksPerPage = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, priorityFilter, assigneeFilter, assignedByFilter]);

  const { tasks: remoteTasks, pagination, isLoading, refetch } = usePaginatedTasks(projectId, {
    page: currentPage,
    limit: tasksPerPage,
    status: statusFilter,
    priority: priorityFilter,
    assignee: assigneeFilter,
    assignedBy: assignedByFilter,
    search: searchTerm,
  });

  const priorityColors = {
    low: 'text-black bg-white border-slate-300',
    medium: 'text-black bg-white border-slate-300',
    high: 'text-black bg-white border-slate-300',
    critical: 'text-black bg-white border-slate-300',
  };

  const statusIcons = {
    todo: <Clock size={14} className="text-slate-400" />,
    'in-progress': <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />,
    review: <div className="w-2 h-2 rounded-full bg-amber-500" />,
    done: <CheckCircle2 size={14} className="text-emerald-500" />,
    closed: <XCircle size={14} className="text-rose-500 opacity-60" />,
  };

  const paginatedTasks = remoteTasks || [];
  const totalPages = pagination?.totalPages || 1;
  const totalTasks = pagination?.totalTasks || 0;

  // Combine owner and members for filtering
  const projectUsers = React.useMemo(() => {
    const users = [];
    
    // Add Owner
    if (owner) {
      users.push({ _id: owner._id || owner, name: owner.name || 'Project Manager' });
    }

    // Add current user if admin/manager
    if (isAdminOrManager && user) {
      if (!users.some(u => u._id === user._id)) {
        users.push({ _id: user._id, name: user.name });
      }
    }

    // Add Members
    members.forEach(m => {
      if (m.user && m.user._id) {
        if (!users.some(u => u._id === m.user._id)) {
          users.push({ _id: m.user._id, name: m.user.name });
        }
      }
    });

    // Add anyone who has assigned a task in the current view
    paginatedTasks.forEach(t => {
      if (t.assignedBy && t.assignedBy._id) {
        if (!users.some(u => u._id === t.assignedBy._id)) {
          users.push({ _id: t.assignedBy._id, name: t.assignedBy.name });
        }
      }
    });

    return users.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [members, owner, user, isAdminOrManager, paginatedTasks]);

  const handleDeleteConfirm = async () => {
    if (deletingTask?._id) {
      await onDeleteTask(deletingTask._id);
      refetch();
    }
    setDeletingTask(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-4 overflow-x-auto scrollbar-hide pb-1">
          <div className="flex items-center space-x-2 shrink-0">
            <Filter size={16} className="text-slate-500" />

               <select 
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="bg-transparent border rounded-md px-3 py-2 text-[11px] font-bold uppercase tracking-wider focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', backgroundColor: 'var(--card-bg)' }}
            >
              <option value="all">Assignee</option>
              {projectUsers.map(user => (
                <option key={user._id} value={user._id}>{user.name}</option>
              ))}
            </select>


            <select 
              value={assignedByFilter}
              onChange={(e) => setAssignedByFilter(e.target.value)}
              className="bg-transparent border rounded-md px-3 py-2 text-[11px] font-bold uppercase tracking-wider focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', backgroundColor: 'var(--card-bg)' }}
            >
              <option value="all">Assigned By</option>
              {projectUsers.map(user => (
                <option key={user._id} value={user._id}>{user.name}</option>
              ))}
            </select>

            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border rounded-md px-3 py-2 text-[11px] font-bold uppercase tracking-wider focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', backgroundColor: 'var(--card-bg)' }}
            >
              <option value="all">All Status</option>
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="review">Review</option>
              <option value="done">Done</option>
              <option value="closed">Closed</option>
            </select>

            <select 
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="bg-transparent border rounded-md px-3 py-2 text-[11px] font-bold uppercase tracking-wider focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', backgroundColor: 'var(--card-bg)' }}
            >
              <option value="all">All Priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>

         

            {(statusFilter !== 'all' || priorityFilter !== 'all' || assigneeFilter !== 'all' || assignedByFilter !== 'all') && (
              <button 
                onClick={() => {
                  setStatusFilter('all');
                  setPriorityFilter('all');
                  setAssigneeFilter('all');
                  setAssignedByFilter('all');
                }}
                className="text-[10px] font-black uppercase text-rose-500 hover:text-rose-400 transition-colors ml-2"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <button 
          onClick={onAddTask}
          className="bg-primary hover:bg-blue-600 text-white px-5 py-2.5 rounded-md text-xs font-bold uppercase tracking-widest transition-all shadow-lg shadow-primary/20 flex items-center group shrink-0"
        >
          <Plus size={14} className="mr-2 group-hover:scale-110 transition-transform" />
          Add Task
        </button>
      </div>

      <div className="rounded-md border shadow-xl font-sans" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>

        {/* ── Desktop Table Header ── */}
        <div
          className="hidden lg:grid grid-cols-12 gap-2 p-5 text-[10px] font-bold uppercase tracking-[0.15em] border-b"
          style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
        >
          <div className="col-span-1 border-r border-slate-800 pr-4">ID</div>
          <div className="col-span-2 px-2">Task Summary</div>
          <div className="col-span-2">Assignees</div>
          <div className="col-span-2">Assigned By</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-1">Priority</div>
          <div className="col-span-1 text-right">Due</div>
          <div className="col-span-1 text-center">Actions</div>
        </div>

        {/* ── Rows ── */}
        <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
          {isLoading ? (
            <div className="p-20 text-center text-slate-500 italic flex flex-col items-center" style={{ backgroundColor: 'var(--subtle-bg)' }}>
              <p className="text-sm">Loading tasks...</p>
            </div>
          ) : paginatedTasks.length === 0 ? (
            <div className="p-20 text-center text-slate-500 italic flex flex-col items-center" style={{ backgroundColor: 'var(--subtle-bg)' }}>
              <AlertCircle size={40} className="mb-4 text-slate-700" />
              <p className="text-sm">No tasks found matching your criteria.</p>
            </div>
          ) : (
            paginatedTasks.map((task, i) => {
              const isOverdue =
                task.dueDate &&
                new Date(task.dueDate) < new Date() &&
                !['done', 'closed'].includes(task.status);

              return (
                <React.Fragment key={task._id}>
                {/* Desktop Row */}
                <div 
                  onClick={() => onTaskClick(task)}
                  className="hidden lg:grid grid-cols-12 gap-2 p-5 transition-all cursor-pointer group items-center hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <div className="col-span-1 text-[10px] font-mono font-bold border-r pr-4" style={{ color: 'var(--primary)', borderColor: 'var(--border-color)' }}>
                    {task.ticketId || (i + 1).toString().padStart(3, '0')}
                  </div>
                  <div className="col-span-2 px-2">
                    <h4 className={cn("font-semibold text-sm transition-colors line-clamp-1", isOverdue ? "text-rose-500" : "group-hover:text-primary")} style={{ color: isOverdue ? undefined : 'var(--text-primary)' }}>{task.title}</h4>
                    <div className="text-[10px] font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>{task.type || 'task'}</div>
                  </div>
                  <div className="col-span-2"><div className="text-[10px] truncate font-medium" style={{ color: 'var(--text-secondary)' }}>{task.assignees?.map(a => a.name).join(', ') || 'No assignees'}</div></div>
                  <div className="col-span-2">{task.assignedBy ? (<div className="flex items-center gap-1.5"><UserAvatar user={task.assignedBy} /><span className="text-[10px] font-medium truncate" style={{ color: 'var(--text-secondary)' }}>{task.assignedBy.name}</span></div>) : (<span className="text-[10px]" style={{ color: 'var(--text-secondary)', opacity: 0.4 }}>—</span>)}</div>
                  <div className="col-span-2"><div className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border w-fit" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>{statusIcons[task.status]}<span className="truncate">{task.status?.replace('-', ' ')}</span></div></div>
                  <div className="col-span-1"><span className={cn("px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border", priorityColors[task.priority] || priorityColors.medium, task.priority === 'critical' ? 'border-rose-500/20' : 'border-transparent')}>{task.priority || 'medium'}</span></div>
                  <div className="col-span-1 text-right"><div className={cn("text-[10px] font-bold uppercase tracking-wider", isOverdue ? "text-rose-500" : "text-slate-500")}>{task.dueDate ? format(new Date(task.dueDate), 'MMM d') : '—'}</div></div>
                  <div className="col-span-1 flex items-center justify-center relative">
                    <button onClick={(e) => { e.stopPropagation(); setActiveMenu(activeMenu === task._id ? null : task._id); }} className={cn("p-1.5 rounded-md transition-all", activeMenu === task._id ? "bg-primary text-white shadow-inner" : "text-slate-500 hover:text-primary hover:bg-primary/10")}><MoreHorizontal size={18} /></button>
                    {activeMenu === task._id && (
                      <div ref={menuRef} className="absolute top-full right-0 mt-2 w-32 border rounded-md shadow-2xl overflow-hidden z-[100] animate-in fade-in slide-in-from-top-2 duration-200" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                        {!(task.status === 'closed' && user?.role === 'developer') && (<button onClick={(e) => { e.stopPropagation(); onTaskEdit(task); setActiveMenu(null); }} className="w-full px-4 py-2.5 text-left text-[11px] font-bold flex items-center transition-all" style={{ color: 'var(--text-primary)' }}><Edit2 size={14} className="mr-2" />Edit Task</button>)}
                        {isAdmin && (<button onClick={(e) => { e.stopPropagation(); setDeletingTask(task); setActiveMenu(null); }} className="w-full px-4 py-2.5 text-left text-[11px] font-bold text-rose-500 hover:bg-rose-500/10 flex items-center transition-all border-t border-slate-800"><Trash2 size={14} className="mr-2" />Delete Task</button>)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Mobile Card */}
                <div
                  onClick={() => onTaskClick(task)}
                  className="lg:hidden p-4 transition-all cursor-pointer hover:bg-primary/5 active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <h4 className={cn("font-semibold text-sm line-clamp-2", isOverdue ? "text-rose-500" : "")} style={{ color: isOverdue ? undefined : 'var(--text-primary)' }}>{task.title}</h4>
                      <div className="text-[10px] font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>{task.ticketId || `#${(i+1).toString().padStart(3,'0')}`} · {task.type || 'task'}</div>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); setActiveMenu(activeMenu === task._id ? null : task._id); }} className={cn("p-1.5 rounded-md transition-all shrink-0", activeMenu === task._id ? "bg-primary text-white" : "text-slate-500")}>
                      <MoreHorizontal size={16} />
                    </button>
                  </div>
                  <div className="flex items-center flex-wrap gap-1.5 mb-2.5">
                    <div className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest border" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
                      {statusIcons[task.status]}<span>{task.status?.replace('-', ' ')}</span>
                    </div>
                    <span className={cn("px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider border", priorityColors[task.priority] || priorityColors.medium)}>{task.priority || 'medium'}</span>
                    <span className={cn("text-[10px] font-bold uppercase tracking-wider ml-auto", isOverdue ? "text-rose-500" : "text-slate-500")}>{task.dueDate ? format(new Date(task.dueDate), 'MMM d') : '—'}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <div className="truncate" style={{ color: 'var(--text-secondary)' }}>{task.assignees?.map(a => a.name).join(', ') || 'Unassigned'}</div>
                    {task.assignedBy && (<div className="flex items-center gap-1 shrink-0 ml-2"><UserAvatar user={task.assignedBy} /><span className="text-slate-400 truncate max-w-[70px]">{task.assignedBy.name}</span></div>)}
                  </div>
                  {activeMenu === task._id && (
                    <div ref={menuRefMobile} className="mt-2 w-full border rounded-md shadow-lg overflow-hidden z-[100] animate-in fade-in duration-150" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                      {!(task.status === 'closed' && user?.role === 'developer') && (<button onClick={(e) => { e.stopPropagation(); onTaskEdit(task); setActiveMenu(null); }} className="w-full px-4 py-2.5 text-left text-[11px] font-bold flex items-center hover:bg-primary/10" style={{ color: 'var(--text-primary)' }}><Edit2 size={14} className="mr-2" />Edit Task</button>)}
                      {isAdmin && (<button onClick={(e) => { e.stopPropagation(); setDeletingTask(task); setActiveMenu(null); }} className="w-full px-4 py-2.5 text-left text-[11px] font-bold text-rose-500 hover:bg-rose-500/10 flex items-center border-t" style={{ borderColor: 'var(--border-color)' }}><Trash2 size={14} className="mr-2" />Delete Task</button>)}
                    </div>
                  )}
                </div>
                </React.Fragment>
              );
            })
          )}
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--subtle-bg)' }}>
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

      {/* Delete Confirmation Modal */}
      {deletingTask && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="border border-rose-500/20 w-full max-w-sm rounded-md shadow-2xl p-8 text-center animate-in zoom-in-95 duration-300" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
            <div className="w-16 h-16 bg-rose-500/10 rounded-md flex items-center justify-center text-rose-500 mx-auto mb-6">
              <AlertTriangle size={32} />
            </div>
            <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Delete Task?</h3>
            <p className="text-sm mb-8" style={{ color: 'var(--text-secondary)' }}>
              Are you sure you want to delete <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{deletingTask.title}</span>? This action cannot be undone.
            </p>
            <div className="flex space-x-4">
              <button 
                onClick={() => setDeletingTask(null)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-3.5 rounded-md font-bold transition-all active:scale-95"
              >
                Cancel
              </button>
              <button 
                onClick={handleDeleteConfirm}
                className="flex-1 bg-rose-500 hover:bg-rose-600 text-white py-3.5 rounded-md font-bold transition-all shadow-lg shadow-rose-500/20 active:scale-95 flex items-center justify-center"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectTasks;