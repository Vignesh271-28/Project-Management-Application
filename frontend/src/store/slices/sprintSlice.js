import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../services/api';

export const fetchSprints = createAsyncThunk(
  'sprints/fetchByProject',
  async (projectId, { rejectWithValue }) => {
    try {
      const { data } = await API.get(`/sprints/project/${projectId}`);
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch sprints');
    }
  }
);

export const createSprint = createAsyncThunk(
  'sprints/create',
  async ({ projectId, sprintData }, { rejectWithValue }) => {
    try {
      const { data } = await API.post(`/sprints/project/${projectId}`, sprintData);
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create sprint');
    }
  }
);

export const updateSprintStatus = createAsyncThunk(
  'sprints/updateStatus',
  async ({ sprintId, action }, { rejectWithValue }) => {
    try {
      const { data } = await API.post(`/sprints/${sprintId}/${action}`);
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || `Failed to ${action} sprint`);
    }
  }
);

export const updateSprint = createAsyncThunk(
  'sprints/update',
  async ({ sprintId, sprintData }, { rejectWithValue }) => {
    try {
      const { data } = await API.patch(`/sprints/${sprintId}`, sprintData);
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update sprint');
    }
  }
);

export const deleteSprint = createAsyncThunk(
  'sprints/delete',
  async (sprintId, { rejectWithValue }) => {
    try {
      await API.delete(`/sprints/${sprintId}`);
      return sprintId;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete sprint');
    }
  }
);

const sprintSlice = createSlice({
  name: 'sprints',
  initialState: {
    sprints: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearSprintError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSprints.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchSprints.fulfilled, (state, action) => {
        state.loading = false;
        state.sprints = action.payload;
      })
      .addCase(fetchSprints.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createSprint.fulfilled, (state, action) => {
        state.sprints.unshift(action.payload);
      })
      .addCase(updateSprintStatus.fulfilled, (state, action) => {
        const index = state.sprints.findIndex(s => s._id === action.payload._id);
        if (index !== -1) {
          state.sprints[index] = action.payload;
        }
      })
      .addCase(updateSprint.fulfilled, (state, action) => {
        const index = state.sprints.findIndex(s => s._id === action.payload._id);
        if (index !== -1) {
          state.sprints[index] = action.payload;
        }
      })
      .addCase(deleteSprint.fulfilled, (state, action) => {
        state.sprints = state.sprints.filter(s => s._id !== action.payload);
      });
  },
});

export const { clearSprintError } = sprintSlice.actions;
export default sprintSlice.reducer;
