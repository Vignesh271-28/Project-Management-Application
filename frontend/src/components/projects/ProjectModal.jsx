import React, { useState, useEffect } from 'react';
import { X, FolderPlus, Tag, Calendar, UserPlus, Info, User } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useAuth } from '../../hooks/useAuth';
import { useTeam } from '../../hooks/useTeam';

const ProjectModal = ({ isOpen, onClose, onCreate, onUpdate, editProject = null }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'planning',
    priority: 'medium',
    tags: '',
    startDate: '',
    dueDate: '',
    owner: '',
  });

  const { user: currentUser } = useAuth();
  const { data: users } = useTeam();

  const isAdmin = currentUser?.role === 'admin';
  const managers = users?.filter(u => u.role === 'manager' || u.role === 'admin') || [];

  useEffect(() => {
    if (editProject) {
      setFormData({
        title: editProject.title || '',
        description: editProject.description || '',
        status: editProject.status || 'planning',
        priority: editProject.priority || 'medium',
        tags: Array.isArray(editProject.tags) ? editProject.tags.join(', ') : '',
        startDate: editProject.startDate ? new Date(editProject.startDate).toISOString().split('T')[0] : '',
        dueDate: editProject.dueDate ? new Date(editProject.dueDate).toISOString().split('T')[0] : '',
        owner: editProject.owner?._id || editProject.owner || '',
      });
    } else if (isOpen) {
      setFormData({
        title: '',
        description: '',
        status: 'planning',
        priority: 'medium',
        tags: '',
        startDate: '',
        dueDate: '',
        owner: currentUser?._id || '',
      });
    }
  }, [editProject, isOpen, currentUser]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      tags: formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag !== ''),
      owner: isAdmin ? formData.owner : undefined,
    };

    if (editProject) {
      onUpdate(editProject._id, data);
    } else {
      onCreate(data);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl rounded-md border shadow-2xl overflow-hidden font-sans" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center text-primary">
              <FolderPlus size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{editProject ? 'Edit Project' : 'Create New Project'}</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{editProject ? 'Update current project details' : 'Launch a new workspace for your team'}</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 rounded-md transition-all hover:bg-rose-500/10 hover:text-rose-500"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X size={24} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
          <div className="space-y-4">
            <div>
              <label className="flex items-center text-sm font-bold mb-2" style={{ color: 'var(--text-secondary)' }}>
                <Info size={16} className="mr-2 text-primary" />
                Project Title
              </label>
              <input 
                type="text" 
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full border px-4 py-3 rounded-md focus:ring-2 focus:ring-primary outline-none transition-all"
                style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                placeholder="e.g. Design System Refactor"
              />
            </div>

            <div>
              <label className="flex items-center text-sm font-bold mb-2" style={{ color: 'var(--text-secondary)' }}>
                <Tag size={16} className="mr-2 text-primary" />
                Description
              </label>
              <textarea 
                rows="3"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full border px-4 py-3 rounded-md focus:ring-2 focus:ring-primary outline-none transition-all resize-none"
                style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                placeholder="Describe the project goals and scope..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold mb-2" style={{ color: 'var(--text-secondary)' }}>Status</label>
                <select 
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full border px-4 py-3 rounded-md focus:ring-2 focus:ring-primary outline-none transition-all"
                  style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                >
                  <option value="planning">📅 Planning</option>
                  <option value="active">⚡ Active</option>
                  <option value="on-hold">⏸️ On Hold</option>
                  <option value="completed">✅ Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold mb-2" style={{ color: 'var(--text-secondary)' }}>Priority</label>
                <select 
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full border px-4 py-3 rounded-md focus:ring-2 focus:ring-primary outline-none transition-all"
                  style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="flex items-center text-sm font-bold mb-2" style={{ color: 'var(--text-secondary)' }}>
                  <Calendar size={16} className="mr-2 text-primary" />
                  Start Date
                </label>
                <input 
                  type="date" 
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="w-full border px-4 py-3 rounded-md focus:ring-2 focus:ring-primary outline-none transition-all"
                  style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                />
              </div>

              <div>
                <label className="flex items-center text-sm font-bold mb-2" style={{ color: 'var(--text-secondary)' }}>
                  <Calendar size={16} className="mr-2 text-primary" />
                  End Date
                </label>
                <input 
                  type="date" 
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="w-full border px-4 py-3 rounded-md focus:ring-2 focus:ring-primary outline-none transition-all"
                  style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                />
              </div>
            </div>

            <div>
              <label className="flex items-center text-sm font-bold mb-2" style={{ color: 'var(--text-secondary)' }}>
                <Tag size={16} className="mr-2 text-primary" />
                Tags (comma separated)
              </label>
              <input 
                type="text" 
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                className="w-full border px-4 py-3 rounded-md focus:ring-2 focus:ring-primary outline-none transition-all"
                style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                placeholder="e.g. frontend, high-priority, v2.0"
              />
            </div>

            {isAdmin && (
              <div className="space-y-3">
                <label className="flex items-center text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>
                  <User size={16} className="mr-2 text-primary" />
                  Project Manager
                </label>
                <select 
                  value={formData.owner}
                  onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                  className="w-full border px-4 py-3 rounded-md focus:ring-2 focus:ring-primary outline-none transition-all"
                  style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                >
                  <option value="">Select a Manager</option>
                  {managers.map(manager => (
                    <option key={manager._id} value={manager._id}>
                      {manager.name} ({manager.role})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] mt-2 ml-1 italic" style={{ color: 'var(--text-secondary)' }}>Only Admins can assign or change managers for a project.</p>
              </div>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="p-6 border-t flex justify-end space-x-4" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
          <button 
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-md font-semibold hover:text-rose-500 transition-all"
            style={{ color: 'var(--text-secondary)' }}
          >
            Cancel
          </button>
          <button 
            onClick={handleSubmit}
            className="px-8 py-2.5 rounded-md bg-primary hover:bg-blue-600 text-white font-bold transition-all shadow-lg shadow-primary/20"
          >
            {editProject ? 'Save Changes' : 'Create Project'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProjectModal;
