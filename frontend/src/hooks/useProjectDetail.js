import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchProjectById, 
  updateProject as updateProjectAction, 
  deleteProject as deleteProjectAction 
} from '../store/slices/projectSlice';

export const useProjectDetail = (id) => {
  const dispatch = useDispatch();
  const { currentProject: data, detailLoading: isLoading, error } = useSelector((state) => state.projects);

  useEffect(() => {
    if (id && id !== 'null' && id !== 'undefined') {
      dispatch(fetchProjectById(id));
    }
  }, [dispatch, id]);

  const updateProject = async (updatedData) => {
    return await dispatch(updateProjectAction({ projectId: id, projectData: updatedData })).unwrap();
  };

  const deleteProject = async () => {
    return await dispatch(deleteProjectAction(id)).unwrap();
  };

  return {
    project: data,
    isLoading,
    error,
    updateProject,
    isUpdating: isLoading,
    deleteProject,
    isDeleting: isLoading,
  };
};
