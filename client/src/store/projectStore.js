import { create } from 'zustand';
import api from '../api/axios';

const useProjectStore = create((set, get) => ({
  projects: [],
  currentProject: null,
  tasks: [],
  loading: false,
  error: null,

  fetchProjects: async () => {
    set({ loading: true });
    try {
      const res = await api.get('/projects');
      set({ projects: res.data, loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  fetchProject: async (id) => {
    set({ loading: true });
    try {
      const res = await api.get(`/projects/${id}`);
      set({ currentProject: res.data, loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  fetchTasks: async (projectId) => {
    set({ loading: true });
    try {
      const res = await api.get(`/projects/${projectId}/tasks`);
      set({ tasks: res.data, loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  addTask: (task) => set(s => ({ tasks: [...s.tasks, task] })),

  updateTask: (updated) => set(s => ({
    tasks: s.tasks.map(t => t._id === updated._id ? updated : t)
  })),

  removeTask: (taskId) => set(s => ({
    tasks: s.tasks.filter(t => t._id !== taskId)
  })),
}));

export default useProjectStore;