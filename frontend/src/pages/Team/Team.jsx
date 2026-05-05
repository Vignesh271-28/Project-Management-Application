import React, { useState, useEffect, useRef } from 'react';
import MainLayout from '../../components/layout/MainLayout';
import { useTeam } from '../../hooks/useTeam';
import { 
  Users, 
  Search, 
  Mail, 
  Shield, 
  ExternalLink, 
  BadgeCheck,
  MoreVertical,
  UserPlus,
  Loader2,
  Clock,
  Edit2,
  Trash2,
  X,
  AlertTriangle
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { format } from 'date-fns';
import { useAuth } from '../../hooks/useAuth';

const Team = () => {
  const { user: currentUser } = useAuth();
  const { data: team, isLoading, updateUser, deleteUser, isUpdating, isDeleting } = useTeam();
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  
  const [activeMenu, setActiveMenu] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);
  
  const menuRef = useRef(null);
  const menuRefMobile = useRef(null);
  const isAdmin = currentUser?.role === 'admin';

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

  const filteredTeam = (team || []).filter(member => {
    const matchesSearch = member.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         member.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || member.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const roleColors = {
    admin: 'text-rose-400 bg-rose-400/10 border-rose-400/20',
    manager: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
    developer: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
    viewer: 'text-slate-400 bg-slate-400/10 border-slate-400/20',
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      name: formData.get('name'),
      email: formData.get('email'),
      role: formData.get('role'),
    };
    
    try {
      await updateUser({ id: editingUser._id, data });
      setEditingUser(null);
    } catch (err) {
      console.error('Failed to update user:', err);
    }
  };

  const handleDeleteUser = async () => {
    try {
      await deleteUser(deletingUser._id);
      setDeletingUser(null);
    } catch (err) {
      console.error('Failed to delete user:', err);
    }
  };

  return (
    <MainLayout>
      <div className="space-y-8 font-sans pb-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold flex items-center" style={{ color: 'var(--text-primary)' }}>
              <Users className="mr-3 text-primary" size={32} />
             Employees
            </h1>
            <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>Manage and collaborate with all platform members.</p>
          </div>
          
          <div className="flex items-center space-x-3">
             <div className="border px-4 py-2 rounded-md flex items-center" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
               <span className="text-xs font-bold uppercase tracking-widest mr-2" style={{ color: 'var(--text-secondary)' }}>Total:</span>
               <span className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{team?.length || 0}</span>
             </div>
             {/* <button className="bg-primary hover:bg-blue-600 text-white px-6 py-2.5 rounded-md font-bold transition-all shadow-lg shadow-primary/20 flex items-center h-full">
              <UserPlus size={18} className="mr-2" />
              Invite
            </button> */}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors" size={20} />
            <input 
              type="text" 
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border pl-12 pr-4 py-3.5 rounded-md focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all shadow-xl"
              style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="flex items-center border rounded-md px-2 p-1.5 shadow-xl overflow-x-auto scrollbar-hide" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
            {['all', 'admin', 'manager', 'developer'].map((role) => (
              <button
                key={role}
                onClick={() => setRoleFilter(role)}
                className={cn(
                  "px-6 py-2 rounded-md text-xs font-bold capitalize transition-all",
                  roleFilter === role ? "bg-primary text-white shadow-lg" : "hover:bg-primary/10"
                )}
                style={{ color: roleFilter === role ? 'white' : 'var(--text-secondary)' }}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {/* Team Table */}
        {isLoading ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-500">
            <Loader2 className="animate-spin mb-2" size={32} />
            <p className="italic">Loading team members...</p>
          </div>
        ) : (
          <div className="rounded-md border shadow-2xl overflow-hidden" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
            {/* Desktop Table */}
            <div className="overflow-x-auto hidden md:block">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Member</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Email Address</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-center">Role</th>
                    {isAdmin && <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                  {filteredTeam.map((member) => (
                    <tr 
                      key={member._id}
                      className="group transition-all hover:bg-primary/[0.02]"
                    >
                      <td className="px-8 py-5">
                        <div className="flex items-center space-x-4">
                          <div className="relative">
                            <div className="w-12 h-12 rounded-md border-2 overflow-hidden flex items-center justify-center transition-all group-hover:shadow-lg group-hover:scale-105" 
                              style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                              {member.avatar ? (
                                <img src={member.avatar} alt={member.name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="text-lg font-bold text-primary">
                                  {member.name[0]}
                                </div>
                              )}
                            </div>
                            {member.isVerified && (
                              <div className="absolute -bottom-1 -right-1 bg-primary text-white p-0.5 rounded-md border-2" style={{ borderColor: 'var(--card-bg)' }}>
                                <BadgeCheck size={12} />
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-sm tracking-tight" style={{ color: 'var(--text-primary)' }}>{member.name}</div>
                            <div className="text-[10px] font-medium text-slate-500 mt-0.5">Joined {format(new Date(member.createdAt || Date.now()), 'MMM yyyy')}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                          <Mail size={14} className="mr-2 opacity-50" />
                          {member.email}
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex justify-center">
                          <div className={cn(
                            "px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-[0.15em] border shadow-sm",
                            roleColors[member.role] || roleColors.viewer
                          )}>
                            {member.role}
                          </div>
                        </div>
                      </td>
                      {isAdmin && (
                        <td className="px-8 py-5 text-right">
                          <div className="relative inline-block text-left" ref={activeMenu === member._id ? menuRef : null}>
                            <button 
                              onClick={() => setActiveMenu(activeMenu === member._id ? null : member._id)}
                              className={cn(
                                "p-2 rounded-md transition-all border",
                                activeMenu === member._id 
                                  ? "text-primary bg-primary/10 border-primary/20" 
                                  : "text-slate-400 hover:text-primary hover:bg-primary/10 border-transparent hover:border-primary/20"
                              )}
                            >
                              <MoreVertical size={18} />
                            </button>
                            
                            {activeMenu === member._id && (
                              <div 
                                className="absolute right-0 top-full mt-2 w-44 rounded-md shadow-2xl overflow-hidden z-[100] animate-in fade-in slide-in-from-top-2 duration-200 border"
                                style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                              >
                                <div className="p-1.5 space-y-0.5">
                                  <button 
                                    onClick={() => {
                                      setEditingUser(member);
                                      setActiveMenu(null);
                                    }}
                                    className="w-full px-4 py-2.5 text-left text-xs font-bold rounded-md flex items-center transition-all hover:bg-primary/10"
                                    style={{ color: 'var(--text-primary)' }}
                                  >
                                    <Edit2 size={14} className="mr-3 text-primary" />
                                    Edit Profile
                                  </button>
                                  <div className="h-px mx-2 my-1" style={{ backgroundColor: 'var(--border-color)' }} />
                                  <button 
                                    onClick={() => {
                                      setDeletingUser(member);
                                      setActiveMenu(null);
                                    }}
                                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-rose-500 rounded-md flex items-center transition-all hover:bg-rose-500/10"
                                  >
                                    <Trash2 size={14} className="mr-3" />
                                    Remove Member
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Layout */}
            <div className="md:hidden divide-y" style={{ borderColor: 'var(--border-color)' }}>
              {filteredTeam.map((member) => (
                <div key={member._id} className="p-4 flex items-center gap-4">
                  <div className="relative shrink-0">
                    <div className="w-10 h-10 rounded-md border overflow-hidden flex items-center justify-center" 
                      style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                      {member.avatar ? (
                        <img src={member.avatar} alt={member.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-sm font-bold text-primary">{member.name[0]}</div>
                      )}
                    </div>
                    {member.isVerified && (
                      <div className="absolute -bottom-0.5 -right-0.5 bg-primary text-white p-0.5 rounded-full border" style={{ borderColor: 'var(--card-bg)' }}>
                        <BadgeCheck size={8} />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{member.name}</div>
                    <div className="text-[10px] text-slate-500 truncate">{member.email}</div>
                  </div>
                  <div className={cn(
                    "px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-wider border shadow-sm shrink-0",
                    roleColors[member.role] || roleColors.viewer
                  )}>
                    {member.role}
                  </div>
                  {isAdmin && (
                    <div className="relative shrink-0" ref={activeMenu === member._id ? menuRefMobile : null}>
                      <button 
                        onClick={() => setActiveMenu(activeMenu === member._id ? null : member._id)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-primary transition-all"
                      >
                        <MoreVertical size={16} />
                      </button>
                      {activeMenu === member._id && (
                        <div 
                          className="absolute right-0 top-full mt-1 w-40 rounded-md shadow-2xl overflow-hidden z-[100] animate-in fade-in duration-150 border"
                          style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                        >
                          <div className="p-1">
                            <button 
                              onClick={() => { setEditingUser(member); setActiveMenu(null); }}
                              className="w-full px-3 py-2 text-left text-xs font-bold rounded-md flex items-center hover:bg-primary/10"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              <Edit2 size={12} className="mr-2 text-primary" /> Edit
                            </button>
                            <button 
                              onClick={() => { setDeletingUser(member); setActiveMenu(null); }}
                              className="w-full px-3 py-2 text-left text-xs font-bold text-rose-500 rounded-md flex items-center hover:bg-rose-500/10"
                            >
                              <Trash2 size={12} className="mr-2" /> Remove
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {!isLoading && filteredTeam.length === 0 && (
          <div className="h-64 flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-800 rounded-md">
             <p className="italic">No team members found for "{searchTerm}"</p>
          </div>
        )}

        {/* Edit Modal */}
        {editingUser && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[20000] flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 border" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
              <div className="p-8 border-b flex items-center justify-between" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
                <div>
                  <h3 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Edit Member</h3>
                  <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Update team member details.</p>
                </div>
                <button onClick={() => setEditingUser(null)} className="p-2 rounded-md hover:bg-white/10 transition-all" style={{ color: 'var(--text-secondary)' }}>
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleUpdateUser} className="p-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: 'var(--text-secondary)' }}>Full Name</label>
                  <input 
                    name="name"
                    required
                    defaultValue={editingUser.name}
                    className="w-full border rounded-md px-4 py-3 focus:outline-none focus:border-primary transition-all"
                    style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: 'var(--text-secondary)' }}>Email Address</label>
                  <input 
                    name="email"
                    type="email"
                    required
                    defaultValue={editingUser.email}
                    className="w-full border rounded-md px-4 py-3 focus:outline-none focus:border-primary transition-all"
                    style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: 'var(--text-secondary)' }}>Platform Role</label>
                  <select 
                    name="role"
                    defaultValue={editingUser.role}
                    className="w-full border rounded-md px-4 py-3 focus:outline-none focus:border-primary transition-all appearance-none"
                    style={{ backgroundColor: 'var(--ui-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  >
                    <option value="admin">Admin</option>
                    <option value="manager">Manager</option>
                    <option value="developer">Developer</option>
                  </select>
                </div>
                <div className="pt-4 flex space-x-4">
                  <button 
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="flex-1 py-3.5 rounded-md font-bold transition-all hover:bg-white/5 border"
                    style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isUpdating}
                    className="flex-1 bg-primary hover:bg-blue-600 text-white py-3.5 rounded-md font-bold transition-all shadow-lg shadow-primary/20 flex items-center justify-center"
                  >
                    {isUpdating ? <Loader2 size={20} className="animate-spin" /> : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation Popup */}
        {deletingUser && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[20000] flex items-center justify-center p-4">
             <div className="w-full max-w-sm rounded-md shadow-2xl p-8 text-center animate-in zoom-in-95 duration-300 border" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                <div className="w-16 h-16 bg-rose-500/10 rounded-md flex items-center justify-center text-rose-500 mx-auto mb-6 border border-rose-500/20">
                  <AlertTriangle size={32} />
                </div>
                <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Delete Member?</h3>
                <p className="text-sm mb-8" style={{ color: 'var(--text-secondary)' }}>
                  Are you sure you want to delete <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{deletingUser.name}</span>? This action is permanent.
                </p>
                <div className="flex space-x-4">
                  <button 
                    onClick={() => setDeletingUser(null)}
                    className="flex-1 py-3.5 rounded-md font-bold transition-all hover:bg-white/5 border"
                    style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleDeleteUser}
                    disabled={isDeleting}
                    className="flex-1 bg-rose-500 hover:bg-rose-600 text-white py-3.5 rounded-md font-bold transition-all shadow-lg shadow-rose-500/20 flex items-center justify-center"
                  >
                    {isDeleting ? <Loader2 size={20} className="animate-spin" /> : 'Delete'}
                  </button>
                </div>
             </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default Team;

