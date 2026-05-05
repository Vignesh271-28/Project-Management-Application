import React, { useState } from 'react';
import MainLayout from '../../components/layout/MainLayout';
import TaskDetailDrawer from '../../components/tasks/TaskDetailDrawer';
import DeleteConfirmModal from '../../components/common/DeleteConfirmModal';
import { useMyTasks } from '../../hooks/useMyTasks';
import { useTaskMutations } from '../../hooks/useTaskMutations';
import { useAuth } from '../../hooks/useAuth';
import { 
  Search, 
  Filter, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Hash,
  Trash2,
  User,
  Ticket
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import { cn } from '../../utils/cn';

// ── Small avatar helper ──────────────────────────────────────────────────────
const UserAvatar = ({ user }) => {
  if (!user) return (
    <div className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center">
      <User size={10} className="text-slate-500" />
    </div>
  );
  return user.avatar ? (
    <img
      src={user.avatar}
      alt={user.name}
      className="w-5 h-5 rounded-full object-cover ring-1 ring-slate-700"
    />
  ) : (
    <div className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[9px] font-black ring-1 ring-primary/30">
      {user.name?.charAt(0).toUpperCase()}
    </div>
  );
};

// ────────────────────────────────────────────────────────────────────────────

const Tasks = () => {
  const { data: tasks, isLoading } = useMyTasks();
  const { updateTask, deleteTask } = useTaskMutations();
  const { user: currentUser } = useAuth();
  const [deletingId, setDeletingId]   = useState(null);
  const [searchTerm, setSearchTerm]   = useState('');
  const [statusFilter, setStatusFilter]   = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assignedByFilter, setAssignedByFilter] = useState('all');
  const [selectedTask, setSelectedTask] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);

  const priorityColors = {
    low:      'text-black bg-white border-slate-300',
    medium:   'text-black bg-white border-slate-300',
    high:     'text-black bg-white border-slate-300',
    critical: 'text-black bg-white border-slate-300',
  };

  const statusIcons = {
    todo:         <Clock size={14} className="text-slate-400" />,
    'in-progress': <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />,
    review:       <div className="w-2 h-2 rounded-full bg-amber-500" />,
    done:         <CheckCircle2 size={14} className="text-emerald-500" />,
  };

  const filteredTasks = (tasks || []).filter(task => {
    const matchesSearch =
      task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      task.ticketId?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus   = statusFilter === 'all'   || task.status   === statusFilter;
    const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;
    const matchesAssignedBy = assignedByFilter === 'all' || task.assignedBy?._id === assignedByFilter;
    return matchesSearch && matchesStatus && matchesPriority && matchesAssignedBy;
  });

  const assigners = React.useMemo(() => {
    const map = new Map();
    (tasks || []).forEach(t => {
      if (t.assignedBy && t.assignedBy._id) {
        map.set(t.assignedBy._id, t.assignedBy);
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [tasks]);

  // Auto-open drawer when ticketId matches exactly or when taskId is in URL
  const [searchParams, setSearchParams] = useSearchParams();
  const taskIdParam = searchParams.get('taskId');

  React.useEffect(() => {
    if (tasks) {
      if (taskIdParam) {
        const exactMatch = tasks.find(t => t._id === taskIdParam);
        if (exactMatch) {
          setSelectedTask(exactMatch);
          setIsDrawerOpen(true);
        }
      } else if (searchTerm) {
        const exactMatch = tasks.find(
          t => t.ticketId?.toLowerCase() === searchTerm.toLowerCase()
        );
        if (exactMatch) {
          setSelectedTask(exactMatch);
          setIsDrawerOpen(true);
        }
      }
    }
  }, [searchTerm, tasks, taskIdParam]);

  const handleTaskClick = (task) => {
    setSelectedTask(task);
    setIsDrawerOpen(true);
  };

  const handleDelete = (e, taskId) => {
    e.stopPropagation();
    setTaskToDelete(taskId);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!taskToDelete) return;
    setDeletingId(taskToDelete);
    setIsDeleteModalOpen(false);
    try {
      await deleteTask(taskToDelete);
    } catch (err) {
      console.error('Failed to delete task:', err);
    } finally {
      setDeletingId(null);
      setTaskToDelete(null);
    }
  };

  const isAdmin  = currentUser?.role === 'admin';
  const canDelete = isAdmin;

  // ── Grid layout
  // cols: ID(1) | Task(3) | Project(2) | AssignedBy(2) | Status(1) | Priority(1) | Due(1) | [Action(1)]
  const gridCols = canDelete ? 'grid-cols-12' : 'grid-cols-11';

  return (
    <MainLayout>
      <div className="space-y-8 font-sans">

        {/* Header */}
        <div className="flex flex-col gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold flex items-center" style={{ color: 'var(--text-primary)' }}>
              <CheckCircle2 className="mr-3 text-primary" size={28} />
              My Tasks
            </h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              Manage all your assigned tasks across projects.
            </p>
          </div>

          <div className="w-full sm:w-auto sm:self-end">
            <div className="relative group">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors"
                size={18}
              />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2.5 rounded-md focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all w-full sm:w-64 text-sm border"
                style={{
                  backgroundColor: 'var(--subtle-bg)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Filters */}
        <div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-6 rounded-md border shadow-sm"
          style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
        >
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-transparent border rounded-md px-4 py-2.5 text-xs font-bold focus:ring-2 focus:ring-primary outline-none transition-all appearance-none cursor-pointer"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)', backgroundColor: 'var(--card-bg)' }}
            >
              <option value="all">All Statuses</option>
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="review">In Review</option>
              <option value="done">Done</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-1">Priority</label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full bg-transparent border rounded-md px-4 py-2.5 text-xs font-bold focus:ring-2 focus:ring-primary outline-none transition-all appearance-none cursor-pointer"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)', backgroundColor: 'var(--card-bg)' }}
            >
              <option value="all">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-1">Assigned By</label>
            <select
              value={assignedByFilter}
              onChange={(e) => setAssignedByFilter(e.target.value)}
              className="w-full bg-transparent border rounded-md px-4 py-2.5 text-xs font-bold focus:ring-2 focus:ring-primary outline-none transition-all appearance-none cursor-pointer"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)', backgroundColor: 'var(--card-bg)' }}
            >
              <option value="all">Assigned By</option>
              {assigners.map(user => (
                <option key={user._id} value={user._id}>{user.name}</option>
              ))}
            </select>
          </div>

          <div className="flex md:items-end justify-end">
            <button
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('all');
                setPriorityFilter('all');
                setAssignedByFilter('all');
              }}
              className="px-6 py-2.5 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-primary transition-all flex items-center space-x-2"
            >
              <Filter size={14} />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>

        {/* Task Table — Desktop */}
        <div className="hidden lg:block rounded-md border shadow-lg overflow-hidden" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
          {/* ── Table Header ── */}
          <div
            className={cn('grid gap-4 p-5 text-[10px] font-bold text-slate-500 uppercase tracking-[0.15em] border-b', gridCols)}
            style={{
              backgroundColor: 'rgba(var(--ui-bg-rgb, 15, 23, 42), 0.3)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div className="col-span-1">ID</div>
            <div className="col-span-3">Task Summary</div>
            <div className="col-span-2">Project</div>

            {/* ✅ NEW column */}
            <div className="col-span-2">Assigned By</div>

            <div className="col-span-1">Status</div>
            <div className="col-span-1">Priority</div>
            <div className="col-span-1 text-right pr-2">Due Date</div>
            {canDelete && <div className="col-span-1 text-right pr-2">Action</div>}
          </div>

          {/* ── Rows ── */}
          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {isLoading ? (
              <div className="p-10 text-center text-slate-500 italic">Loading tasks...</div>
            ) : filteredTasks.length === 0 ? (
              <div className="p-20 text-center text-slate-500 italic flex flex-col items-center">
                <AlertCircle size={40} className="mb-3 opacity-20" />
                <p>No tasks found matching your criteria</p>
              </div>
            ) : (
              filteredTasks.map((task, i) => {
                const isOverdue =
                  task.dueDate &&
                  new Date(task.dueDate) < new Date() &&
                  !['done', 'closed'].includes(task.status);

                return (
                  <div
                    key={task._id}
                    onClick={() => handleTaskClick(task)}
                    className={cn('grid gap-4 p-5 transition-all cursor-pointer group items-center hover:bg-primary/5', gridCols)}
                  >
                    {/* ID */}
                    <div className="col-span-1 text-[10px] font-mono text-slate-600 font-bold">
                      #{(i + 1).toString().padStart(3, '0')}
                    </div>

                    {/* Task title + type */}
                    <div className="col-span-3">
                      <h4
                        className={cn(
                          'font-semibold text-sm transition-colors line-clamp-1',
                          isOverdue ? 'text-rose-500' : 'group-hover:text-primary'
                        )}
                        style={{ color: isOverdue ? undefined : 'var(--text-primary)' }}
                      >
                        {task.title}
                      </h4>
                      <p className="text-[10px] text-slate-500 mt-0.5 capitalize">
                        {task.type || 'task'}
                      </p>
                    </div>

                    {/* Project */}
                    <div className="col-span-2">
                      <div className="flex items-center text-xs font-medium">
                        {task.project ? (
                          <>
                            <Hash size={12} className="mr-1.5 text-slate-600" />
                            <span className="text-slate-400">{task.project.title}</span>
                          </>
                        ) : (
                          <>
                            <Ticket size={12} className="mr-1.5 text-violet-500" />
                            <span className="text-violet-400 font-bold uppercase tracking-widest text-[9px]">Standalone Ticket</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* ✅ Assigned By */}
                    <div className="col-span-2">
                      {task.assignedBy ? (
                        <div className="flex items-center gap-2">
                          <UserAvatar user={task.assignedBy} />
                          <span className="text-xs text-slate-300 font-medium truncate">
                            {task.assignedBy.name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-600">—</span>
                      )}
                    </div>

                    {/* Status */}
                    <div className="col-span-1">
                      <div className="flex items-center px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border text-black bg-white border-slate-300 w-fit gap-1.5">
                        {statusIcons[task.status]}
                        <span className="truncate">{task.status?.replace('-', ' ')}</span>
                      </div>
                    </div>

                    {/* Priority */}
                    <div className="col-span-1">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider',
                          priorityColors[task.priority] || priorityColors.medium
                        )}
                      >
                        {task.priority || 'medium'}
                      </span>
                    </div>

                    {/* Due Date */}
                    <div className="col-span-1 text-right pr-2">
                      <div
                        className={cn(
                          'text-[10px] font-bold uppercase tracking-wider',
                          isOverdue ? 'text-rose-500' : 'text-slate-500'
                        )}
                      >
                        {task.dueDate ? format(new Date(task.dueDate), 'MMM d') : 'No Date'}
                      </div>
                    </div>

                    {/* Delete */}
                    {canDelete && (
                      <div className="col-span-1 flex justify-end pr-2">
                        <button
                          onClick={(e) => handleDelete(e, task._id)}
                          disabled={deletingId === task._id}
                          title="Delete task"
                          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-400/10 transition-all disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Task Cards — Mobile/Tablet */}
        <div className="lg:hidden space-y-3">
          {isLoading ? (
            <div className="p-10 text-center text-slate-500 italic">Loading tasks...</div>
          ) : filteredTasks.length === 0 ? (
            <div className="p-12 text-center text-slate-500 italic flex flex-col items-center rounded-md border" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
              <AlertCircle size={40} className="mb-3 opacity-20" />
              <p>No tasks found matching your criteria</p>
            </div>
          ) : (
            filteredTasks.map((task, i) => {
              const isOverdue =
                task.dueDate &&
                new Date(task.dueDate) < new Date() &&
                !['done', 'closed'].includes(task.status);

              return (
                <div
                  key={task._id}
                  onClick={() => handleTaskClick(task)}
                  className="p-4 rounded-md border transition-all cursor-pointer hover:border-primary/30 active:scale-[0.99]"
                  style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h4
                      className={cn(
                        'font-semibold text-sm line-clamp-2 flex-1',
                        isOverdue ? 'text-rose-500' : ''
                      )}
                      style={{ color: isOverdue ? undefined : 'var(--text-primary)' }}
                    >
                      {task.title}
                    </h4>
                    {canDelete && (
                      <button
                        onClick={(e) => handleDelete(e, task._id)}
                        disabled={deletingId === task._id}
                        title="Delete task"
                        className="p-1.5 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-400/10 transition-all shrink-0"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center flex-wrap gap-2 mb-3">
                    <div className="flex items-center px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest border text-black bg-white border-slate-300 gap-1">
                      {statusIcons[task.status]}
                      <span>{task.status?.replace('-', ' ')}</span>
                    </div>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider',
                        priorityColors[task.priority] || priorityColors.medium
                      )}
                    >
                      {task.priority || 'medium'}
                    </span>
                    <span
                      className={cn(
                        'text-[10px] font-bold uppercase tracking-wider ml-auto',
                        isOverdue ? 'text-rose-500' : 'text-slate-500'
                      )}
                    >
                      {task.dueDate ? format(new Date(task.dueDate), 'MMM d') : 'No Date'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px]">
                    <div className="flex items-center text-xs font-medium">
                      {task.project ? (
                        <>
                          <Hash size={10} className="mr-1 text-slate-600" />
                          <span className="text-slate-400 truncate max-w-[120px]">{task.project.title}</span>
                        </>
                      ) : (
                        <>
                          <Ticket size={10} className="mr-1 text-violet-500" />
                          <span className="text-violet-400 font-bold uppercase tracking-widest text-[9px]">Standalone</span>
                        </>
                      )}
                    </div>
                    {task.assignedBy && (
                      <div className="flex items-center gap-1.5">
                        <UserAvatar user={task.assignedBy} />
                        <span className="text-slate-400 truncate max-w-[80px]">{task.assignedBy.name}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <TaskDetailDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          if (taskIdParam) {
            searchParams.delete('taskId');
            setSearchParams(searchParams);
          }
        }}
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
        }}
      />
      <DeleteConfirmModal 
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setTaskToDelete(null);
        }}
        onConfirm={confirmDelete}
        title="Delete Task?"
        message="Are you sure you want to delete this task? This action cannot be undone and will remove all associated data."
        isLoading={deletingId !== null}
      />
    </MainLayout>
  );
};

export default Tasks;