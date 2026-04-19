import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, CheckSquare, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import { useAuthStore, useUIStore } from '../../store/useSessionStore';
import { getTasks, addTask, updateTask, deleteTask, getGoals, getCourses } from '../../services/firestoreService';
import { analyzeSchedule } from '../../services/geminiService';

export default function SmartAgenda() {
  const { user } = useAuthStore();
  const isDark = useUIStore((s) => s.theme) === 'dark';
  
  const [tasks, setTasks] = useState([]);
  const [goals, setGoals] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiAdvice, setAiAdvice] = useState('');

  // New manual task
  const [newTaskText, setNewTaskText] = useState('');

  const uid = user?.uid;
  const mutedText = isDark ? 'text-zinc-500' : 'text-slate-500';
  const card = isDark ? 'bg-[#111114] border-[#27272d]' : 'bg-white border-slate-200 shadow-sm';
  const inputBg = isDark ? 'bg-[#1a1a1f] border-[#27272d] text-white' : 'bg-slate-50 border-slate-200 text-slate-900';

  const loadData = async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const [_tasks, _goals, _courses] = await Promise.all([
        getTasks(uid),
        getGoals(uid),
        getCourses(uid)
      ]);
      setTasks(_tasks);
      setGoals(_goals);
      setCourses(_courses);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [uid]);

  const handleAddTask = async (e) => {
    if (e) e.preventDefault();
    if (!newTaskText.trim()) return;

    try {
      await addTask(uid, {
        title: newTaskText.trim(),
        status: 'pending',
        date: null,
        time: null,
        goalId: null
      });
      setNewTaskText('');
      await loadData();
    } catch (error) {
      console.error(error);
    }
  };

  const handleGenerateSchedule = async () => {
    setAnalyzing(true);
    setAiAdvice('');
    try {
      const response = await analyzeSchedule(goals, tasks, courses, 3);
      if (response) {
        setAiAdvice(response.productivityAdvice);
        
        // Update all tasks with AI suggested dates
        const updatePromises = response.taskSchedules.map(async (schedule) => {
          // Just find the matching task by title or ID (If Gemini understood ID)
          // Simplified matching for safety if ID got garbled by LLM
          const taskToUpdate = tasks.find(t => t.id === schedule.taskId);
          if (taskToUpdate) {
            return updateTask(uid, taskToUpdate.id, {
              date: schedule.recommendedDate,
              time: schedule.recommendedTime,
              aiReason: schedule.reason
            });
          }
        });
        
        await Promise.all(updatePromises.filter(Boolean));
        await loadData(); // Reload tasks with new dates
      }
    } catch (error) {
      console.error(error);
      alert('Error ejecutando motor IA: ' + error.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const toggleTask = async (task) => {
    await updateTask(uid, task.id, { status: task.status === 'completed' ? 'pending' : 'completed' });
    await loadData();
  };

  if (loading) {
    return <div className="text-center p-8 text-blue-500 animate-pulse">Cargando tareas...</div>;
  }

  const pendingUnscheduled = tasks.filter(t => t.status === 'pending' && !t.date);
  const scheduledTasks = tasks.filter(t => t.status === 'pending' && t.date);

  return (
    <div className={`space-y-6 animate-in fade-in zoom-in-95 duration-300`}>
      {/* Action Header */}
      <div className={`p-6 rounded-[2rem] border ${card}`}>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CalendarIcon size={24} className="text-yellow-500" />
            <div>
              <h2 className="text-xl font-bold">Agendamiento Inteligente</h2>
              <p className={`text-sm ${mutedText}`}>Deja que Gemini ubique tus tareas usando el hueco de tus cursos.</p>
            </div>
          </div>
          <button 
            onClick={handleGenerateSchedule}
            disabled={analyzing || pendingUnscheduled.length === 0}
            className="w-full md:w-auto px-5 py-2.5 bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black font-bold rounded-xl shadow-lg shadow-yellow-500/20 disabled:opacity-50 transition flex items-center justify-center gap-2"
          >
            {analyzing ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {analyzing ? 'Generando...' : 'Optimizar Horario con IA'}
          </button>
        </div>

        {aiAdvice && (
          <div className="mt-6 p-4 rounded-xl bg-gradient-to-br from-amber-500/10 to-yellow-500/5 border border-yellow-500/20 flex gap-3 text-sm">
            <AlertCircle className="text-yellow-500 flex-shrink-0" size={20} />
            <div className="text-amber-700 dark:text-amber-300">
               <span className="font-bold block mb-1">Gemini AI dice:</span>
               {aiAdvice}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Unscheduled Tasks */}
        <div className={`p-6 rounded-[2rem] border ${card}`}>
           <h3 className="font-bold flex items-center gap-2 mb-4">
             <CheckSquare size={18} className={mutedText} /> 
             Pendientes de Asignar ({pendingUnscheduled.length})
           </h3>
           
           <form onSubmit={handleAddTask} className="mb-4">
             <input 
                value={newTaskText} onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="Añadir una micro-tarea rápida..."
                className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-colors ${inputBg}`}
             />
           </form>

           <div className="space-y-2">
             {pendingUnscheduled.length === 0 ? (
               <p className={`text-sm py-4 text-center ${mutedText}`}>Todo está agendado.</p>
             ) : (
               pendingUnscheduled.map(t => (
                 <div key={t.id} className={`p-3 rounded-xl border text-sm flex items-start gap-3 ${isDark ? 'border-[#27272d] bg-[#1a1a1f]/50' : 'border-slate-100 bg-slate-50'}`}>
                    <div className="flex-1">{t.title}</div>
                 </div>
               ))
             )}
           </div>
        </div>

        {/* Scheduled Tasks */}
        <div className={`p-6 rounded-[2rem] border ${card}`}>
           <h3 className="font-bold flex items-center gap-2 mb-4">
             <CalendarIcon size={18} className="text-blue-500" /> 
             Próximos días ({scheduledTasks.length})
           </h3>
           
           <div className="space-y-3">
             {scheduledTasks.length === 0 ? (
               <p className={`text-sm py-4 text-center ${mutedText}`}>No hay tareas por hacer. Pide a la IA que asigne algunas.</p>
             ) : (
               scheduledTasks.sort((a,b) => new Date(a.date) - new Date(b.date)).map(t => (
                 <div key={t.id} className={`p-3 rounded-xl border text-sm flex items-start gap-3 transition ${isDark ? 'border-[#27272d] bg-[#1a1a1f]' : 'border-slate-200 bg-white'}`}>
                    <input type="checkbox" checked={t.status === 'completed'} onChange={() => toggleTask(t)} className="mt-1" />
                    <div className="flex-1">
                      <div className="font-bold">{t.title}</div>
                      <div className={`flex items-center gap-1 text-xs mt-1 font-medium ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                        {t.date} {t.time && `a las ${t.time}`}
                      </div>
                      {t.aiReason && <div className={`text-xs mt-1 ${mutedText} italic`}>"{t.aiReason}"</div>}
                    </div>
                 </div>
               ))
             )}
           </div>
        </div>
      </div>
    </div>
  );
}
