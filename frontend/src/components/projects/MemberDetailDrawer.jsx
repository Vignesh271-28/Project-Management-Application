import React from 'react';
import { 
  X, 
  Mail, 
  Shield, 
  Calendar, 
  Clock, 
  CheckCircle, 
  Info, 
  Layout, 
  Activity,
  User as UserIcon,
  Check
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../../utils/cn';

const MemberDetailDrawer = ({ isOpen, onClose, member, project, tasks = [], allUsers = [] }) => {
  if (!member) return null;

  // Filter tasks assigned to this specific member in this project
  const memberTasks = tasks.filter(task => 
    task.assignees?.some(a => (a._id || a) === member._id) || 
    (task.accountable?._id || task.accountable) === member._id
  );

  const completedTasks = memberTasks.filter(t => t.status === 'done').length;
  const progress = memberTasks.length > 0 ? Math.round((completedTasks / memberTasks.length) * 100) : 0;

  // Find joining date and project role info
  const projectMemberInfo = project?.members?.find(m => (m.user?._id || m.user) === member._id);
  const joinedAt = projectMemberInfo?.joinedAt;
  
  // Map internal roles to display roles (Admin, Manager, Developer)
  const getDisplayRole = () => {
    // Cross-reference with all users to get global role
    const globalUser = allUsers.find(user => user._id === (member._id || member));
    const rawRole = globalUser?.role || member.role || projectMemberInfo?.role || '';
    const normalized = rawRole.toLowerCase();
    
    if (normalized.includes('admin') || (member._id || member) === (project?.owner?._id || project?.owner)) return 'Admin';
    if (normalized.includes('manager')) return 'Manager';
    return 'Developer';
  };

  const displayRole = getDisplayRole();

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      {/* Drawer */}
      <div className={cn(
        "fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-[120] transition-transform duration-500 ease-in-out transform border-l border-slate-200 font-sans",
        isOpen ? "translate-x-0" : "translate-x-full"
      )}>
        <div className="flex flex-col h-full relative overflow-hidden">
          {/* Subtle Decorative elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[100px] -mr-32 -mt-32 pointer-events-none" />

          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/50 relative z-10">
            <h2 className="text-xl font-bold text-black flex items-center space-x-3">
              <UserIcon className="text-primary" size={20} />
              <span>{displayRole} Profile</span>
            </h2>
            <button 
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-black hover:bg-slate-200 rounded-md transition-all active:scale-90"
            >
              <X size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar relative z-10 pb-20">
            {/* Profile Hero Section */}
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="relative group">
                <div className="absolute inset-0 bg-primary/20 rounded-md blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="w-24 h-24 rounded-md bg-white border-2 border-slate-200 overflow-hidden flex items-center justify-center text-3xl font-bold text-primary shadow-xl relative z-10 transition-transform duration-500 group-hover:scale-105 group-hover:rotate-3">
                  {member.avatar ? (
                    <img src={member.avatar} alt={member.name} className="w-full h-full object-cover" />
                  ) : (
                    member.name?.charAt(0)
                  )}
                </div>
                {member.isVerified && (
                  <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1.5 rounded-full border-4 border-white shadow-lg z-20" title="Verified Member">
                    <CheckCircle size={14} fill="currentColor" className="text-emerald-900/20" />
                  </div>
                )}
              </div>
              <div>
                <h3 className="text-2xl font-bold text-black tracking-tight">{member.name}</h3>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <span className="px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest px-4">
                  {displayRole}
                </span>
              </div>
            </div>

            {/* Detailed Info Section */}
            <div className="space-y-6">
              <div className="flex items-center space-x-3 px-1">
                <Info size={16} className="text-primary" />
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Detail Information</h4>
              </div>
              
              <div className="bg-white rounded-md border border-slate-100 overflow-hidden shadow-sm">
                <div className="p-4 flex items-center justify-between border-b border-slate-50">
                   <div className="flex items-center space-x-3 text-slate-400">
                     <Mail size={16} />
                     <span className="text-[11px] font-bold uppercase tracking-wider">Email Address</span>
                   </div>
                   <span className="text-xs text-black font-semibold truncate max-w-[180px]">{member.email}</span>
                </div>
                <div className="p-4 flex items-center justify-between">
                   <div className="flex items-center space-x-3 text-slate-400">
                     <Calendar size={16} />
                     <span className="text-[11px] font-bold uppercase tracking-wider">Member Since</span>
                   </div>
                   <span className="text-xs text-black font-semibold">
                     {joinedAt ? format(new Date(joinedAt), 'MMM dd, yyyy') : format(new Date(member.createdAt || Date.now()), 'MMM dd, yyyy')}
                   </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default MemberDetailDrawer;
