import React, { useState } from 'react';
import MainLayout from '../../components/layout/MainLayout';
import ProjectCard from '../../components/projects/ProjectCard';
import ProjectModal from '../../components/projects/ProjectModal';
import DeleteProjectModal from '../../components/projects/DeleteProjectModal';
import { useProjects } from '../../hooks/useProjects';
import { 
  Plus, 
  Search, 
  Filter, 
  Grid, 
  List,
  Loader2,
  FolderOpen
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';

const Projects = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [view, setView] = useState('list');
  const [showArchived, setShowArchived] = useState(false);
  const { projects, isLoading, error, createProject, updateProject, deleteProject, refreshProjects } = useProjects({ 
    params: { includeInactive: showArchived } 
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState(null);
  
  // Delete State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState(null);

  const canCreateProject = ['admin', 'manager'].includes(currentUser?.role);

  const handleArchiveToggle = (e) => {
    const newVal = e.target.checked;
    setShowArchived(newVal);
    refreshProjects({ includeInactive: newVal });
  };

  const handleCreateProject = async (projectData) => {
    try {
      await createProject(projectData);
    } catch (err) {
      console.error('Failed to create project:', err);
    }
  };

  const handleUpdateProject = async (projectId, projectData) => {
    try {
      await updateProject({ projectId, projectData });
    } catch (err) {
      console.error('Failed to update project:', err);
    }
  };

  const handleDeleteClick = (project) => {
    setProjectToDelete(project);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!projectToDelete) return;
    try {
      await deleteProject(projectToDelete._id);
      setIsDeleteModalOpen(false);
      setProjectToDelete(null);
    } catch (err) {
      console.error('Failed to delete project:', err);
    }
  };

  const handleEditClick = (project) => {
    navigate(`/projects/${project._id}`);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setProjectToEdit(null);
  };

  const filteredProjects = projects.filter(p => 
    p.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <MainLayout>
      <div className="space-y-8 font-sans">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold flex items-center" style={{ color: 'var(--text-primary)' }}>
              <FolderOpen className="mr-3 text-primary" size={32} />
              Projects
            </h1>
          </div>
          {canCreateProject && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className="bg-primary hover:bg-blue-600 text-white px-6 py-2.5 rounded-md font-semibold transition-all shadow-lg shadow-primary/20 flex items-center"
            >
              <Plus size={18} className="mr-2" />
              New Project
            </button>
          )}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-md border" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input 
              type="text" 
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border text-[13px] pl-10 pr-4 py-2.5 rounded-md focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
              style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-4">
            {/* Archive Toggle */}
            {currentUser?.role === 'admin' && (
              <label className="flex items-center cursor-pointer group">
                <div className="relative">
                  <input 
                    type="checkbox" 
                    className="sr-only" 
                    checked={showArchived}
                    onChange={handleArchiveToggle}
                  />
                  <div className={cn(
                    "block w-10 h-6 rounded-full transition-colors",
                    showArchived ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"
                  )}></div>
                  <div className={cn(
                    "absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform",
                    showArchived ? "translate-x-4" : "translate-x-0"
                  )}></div>
                </div>
                <span className="ml-3 text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-primary transition-colors">Show inactive</span>
              </label>
            )}

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-2 hidden sm:block"></div>
            <div className="flex p-1 rounded-md border" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
           
              <button 
                onClick={() => setView('list')}
                className={cn(
                  "p-2 rounded-md transition-all",
                  view === 'list' ? "bg-primary text-white shadow-md" : "text-slate-500 hover:text-slate-300"
                )}
              >
                <List size={18} />
              </button>
                 <button 
                onClick={() => setView('grid')}
                className={cn(
                  "p-2 rounded-md transition-all",
                  view === 'grid' ? "bg-primary text-white shadow-md" : "text-slate-500 hover:text-slate-300"
                )}
              >
                <Grid size={18} />
              </button>
            </div>
            {/* <button className="flex items-center text-slate-400 hover:text-white bg-slate-800 px-4 py-2 rounded-md border border-slate-700 transition-all">
              <Filter size={18} className="mr-2" />
              Filter
            </button> */}
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="animate-spin mb-4 text-primary" size={40} />
            <p>Loading projects...</p>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-8 rounded-md text-center">
            <p>Error loading projects. Please try again later.</p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-20 rounded-md border border-dashed" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
            <FolderOpen className="mx-auto text-slate-600 mb-4" size={48} />
            <h3 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>No projects found</h3>
            <p className="mt-2" style={{ color: 'var(--text-secondary)' }}>{canCreateProject ? 'Get started by creating your first project.' : 'You have not been added to any projects yet.'}</p>
            {canCreateProject && (
              <button 
                onClick={() => setIsModalOpen(true)}
                className="mt-6 text-primary hover:underline font-semibold"
              >
                Create New Project
              </button>
            )}
          </div>
        ) : (
          <div className={cn(
            "grid gap-6",
            view === 'grid' ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"
          )}>
            {filteredProjects.map((project) => (
              <ProjectCard 
                key={project._id} 
                project={project} 
                onEdit={handleEditClick}
                onDelete={handleDeleteClick}
              />
            ))}
          </div>
        )}

        <ProjectModal 
          isOpen={isModalOpen}
          onClose={closeModal}
          onCreate={handleCreateProject}
          onUpdate={handleUpdateProject}
          editProject={projectToEdit}
        />

        <DeleteProjectModal 
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={confirmDelete}
          projectName={projectToDelete?.title}
        />
      </div>
    </MainLayout>
  );
};

export default Projects;
