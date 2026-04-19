import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mic, StickyNote, Minimize2, Sun, Moon, Flag, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import SmartCanvas from '../components/canvas/SmartCanvas';
import AudioRecorder from '../components/audio/AudioRecorder';
import { useSessionStore, useUIStore } from '../store/useSessionStore';

class AudioErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() { 
    if (this.state.error) return <div className="p-4 text-red-400 bg-red-900/20 rounded-xl border border-red-500/30 overflow-auto text-xs font-mono"><p className="font-bold mb-2">Error in AudioRecorder:</p>{this.state.error.message}</div>; 
    return this.props.children; 
  }
}

export default function SessionEditor() {
  const navigate = useNavigate();
  const { courseId, sessionId } = useParams();
  const currentSession = useSessionStore((state) => state.currentSession);
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const isDark = theme === 'dark';

  const [showAudio, setShowAudio] = useState(true); // Default to true so it starts expanded on Web

  const panelBg = isDark
    ? 'bg-[#111114]/95 border-[#27272d]/80'
    : 'bg-white/95 border-slate-200/90';

  const navBtnCls = `w-10 h-10 md:w-11 md:h-11 backdrop-blur-md border rounded-2xl flex items-center justify-center transition shadow-lg ${
    isDark
      ? 'bg-[#111114]/80 border-[#27272d]/60 hover:bg-[#1a1a1f]'
      : 'bg-white/80 border-slate-200 hover:bg-slate-50'
  }`;

  return (
    <div className={`w-screen h-[100dvh] overflow-hidden relative font-sans ${isDark ? 'text-white' : 'text-slate-900'}`}>
      {/* ── Background Canvas ─────────────────────────────────────────────── */}
      <div className="absolute inset-0 z-0">
        <SmartCanvas courseId={courseId} sessionId={sessionId} />
      </div>

      {/* ── Top Bar (Back + Info + Theme) ─────────────────────────────────── */}
      <div className="absolute top-4 left-4 right-4 z-40 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-2 md:gap-3 pointer-events-auto">
          <button onClick={() => navigate('/')} className={navBtnCls}>
            <ArrowLeft size={18} />
          </button>
          <div className={`backdrop-blur-md border px-3 py-1.5 md:px-4 md:py-2.5 rounded-2xl shadow-lg max-w-[200px] md:max-w-xs ${panelBg}`}>
            <h2 className="font-bold text-xs md:text-sm truncate">{currentSession?.title ?? 'Sesión Activa'}</h2>
            <p className={`text-[10px] md:text-xs truncate ${isDark ? 'text-zinc-500' : 'text-slate-400'}`}>
              {currentSession?.topic ?? 'Canvas infinito'}
            </p>
          </div>
        </div>

        <button onClick={toggleTheme} className={`${navBtnCls} pointer-events-auto`}>
          {isDark ? <Sun size={18} className="text-yellow-400" /> : <Moon size={18} className="text-slate-600" />}
        </button>
      </div>

      {/* ── Main Action Controls (Bottom/Center on Mobile, Left on Desktop) ──── */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 md:left-5 md:translate-x-0 z-40 flex md:flex-col gap-4 pointer-events-auto">
        <button
          onClick={() => setShowAudio(!showAudio)}
          className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xl transition-all border transform active:scale-95 ${
            showAudio
              ? 'bg-blue-600 border-blue-500 text-white shadow-blue-500/40'
              : isDark
                ? 'bg-[#111114]/90 border-[#27272d]/60 text-zinc-400 backdrop-blur-md'
                : 'bg-white/90 border-slate-200 text-slate-500 backdrop-blur-md'}`}
        >
          <Mic size={24} />
        </button>
      </div>

      {/* ── Audio Dock (Responsive Panel) ─────────────────────────────────── */}
      <AnimatePresence>
        {showAudio && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            className="absolute bottom-24 left-4 right-4 md:bottom-6 md:left-1/2 md:-translate-x-1/2 z-30 transition-all shadow-2xl md:w-[90%] md:max-w-5xl"
          >
            <div className={`backdrop-blur-xl border rounded-[2rem] p-6 pb-8 relative ${panelBg}`}>
              <button
                onClick={() => setShowAudio(false)}
                className={`absolute top-4 right-4 p-2 rounded-xl transition ${isDark ? 'text-zinc-500 hover:text-white hover:bg-white/10' : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100'}`}
              >
                <X size={18} />
              </button>
              <AudioErrorBoundary>
                <AudioRecorder />
              </AudioErrorBoundary>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
