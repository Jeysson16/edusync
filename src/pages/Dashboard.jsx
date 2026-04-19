import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Plus, Pencil, Trash2, X, Sun, Moon, LogOut, Calendar, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../config/firebase';
import { useAuthStore, useUIStore, useSessionStore } from '../store/useSessionStore';
import {
  getCourses, addCourse, updateCourse, deleteCourse,
  getSessions, addSession, updateSession, deleteSession,
} from '../services/firestoreService';
import { ScheduleManager } from '../components/schedule/ScheduleManager';
import { ScheduleView } from '../components/schedule/ScheduleView';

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
  // modal: { type: 'course'|'session', mode:'add'|'edit', data?, courseId? }
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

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

  const closeModal = () => { setModal(null); setForm({}); };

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
          await addSession(uid, cid, { title: form.title, date: form.date, topic: form.topic });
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
    <div className={`min-h-screen ${bg} transition-colors duration-300`}>
      {/* ── Navbar ─────────────────────────────────────────────────────────── */}
      <nav className={`sticky top-0 z-50 border-b backdrop-blur-xl ${isDark ? 'bg-[#0a0a0c]/80 border-[#27272d]' : 'bg-white/80 border-slate-200'}`}>
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-500/20">
              <BookOpen size={18} className="text-white" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-indigo-500">
              EduSync
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={toggleTheme} className={`p-2 rounded-xl border transition ${isDark ? 'border-[#27272d] hover:bg-[#1a1a1f]' : 'border-slate-200 hover:bg-slate-100'}`}>
              {isDark ? <Sun size={18} className="text-yellow-400" /> : <Moon size={18} className="text-slate-600" />}
            </button>
            <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm ${isDark ? 'border-[#27272d]' : 'border-slate-200'}`}>
              <img src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.email}&background=3b82f6&color=fff`} className="w-6 h-6 rounded-full" alt="" />
              <span className={mutedText}>{user?.displayName || user?.email?.split('@')[0]}</span>
            </div>
            <button onClick={() => signOut(auth)} className={`p-2 rounded-xl border transition ${isDark ? 'border-[#27272d] hover:bg-[#1a1a1f] text-zinc-400 hover:text-white' : 'border-slate-200 hover:bg-slate-100 text-slate-400 hover:text-slate-900'}`}>
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </nav>

      {/* ── Main ──────────────────────────────────────────────────────────── */}
      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">{view === 'courses' ? 'Mis Cursos' : 'Horario Interactivo'}</h1>
            <p className={`text-sm mt-1 ${mutedText}`}>
              {view === 'courses' ? 'Gestiona tus materias y sesiones de estudio' : 'Visualización completa de tu calendario y línea de tiempo'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setView(view === 'courses' ? 'schedule' : 'courses')}
              className={`px-5 py-2.5 rounded-2xl font-medium flex items-center gap-2 transition border ${isDark ? 'border-[#27272d] hover:bg-[#1a1a1f]' : 'border-slate-200 hover:bg-slate-50'}`}
            >
              <Calendar size={20} className="text-blue-500" />
              {view === 'courses' ? 'Ver Horario' : 'Ver Cursos'}
            </button>
            <button
              onClick={() => openModal('course', 'add')}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-medium flex items-center gap-2 shadow-lg shadow-blue-600/20 transition"
            >
              <Plus size={20} /> Nuevo Curso
            </button>
          </div>
        </div>

        {view === 'courses' ? (
          loading ? (
            <div className="flex justify-center py-24">
              <Loader2 size={32} className="animate-spin text-blue-500" />
            </div>
          ) : courses.length === 0 ? (
            <div className={`border-2 border-dashed rounded-3xl p-16 text-center ${isDark ? 'border-[#27272d]' : 'border-slate-200'}`}>
              <p className={`${mutedText} mb-4`}>No tienes cursos aún. ¡Crea el primero!</p>
              <button onClick={() => openModal('course', 'add')} className="px-5 py-2.5 bg-blue-600 text-white rounded-2xl font-medium">
                Crear Curso
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {courses.map((course) => (
                <div key={course.id} className={`border rounded-3xl overflow-hidden transition-all ${card}`}>
                  {/* Course Header */}
                  <button
                    onClick={() => toggleCourse(course.id)}
                    className="w-full flex items-center justify-between p-5 text-left"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${course.color} shadow-md flex items-center justify-center`}>
                        <BookOpen size={22} className="text-white" />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold">{course.name}</h2>
                        {course.schedule && Array.isArray(course.schedule) && course.schedule.length > 0 ? (
                           <p className={`text-xs flex items-center gap-1 mt-0.5 ${mutedText}`}>
                             <Calendar size={12}/> {course.schedule[0].day} {course.schedule[0].startTime}
                             {course.schedule.length > 1 && ` (+${course.schedule.length - 1})`}
                           </p>
                        ) : typeof course.schedule === 'string' && course.schedule ? (
                           <p className={`text-xs flex items-center gap-1 mt-0.5 ${mutedText}`}><Calendar size={12}/> {course.schedule}</p>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={(e) => { e.stopPropagation(); openModal('course', 'edit', course); }} className={`p-2 rounded-xl transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}>
                        <Pencil size={16} className={mutedText} />
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); handleDeleteCourse(course.id); }} className="p-2 rounded-xl hover:bg-red-500/10 transition">
                        <Trash2 size={16} className="text-red-400" />
                      </button>
                      {expandedCourse === course.id ? <ChevronUp size={20} className={mutedText} /> : <ChevronDown size={20} className={mutedText} />}
                    </div>
                  </button>

                  {/* Sessions Panel */}
                  {expandedCourse === course.id && (
                    <div className={`border-t px-5 pb-5 pt-4 ${isDark ? 'border-[#27272d]' : 'border-slate-100'}`}>
                      <div className="flex items-center justify-between mb-4">
                        <span className={`text-sm font-medium ${mutedText}`}>Sesiones ({sessionsByCourse[course.id]?.length || 0})</span>
                        <button
                          onClick={() => openModal('session', 'add', {}, course.id)}
                          className="text-sm flex items-center gap-1 text-blue-500 hover:text-blue-400 font-medium transition"
                        >
                          <Plus size={16}/> Agregar Sesión
                        </button>
                      </div>

                      {(!sessionsByCourse[course.id] || sessionsByCourse[course.id].length === 0) ? (
                        <p className={`text-sm text-center py-6 ${mutedText}`}>No hay sesiones. Crea la primera.</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {sessionsByCourse[course.id].map((session) => (
                            <div
                              key={session.id}
                              className={`group relative rounded-2xl border p-4 cursor-pointer transition hover:-translate-y-0.5 shadow-sm ${cardInner}`}
                              onClick={() => openSession(session, course.id)}
                            >
                              <div className="flex items-start justify-between mb-3">
                                <h3 className="font-semibold text-sm leading-tight pr-4">{session.title}</h3>
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                                  <button onClick={(e) => { e.stopPropagation(); openModal('session', 'edit', session, course.id); }} className={`p-1 rounded-lg transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-200'}`}>
                                    <Pencil size={13} className={mutedText} />
                                  </button>
                                  <button onClick={(e) => { e.stopPropagation(); handleDeleteSession(course.id, session.id); }} className="p-1 rounded-lg hover:bg-red-500/10 transition">
                                    <Trash2 size={13} className="text-red-400" />
                                  </button>
                                </div>
                              </div>
                              {session.topic && <p className={`text-xs mb-3 ${mutedText}`}>{session.topic}</p>}
                              <div className="flex items-center justify-between">
                                <span className={`text-xs flex items-center gap-1 ${mutedText}`}>
                                  <Calendar size={11}/> {session.date ? new Date(session.date).toLocaleDateString('es', { day:'2-digit', month:'short' }) : 'Sin fecha'}
                                </span>
                                <span className="text-xs text-blue-500 font-medium opacity-0 group-hover:opacity-100 transition">Abrir →</span>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className={`w-full max-w-md border rounded-3xl p-6 shadow-2xl ${card}`}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold">
                {modal.mode === 'add' ? 'Crear' : 'Editar'} {modal.type === 'course' ? 'Curso' : 'Sesión'}
              </h3>
              <button onClick={closeModal} className={`p-2 rounded-xl ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}>
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              {modal.type === 'course' ? (
                <>
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${mutedText}`}>Nombre del Curso *</label>
                    <input className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none transition ${inputCls}`}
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
                    <label className={`block text-xs font-medium mb-2 ${mutedText}`}>Color</label>
                    <div className="flex gap-2 flex-wrap">
                      {COURSE_COLORS.map((c) => (
                        <button key={c.value} onClick={() => setForm({ ...form, color: c.value })}
                          className={`w-8 h-8 rounded-full bg-gradient-to-br ${c.value} transition ring-offset-2 ${form.color === c.value ? 'ring-2 ring-blue-400 ring-offset-[#111114]' : ''}`} />
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${mutedText}`}>Título de la Sesión *</label>
                    <input className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none transition ${inputCls}`}
                      placeholder="ej. Clase 3 – Leyes de Newton"
                      value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                  </div>
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${mutedText}`}>Tema / Resumen</label>
                    <input className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none transition ${inputCls}`}
                      placeholder="ej. Primera y segunda ley de Newton"
                      value={form.topic || ''} onChange={(e) => setForm({ ...form, topic: e.target.value })} />
                  </div>
                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${mutedText}`}>Fecha</label>
                    <input type="date" className={`w-full px-4 py-3 rounded-2xl border text-sm outline-none transition ${inputCls}`}
                      value={form.date ? form.date.substring(0,10) : ''} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                  </div>
                </>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={closeModal} className={`flex-1 py-3 rounded-2xl border font-medium text-sm transition ${isDark ? 'border-[#27272d] hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'}`}>
                Cancelar
              </button>
              <button onClick={handleSubmit} disabled={saving || (modal.type === 'course' ? !form.name : !form.title)}
                className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-medium text-sm transition disabled:opacity-50 flex items-center justify-center gap-2">
                {saving && <Loader2 size={16} className="animate-spin" />}
                {modal.mode === 'add' ? 'Crear' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
