import React, { useState } from 'react';
import { Brain, Search, Wind, Droplets } from 'lucide-react';
import { useUIStore } from '../../store/useSessionStore';

export default function MentalReset() {
  const isDark = useUIStore((s) => s.theme) === 'dark';
  const [activeExercise, setActiveExercise] = useState('breathe');

  const card = isDark ? 'bg-[#111114] border-[#27272d]' : 'bg-white border-slate-200 shadow-sm';
  const activeCardInner = isDark ? 'bg-[#27272d] border-[#3f3f46]' : 'bg-blue-50 border-blue-200';
  const inactiveCardInner = isDark ? 'bg-[#1a1a1f] border-[#27272d] hover:bg-[#27272d]' : 'bg-slate-50 border-slate-200 hover:bg-slate-100';
  const mutedText = isDark ? 'text-zinc-500' : 'text-slate-500';

  const exercises = [
    { id: 'breathe', icon: Wind, title: 'Respiración Caja', desc: 'Inhala 4s, sostén 4s, exhala 4s.' },
    { id: 'scan', icon: Search, title: 'Escaneo Corporal', desc: 'Siente la tensión y suéltala.' },
    { id: 'hydrate', icon: Droplets, title: 'Hidratación', desc: 'Bebe agua, descansa la vista 20s.' },
  ];

  return (
    <div className={`p-8 rounded-[2rem] border animate-in fade-in flex flex-col min-h-[40vh] ${card}`}>
      <div className="flex items-center gap-3 mb-6">
        <Brain size={24} className="text-violet-500" />
        <div>
           <h3 className="text-xl font-bold">Reset Mental (Paso V)</h3>
           <p className={`text-sm ${mutedText}`}>Recupera el foco cuando tu mente divague.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {exercises.map(ex => {
           const Icon = ex.icon;
           const isActive = activeExercise === ex.id;
           return (
             <button 
               key={ex.id}
               onClick={() => setActiveExercise(ex.id)}
               className={`p-4 rounded-2xl border text-left transition-all ${isActive ? activeCardInner : inactiveCardInner}`}
             >
               <Icon size={20} className={isActive ? 'text-blue-500 mb-2' : `${mutedText} mb-2`} />
               <h4 className={`font-bold text-sm ${isActive ? '' : mutedText}`}>{ex.title}</h4>
               <p className={`text-xs mt-1 ${isActive ? (isDark ? 'text-zinc-300' : 'text-slate-600') : mutedText}`}>{ex.desc}</p>
             </button>
           );
        })}
      </div>

      {activeExercise === 'breathe' && (
        <div className="flex-1 flex flex-col items-center justify-center py-8">
          <div className="w-32 h-32 border-4 border-violet-500 rounded-2xl animate-pulse flex items-center justify-center">
            <span className="text-sm font-bold text-violet-500">Inhala/Exhala</span>
          </div>
          <p className={`mt-6 text-sm text-center max-w-sm ${mutedText}`}>Sigue el ritmo del cuadro. Suelta el teléfono y cierra los ojos.</p>
        </div>
      )}

      {/* Add logic for other exercises as needed */}
      {activeExercise !== 'breathe' && (
         <div className="flex-1 flex items-center justify-center p-8 text-center text-sm">
           Sigue las instrucciones descritas en la tarjeta correspondiente.
         </div>
      )}
    </div>
  );
}
