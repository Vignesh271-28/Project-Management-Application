import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchSprints, 
  createSprint as createSprintAction, 
  updateSprint as updateSprintAction,
  deleteSprint as deleteSprintAction,
  updateSprintStatus as updateSprintStatusAction 
} from '../store/slices/sprintSlice';

export const useSprints = (projectId) => {
  const dispatch = useDispatch();
  const { sprints, loading, error } = useSelector((state) => state.sprints);

  useEffect(() => {
    if (projectId && projectId !== 'null' && projectId !== 'undefined') {
      dispatch(fetchSprints(projectId));
    }
  }, [dispatch, projectId]);

  const createSprint = async (sprintData) => {
    return await dispatch(createSprintAction({ projectId, sprintData })).unwrap();
  };

  const updateSprint = async (sprintId, sprintData) => {
    return await dispatch(updateSprintAction({ sprintId, sprintData })).unwrap();
  };

  const deleteSprint = async (sprintId) => {
    return await dispatch(deleteSprintAction(sprintId)).unwrap();
  };

  const startSprint = async (sprintId) => {
    return await dispatch(updateSprintStatusAction({ sprintId, action: 'start' })).unwrap();
  };

  const completeSprint = async (sprintId) => {
    return await dispatch(updateSprintStatusAction({ sprintId, action: 'complete' })).unwrap();
  };

  return {
    sprints,
    loading,
    error,
    createSprint,
    updateSprint,
    deleteSprint,
    startSprint,
    completeSprint,
    activeSprint: sprints.find(s => s.status === 'active'),
    plannedSprints: sprints.filter(s => s.status === 'planning'),
    completedSprints: sprints.filter(s => s.status === 'completed'),
  };
};
