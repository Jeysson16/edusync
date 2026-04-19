import React, { useState, useEffect } from 'react';
import { Target, Plus, Pencil, Trash2, CheckCircle2, Circle } from 'lucide-react';
import { useAuthStore, useUIStore } from '../../store/useSessionStore';
import { getGoals, addGoal, updateGoal, deleteGoal } from '../../services/firestoreService';

export default function GoalsPanel() {
  const { user } = useAuthStore();
  const isDark = useUIStore((s) => s.theme) === 'dark';
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);

  // New goal state
  const [newGoalText, setNewGoalText] = useState('');

  const uid = user?.uid;
  const mutedText = isDark ? 'text-zinc-500' : 'text-slate-500';
  const card = isDark ? 'bg-[#111114] border-[#27272d]' : 'bg-white border-slate-200 shadow-sm';
  const inputBg = isDark ? 'bg-[#1a1a1f] border-[#27272d] text-white' : 'bg-slate-50 border-slate-200 text-slate-900';

  const loadGoals = async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const data = await getGoals(uid);
      setGoals(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadGoals(); }, [uid]);

  const handleAddGoal = async (e) => {
    if (e) e.preventDefault();
    if (!newGoalText.trim() || !uid) return;

    try {
      await addGoal(uid, {
        title: newGoalText.trim(),
        description: '',
        status: 'active',
        progress: 0
      });
      setNewGoalText('');
      await loadGoals();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (goalId) => {
    if(!window.confirm('¿Eliminar esta meta?')) return;
    await deleteGoal(uid, goalId);
    await loadGoals();
  };
  
  const toggleStatus = async (goal) => {
    const newStatus = goal.status === 'completed' ? 'active' : 'completed';
    await updateGoal(uid, goal.id, { status: newStatus });
    await loadGoals();
  };

  if (loading) {
    return <div className="text-center p-8 text-blue-500 animate-pulse">Cargando metas...</div>;
  }

  return (
    <div className={`p-6 rounded-[2rem] border animate-in fade-in zoom-in-95 duration-300 ${card}`}>
      <div className="flex items-center gap-3 mb-6">
        <Target size={24} className="text-indigo-500" />
        <div>
          <h2 className="text-xl font-bold">Mis Sistemas (Metas)</h2>
          <p className={`text-sm ${mutedText}`}>Crea sistemas iterables, no solo sueños distantes.</p>
        </div>
      </div>

      <form onSubmit={handleAddGoal} className="flex gap-2 mb-6">
        <input 
          type="text"
          value={newGoalText}
          onChange={(e) => setNewGoalText(e.target.value)}
          placeholder="Ej: Aprobar Física II con 18"
          className={`flex-1 px-4 py-3 rounded-2xl border outline-none focus:border-indigo-500 transition-colors ${inputBg}`}
        />
        <button 
          type="submit"
          disabled={!newGoalText.trim()}
          className="px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-medium transition-colors disabled:opacity-50"
        >
          <Plus size={20} />
        </button>
      </form>

      <div className="space-y-3">
        {goals.length === 0 ? (
          <p className={`text-center py-6 text-sm ${mutedText}`}>Aún no has definido ningún sistema.</p>
        ) : (
          goals.map(goal => (
            <div key={goal.id} className={`flex items-center justify-between p-4 rounded-xl border transition-all ${isDark ? 'border-[#27272d] bg-[#1a1a1f]/50' : 'border-slate-100 bg-slate-50'}`}>
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <button onClick={() => toggleStatus(goal)}>
                  {goal.status === 'completed' 
                    ? <CheckCircle2 size={20} className="text-emerald-500" />
                    : <Circle size={20} className={mutedText} />
                  }
                </button>
                <div className="flex-1 min-w-0">
                  <h4 className={`font-semibold text-sm truncate ${goal.status === 'completed' ? 'line-through opacity-50' : ''}`}>
                    {goal.title}
                  </h4>
                  {goal.description && <p className={`text-xs truncate ${mutedText}`}>{goal.description}</p>}
                </div>
              </div>
              
              <div className="flex items-center gap-2 ml-4">
                 <button onClick={() => handleDelete(goal.id)} className={`p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors`}>
                   <Trash2 size={16} />
                 </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
