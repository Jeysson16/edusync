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

// ─── SETTINGS STORE ────────────────────────────────────────────────────────────
export const useSettingsStore = create(
  persist(
    (set) => ({
      geminiApiKey: '',
      setGeminiApiKey: (key) => set({ geminiApiKey: key }),
    }),
    { name: 'edusync-settings' }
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
  addTimestamp: (timeMs, timeDisplay, note = '', canvasSnapshot = null) => {
    const newId = Date.now();
    set((state) => ({
      timestamps: [...state.timestamps, { id: newId, timeMs, timeDisplay, note, canvasSnapshot }],
      activeTimestampId: newId
    }));
  },
  clearTimestamps: () => set({ timestamps: [] }),

  // Media Playback Sync
  seekRequest: null, // { timeMs, timestampId }
  activeTimestampId: null,
  setActiveTimestampId: (id) => set({ activeTimestampId: id }),
  requestSeek: (timeMs, timestampId = null) => set({ 
     seekRequest: { timeMs, timestampId, _t: Date.now() },
     activeTimestampId: timestampId 
  }),

  // Canvas vector data
  vectorData: null,
  setVectorData: (data) => set({ vectorData: data }),
  updateTimestampCanvas: (id, canvasSnapshot) => set((state) => ({
    timestamps: state.timestamps.map(t => t.id === id ? { ...t, canvasSnapshot } : t)
  })),
  clearSession: () => set({ timestamps: [], vectorData: null, currentSession: null, seekRequest: null, activeTimestampId: null }),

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
