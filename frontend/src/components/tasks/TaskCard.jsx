import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import {
  Paperclip,
  MessageSquare,
  CheckSquare,
  Clock,
  MoreHorizontal
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../../utils/cn';
import { useUser } from '../../hooks/useUser';

const TaskCard = ({ task, index, onTaskClick }) => {
  const { user: currentUser } = useUser();
  const {
    _id,
    title,
    priority,
    dueDate,
    attachments = [],
    assignees = [],
    ticketId
  } = task;

  const priorityColors = {
    low: 'text-black bg-white border-slate-300',
    medium: 'text-black bg-white border-slate-300',
    high: 'text-black bg-white border-slate-300',
    critical: 'text-black bg-white border-slate-300',
  };

  const isAdminOrManager = ['admin', 'manager'].includes(currentUser?.role);
  const isClosed = task.status === 'closed';

  const isOverdue = dueDate && new Date(dueDate) < new Date() && !['done', 'closed'].includes(task.status);

  return (
    <Draggable draggableId={_id} index={index} isDragDisabled={isClosed && !isAdminOrManager}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onTaskClick(task)}
          className={cn(
            "p-4 rounded-md border shadow-lg mb-3 hover:border-primary/50 transition-all font-sans group",
            snapshot.isDragging && "shadow-2xl ring-2 ring-primary/50 rotate-2 border-primary",
            isClosed && "opacity-80 border-slate-800"
          )}
          style={{
            ...provided.draggableProps.style,
            backgroundColor: 'var(--card-bg)',
            borderColor: 'var(--border-color)'
          }}
        >
          {/* Header: Ticket ID - Project Name */}
          <div className="flex items-center space-x-1.5 mb-2">
            <span className="text-[9px] font-bold font-mono tracking-tight" style={{ color: 'var(--text-secondary)' }}>#{ticketId || 'T-00'}</span>
            <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)', opacity: 0.7 }}>• Project Support</span>
          </div>

          {/* Body: Type Title */}
          <div className="mb-4">
            <div className="flex items-baseline space-x-1.5">
              <span className={cn(
                "text-[10px] font-black uppercase tracking-widest shrink-0",
                task.type === 'bug' ? "text-rose-400" : task.type === 'feature' ? "text-emerald-400" : "text-primary"
              )}>
                {task.type || 'TASK'}
              </span>
              <h4 className={cn(
                "font-bold text-xs leading-relaxed line-clamp-2 transition-colors",
                isOverdue ? "text-rose-500" : "",
                isClosed && "line-through opacity-50"
              )}
                style={{ color: (isOverdue || isClosed) ? undefined : 'var(--text-primary)' }}
              >
                {title}
              </h4>
            </div>
          </div>

          {/* Footer: Avatars and Date */}
          <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: 'var(--border-color)' }}>
            <div className="flex -space-x-2">
              {assignees.slice(0, 3).map((a, i) => (
                <div
                  key={i}
                  title={a.name}
                  className="w-5 h-5 rounded-full border flex items-center justify-center text-[8px] font-bold overflow-hidden"
                  style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--ui-bg)' }}
                >
                  {a.avatar ? <img src={a.avatar} alt="" className="w-full h-full object-cover" /> : a.name?.[0]}
                </div>
              ))}
              {assignees.length > 3 && (
                <div className="w-5 h-5 rounded-full border flex items-center justify-center text-[7px] font-bold z-10" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--ui-bg)', color: 'var(--text-secondary)' }}>
                  +{assignees.length - 3}
                </div>
              )}
            </div>

            {dueDate && (
              <div className={cn(
                "flex items-center text-[9px] font-bold transition-colors",
                isOverdue ? "text-rose-500" : ""
              )}
                style={{ color: isOverdue ? undefined : 'var(--text-secondary)' }}
              >
                {isOverdue && <Clock size={10} className="mr-1" />}
                {format(new Date(dueDate), 'MMM d, yyyy')}
              </div>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
};

export default TaskCard;
