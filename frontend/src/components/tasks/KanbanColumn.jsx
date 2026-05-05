import React from 'react';
import { Droppable } from '@hello-pangea/dnd';
import TaskCard from './TaskCard';
import { Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';

const KanbanColumn = ({ id, title, tasks = [], onTaskClick, onAddTask, page = 1, itemsPerPage = 10, onPageChange }) => {
  const totalPages = Math.max(1, Math.ceil(tasks.length / itemsPerPage));
  const paginatedTasks = tasks.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  return (
    <div className="w-80 flex flex-col h-full rounded-md p-4 border" style={{ backgroundColor: 'var(--subtle-bg)', borderColor: 'var(--border-color)' }}>
      {/* Column Header */}
      <div className="flex justify-between items-center mb-6 px-1">
        <div className="flex items-center space-x-3">
          <h3 className="font-bold text-sm uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>{title}</h3>
          <span className="text-[10px] font-black px-2 py-0.5 rounded-full border" style={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
            {tasks.length}
          </span>
        </div>
        <div className="flex items-center space-x-1">
          <button 
            onClick={() => onAddTask(id)}
            className="p-1 rounded-md transition-all font-bold hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Task List */}
      <Droppable droppableId={id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={cn(
              "flex-1 overflow-y-auto min-h-[150px] transition-colors rounded-md scrollbar-hide",
              snapshot.isDraggingOver ? "bg-primary/5 border-2 border-dashed border-primary/20" : ""
            )}
          >
            {paginatedTasks.map((task, index) => (
              <TaskCard key={task._id} task={task} index={index} onTaskClick={onTaskClick} />
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs font-bold pt-3 border-t" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
          <button 
            disabled={page === 1} 
            onClick={() => onPageChange(page - 1)}
            className="flex items-center hover:text-primary disabled:opacity-30 transition-colors"
          >
            <ChevronLeft size={14} className="mr-1" />
            Prev
          </button>
          <span className="opacity-70">Page {page} of {totalPages}</span>
          <button 
            disabled={page === totalPages} 
            onClick={() => onPageChange(page + 1)}
            className="flex items-center hover:text-primary disabled:opacity-30 transition-colors"
          >
            Next
            <ChevronRight size={14} className="ml-1" />
          </button>
        </div>
      )}
    </div>
  );
};

export default KanbanColumn;
