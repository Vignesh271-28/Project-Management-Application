import React, { useState } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '../../components/layout/MainLayout';
import KanbanBoard from '../../components/tasks/KanbanBoard';
import Discussion from '../../components/chat/Discussion';
import ProjectOverview from '../../components/projects/ProjectOverview';
import ProjectTasks from '../../components/projects/ProjectTasks';
import TaskModal from '../../components/tasks/TaskModal';
import ProjectMembers from '../../components/projects/ProjectMembers';
import ProjectSettings from '../../components/projects/ProjectSettings';
import ApprovalList from '../../components/tasks/ApprovalList';
import TaskDetailDrawer from '../../components/tasks/TaskDetailDrawer';
import ProjectModal from '../../components/projects/ProjectModal';
import DeleteProjectModal from '../../components/projects/DeleteProjectModal';
import BacklogView from '../../components/tasks/BacklogView';
import SprintManager from '../../components/tasks/SprintManager';
import { useProjectDetail } from '../../hooks/useProjectDetail';
import { useSprints } from '../../hooks/useSprints';
import { useTasks } from '../../hooks/useTasks';
import { useTaskMutations } from '../../hooks/useTaskMutations';
import { useAuth } from '../../hooks/useAuth';

import { 
  ChevronLeft, 
  Layout, 
  List, 
  MessageSquare, 
  FileText, 
  Settings,
  Users,
  Calendar,
  MoreVertical,
  Plus,
  Loader2,
  CheckSquare,
  Search,
  Trash2,
  Package,
  Layers
} from 'lucide-react';
import { cn } from '../../utils/cn';

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const { project, updateProject, deleteProject, isLoading: projLoading, error } = useProjectDetail(id);
  const { tasks, isLoading: tasksLoading, createTask } = useTasks(id);
  const { sprints, createSprint, updateSprint, deleteSprint, startSprint, completeSprint } = useSprints(id);
  const { updateTask, deleteTask } = useTaskMutations();
  const [searchParams, setSearchParams] = useSearchParams();
  const taskIdParam = searchParams.get('taskId');
  
  // Lifted Task Modal State
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskInitialStatus, setTaskInitialStatus] = useState('todo');

  const [selectedTask, setSelectedTask] = useState(null);
  const [taskToEdit, setTaskToEdit] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [sprintForBoard, setSprintForBoard] = useState(null);
  
  // Project Menu State
  const [isProjMenuOpen, setIsProjMenuOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const projMenuRef = React.useRef(null);

  React.useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        navigate('/projects');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [error, navigate]);

  if (error) {
    return (
      <MainLayout>
        <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-6">
          <div className="w-24 h-24 bg-rose-500/10 rounded-md flex items-center justify-center text-rose-500">
            <Trash2 size={48} />
          </div>
          <div>
            <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Project Not Found</h1>
            <p className="max-w-md mx-auto" style={{ color: 'var(--text-secondary)' }}>
              The project you are looking for does not exist or has been deleted.
            </p>
          </div>
          <div className="pt-4">
            <Link to="/projects" className="px-8 py-3 bg-primary text-white rounded-md font-bold shadow-lg shadow-primary/20 hover:scale-105 transition-all">
              Go Back to Projects
            </Link>
          </div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 animate-pulse">
            Redirecting in a moment...
          </p>
        </div>
      </MainLayout>
    );
  }

  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (projMenuRef.current && !projMenuRef.current.contains(event.target)) {
        setIsProjMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleTaskClick = (task) => {
    setSearchParams({ taskId: task._id });
  };

  React.useEffect(() => {
    if (taskIdParam && tasks?.length > 0) {
      const task = tasks.find(t => t._id === taskIdParam);
      if (task) {
        setSelectedTask(task);
        setIsDrawerOpen(true);
      }
    } else if (!taskIdParam) {
      setIsDrawerOpen(false);
      setSelectedTask(null);
    }
  }, [taskIdParam, tasks]);

  const handleTaskEdit = (task) => {
    setTaskToEdit(task);
    setIsEditModalOpen(true);
  };

  const handleOpenAddTask = (status = 'todo') => {
    setTaskInitialStatus(status);
    setTaskToEdit(null);
    setIsTaskModalOpen(true);
  };

  const isManagerOrOwner = project?.owner?._id === currentUser?._id || 
                           currentUser?.role === 'admin' || 
                           currentUser?.role === 'manager';

  const isDeveloper = currentUser?.role === 'developer';

  const tabs = [
    { id: 'overview', icon: FileText, label: 'Overview' },
    { id: 'board', icon: Layout, label: 'Kanban Board' },
    { id: 'tasks', icon: List, label: 'Tasks List' },
    ...(!isDeveloper ? [
      // { id: 'backlog', icon: Package, label: 'Backlog' },
      // { id: 'sprints', icon: Layers, label: 'Sprints' },
    ] : []),
    { id: 'team', icon: Users, label: 'Members' },
    ...(isManagerOrOwner ? [{ id: 'requests', icon: CheckSquare, label: 'Requests' }] : []),
    { id: 'chat', icon: MessageSquare, label: 'Discussion' },
    ...(!isDeveloper ? [{ id: 'settings', icon: Settings, label: 'Settings' }] : []),
  ];

  return (
    <MainLayout>
      <div className="flex flex-col h-full font-sans relative">
        {/* Breadcrumbs & Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center space-x-4">
            <Link 
              to="/projects" 
              className="p-2 rounded-md border transition-all hover:bg-primary/10 hover:text-primary hover:border-primary/20"
              style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
            >
              <ChevronLeft size={20} />
            </Link>
            <div>
              <div className="flex items-center space-x-2 text-xs text-slate-500 uppercase tracking-widest font-bold mb-1">
                <span>Projects</span>
                {/* <span>/</span>
                <span className="text-slate-400">Hub</span> */}
              </div>
              <h1 className="text-lg sm:text-xl lg:text-2xl font-bold line-clamp-1" style={{ color: 'var(--text-primary)' }}>{project?.title || 'Loading...'}</h1>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            {/* <div className="flex -space-x-2 mr-4">
              {(project?.members || []).map((member, i) => (
                <div key={i} className="w-8 h-8 rounded-full border-2 border-[#0f172a] bg-slate-700 overflow-hidden text-[8px] flex items-center justify-center text-white">
                  {member.user?.avatar ? <img src={member.user.avatar} alt="" /> : (member.user?.name || member.name)?.charAt(0)}
                </div>
              ))}
              <button 
                onClick={() => handleOpenAddTask('todo')}
                className="w-8 h-8 rounded-full border-2 border-[#0f172a] bg-primary text-white flex items-center justify-center text-xs font-bold hover:bg-blue-600 transition-all shadow-lg shadow-primary/20"
              >
                <Plus size={14} />
              </button>
            </div> */}
          <div className="flex items-center space-x-3">
            {/* <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors" size={16} />
              <input 
                type="text" 
                placeholder="Search tasks, IDs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-slate-800/80 border border-slate-700/50 text-white pl-9 pr-4 py-2 rounded-md focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all w-48 lg:w-64 text-xs"
              />
            </div> */}
            <div className="h-6 w-[1px] bg-slate-700/50 mx-1"></div>
            {/* <button className="bg-primary hover:bg-blue-600 text-white px-5 py-2 rounded-md font-semibold transition-all shadow-lg shadow-primary/20 text-sm">
              Share
            </button> */}
            <div className="relative" ref={projMenuRef}>
              {/* <button 
                onClick={() => setIsProjMenuOpen(!isProjMenuOpen)}
                className={cn(
                  "p-2 rounded-md border transition-all",
                  isProjMenuOpen ? "bg-slate-700 text-white border-slate-600" : "text-slate-400 hover:text-white bg-slate-800 border-slate-700"
                )}
              >
                <MoreVertical size={20} />
              </button> */}

              {isProjMenuOpen && (
                <div className="absolute top-full right-0 mt-2 w-48 bg-[#0f172a] border border-slate-700 rounded-md shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                  <div className="p-1">
                    <button
                      onClick={() => {
                        setActiveTab('overview');
                        setIsProjMenuOpen(false);
                      }}
                      className="w-full flex items-center space-x-3 px-4 py-2.5 text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-all"
                    >
                      <FileText size={14} />
                      <span>Project Overview</span>
                    </button>
                    {isManagerOrOwner && (
                      <button
                        onClick={() => {
                          setActiveTab('settings');
                          setIsProjMenuOpen(false);
                        }}
                        className="w-full flex items-center space-x-3 px-4 py-2.5 text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-all"
                      >
                        <Settings size={14} />
                        <span>Project Settings</span>
                      </button>
                    )}
                    {isManagerOrOwner && (
                      <button
                        onClick={() => {
                           setIsDeleteModalOpen(true);
                           setIsProjMenuOpen(false);
                        }}
                        className="w-full flex items-center space-x-3 px-4 py-2.5 text-xs font-bold text-rose-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition-all border-t border-slate-800"
                      >
                        <Trash2 size={14} />
                        <span>Delete Project</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center space-x-1 border-b border-slate-700/50 mb-8 overflow-x-auto scrollbar-hide">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium transition-all relative whitespace-nowrap",
                activeTab === tab.id ? "text-primary bg-primary/5" : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
              )}
            >
              <tab.icon size={18} className="mr-2" />
              {tab.label}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className={cn("flex-1 min-h-0", activeTab !== 'board' && "overflow-y-auto custom-scrollbar")}>
          {(projLoading || tasksLoading) ? (
            <div className="h-64 flex items-center justify-center">
              <Loader2 className="animate-spin text-primary" size={40} />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && <ProjectOverview project={project} tasks={tasks} onUpdate={updateProject} />}
              {activeTab === 'board' && (
                <div className="flex flex-col h-full">
                  {sprintForBoard && (
                    <div className="flex items-center justify-between mb-4 bg-primary/5 border border-primary/20 p-3 rounded-md animate-in slide-in-from-top-1 duration-300">
                       <div className="flex items-center space-x-3 text-xs font-black text-primary uppercase tracking-widest">
                          <Layers size={14} />
                          <span>Filtering by: {sprintForBoard.title}</span>
                       </div>
                       <button 
                         onClick={() => setSprintForBoard(null)}
                         className="text-[10px] font-black uppercase text-slate-500 hover:text-white transition-all bg-slate-800 px-3 py-1.5 rounded-md border border-slate-700"
                       >
                         Clear Filter
                       </button>
                    </div>
                  )}
                  <KanbanBoard 
                    projectId={id} 
                    project={project} 
                    onAddTask={handleOpenAddTask} 
                    onTaskClick={handleTaskClick} 
                    searchTerm={searchTerm} 
                    activeSprint={sprintForBoard || sprints.find(s => s.status === 'active')}
                  />
                </div>
              )}
              {activeTab === 'tasks' && (
                <ProjectTasks 
                  projectId={id}
                  tasks={tasks} 
                  onTaskClick={handleTaskClick} 
                  onTaskEdit={handleTaskEdit} 
                  onAddTask={() => handleOpenAddTask('todo')} 
                  onDeleteTask={deleteTask} 
                  searchTerm={searchTerm} 
                  isManagerOrOwner={isManagerOrOwner} 
                  members={project?.members || []}
                  owner={project?.owner}
                />
              )}
              {activeTab === 'backlog' && (
                <BacklogView 
                  projectId={id}
                  tasks={tasks} 
                  sprints={sprints} 
                  projectMembers={project?.members || []}
                  onTaskClick={handleTaskClick} 
                  onUpdateTask={(taskId, data) => updateTask({ taskId, data })}
                  onOpenAddTask={handleOpenAddTask}
                />
              )}
              {activeTab === 'sprints' && (
                <SprintManager 
                  projectId={id}
                  sprints={sprints}
                  tasks={tasks}
                  onCreateSprint={createSprint}
                  onUpdateSprint={updateSprint}
                  onDeleteSprint={deleteSprint}
                  onStartSprint={startSprint}
                  onCompleteSprint={completeSprint}
                  onTaskClick={handleTaskClick}
                  onSprintClick={(sprint) => {
                    setSprintForBoard(sprint);
                    setActiveTab('board');
                  }}
                />
              )}
              {activeTab === 'team' && <ProjectMembers project={project} tasks={tasks} />}
              {activeTab === 'requests' && <ApprovalList projectId={id} project={project} />}
              {activeTab === 'chat' && <Discussion projectId={id} members={project?.members || []} />}
              {activeTab === 'settings' && (
                <ProjectSettings 
                  project={project} 
                  currentUser={currentUser} 
                  onEdit={() => setIsProjectModalOpen(true)}
                />
              )}
              {activeTab !== 'overview' && activeTab !== 'board' && activeTab !== 'tasks' && activeTab !== 'sprints' && activeTab !== 'backlog' && activeTab !== 'team' && activeTab !== 'requests' && activeTab !== 'chat' && activeTab !== 'settings' && (
                <div className="h-64 flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-800 rounded-md text-center">
                   <p className="italic">{tabs.find(t => t.id === activeTab)?.label || 'Feature'} view coming soon</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Create Task Modal */}

        <TaskModal 
          isOpen={isTaskModalOpen}
          onClose={() => setIsTaskModalOpen(false)}
          onCreate={createTask}
          project={project}
          members={project?.members || []}
          initialStatus={taskInitialStatus}
          initialSprintId={activeTab === 'board' ? sprints.find(s => s.status === 'active')?._id : null}
        />

        {/* Edit Task Modal */}
        <TaskModal 
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          editTask={taskToEdit}
          onUpdate={async (id, data) => {
            if (selectedTask?._id === id) {
              setSelectedTask(prev => ({ ...prev, ...data }));
            }
            await updateTask({ taskId: id, data });
          }}
          project={project}
          members={project?.members || []}
        />

        <ProjectModal 
          isOpen={isProjectModalOpen}
          onClose={() => setIsProjectModalOpen(false)}
          onUpdate={(id, data) => updateProject(data)}
          editProject={project}
        />

        <DeleteProjectModal 
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={async () => {
            try {
              await deleteProject();
              navigate('/projects');
            } catch (err) {
              console.error('Failed to delete project:', err);
            }
          }}
          projectName={project?.title}
        />

        <TaskDetailDrawer 
          isOpen={isDrawerOpen}
          onClose={() => {
            setSearchParams({});
            setActiveTab('tasks');
          }}
          task={selectedTask}
          members={project?.members || []}
          sprints={sprints}
          onEdit={handleTaskEdit}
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
      </div>
    </MainLayout>
  );
};

export default ProjectDetail;
