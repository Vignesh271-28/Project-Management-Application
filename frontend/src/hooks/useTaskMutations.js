import { useDispatch, useSelector } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import { 
  updateTask as updateTaskAction, 
  deleteTask as deleteTaskAction
} from '../store/slices/taskSlice';

export const useTaskMutations = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { loading: isUpdating } = useSelector((state) => state.tasks);

  const updateTask = async ({ taskId, data }) => {
    const result = await dispatch(updateTaskAction({ taskId, data })).unwrap();
    queryClient.invalidateQueries(['my-tasks']);
    return result;
  };

  const deleteTask = async (taskId) => {
    return await dispatch(deleteTaskAction(taskId)).unwrap();
  };

  return {
    updateTask,
    isUpdating,
    deleteTask,
    isDeleting: isUpdating, // Simple mapping for backward compatibility
  };
};
