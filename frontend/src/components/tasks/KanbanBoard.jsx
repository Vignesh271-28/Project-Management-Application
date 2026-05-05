import React, { useState, useEffect } from 'react';
import { DragDropContext } from '@hello-pangea/dnd';
import KanbanColumn from './KanbanColumn';
import TaskDetailDrawer from './TaskDetailDrawer';
import { useTasks } from '../../hooks/useTasks';
import { useTaskMutations } from '../../hooks/useTaskMutations';
import { Loader2 } from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';

const COLUMNS = [
  { id: 'todo', title: 'To Do' },
  { id: 'in-progress', title: 'In Progress' },
  { id: 'review', title: 'In Review' },
  { id: 'done', title: 'Done' },
  { id: 'closed', title: 'Closed' }
];

const KanbanBoard = ({ projectId, project, onAddTask, onTaskClick, searchTerm = '', activeSprint = null }) => {
  const { user: currentUser } = useAuth();
  const { tasks, isLoading, updateTaskStatus, updateTaskPosition } = useTasks(projectId, { fetchOnMount: false });
  const [boardData, setBoardData] = useState({});
  const ITEMS_PER_PAGE = 10;
  const [pages, setPages] = useState({
    todo: 1,
    'in-progress': 1,
    review: 1,
    done: 1,
    closed: 1
  });

  const handlePageChange = (colId, newPage) => {
    setPages(prev => ({ ...prev, [colId]: newPage }));
  };

  useEffect(() => {
    if (tasks && currentUser) {
      const isDeveloper = currentUser.role === 'developer';
      const currentUserId = currentUser._id || currentUser.id;

      let flatTasks = [];

      tasks.forEach(task => {
        if (!task) return;

        // Filter by Active Sprint if one is provided
        if (activeSprint && (task.sprint !== activeSprint._id && task.sprint?._id !== activeSprint._id)) {
          return;
        }

        // Check if parent task should be shown
        const isParentAssigned = 
          task.assignees?.some(a => (a?._id || a) === currentUserId) || 
          (task.accountable?._id || task.accountable) === currentUserId;

        if (!isDeveloper || isParentAssigned) {
          flatTasks.push(task);
        }
      });

      // Filter by search term
      const filteredTasks = flatTasks.filter(t => {
        if (!searchTerm) return true;
        const lowSearch = searchTerm.toLowerCase();
        return t.title.toLowerCase().includes(lowSearch) || 
               t.ticketId?.toLowerCase().includes(lowSearch);
      });

      const grouped = COLUMNS.reduce((acc, col) => {
        acc[col.id] = filteredTasks
          .filter(t => t.status === col.id)
          .sort((a, b) => (a.position || 0) - (b.position || 0));
        return acc;
      }, {});
      setBoardData(grouped);
    }
  }, [tasks, searchTerm, currentUser, activeSprint]);

  const onDragEnd = async (result) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const actualSourceIndex = (pages[source.droppableId] - 1) * ITEMS_PER_PAGE + source.index;
    const actualDestIndex = (pages[destination.droppableId] - 1) * ITEMS_PER_PAGE + destination.index;

    const sourceCol = boardData[source.droppableId];
    const destCol = boardData[destination.droppableId];
    const task = sourceCol[actualSourceIndex];

    const isDeveloper = currentUser?.role === 'developer';
    if (isDeveloper && (source.droppableId === 'closed' || destination.droppableId === 'closed')) {
      return;
    }

    // Case 1: Same column movement
    if (source.droppableId === destination.droppableId) {
      const newTasks = Array.from(sourceCol);
      newTasks.splice(actualSourceIndex, 1);
      newTasks.splice(actualDestIndex, 0, task);

      setBoardData({ ...boardData, [source.droppableId]: newTasks });
      await updateTaskPosition({ taskId: draggableId, position: actualDestIndex });
    } 
    // Case 2: Different column movement
    else {
      const newSourceTasks = Array.from(sourceCol);
      newSourceTasks.splice(actualSourceIndex, 1);

      const newDestTasks = Array.from(destCol);
      newDestTasks.splice(actualDestIndex, 0, task);

      setBoardData({
        ...boardData,
        [source.droppableId]: newSourceTasks,
        [destination.droppableId]: newDestTasks,
      });

      await updateTaskStatus({ 
        taskId: draggableId, 
        status: destination.droppableId, 
        position: actualDestIndex 
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-20">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  return (
    <div className="h-full overflow-x-auto pb-4">
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex space-x-6 h-full pb-8">
          {COLUMNS.map(col => (
            <KanbanColumn 
              key={col.id} 
              id={col.id} 
              title={col.title} 
              tasks={boardData[col.id] || []} 
              onTaskClick={onTaskClick}
              onAddTask={onAddTask}
              page={pages[col.id]}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={(newPage) => handlePageChange(col.id, newPage)}
            />
          ))}
        </div>
      </DragDropContext>
    </div>
  );
};

export default KanbanBoard;
