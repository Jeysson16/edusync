import React, { useState } from 'react';
import { Target, Mic, Calendar as CalendarIcon, Loader2, Settings as SettingsIcon, Crosshair, Brain, TrendingDown } from 'lucide-react';
import { useAuthStore, useUIStore } from '../../store/useSessionStore';
import { useVoiceCommand } from '../../hooks/useVoiceCommand';
import { addTask } from '../../services/firestoreService';
import ConfigView from './ConfigView';
import GoalsPanel from './GoalsPanel';
import SmartAgenda from './SmartAgenda';
import FocusMode from './FocusMode';
import MentalReset from './MentalReset';
import RealityCheck from './RealityCheck';

export function ProductivitySystem({ view }) {
  const { user } = useAuthStore();
  const isDark = useUIStore((s) => s.theme) === 'dark';
  const [activeTab, setActiveTab] = useState('reality'); // 'reality', 'goals', 'schedule', 'voice', 'config', 'focus', 'reset'
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);

  // Voice command hook integration
  const { isListening, transcript, toggleListening, supported } = useVoiceCommand(async (text) => {
    if (!text || !user?.uid) return;
    setIsProcessingVoice(true);
    try {
       await addTask(user.uid, {
         title: text,
         status: 'pending',
         date: null,
         time: null,
         goalId: null,
         source: 'voice'
       });
    } catch (e) {
       console.error("Error saving voice task", e);
    } finally {
       setIsProcessingVoice(false);
    }
  });

  const bg = isDark ? 'bg-[#0a0a0c] text-white' : 'bg-slate-100 text-slate-900';
  const card = isDark ? 'bg-[#111114] border-[#27272d]' : 'bg-white border-slate-200 shadow-sm';
  const mutedText = isDark ? 'text-zinc-500' : 'text-slate-400';

  const TABS = [
    { id: 'reality', label: 'Realidad', icon: TrendingDown },
    { id: 'goals', label: 'Metas', icon: Target },
    { id: 'schedule', label: 'Agenda IA', icon: CalendarIcon },
    { id: 'focus', label: 'Enfoque', icon: Crosshair },
    { id: 'reset', label: 'Reset Mental', icon: Brain },
    { id: 'voice', label: 'Captura', icon: Mic },
    { id: 'config', label: 'Config.', icon: SettingsIcon },
  ];

  return (
    <div className={`space-y-6 animate-in slide-in-from-bottom-8 duration-500`}>
      {/* Header and Welcome */}
      <div className={`p-6 rounded-[2rem] border ${card} relative overflow-hidden`}>
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-blue-500/5" />
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-500">
              Sistema de Productividad
            </h1>
            <p className={`mt-2 text-sm md:text-base max-w-lg ${mutedText}`}>
              Basado en 6 pasos. Usa la IA para agendar y tu voz para registrar fricción cero.
            </p>
          </div>
          <div className="flex gap-2 bg-black/5 dark:bg-white/5 p-1 rounded-2xl border border-black/5 dark:border-white/5 self-start overflow-x-auto w-full xl:w-auto scrollbar-hide">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`p-2.5 sm:px-4 sm:py-2 flex items-center gap-2 rounded-xl text-sm font-medium transition-all shrink-0 ${
                    isActive 
                      ? 'bg-white dark:bg-[#27272d] text-blue-600 dark:text-blue-400 shadow-sm' 
                      : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                  }`}
                  title={tab.label}
                >
                  <Icon size={18} />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="mt-6">
        {activeTab === 'config' && <ConfigView />}
        
        {activeTab === 'voice' && (
           <div className={`border rounded-[2rem] p-8 md:p-12 text-center flex flex-col items-center justify-center min-h-[40vh] animate-in fade-in zoom-in-95 duration-300 ${card}`}>
             <div className="mb-6 relative">
                {isListening && (
                  <div className="absolute inset-0 rounded-full bg-blue-500/20 animate-ping" style={{ transform: 'scale(1.5)' }} />
                )}
                <button 
                  onClick={toggleListening}
                  className={`relative z-10 w-20 h-20 rounded-full shadow-xl flex items-center justify-center transition-all transform active:scale-95 ${
                    isListening 
                      ? 'bg-red-500 text-white shadow-red-500/30' 
                      : 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-blue-500/30'
                  }`}
                >
                  {isProcessingVoice ? <Loader2 size={32} className="animate-spin" /> : <Mic size={32} className={isListening ? 'animate-pulse' : ''} />}
                </button>
             </div>
             
             <h3 className="text-xl font-bold mb-2">
               {isListening ? 'Escuchando...' : 'Captura Rápida'}
             </h3>
             <p className={`text-sm max-w-md ${mutedText}`}>
               {isListening 
                  ? 'Habla ahora. Puedes decir "Recuérdame leer el capítulo 4 mañana" o "Añadir tarea: Estudiar para el examen".'
                  : 'Toca el micrófono y dicta tus tareas. Se enviarán al sistema para que Gemini las agende automáticamente.'}
             </p>
             
             {transcript && (
               <div className={`mt-8 p-4 rounded-2xl w-full max-w-lg italic text-sm ${isDark ? 'bg-[#1a1a1f] text-zinc-300 border border-[#27272d]' : 'bg-slate-50 text-slate-700 border border-slate-200'}`}>
                 "{transcript}"
               </div>
             )}
             
             {!supported && (
               <p className="mt-4 text-xs text-red-500 font-medium bg-red-500/10 px-3 py-1.5 rounded-lg">
                 Tu navegador no soporta reconocimiento de voz nativo.
               </p>
             )}
           </div>
        )}

        {activeTab === 'reality' && <RealityCheck />}
        {activeTab === 'goals' && <GoalsPanel />}
        {activeTab === 'schedule' && <SmartAgenda />}
        {activeTab === 'focus' && <FocusMode />}
        {activeTab === 'reset' && <MentalReset />}
      </div>
    </div>
  );
}
