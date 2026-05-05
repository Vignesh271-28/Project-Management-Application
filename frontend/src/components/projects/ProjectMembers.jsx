import React, { useState } from 'react';
import { 
  Users, 
  UserPlus, 
  UserMinus, 
  Shield, 
  ShieldCheck, 
  Search,
  Loader2,
  X,
  Mail,
  MoreVertical
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { useTeam } from '../../hooks/useTeam';
import API from '../../services/api';
import { useDispatch } from 'react-redux';
import { fetchProjectById } from '../../store/slices/projectSlice';
import { useAuth } from '../../hooks/useAuth';
import MemberDetailDrawer from './MemberDetailDrawer';

const ProjectMembers = ({ project, tasks = [] }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addingUser, setAddingUser] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [isRemoving, setIsRemoving] = useState(false);
  
  const { data: allUsers = [], isLoading: usersLoading } = useTeam();
  const dispatch = useDispatch();
  const { user: currentUser } = useAuth();

  if (!project) return null;

  const isManagerOrOwner = project.owner?._id === currentUser?._id || 
                           project.owner === currentUser?._id ||
                           ['admin', 'manager'].includes(currentUser?.role);

  const handleAddMember = async (userId) => {
    setAddingUser(userId);
    try {
      await API.post(`/projects/${project._id}/members`, { userId, role: 'member' });
      dispatch(fetchProjectById(project._id));
      setIsAddModalOpen(false);
    } catch (err) {
      console.error('Failed to add member:', err);
    } finally {
      setAddingUser(null);
    }
  };

  const handleRemoveMember = async () => {
    if (!memberToRemove) return;
    setIsRemoving(true);
    try {
      await API.delete(`/projects/${project._id}/members/${memberToRemove}`);
      dispatch(fetchProjectById(project._id));
      setMemberToRemove(null);
    } catch (err) {
      console.error('Failed to remove member:', err);
    } finally {
      setIsRemoving(false);
    }
  };

  const handleMemberClick = (member) => {
    setSelectedMember(member);
    setIsDrawerOpen(true);
  };

  const currentMemberIds = project.members
    .filter(m => m.user)
    .map(m => m.user._id || m.user);
  const availableUsers = allUsers.filter(u => !currentMemberIds.includes(u._id) && u._id !== project.owner?._id);

  const filteredAvailable = availableUsers.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Map internal roles to display roles (Admin, Manager, Developer)
  const getDisplayRole = (u, projectMemberRole) => {
    const globalUser = allUsers.find(user => user._id === (u?._id || u));
    const rawRole = globalUser?.role || u?.role || projectMemberRole || 'developer';
    const normalized = rawRole.toLowerCase();
    
    if (normalized.includes('admin')) return 'Admin';
    if (normalized.includes('manager')) return 'Manager';
    return 'Developer';
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header & Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-black mb-2" style={{ color: 'var(--text-primary)' }}>Project Team</h2>
          {/* <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{project.members.length} Members Active</span>
          </div> */}
        </div>
        {isManagerOrOwner && (
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center justify-center space-x-2 bg-black hover:bg-slate-800 text-white px-6 py-4 rounded-md font-bold transition-all shadow-xl active:scale-95 group"
          >
            <UserPlus size={20} className="group-hover:rotate-12 transition-transform" />
            <span>Add Team Member</span>
          </button>
        )}
      </div>

      {/* Members Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Member Cards */}
        {project.members.map((member, i) => (
          member.user && (
            <div 
              key={i} 
              onClick={() => handleMemberClick(member.user)}
              className="border p-6 rounded-md hover:border-primary/40 hover:bg-primary/5 transition-all group relative cursor-pointer active:scale-[0.98] shadow-sm overflow-hidden"
              style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
            >
                {(isManagerOrOwner && member.user._id !== project.owner?._id) && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setMemberToRemove(member.user._id || member.user);
                    }}
                  className="absolute top-4 right-4 p-2.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-md transition-all opacity-0 group-hover:opacity-100 z-10"
                  title="Remove Member"
                >
                  <UserMinus size={18} />
                </button>
              )}

              <div className="flex items-center space-x-4 mb-4">
                <div className="w-14 h-14 rounded-md bg-white border border-slate-100 overflow-hidden flex items-center justify-center text-slate-400 font-bold group-hover:border-primary/40 transition-all shadow-sm flex-shrink-0">
                  {member.user?.avatar ? <img src={member.user.avatar} alt="" className="w-full h-full object-cover" /> : member.user?.name?.charAt(0)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-2">
                    <div className="font-extrabold group-hover:text-primary transition-colors text-sm truncate" style={{ color: 'var(--text-primary)' }}>{member.user?.name}</div>
                    {(member.user?._id || member.user) === project.owner?._id && (
                      <span className="bg-primary/10 text-primary text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-tighter shrink-0 border border-primary/20">Project Manager</span>
                    )}
                  </div>
                  <div className="mt-1">

                    <span className={cn(
                      "text-[9px] font-black uppercase tracking-[0.15em] px-2.5 py-1 rounded-md border",
                      getDisplayRole(member.user, member.role).toLowerCase() === 'admin' ? "text-rose-500 bg-rose-50 border-rose-100" :
                      getDisplayRole(member.user, member.role).toLowerCase() === 'manager' ? "text-amber-600 bg-amber-50 border-amber-100" :
                      "text-blue-600 bg-blue-50 border-blue-100"
                    )}>
                      {getDisplayRole(member.user, member.role)}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center text-slate-400 text-[11px] font-bold uppercase tracking-wider truncate pt-4 border-t border-slate-50">
                <Mail size={12} className="mr-2 flex-shrink-0" />
                <span className="truncate">{member.user?.email}</span>
              </div>
            </div>
          )
        ))}
      </div>

      {/* Add Member Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="border w-full max-w-md rounded-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
            <div className="p-6 border-b flex items-center justify-between" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
              <div>
                <h3 className="text-xl font-black" style={{ color: 'var(--text-primary)' }}>New Member</h3>
                <p className="text-slate-400 text-[9px] font-black uppercase tracking-[0.15em] mt-0.5 italic">Expanding project intelligence</p>
              </div>
              <button 
                onClick={() => {
                  setIsAddModalOpen(false);
                  setSearchTerm('');
                }}
                className="p-2 text-slate-300 hover:text-black hover:bg-slate-50 rounded-md transition-all"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              <div className="relative mb-6">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full border-2 rounded-md py-2.5 pl-11 pr-4 transition-all shadow-inner font-bold placeholder:text-slate-400 text-xs"
                  style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                />
              </div>

              <div className="max-h-[300px] overflow-y-auto custom-scrollbar space-y-2 pr-1">
                {usersLoading ? (
                  <div className="py-8 flex flex-col items-center justify-center text-slate-200">
                    <Loader2 className="animate-spin mb-3" size={32} />
                    <span className="text-[9px] font-black uppercase tracking-[0.2em]">Querying Directory...</span>
                  </div>
                ) : filteredAvailable.length > 0 ? (
                  filteredAvailable.map((user) => (
                    <button
                      key={user._id}
                      onClick={() => handleAddMember(user._id)}
                      disabled={addingUser === user._id}
                      className="w-full flex items-center justify-between p-3 rounded-md border transition-all group mb-1 last:mb-0 shadow-sm active:scale-[0.98]"
                      style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)' }}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-md bg-slate-100 flex items-center justify-center text-slate-400 font-bold overflow-hidden shadow-inner border border-slate-200 group-hover:border-black transition-all">
                          {user.avatar ? <img src={user.avatar} alt="" className="w-full h-full object-cover" /> : user.name?.charAt(0)}
                        </div>
                        <div className="text-left">
                          <div className="text-black font-extrabold group-hover:text-primary transition-colors text-xs">{user.name}</div>
                          <div className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{user.email}</div>
                        </div>
                      </div>
                      <div className="p-2 rounded-md bg-slate-50 group-hover:bg-black group-hover:text-white transition-all text-slate-300">
                        {addingUser === user._id ? (
                          <Loader2 className="animate-spin" size={16} />
                        ) : (
                          <UserPlus size={16} />
                        )}
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="py-12 text-center text-slate-200 border-2 border-dashed border-slate-50 rounded-md">
                    <p className="text-[9px] font-black uppercase tracking-[0.15em] italic">No compatible matches found</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Remove Confirmation Modal */}
      {memberToRemove && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[110] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="border border-rose-100 w-full max-w-sm rounded-md shadow-2xl p-8 text-center animate-in zoom-in-95 duration-300 overflow-hidden" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
            <div className="w-16 h-16 bg-rose-50 rounded-md flex items-center justify-center text-rose-500 mx-auto mb-6">
              <UserMinus size={32} />
            </div>
            <h3 className="text-xl font-black mb-2" style={{ color: 'var(--text-primary)' }}>Terminate Access?</h3>
            <p className="text-slate-500 text-xs font-medium mb-8 leading-relaxed px-2">
              Are you certain you wish to remove this member? This will immediately revoke their access to project data and history.
            </p>
            <div className="flex space-x-3">
              <button 
                onClick={() => setMemberToRemove(null)}
                className="flex-1 bg-slate-50 hover:bg-slate-100 text-slate-500 py-3 rounded-md font-bold transition-all active:scale-95 border border-slate-100 text-sm"
              >
                Cancel
              </button>
              <button 
                onClick={handleRemoveMember}
                disabled={isRemoving}
                className="flex-[1.5] bg-rose-600 hover:bg-rose-700 text-white py-3 rounded-md font-bold transition-all shadow-xl shadow-rose-600/20 active:scale-95 flex items-center justify-center text-sm"
              >
                {isRemoving ? <Loader2 size={20} className="animate-spin" /> : 'Confirm Removal'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Member Stats/Detail Drawer */}
      <MemberDetailDrawer 
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        member={selectedMember}
        project={project}
        tasks={tasks}
        allUsers={allUsers}
      />
    </div>
  );
};

export default ProjectMembers;
