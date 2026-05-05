import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../services/api';

export const fetchTasks = createAsyncThunk(
  'tasks/fetchByProject',
  async (projectId, { rejectWithValue }) => {
    try {
      const { data } = await API.get(`/tasks/project/${projectId}`);
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch tasks');
    }
  }
);

// ✅ NEW: fetch tasks assigned to the current user (includes assignedBy)
export const fetchMyTasks = createAsyncThunk(
  'tasks/fetchMyTasks',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await API.get('/tasks/my-tasks');
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch my tasks');
    }
  }
);

export const createTask = createAsyncThunk(
  'tasks/create',
  async ({ projectId, taskData }, { rejectWithValue }) => {
    try {
      const { data } = await API.post(`/tasks/project/${projectId}`, taskData);
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create task');
    }
  }
);

export const updateTask = createAsyncThunk(
  'tasks/update',
  async ({ taskId, data: updateData }, { rejectWithValue }) => {
    try {
      const { data } = await API.patch(`/tasks/${taskId}`, updateData);
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update task');
    }
  }
);

export const updateTaskStatus = createAsyncThunk(
  'tasks/updateStatus',
  async ({ taskId, status, position }, { rejectWithValue }) => {
    try {
      const { data } = await API.patch(`/tasks/${taskId}/status`, { status, position });
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update status');
    }
  }
);

export const approveTask = createAsyncThunk(
  'tasks/approve',
  async ({ taskId, status }, { rejectWithValue }) => {
    try {
      const { data } = await API.patch(`/tasks/${taskId}/approve`, { status });
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to approve task');
    }
  }
);

export const deleteTask = createAsyncThunk(
  'tasks/delete',
  async (taskId, { rejectWithValue }) => {
    try {
      await API.delete(`/tasks/${taskId}`);
      return taskId;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete task');
    }
  }
);

const taskSlice = createSlice({
  name: 'tasks',
  initialState: {
    tasks: [],
    myTasks: [],        // ✅ NEW: separate list for My Tasks page
    myTasksLoading: false,
    loading: false,
    error: null,
  },
  reducers: {
    clearTaskError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // ─── Project Tasks ───────────────────────────────────────
      .addCase(fetchTasks.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.loading = false;
        state.tasks = action.payload;
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // ─── My Tasks (with assignedBy) ──────────────────────────
      // ✅ NEW
      .addCase(fetchMyTasks.pending, (state) => {
        state.myTasksLoading = true;
      })
      .addCase(fetchMyTasks.fulfilled, (state, action) => {
        state.myTasksLoading = false;
        state.myTasks = action.payload; // each task now has .assignedBy populated
      })
      .addCase(fetchMyTasks.rejected, (state, action) => {
        state.myTasksLoading = false;
        state.error = action.payload;
      })

      // ─── Create / Update / Delete ────────────────────────────
      .addCase(createTask.fulfilled, (state, action) => {
        state.tasks.push(action.payload);
      })
      .addCase(updateTask.pending, (state, action) => {
        const { taskId, data } = action.meta.arg;
        const task = state.tasks.find((t) => t._id === taskId);
        if (task) Object.assign(task, data);
      })
      .addCase(updateTaskStatus.pending, (state, action) => {
        const { taskId, status, position } = action.meta.arg;
        const task = state.tasks.find((t) => t._id === taskId);
        if (task) {
          if (status !== undefined) task.status = status;
          if (position !== undefined) task.position = position;
        }
      })
      .addCase(updateTask.fulfilled, (state, action) => {
        const index = state.tasks.findIndex((t) => t._id === action.payload._id);
        if (index !== -1) state.tasks[index] = action.payload;

        // ✅ Also sync myTasks list if the task exists there
        const myIndex = state.myTasks.findIndex((t) => t._id === action.payload._id);
        if (myIndex !== -1) state.myTasks[myIndex] = action.payload;
      })
      .addCase(updateTaskStatus.fulfilled, (state, action) => {
        const index = state.tasks.findIndex((t) => t._id === action.payload._id);
        if (index !== -1) state.tasks[index] = action.payload;
      })
      .addCase(approveTask.fulfilled, (state, action) => {
        const index = state.tasks.findIndex((t) => t._id === action.payload._id);
        if (index !== -1) state.tasks[index] = action.payload;
      })
      .addCase(deleteTask.fulfilled, (state, action) => {
        state.tasks = state.tasks.filter((t) => t._id !== action.payload);
        state.myTasks = state.myTasks.filter((t) => t._id !== action.payload); // ✅
      });
  },
});

export const { clearTaskError } = taskSlice.actions;
export default taskSlice.reducer;