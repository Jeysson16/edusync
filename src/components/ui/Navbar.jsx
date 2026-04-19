import React from 'react';
import { BookOpen, Sun, Moon, LogOut, Calendar, Home, CheckSquare } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../../config/firebase';

export function Navbar({ user, theme, toggleTheme, view, setView, isDark }) {
  const mutedText = isDark ? 'text-zinc-500' : 'text-slate-400';
  
  return (
    <>
      {/* Desktop Navbar */}
      <nav className={`sticky top-0 z-50 border-b backdrop-blur-xl hidden md:block ${isDark ? 'bg-[#0a0a0c]/80 border-[#27272d]' : 'bg-white/80 border-slate-200'}`}>
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-500/20">
              <BookOpen size={18} className="text-white" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-indigo-500">
              EduSync
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 p-1 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5">
               <button 
                onClick={() => setView('courses')}
                className={`px-4 py-1.5 rounded-xl text-sm font-medium transition ${view === 'courses' ? 'bg-blue-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                Cursos
              </button>
              <button 
                onClick={() => setView('schedule')}
                className={`px-4 py-1.5 rounded-xl text-sm font-medium transition ${view === 'schedule' ? 'bg-blue-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                Horario
              </button>
              <button 
                onClick={() => setView('productivity')}
                className={`flex items-center gap-1 px-4 py-1.5 rounded-xl text-sm font-medium transition ${view === 'productivity' ? 'bg-blue-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                Metas
              </button>
            </div>

            <div className="h-6 w-px bg-zinc-800" />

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

      {/* Mobile Bottom Navigation */}
      <nav className={`fixed bottom-0 left-0 right-0 z-50 border-t backdrop-blur-xl md:hidden pb-safe ${isDark ? 'bg-[#0a0a0c]/90 border-[#27272d]' : 'bg-white/90 border-slate-200'}`}>
        <div className="flex items-center justify-around h-16 px-2 overflow-x-auto">
          <button 
            onClick={() => setView('courses')}
            className={`flex flex-col items-center min-w-[50px] gap-1 transition ${view === 'courses' ? 'text-blue-500' : 'text-zinc-500'}`}
          >
            <Home size={20} />
            <span className="text-[10px] font-medium">Cursos</span>
          </button>
          
          <button 
            onClick={() => setView('schedule')}
            className={`flex flex-col items-center gap-1 transition ${view === 'schedule' ? 'text-blue-500' : 'text-zinc-500'}`}
          >
            <Calendar size={20} />
            <span className="text-[10px] font-medium">Horario</span>
          </button>

          <button 
            onClick={() => setView('productivity')}
            className={`flex flex-col items-center gap-1 transition ${view === 'productivity' ? 'text-blue-500' : 'text-zinc-500'}`}
          >
            <CheckSquare size={20} />
            <span className="text-[10px] font-medium">Metas</span>
          </button>

          <button 
            onClick={toggleTheme}
            className={`flex flex-col items-center gap-1 transition text-zinc-500`}
          >
            {isDark ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} />}
            <span className="text-[10px] font-medium">Tema</span>
          </button>

          <button 
            onClick={() => signOut(auth)}
            className={`flex flex-col items-center gap-1 transition text-zinc-500`}
          >
            <LogOut size={20} />
            <span className="text-[10px] font-medium">Salir</span>
          </button>
        </div>
      </nav>
    </>
  );
}
