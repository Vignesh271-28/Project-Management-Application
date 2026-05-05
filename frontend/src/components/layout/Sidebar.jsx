import React, { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FolderKanban, 
  CheckSquare, 
  Users, 
  BarChart3, 
  Settings, 
  LogOut,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { toggleSidebar, setSidebarOpen } from '../../store/slices/uiSlice';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';

const Sidebar = () => {
  const dispatch = useDispatch();
  const { sidebarOpen } = useSelector((state) => state.ui);
  const { user, logout } = useAuth();
  const isDeveloper = user?.role === 'developer';
  const location = useLocation();

  // Close sidebar on route change (mobile only)
  useEffect(() => {
    if (window.innerWidth < 768) {
      dispatch(setSidebarOpen(false));
    }
  }, [location.pathname, dispatch]);

  // Close sidebar on resize to mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        dispatch(setSidebarOpen(false));
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [dispatch]);

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { icon: FolderKanban, label: 'Projects', path: '/projects' },
    { icon: CheckSquare, label: 'My Tasks', path: '/tasks' },
    ...(!isDeveloper ? [{ icon: Users, label: 'Employees', path: '/team' }] : []),
    { icon: BarChart3, label: 'Reports', path: '/reports' },  
    { icon: Settings, label: 'Settings', path: '/settings' },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] md:hidden transition-opacity duration-300"
          onClick={() => dispatch(setSidebarOpen(false))}
        />
      )}

      <aside 
        className={cn(
          "h-screen flex flex-col font-sans shrink-0 relative",
          // Mobile: fixed overlay drawer
          "fixed md:relative z-[10000]",
          "transition-all duration-300 ease-in-out",
          // Mobile: slide in/out from left
          sidebarOpen 
            ? "translate-x-0 w-64" 
            : "-translate-x-full md:translate-x-0 md:w-20",
          // Desktop: normal collapsible
          !sidebarOpen && "md:w-20",
        )}
        style={{ 
          backgroundColor: 'var(--sidebar-bg)', 
          borderRight: '1px solid var(--border-color)' 
        }}
      >
        {/* Header */}
        <div className="h-16 flex items-center justify-between px-6" style={{ borderBottom: '1px solid var(--border-color)' }}>
          <div className="flex items-center">
            <div className="bg-primary w-8 h-8 rounded-md flex items-center justify-center shrink-0">
              <span className="text-white font-bold">P</span>
            </div>
            {sidebarOpen && (
              <span className="ml-3 font-bold text-lg whitespace-nowrap" style={{ color: 'var(--sidebar-text)' }}>ProManager</span>
            )}
          </div>
          {/* Mobile close button */}
          {sidebarOpen && (
            <button 
              onClick={() => dispatch(setSidebarOpen(false))}
              className="md:hidden p-1.5 rounded-md hover:bg-white/10 transition-all"
              style={{ color: 'var(--sidebar-text-secondary)' }}
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Nav Items */}
        <nav className="flex-1 py-6 px-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => cn(
                "flex items-center px-4 py-3 rounded-md transition-all group",
                isActive 
                  ? "bg-primary text-white shadow-lg shadow-primary/20" 
                  : "hover:bg-primary/10"
              )}
              style={({ isActive }) => ({
                color: isActive ? '#ffffff' : 'var(--sidebar-text-secondary)'
              })}
            >
              <item.icon className={cn("w-5 h-5 shrink-0", !sidebarOpen && "md:mx-auto")} />
              {/* Show labels: always on mobile when open, conditionally on desktop */}
              <span className={cn(
                "ml-3 font-medium",
                !sidebarOpen && "md:hidden"
              )}>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4" style={{ borderTop: '1px solid var(--border-color)' }}>
          <button 
            onClick={logout}
            className={cn(
              "flex items-center w-full px-4 py-3 rounded-md transition-all",
              !sidebarOpen && "md:justify-center"
            )}
            style={{ color: 'var(--sidebar-text-secondary)' }}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span className={cn(
              "ml-3 font-medium",
              !sidebarOpen && "md:hidden"
            )}>Logout</span>
          </button>

          {/* Desktop-only collapse toggle */}
          <button 
            onClick={() => dispatch(toggleSidebar())}
            className="hidden md:flex absolute -right-4 top-20 bg-primary text-white p-1 rounded-full border-4 hover:opacity-80 transition-all z-[100]"
            style={{ borderColor: 'var(--ui-bg)' }}
          >
            {sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
