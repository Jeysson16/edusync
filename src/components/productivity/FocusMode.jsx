import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Crosshair } from 'lucide-react';
import { useUIStore } from '../../store/useSessionStore';

export default function FocusMode() {
  const isDark = useUIStore((s) => s.theme) === 'dark';
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState('focus'); // 'focus' | 'break'

  useEffect(() => {
    let interval = null;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((t) => t - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsRunning(false);
      // Automatically switch modes
      if (mode === 'focus') {
        setMode('break');
        setTimeLeft(5 * 60);
        // Browser Notification
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('EduSync', { body: '¡Buen trabajo! Es hora de un breve descanso.' });
        }
      } else {
        setMode('focus');
        setTimeLeft(25 * 60);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('EduSync', { body: 'El descanso terminó. ¡A concentrarse!' });
        }
      }
    }
    return () => clearInterval(interval);
  }, [isRunning, timeLeft, mode]);

  const toggleTimer = () => {
    // Request permission on first interaction
    if (!isRunning && 'Notification' in window && Notification.permission !== 'granted') {
      Notification.requestPermission();
    }
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(mode === 'focus' ? 25 * 60 : 5 * 60);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const card = isDark ? 'bg-[#111114] border-[#27272d]' : 'bg-white border-slate-200 shadow-sm';
  const mutedText = isDark ? 'text-zinc-500' : 'text-slate-400';
  
  const circleColor = mode === 'focus' 
    ? (isDark ? 'stroke-red-500' : 'stroke-red-500') 
    : (isDark ? 'stroke-emerald-500' : 'stroke-emerald-500');

  const strokeDashoffset = 880 - (880 * (timeLeft / (mode === 'focus' ? 25 * 60 : 5 * 60)));

  return (
    <div className={`p-8 rounded-[2rem] border animate-in fade-in flex flex-col items-center justify-center min-h-[40vh] ${card}`}>
      <div className="text-center mb-8">
        <h3 className="text-xl font-bold flex items-center justify-center gap-2">
          <Crosshair size={24} className={mode === 'focus' ? 'text-red-500' : 'text-emerald-500'} />
          Modo Focus (Paso IV)
        </h3>
        <p className={`text-sm mt-1 ${mutedText}`}>Concentración extrema sin distracciones.</p>
      </div>

      <div className="relative w-64 h-64 flex items-center justify-center">
         <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 300 300">
           <circle className={`stroke-black/5 dark:stroke-white/5 fill-transparent`} cx="150" cy="150" r="140" strokeWidth="12" />
           <circle 
             className={`${circleColor} fill-transparent transition-all duration-1000 ease-linear`} 
             cx="150" cy="150" r="140" strokeWidth="12" strokeLinecap="round"
             style={{ strokeDasharray: 880, strokeDashoffset }}
           />
         </svg>
         <div className="relative z-10 flex flex-col items-center">
            <span className="text-6xl font-black font-mono tracking-tighter">{formatTime(timeLeft)}</span>
            <span className={`text-sm font-bold tracking-widest uppercase mt-2 ${mode === 'focus' ? 'text-red-500' : 'text-emerald-500'}`}>
              {mode === 'focus' ? 'Enfoque' : 'Descanso'}
            </span>
         </div>
      </div>

      <div className="flex items-center gap-4 mt-10">
        <button 
          onClick={toggleTimer}
          className={`w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95 ${
             isRunning 
               ? 'bg-zinc-800 text-white hover:bg-zinc-700' 
               : (mode === 'focus' ? 'bg-red-500 text-white hover:bg-red-400 shadow-red-500/30' : 'bg-emerald-500 text-white hover:bg-emerald-400 shadow-emerald-500/30')
          }`}
        >
          {isRunning ? <Pause size={28} /> : <Play size={28} className="translate-x-0.5" />}
        </button>
        <button 
          onClick={resetTimer}
          className={`w-12 h-12 rounded-full flex items-center justify-center border transition-colors ${isDark ? 'border-[#27272d] hover:bg-[#1a1a1f] text-zinc-400' : 'border-slate-200 hover:bg-slate-100 text-slate-500'}`}
        >
          <RotateCcw size={20} />
        </button>
      </div>
    </div>
  );
}
