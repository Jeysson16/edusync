import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mic, StickyNote, Minimize2, Sun, Moon, Flag } from 'lucide-react';
import SmartCanvas from '../components/canvas/SmartCanvas';
import AudioRecorder from '../components/audio/AudioRecorder';
import { useSessionStore, useUIStore } from '../store/useSessionStore';

export default function SessionEditor() {
  const navigate = useNavigate();
  const { courseId, sessionId } = useParams();
  const currentSession = useSessionStore((state) => state.currentSession);
  const timestamps = useSessionStore((state) => state.timestamps);
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const isDark = theme === 'dark';

  const [showAudio, setShowAudio] = useState(true);
  const [showNotes, setShowNotes] = useState(true);

  const panelBg = isDark
    ? 'bg-[#111114]/90 border-[#27272d]/60'
    : 'bg-white/90 border-slate-200/80';

  return (
    <div className={`w-screen h-screen overflow-hidden relative font-sans ${isDark ? 'text-white' : 'text-slate-900'}`}>
      {/* ── Fullscreen Canvas Background ─────────────────────────────────── */}
      <div className="absolute inset-0 z-0">
        <SmartCanvas courseId={courseId} sessionId={sessionId} />
      </div>

      {/* ── Top-Left: Back + Session info ────────────────────────────────── */}
      <div className="absolute top-5 left-5 z-20 flex items-center gap-3">
        <button
          onClick={() => navigate('/')}
          className={`w-11 h-11 backdrop-blur-md border rounded-2xl flex items-center justify-center transition shadow-lg ${isDark ? 'bg-[#111114]/80 border-[#27272d]/60 hover:bg-[#1a1a1f]' : 'bg-white/80 border-slate-200 hover:bg-slate-50'}`}
        >
          <ArrowLeft size={18} />
        </button>
        <div className={`backdrop-blur-md border px-4 py-2.5 rounded-2xl shadow-lg ${panelBg}`}>
          <h2 className="font-bold text-sm">{currentSession?.title ?? 'Sesión Activa'}</h2>
          <p className={`text-xs ${isDark ? 'text-zinc-500' : 'text-slate-400'}`}>
            {currentSession?.topic ?? 'Canvas infinito'}
          </p>
        </div>
      </div>

      {/* ── Top-Right: Theme toggle ───────────────────────────────────────── */}
      <button
        onClick={toggleTheme}
        className={`absolute top-5 right-5 z-20 w-11 h-11 backdrop-blur-md border rounded-2xl flex items-center justify-center transition shadow-lg ${isDark ? 'bg-[#111114]/80 border-[#27272d]/60 hover:bg-[#1a1a1f]' : 'bg-white/80 border-slate-200 hover:bg-slate-50'}`}
      >
        {isDark ? <Sun size={18} className="text-yellow-400" /> : <Moon size={18} className="text-slate-600" />}
      </button>

      {/* ── Bottom-Left: Action buttons ───────────────────────────────────── */}
      <div className="absolute bottom-6 left-5 z-20 flex flex-col gap-3">
        <button
          onClick={() => setShowAudio(!showAudio)}
          className={`w-13 h-13 w-12 h-12 rounded-2xl flex items-center justify-center shadow-xl transition-all border ${
            showAudio
              ? 'bg-blue-600 border-blue-500 shadow-blue-500/30'
              : isDark
                ? 'bg-[#111114]/80 border-[#27272d]/60 text-zinc-400 hover:text-white backdrop-blur-md'
                : 'bg-white/80 border-slate-200 text-slate-400 hover:text-slate-900 backdrop-blur-md'}`}
        >
          <Mic size={20} />
        </button>
        <button
          onClick={() => setShowNotes(!showNotes)}
          className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xl transition-all border ${
            showNotes
              ? 'bg-indigo-600 border-indigo-500 shadow-indigo-500/30'
              : isDark
                ? 'bg-[#111114]/80 border-[#27272d]/60 text-zinc-400 hover:text-white backdrop-blur-md'
                : 'bg-white/80 border-slate-200 text-slate-400 hover:text-slate-900 backdrop-blur-md'}`}
        >
          <StickyNote size={20} />
        </button>
      </div>

      {/* ── Floating Audio Dock (bottom center-left) ──────────────────────── */}
      <div
        className={`absolute bottom-6 left-20 z-20 transition-all duration-500 ease-out origin-bottom-left ${
          showAudio ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
        }`}
        style={{ width: 'min(560px, calc(100vw - 380px))' }}
      >
        <div className={`backdrop-blur-xl border rounded-3xl p-5 shadow-2xl relative ${panelBg}`}>
          <button
            onClick={() => setShowAudio(false)}
            className={`absolute top-3.5 right-3.5 p-1 rounded-lg transition ${isDark ? 'text-zinc-500 hover:text-white hover:bg-white/10' : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100'}`}
          >
            <Minimize2 size={15} />
          </button>
          <AudioRecorder />
        </div>
      </div>

      {/* ── Floating Notes Dock (right side) ──────────────────────────────── */}
      <div
        className={`absolute top-5 right-5 bottom-6 w-72 z-20 transition-all duration-500 ease-out origin-right ${
          showNotes ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10 pointer-events-none'
        }`}
      >
        <div className={`backdrop-blur-xl border rounded-3xl shadow-2xl h-full flex flex-col overflow-hidden ${panelBg}`}>
          <div className={`p-4 border-b flex justify-between items-center ${isDark ? 'border-[#27272d]/60' : 'border-slate-100'}`}>
            <h3 className="font-bold text-sm flex items-center gap-2">
              <StickyNote size={16} className="text-indigo-400" /> Anotaciones
              <span className="ml-1 text-xs bg-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded-md">{timestamps.length}</span>
            </h3>
            <button
              onClick={() => setShowNotes(false)}
              className={`p-1 rounded-lg transition ${isDark ? 'text-zinc-500 hover:text-white hover:bg-white/10' : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100'}`}
            >
              <Minimize2 size={15} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {timestamps.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 py-8">
                <div className={`w-11 h-11 rounded-full border-2 border-dashed flex items-center justify-center mb-3 ${isDark ? 'border-zinc-700' : 'border-slate-200'}`}>
                  <Flag size={18} className={isDark ? 'text-zinc-600' : 'text-slate-300'} />
                </div>
                <p className={`text-xs leading-relaxed ${isDark ? 'text-zinc-500' : 'text-slate-400'}`}>
                  Graba o sube un audio, luego presiona el botón de bandera para crear notas vinculadas a momentos específicos.
                </p>
              </div>
            ) : (
              timestamps.map((ts) => (
                <div
                  key={ts.id}
                  className={`p-3.5 rounded-2xl border transition ${
                    isDark
                      ? 'bg-black/30 border-[#27272d]/60 hover:bg-white/5'
                      : 'bg-slate-50 border-slate-100 hover:bg-white'
                  }`}
                >
                  <span className="inline-block px-2 py-0.5 bg-gradient-to-r from-blue-600/20 to-indigo-600/20 text-blue-400 border border-blue-500/20 rounded text-xs font-mono font-bold mb-2">
                    {ts.time}
                  </span>
                  <p className={`text-xs leading-relaxed ${isDark ? 'text-zinc-300' : 'text-slate-600'}`}>{ts.note}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
