import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchTasks,
  fetchMyTasks,          // ✅ NEW
  createTask as createTaskAction,
  updateTaskStatus as updateTaskStatusAction,
  updateTask as updateTaskAction,
  approveTask as approveTaskAction,
} from '../store/slices/taskSlice';

// ─────────────────────────────────────────────
// Primary hook: used on project pages
// ─────────────────────────────────────────────
export const useTasks = (projectId, options = {}) => {
  const { fetchOnMount = true } = options;
  const dispatch = useDispatch();
  const { tasks, loading: isLoading, error } = useSelector((state) => state.tasks);

  useEffect(() => {
    if (projectId && projectId !== 'null' && projectId !== 'undefined' && fetchOnMount) {
      dispatch(fetchTasks(projectId));
    }
  }, [dispatch, projectId, fetchOnMount]);

  const createTask = async (taskData) => {
    return await dispatch(createTaskAction({ projectId, taskData })).unwrap();
  };

  const updateTaskStatus = async ({ taskId, status, position }) => {
    return await dispatch(updateTaskStatusAction({ taskId, status, position })).unwrap();
  };

  const updateTaskPosition = async ({ taskId, position }) => {
    return await dispatch(updateTaskStatusAction({ taskId, position })).unwrap();
  };

  const approveTask = async ({ taskId, status }) => {
    return await dispatch(approveTaskAction({ taskId, status })).unwrap();
  };

  return {
    tasks,
    isLoading,
    error,
    createTask,
    updateTaskStatus,
    updateTaskPosition,
    approveTask,
    refreshTasks: () => dispatch(fetchTasks(projectId)),
  };
};

// ─────────────────────────────────────────────
// ✅ NEW: used on the "My Tasks" page
// Returns tasks assigned to current user,
// each with a populated `assignedBy` field.
// ─────────────────────────────────────────────
export const useMyTasks = () => {
  const dispatch = useDispatch();
  const { myTasks, myTasksLoading, error } = useSelector((state) => state.tasks);

  useEffect(() => {
    dispatch(fetchMyTasks());
  }, [dispatch]);

  return {
    myTasks,       // each task: { ...taskFields, assignedBy: { _id, name, avatar } }
    isLoading: myTasksLoading,
    error,
    refresh: () => dispatch(fetchMyTasks()),
  };
};