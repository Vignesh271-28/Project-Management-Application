import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchProjects, 
  createProject as createProjectAction, 
  updateProject as updateProjectAction, 
  deleteProject as deleteProjectAction 
} from '../store/slices/projectSlice';

export const useProjects = (options = {}) => {
  const { fetchOnMount = true, params = {} } = options;
  const dispatch = useDispatch();
  const { projects, loading: isLoading, error } = useSelector((state) => state.projects);

  useEffect(() => {
    if (fetchOnMount) {
      dispatch(fetchProjects(params));
    }
  }, [dispatch, fetchOnMount]); // We don't include params here to avoid infinite loops since params is often a new object on every render

  const createProject = async (projectData) => {
    return await dispatch(createProjectAction(projectData)).unwrap();
  };

  const updateProject = async ({ projectId, projectData }) => {
    return await dispatch(updateProjectAction({ projectId, projectData })).unwrap();
  };

  const deleteProject = async (projectId) => {
    return await dispatch(deleteProjectAction(projectId)).unwrap();
  };

  return {
    projects,
    isLoading,
    error,
    createProject,
    updateProject,
    deleteProject,
    refreshProjects: (params = {}) => dispatch(fetchProjects(params)),
  };
};
