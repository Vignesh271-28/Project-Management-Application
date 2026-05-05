import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  BarChart, 
  Calendar, 
  Users, 
  MoreVertical,
  Clock,
  ExternalLink,
  Edit2,
  Trash2
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { format, differenceInDays } from 'date-fns';

const ProjectCard = ({ project, onEdit, onDelete }) => {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const { 
    _id, 
    title, 
    description, 
    status, 
    priority, 
    members = [], 
    dueDate,
    tags = [],
    progress = 0
  } = project;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const priorityColors = {
    low: 'text-black bg-white border-slate-300',
    medium: 'text-black bg-white border-slate-300',
    high: 'text-black bg-white border-slate-300',
    critical: 'text-black bg-white border-slate-300',
  };

  const statusColors = {
    planning: 'bg-blue-500',
    active: 'bg-emerald-500',
    'on-hold': 'bg-amber-500',
    completed: 'bg-slate-500',
    archived: 'bg-rose-500',
  };

  const calculateDaysLeft = () => {
    if (!dueDate) return null;
    const days = differenceInDays(new Date(dueDate), new Date());
    return days > 0 ? `${days}d left` : days === 0 ? 'Due today' : 'Overdue';
  };

  const daysLeft = calculateDaysLeft();

  return (
    <div 
      onClick={() => navigate(`/projects/${_id}`)}
      className={cn(
        "rounded-md border p-6 hover:border-primary/50 transition-all group relative shadow-xl font-sans flex flex-col cursor-pointer min-h-[180px]",
        !['completed', 'archived', 'inactive'].includes(status) && dueDate && new Date(dueDate) <= new Date() ? "border-rose-500/50 bg-rose-50/10" : ""
      )}
      style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
    >
      {/* Background Glow */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-primary/10 transition-all duration-500" />
      
      <div className="flex justify-between items-start mb-5 relative z-10">
        <div className="flex items-center space-x-2">
          <div className={cn(
            "px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest border",
            priorityColors[priority] || priorityColors.medium
          )}>
            {priority}
          </div>
          {/* {dueDate && (
            <div className="flex items-center text-[10px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800/50 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700">
              <Calendar size={12} className="mr-1.5" />
              {format(new Date(dueDate), 'MMM d, yyyy')}
            </div>
          )} */}
        </div>
        <div className="flex items-center space-x-2">
          {!['completed', 'archived', 'inactive'].includes(status) && dueDate && new Date(dueDate) <= new Date() && (
            <div className="px-4 py-1.5 rounded-md text-[11px] font-black uppercase tracking-[0.1em] bg-rose-600 text-white shadow-lg shadow-rose-600/40 border-2 border-white/20">
              OVERDUE
            </div>
          )}
          <div 
            className="p-2 bg-slate-800 rounded-md border border-slate-700 opacity-0 group-hover:opacity-100 transition-all shadow-sm"
            style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
          >
            <ExternalLink size={14} />
          </div>
        </div>
      </div>

      <div className="relative z-10 flex-1">
        <h3 className="text-xl font-bold mb-2 line-clamp-1 group-hover:text-primary transition-colors tracking-tight" style={{ color: 'var(--text-primary)' }}>{title}</h3>
        <p style={{ color: 'var(--text-secondary)' }} className="text-sm mb-6 line-clamp-2 leading-relaxed">
          {description || 'No description provided for this project.'}
        </p>
      </div>
      
      {/* Tags */}
      <div className="flex flex-wrap gap-2 mt-auto relative z-10">
        {tags.slice(0, 5).map((tag, i) => (
          <span 
            key={i} 
            className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md border"
            style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
          >
            {tag}
          </span>
        ))}
        {tags.length > 5 && <span className="text-[10px] font-bold" style={{ color: 'var(--text-secondary)', opacity: 0.5 }}>+{tags.length - 5} more</span>}
      </div>
    </div>
  );
};

export default ProjectCard;
