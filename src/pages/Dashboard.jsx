import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Plus, Pencil, Trash2, X, Sun, Moon, LogOut, Calendar, ChevronDown, ChevronUp, Loader2, Share2, Music } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../config/firebase';
import { useAuthStore, useUIStore, useSessionStore } from '../store/useSessionStore';
import {
  getCourses, addCourse, updateCourse, deleteCourse,
  getSessions, addSession, updateSession, deleteSession,
} from '../services/firestoreService';
import { ScheduleManager } from '../components/schedule/ScheduleManager';
import { ScheduleView } from '../components/schedule/ScheduleView';
import { Navbar } from '../components/ui/Navbar';
import { ProductivitySystem } from '../components/productivity/ProductivitySystem';

const COURSE_COLORS = [
  { label: 'Azul',    value: 'from-blue-500 to-blue-700',     dot: 'bg-blue-500' },
  { label: 'Indigo',  value: 'from-indigo-500 to-indigo-700', dot: 'bg-indigo-500' },
  { label: 'Violeta', value: 'from-violet-500 to-violet-700', dot: 'bg-violet-500' },
  { label: 'Teal',    value: 'from-teal-500 to-teal-700',     dot: 'bg-teal-500' },
  { label: 'Naranja', value: 'from-orange-500 to-orange-700', dot: 'bg-orange-500' },
  { label: 'Rosa',    value: 'from-pink-500 to-pink-700',     dot: 'bg-pink-500' },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const setCurrentSession = useSessionStore((s) => s.setCurrentSession);
  const isDark = theme === 'dark';

  const [courses, setCourses] = useState([]);
  const [expandedCourse, setExpandedCourse] = useState(null);
  const [sessionsByCourse, setSessionsByCourse] = useState({});
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('courses'); // 'courses' | 'schedule'

  // Modal state
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [sharedFile, setSharedFile] = useState(null);

  const uid = user?.uid;

  // ── Load courses ──────────────────────────────────────────────────────────
  const loadCourses = async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const data = await getCourses(uid);
      setCourses(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadCourses(); }, [uid]);

  // ── Share Target Logic ────────────────────────────────────────────────────
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.has('shared') && uid) {
      checkSharedContent();
    }
  }, [uid]);

  const checkSharedContent = async () => {
    const dbRequest = indexedDB.open('EduSyncShared', 1);
    dbRequest.onsuccess = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('shares')) return;
      
      const tx = db.transaction('shares', 'readwrite');
      const store = tx.objectStore('shares');
      const getReq = store.get('shared-audio');
      
      getReq.onsuccess = () => {
        if (getReq.result) {
          setSharedFile(getReq.result);
          // If we have courses, open the session modal for the first course by default
          if (courses.length > 0) {
            openModal('session', 'add', { title: 'Audio compartido' }, courses[0].id);
          } else {
            // Just notify or wait for course creation
            alert('Archivo de audio detectado. Crea un curso primero para guardarlo.');
          }
          // Clean up
          store.delete('shared-audio');
        }
      };
    };
  };

  // ── Expand course → load sessions ─────────────────────────────────────────
  const toggleCourse = async (courseId) => {
    if (expandedCourse === courseId) {
      setExpandedCourse(null);
      return;
    }
    setExpandedCourse(courseId);
    if (!sessionsByCourse[courseId]) {
      const sessions = await getSessions(uid, courseId);
      setSessionsByCourse((prev) => ({ ...prev, [courseId]: sessions }));
    }
  };

  const refreshSessions = async (courseId) => {
    const sessions = await getSessions(uid, courseId);
    setSessionsByCourse((prev) => ({ ...prev, [courseId]: sessions }));
  };

  // ── CRUD Handlers ─────────────────────────────────────────────────────────
  const openModal = (type, mode, data = {}, courseId = null) => {
    setForm(data);
    setModal({ type, mode, courseId });
  };

  const closeModal = () => { setModal(null); setForm({}); setSharedFile(null); };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (modal.type === 'course') {
        if (modal.mode === 'add') {
          await addCourse(uid, { name: form.name, color: form.color || COURSE_COLORS[0].value, schedule: form.schedule });
        } else {
          await updateCourse(uid, form.id, { name: form.name, color: form.color, schedule: form.schedule });
        }
        await loadCourses();
      } else {
        const cid = modal.courseId;
        if (modal.mode === 'add') {
          await addSession(uid, cid, { 
            title: form.title, 
            date: form.date || new Date().toISOString(), 
            topic: form.topic,
            // In a real app, we'd upload the sharedFile to Firebase Storage here
            audioUrl: sharedFile ? "shared_temp_url" : null 
          });
        } else {
          await updateSession(uid, cid, form.id, { title: form.title, date: form.date, topic: form.topic });
        }
        await refreshSessions(cid);
      }
      closeModal();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm('¿Eliminar este curso y todas sus sesiones?')) return;
    await deleteCourse(uid, courseId);
    await loadCourses();
    setExpandedCourse(null);
  };

  const handleDeleteSession = async (courseId, sessionId) => {
    if (!window.confirm('¿Eliminar esta sesión?')) return;
    await deleteSession(uid, courseId, sessionId);
    await refreshSessions(courseId);
  };

  const openSession = (session, courseId) => {
    setCurrentSession({ ...session, courseId });
    navigate(`/session/${courseId}/${session.id}`);
  };

  // ── Theming helpers ───────────────────────────────────────────────────────
  const bg = isDark ? 'bg-[#0a0a0c] text-white' : 'bg-slate-100 text-slate-900';
  const card = isDark ? 'bg-[#111114] border-[#27272d]' : 'bg-white border-slate-200 shadow-sm';
  const cardInner = isDark ? 'bg-[#1a1a1f] border-[#2d2d35]' : 'bg-slate-50 border-slate-200';
  const mutedText = isDark ? 'text-zinc-500' : 'text-slate-400';
  const inputCls = isDark
    ? 'bg-[#1a1a1f] border-[#27272d] text-white placeholder-zinc-600 focus:border-blue-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500';

  return (
    <div className={`min-h-screen ${bg} transition-colors duration-300 pb-20 md:pb-0`}>
      <Navbar 
        user={user} 
        theme={theme} 
        toggleTheme={toggleTheme} 
        view={view} 
        setView={setView} 
        isDark={isDark} 
      />

      {/* ── Main ──────────────────────────────────────────────────────────── */}
      <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-10 space-y-6 md:space-y-8">
        {view !== 'productivity' && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">{view === 'courses' ? 'Mis Cursos' : 'Horario Interactivo'}</h1>
              <p className={`text-xs md:text-sm mt-1 ${mutedText}`}>
                {view === 'courses' ? 'Gestiona tus materias y sesiones de estudio' : 'Visualización completa de tu calendario y línea de tiempo'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setView(view === 'courses' ? 'schedule' : 'courses')}
                className={`flex-1 md:flex-none px-4 md:px-5 py-2.5 rounded-2xl font-medium flex items-center justify-center gap-2 transition border ${isDark ? 'border-[#27272d] hover:bg-[#1a1a1f]' : 'border-slate-200 hover:bg-slate-50'}`}
              >
                <Calendar size={18} className="text-blue-500" />
                <span className="hidden sm:inline">{view === 'courses' ? 'Ver Horario' : 'Ver Cursos'}</span>
                <span className="sm:hidden">{view === 'courses' ? 'Horario' : 'Cursos'}</span>
              </button>
              <button
                onClick={() => openModal('course', 'add')}
                className="flex-1 md:flex-none px-4 md:px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-medium flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition"
              >
                <Plus size={18} /> <span className="text-sm md:text-base">Nuevo Curso</span>
              </button>
            </div>
          </div>
        )}

        {view === 'productivity' ? (
          <ProductivitySystem view={view} />
        ) : view === 'courses' ? (
          loading ? (
            <div className="flex justify-center py-24">
              <Loader2 size={32} className="animate-spin text-blue-500" />
            </div>
          ) : courses.length === 0 ? (
            <div className={`border-2 border-dashed rounded-[2.5rem] p-12 md:p-16 text-center ${isDark ? 'border-[#27272d]' : 'border-slate-200'}`}>
              <p className={`${mutedText} mb-4`}>No tienes cursos aún. ¡Crea el primero!</p>
              <button onClick={() => openModal('course', 'add')} className="px-5 py-2.5 bg-blue-600 text-white rounded-2xl font-medium">
                Crear Curso
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {courses.map((course) => (
                <div key={course.id} className={`border rounded-[2rem] md:rounded-[2.5rem] overflow-hidden transition-all ${card}`}>
                  {/* Course Header */}
                  <div className="flex items-center justify-between p-4 md:p-5">
                    <button
                      onClick={() => toggleCourse(course.id)}
                      className="flex-1 flex items-center gap-3 md:gap-4 text-left"
                    >
                      <div className={`w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-gradient-to-br ${course.color} shadow-md flex items-center justify-center shrink-0`}>
                        <BookOpen size={20} className="text-white md:hidden" />
                        <BookOpen size={22} className="text-white hidden md:block" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h2 className="text-base md:text-lg font-bold truncate">{course.name}</h2>
                        {course.schedule && Array.isArray(course.schedule) && course.schedule.length > 0 ? (
                           <p className={`text-[10px] md:text-xs flex items-center gap-1 mt-0.5 ${mutedText}`}>
                             <Calendar size={12}/> {course.schedule[0].day} {course.schedule[0].startTime}
                             {course.schedule.length > 1 && ` (+${course.schedule.length - 1})`}
                           </p>
                        ) : null}
                      </div>
                    </button>
                    <div className="flex items-center gap-1 md:gap-2 ml-2">
                      <button onClick={() => openModal('course', 'edit', course)} className={`p-2 rounded-xl transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}>
                        <Pencil size={16} className={mutedText} />
                      </button>
                      <button onClick={() => handleDeleteCourse(course.id)} className="p-2 rounded-xl hover:bg-red-500/10 transition">
                        <Trash2 size={16} className="text-red-400" />
                      </button>
                      <button onClick={() => toggleCourse(course.id)} className={`p-1 rounded-xl transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}>
                         {expandedCourse === course.id ? <ChevronUp size={20} className={mutedText} /> : <ChevronDown size={20} className={mutedText} />}
                      </button>
                    </div>
                  </div>

                  {/* Sessions Panel */}
                  {expandedCourse === course.id && (
                    <div className={`border-t px-4 pb-4 md:px-5 md:pb-5 pt-4 ${isDark ? 'border-[#27272d]' : 'border-slate-100'}`}>
                      <div className="flex items-center justify-between mb-4">
                        <span className={`text-xs md:text-sm font-medium ${mutedText}`}>Sesiones ({sessionsByCourse[course.id]?.length || 0})</span>
                        <button
                          onClick={() => openModal('session', 'add', {}, course.id)}
                          className="text-xs md:text-sm flex items-center gap-1 text-blue-500 hover:text-blue-400 font-medium transition"
                        >
                          <Plus size={16}/> Agregar Sesión
                        </button>
                      </div>

                      {(!sessionsByCourse[course.id] || sessionsByCourse[course.id].length === 0) ? (
                        <p className={`text-sm text-center py-6 ${mutedText}`}>No hay sesiones aún.</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                          {sessionsByCourse[course.id].map((session) => (
                            <div
                              key={session.id}
                              className={`group relative rounded-2xl md:rounded-3xl border p-4 cursor-pointer transition hover:-translate-y-0.5 shadow-sm active:scale-[0.98] ${cardInner}`}
                              onClick={() => openSession(session, course.id)}
                            >
                              <div className="flex items-start justify-between mb-2">
                                <h3 className="font-semibold text-sm leading-tight pr-4">{session.title}</h3>
                                <div className="flex gap-1 md:opacity-0 group-hover:opacity-100 transition translate-y-[-2px]">
                                  <button onClick={(e) => { e.stopPropagation(); openModal('session', 'edit', session, course.id); }} className={`p-1.5 rounded-lg transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-200'}`}>
                                    <Pencil size={12} className={mutedText} />
                                  </button>
                                </div>
                              </div>
                              {session.topic && <p className={`text-[11px] mb-3 leading-tight ${mutedText}`}>{session.topic}</p>}
                              <div className="flex items-center justify-between mt-auto pt-2">
                                <span className={`text-[10px] md:text-xs flex items-center gap-1 ${mutedText}`}>
                                  <Calendar size={11}/> {session.date ? new Date(session.date).toLocaleDateString('es', { day:'2-digit', month:'short' }) : 'Sin fecha'}
                                </span>
                                <span className="text-[10px] text-blue-500 font-medium md:opacity-0 group-hover:opacity-100 transition">Abrir →</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        ) : (
          <ScheduleView
            courses={courses}
            sessions={Object.values(sessionsByCourse).flat()}
            isDark={isDark}
            onBack={() => setView('courses')}
          />
        )}
      </main>

      {/* ── Modal ──────────────────────────────────────────────────────────── */}
      {modal && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className={`w-full max-w-md border rounded-t-[2.5rem] sm:rounded-[2.5rem] p-6 shadow-2xl animate-in slide-in-from-bottom duration-300 ${card}`}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg md:text-xl font-bold">
                {modal.mode === 'add' ? 'Crear' : 'Editar'} {modal.type === 'course' ? 'Curso' : 'Sesión'}
              </h3>
              <button onClick={closeModal} className={`p-2 rounded-xl ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}>
                <X size={24} />
              </button>
            </div>

            <div className="space-y-4">
              {sharedFile && modal.type === 'session' && (
                <div className={`p-4 rounded-2xl border flex items-center gap-3 bg-blue-500/10 border-blue-500/20`}>
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-500">
                    <Music size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-blue-500 italic">Archivo compartido detectado</p>
                    <p className={`text-[10px] ${mutedText}`}>{sharedFile.name}</p>
                  </div>
                </div>
              )}

              {modal.type === 'course' ? (
                <>
                  <div>
                    <label className={`block text-[10px] md:text-xs font-bold uppercase tracking-wider mb-1.5 opacity-60`}>Nombre del Curso *</label>
                    <input className={`w-full px-4 py-3.5 rounded-2xl border text-sm outline-none transition ${inputCls}`}
                      placeholder="ej. Mecatrónica Aplicada"
                      value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div>
                    <ScheduleManager
                      isDark={isDark}
                      schedule={form.schedule}
                      onChange={(s) => setForm({ ...form, schedule: s })}
                    />
                  </div>
                  <div>
                    <label className={`block text-[10px] md:text-xs font-bold uppercase tracking-wider mb-2 opacity-60`}>Color del Tema</label>
                    <div className="flex gap-2.5 flex-wrap">
                      {COURSE_COLORS.map((c) => (
                        <button key={c.value} onClick={() => setForm({ ...form, color: c.value })}
                          className={`w-9 h-9 rounded-full bg-gradient-to-br ${c.value} transition transform active:scale-90 ring-offset-2 ${form.color === c.value ? `ring-2 ring-blue-500 ${isDark ? 'ring-offset-[#111114]' : 'ring-offset-white'}` : ''}`} />
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className={`block text-[10px] md:text-xs font-bold uppercase tracking-wider mb-1.5 opacity-60`}>Título de la Sesión *</label>
                    <input className={`w-full px-4 py-3.5 rounded-2xl border text-sm outline-none transition ${inputCls}`}
                      placeholder="ej. Clase 3 – Leyes de Newton"
                      value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                  </div>
                  <div>
                    <label className={`block text-[10px] md:text-xs font-bold uppercase tracking-wider mb-1.5 opacity-60`}>Tema / Resumen</label>
                    <textarea 
                      rows={2}
                      className={`w-full px-4 py-3.5 rounded-2xl border text-sm outline-none transition resize-none ${inputCls}`}
                      placeholder="ej. Primera y segunda ley de Newton..."
                      value={form.topic || ''} onChange={(e) => setForm({ ...form, topic: e.target.value })} />
                  </div>
                  <div>
                    <label className={`block text-[10px] md:text-xs font-bold uppercase tracking-wider mb-1.5 opacity-60`}>Fecha</label>
                    <input type="date" className={`w-full px-4 py-3.5 rounded-2xl border text-sm outline-none transition ${inputCls}`}
                      value={form.date ? form.date.substring(0,10) : ''} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                  </div>
                </>
              )}
            </div>

            <div className="flex gap-3 mt-8">
              <button onClick={closeModal} className={`flex-1 py-4 rounded-2xl border font-bold text-sm transition ${isDark ? 'border-[#27272d] hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'}`}>
                Cancelar
              </button>
              <button 
                onClick={handleSubmit} 
                disabled={saving || (modal.type === 'course' ? !form.name : !form.title)}
                className="flex-1 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-bold text-sm transition disabled:opacity-50 shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2"
              >
                {saving && <Loader2 size={18} className="animate-spin" />}
                {modal.mode === 'add' ? 'Crear Ahora' : 'Guardar Cambios'}
              </button>
            </div>
            <div className="h-6 sm:hidden" /> {/* Spacer for thumb room on mobile */}
          </div>
        </div>
      )}
    </div>
  );
}
