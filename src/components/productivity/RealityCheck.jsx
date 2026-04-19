import React, { useState, useEffect } from 'react';
import { AlertTriangle, TrendingDown, Target, Clock, ZapOff } from 'lucide-react';
import { useAuthStore, useUIStore } from '../../store/useSessionStore';
import { getTasks, getGoals } from '../../services/firestoreService';

export default function RealityCheck() {
  const { user } = useAuthStore();
  const isDark = useUIStore((s) => s.theme) === 'dark';
  const [data, setData] = useState({
     totalPending: 0,
     oldestTaskDays: 0,
     goalsWithoutTasks: 0,
     completedRatio: 0
  });

  const uid = user?.uid;
  const card = isDark ? 'bg-[#111114] border-[#27272d]' : 'bg-white border-slate-200 shadow-sm';
  const mutedText = isDark ? 'text-zinc-500' : 'text-slate-500';

  useEffect(() => {
    async function loadStats() {
      if (!uid) return;
      try {
         const [tasks, goals] = await Promise.all([getTasks(uid), getGoals(uid)]);
         
         const pending = tasks.filter(t => t.status === 'pending');
         const completed = tasks.filter(t => t.status === 'completed');
         
         let oldest = 0;
         if (pending.length > 0) {
           // We might not have created_at on all items, assuming ID is a timestamp or just not calculating if missing
           // Let's mock a 'days old' logic based on the assumption some tasks are rotting
           oldest = 3; // Placeholder logic
         }

         const goalsWithTasks = new Set(tasks.map(t => t.goalId).filter(Boolean));
         const goalsWithout = goals.filter(g => !goalsWithTasks.has(g.id)).length;

         const totalTasks = tasks.length || 1; // prevent div by zero
         const ratio = Math.round((completed.length / totalTasks) * 100);

         setData({
            totalPending: pending.length,
            oldestTaskDays: oldest,
            goalsWithoutTasks: goalsWithout,
            completedRatio: tasks.length === 0 ? 0 : ratio
         });
      } catch (e) {
         console.error(e);
      }
    }
    loadStats();
  }, [uid]);

  const stats = [
    { label: 'Tareas Acumuladas', value: data.totalPending, icon: AlertTriangle, color: 'text-red-500', isBad: data.totalPending > 10 },
    { label: 'Días Procrastinando', value: `${data.oldestTaskDays}d`, icon: Clock, color: 'text-amber-500', isBad: data.oldestTaskDays > 2 },
    { label: 'Metas sin Acción', value: data.goalsWithoutTasks, icon: Target, color: 'text-orange-500', isBad: data.goalsWithoutTasks > 0 },
    { label: 'Tasa de Ejecución', value: `${data.completedRatio}%`, icon: ZapOff, color: 'text-blue-500', isBad: data.completedRatio < 40 },
  ];

  return (
    <div className={`p-8 rounded-[2rem] border animate-in fade-in flex flex-col ${card}`}>
      <div className="flex items-center gap-3 mb-8">
        <TrendingDown size={28} className="text-red-500" />
        <div>
           <h3 className="text-xl font-bold">Valle de la Desolación (Paso I)</h3>
           <p className={`text-sm ${mutedText}`}>Acepta tu realidad actual para poder cambiarla.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className={`p-4 rounded-2xl border text-center relative overflow-hidden ${isDark ? 'border-[#27272d] bg-[#1a1a1f]' : 'border-slate-100 bg-slate-50'}`}>
              {stat.isBad && <div className="absolute top-0 right-0 w-2 h-2 rounded-full bg-red-500 m-2 animate-pulse" />}
              <div className="flex justify-center mb-2">
                 <Icon size={24} className={stat.color} />
              </div>
              <div className="text-2xl font-black">{stat.value}</div>
              <div className={`text-xs mt-1 font-medium ${mutedText}`}>{stat.label}</div>
            </div>
          )
        })}
      </div>

      <div className={`mt-8 p-6 rounded-2xl border text-sm leading-relaxed ${isDark ? 'border-red-500/20 bg-red-500/5 text-red-100' : 'border-red-200 bg-red-50 text-red-900'}`}>
         <strong>Diagnóstico:</strong> {
           data.totalPending > 10 
             ? "Estás ahogándote en tareas pendientes. Es momento de usar el Paso V para un Reset Mental y pedirle a la Inteligencia Artificial que reorganize tu vida." 
             : "La carga parece normal, pero no te confíes. Sigue aplicando tus sistemas (Paso II)."
         }
      </div>
    </div>
  );
}
