import React, { useState } from 'react';
import { Trash2, AlertTriangle, Loader2, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useProjects } from '../../hooks/useProjects';
import { cn } from '../../utils/cn';

const ProjectSettings = ({ project, currentUser, onEdit }) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const navigate = useNavigate();
  const { updateProject } = useProjects({ fetchOnMount: false });

  const handleStatusToggle = async () => {
    try {
      setIsUpdating(true);
      const newStatus = project.status === 'inactive' ? 'active' : 'inactive';
      await updateProject({ 
        projectId: project._id, 
        projectData: { status: newStatus } 
      });
      // Small delay to allow state to settle
      setTimeout(() => {
        setIsUpdating(false);
      }, 500);
    } catch (error) {
      console.error('Failed to update project status:', error);
      setIsUpdating(false);
    }
  };

  const isAdmin = currentUser?.role === 'admin';
  const isManager = currentUser?.role === 'manager';
  const isOwner = project.owner?._id === currentUser?._id || project.owner === currentUser?._id;
  
  const canEdit = isAdmin || isOwner || isManager;
  const canManageStatus = isAdmin || isOwner;

  return (
  
    <div className="max-w-4xl mx-auto space-y-8 font-sans pb-20">
      {/* General Settings */}
      <div className="rounded-md border p-8 shadow-sm relative overflow-hidden" 
           style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
        <h2 className="text-xl font-bold mb-6 flex items-center relative z-10" style={{ color: 'var(--text-primary)' }}>
          <Settings className="mr-3 text-primary" />
          General Settings
        </h2>
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 p-6 rounded-md border border-dashed"
             style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--subtle-bg)' }}>
          <div>
            <h3 className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Project Details</h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Modify project title, description, timelines, and status.
            </p>
          </div>
          
          <button
            onClick={onEdit}
            disabled={!canEdit}
            className="px-6 py-3 bg-primary hover:bg-blue-600 text-white rounded-md font-bold transition-all flex items-center whitespace-nowrap shadow-lg shadow-primary/20 disabled:opacity-50"
          >
            Edit Project Details
          </button>
        </div>
      </div>

      {/* Project Lifecycle Zone */}
      <div className="rounded-md border p-8 shadow-sm relative overflow-hidden"
           style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
        
        <div className={cn(
          "border rounded-md p-6 relative z-10 transition-colors",
          project.status === 'inactive' ? "border-emerald-100 bg-emerald-50/20" : "border-amber-100 bg-amber-50/20"
        )}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="max-w-md">
              <h3 className={cn(
                "font-bold mb-1",
                project.status === 'inactive' ? "text-emerald-600" : "text-amber-600"
              )}>
                {project.status === 'inactive' ? 'Reactivate Project' : 'Inactivate Project'}
              </h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                {project.status === 'inactive' 
                  ? 'This project is currently inactive. Reactivating it will make it visible in dashboards and allow team members to log time and update tasks.'
                  : 'Inactivating a project will hide it from active dashboards and prevent new time logs or task updates, but all data will be preserved for future reference.'
                }
              </p>
            </div>
            
            {canManageStatus ? (
              <button
                onClick={handleStatusToggle}
                disabled={isUpdating}
                className={cn(
                  "px-6 py-3 rounded-md font-bold transition-all flex items-center whitespace-nowrap shadow-sm border active:scale-95",
                  project.status === 'inactive' 
                    ? "bg-white text-emerald-600 border-emerald-200 hover:bg-emerald-600 hover:text-white hover:border-emerald-600" 
                    : "bg-white text-amber-600 border-amber-200 hover:bg-amber-600 hover:text-white hover:border-amber-600"
                )}
              >
                {isUpdating ? <Loader2 size={18} className="animate-spin mr-2" /> : <AlertTriangle size={18} className="mr-2" />}
                {isUpdating ? 'Updating...' : (project.status === 'inactive' ? 'Reactivate Project' : 'Inactivate Project')}
              </button>
            ) : (
              <div className="px-5 py-3 bg-slate-50 border border-slate-200 text-slate-400 rounded-md text-xs font-bold uppercase tracking-wider italic">
                Only Admins or the Project Owner can change project status
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    
  );
};

export default ProjectSettings;
