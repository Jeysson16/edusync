import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ─── UI / THEME STORE ──────────────────────────────────────────────────────────
export const useUIStore = create(
  persist(
    (set) => ({
      theme: 'dark', // 'dark' | 'light'
      toggleTheme: () =>
        set((state) => ({
          theme: state.theme === 'dark' ? 'light' : 'dark',
        })),
    }),
    { name: 'edusync-ui' }
  )
);

// ─── SESSION / WORKSPACE STORE ────────────────────────────────────────────────
export const useSessionStore = create((set) => ({
  // Workspace UI panels
  isAudioPanelExpanded: true,
  isNotesPanelExpanded: true,
  toggleAudioPanel: () =>
    set((state) => ({ isAudioPanelExpanded: !state.isAudioPanelExpanded })),
  toggleNotesPanel: () =>
    set((state) => ({ isNotesPanelExpanded: !state.isNotesPanelExpanded })),

  // Active session (set when navigating into editor)
  currentSession: null,    // { id, title, courseId, date, topic }
  setCurrentSession: (session) => set({ currentSession: session }),

  // Runtime audio annotations
  timestamps: [],
  addTimestamp: (time, note = '') =>
    set((state) => ({
      timestamps: [...state.timestamps, { id: Date.now(), time, note }],
    })),
  clearTimestamps: () => set({ timestamps: [] }),

  // Canvas vector data
  vectorData: null,
  setVectorData: (data) => set({ vectorData: data }),
  clearSession: () => set({ timestamps: [], vectorData: null, currentSession: null }),

  // Auth state (minimal – real auth lives in useAuthStore)
  userId: null,
  setUserId: (id) => set({ userId: id }),
}));

// ─── AUTH STORE ───────────────────────────────────────────────────────────────
export const useAuthStore = create((set) => ({
  user: null,
  loading: true,
  setUser: (user) => set({ user, loading: false }),
  setLoading: (loading) => set({ loading }),
}));
