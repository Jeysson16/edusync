import React, { useState, useEffect, useRef } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RecordPlugin from 'wavesurfer.js/dist/plugins/record.esm.js';
import { Mic, Square, Pause, Play, Flag, Upload } from 'lucide-react';
import { useSessionStore, useUIStore } from '../../store/useSessionStore';

export default function AudioRecorder() {
  const containerRef = useRef(null);
  const fileInputRef = useRef(null);

  const theme = useUIStore((s) => s.theme);
  const isDark = theme === 'dark';

  const [wavesurfer, setWavesurfer] = useState(null);
  const [recordPlugin, setRecordPlugin] = useState(null);

  const [mode, setMode] = useState('idle'); // idle, recording, playback
  const [isPaused, setIsPaused] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeDisplay, setCurrentTimeDisplay] = useState('0:00');

  const addTimestamp = useSessionStore((state) => state.addTimestamp);
  const mutedText = isDark ? 'text-zinc-500' : 'text-slate-400';
  const labelText = isDark ? 'text-white' : 'text-slate-800';

  useEffect(() => {
    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: isDark ? '#374151' : '#cbd5e1',
      progressColor: '#3b82f6',
      barWidth: 3,
      barGap: 2,
      barRadius: 3,
      cursorWidth: 2,
      cursorColor: '#ef4444',
      height: 96,
    });

    const recPlugin = ws.registerPlugin(RecordPlugin.create({ scrollingWaveform: true, renderRecordedAudio: false }));
    setWavesurfer(ws);
    setRecordPlugin(recPlugin);
    
    // Listeners for recording
    recPlugin.on('record-progress', (time) => {
       updateTimeDisplay(time);
    });

    // Listeners for playback
    ws.on('timeupdate', (time) => {
       updateTimeDisplay(time * 1000); 
    });
    
    ws.on('finish', () => setIsPlaying(false));
    ws.on('play', () => setIsPlaying(true));
    ws.on('pause', () => setIsPlaying(false));

    return () => { ws.destroy(); };
  }, []);

  const updateTimeDisplay = (timeMs) => {
    const mins = Math.floor(timeMs / 60000);
    const secs = Math.floor((timeMs % 60000) / 1000);
    setCurrentTimeDisplay(`${mins}:${secs.toString().padStart(2, '0')}`);
  }

  const handleRecord = () => {
    if (mode === 'recording') {
      recordPlugin.stopRecording();
      setMode('idle');
      setIsPaused(false);
      setCurrentTimeDisplay("0:00");
    } else {
      setMode('recording');
      recordPlugin.startRecording();
    }
  };

  const handlePauseResumeRecord = () => {
    if (isPaused) {
      recordPlugin.resumeRecording();
      setIsPaused(false);
    } else {
      recordPlugin.pauseRecording();
      setIsPaused(true);
    }
  };

  const handlePlayPausePlayback = () => {
    if (wavesurfer) {
      wavesurfer.playPause();
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setMode('playback');
      const url = URL.createObjectURL(file);
      wavesurfer.load(url);
    }
  };

  const handleTimestamp = () => {
    const timePrompt = prompt("Añade una nota para este segundo:", "Punto importante");
    if (timePrompt !== null) {
      addTimestamp(currentTimeDisplay, timePrompt);
    }
  };

  return (
    <div className="flex flex-col w-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-white tracking-wide">Línea de Tiempo (Audio)</h3>
        {mode === 'recording' && (
          <div className="flex items-center gap-2">
            <span className="text-white font-mono text-lg">{currentTimeDisplay}</span>
            <div className={`w-3 h-3 bg-red-500 rounded-full ${!isPaused ? 'animate-pulse' : ''}`} />
            <span className="text-red-500 font-mono text-sm tracking-widest">{isPaused ? 'PAUSED' : 'REC'}</span>
          </div>
        )}
        {mode === 'playback' && (
          <div className="flex items-center gap-2">
            <span className="text-white font-mono text-lg">{currentTimeDisplay}</span>
            <span className="text-blue-400 font-mono text-sm tracking-widest">PLAYBACK</span>
          </div>
        )}
        {mode === 'idle' && (
          <div className="flex items-center gap-2">
             <input type="file" accept="audio/*" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
             <button onClick={() => fileInputRef.current.click()} className="flex items-center gap-2 text-sm bg-gray-800 hover:bg-gray-700 px-3 py-1.5 rounded-lg border border-gray-700 transition">
               <Upload size={16} /> Subir Audio
             </button>
          </div>
        )}
      </div>

      {mode === 'idle' && (
         <div className="w-full h-24 mb-6 bg-gray-900/40 rounded-xl border border-dashed border-gray-700 flex items-center justify-center text-gray-500">
           Plantilla Vacía (Sube un audio o empieza a grabar)
         </div>
      )}

      <div ref={containerRef} className={`w-full h-24 mb-6 bg-black/40 rounded-xl overflow-hidden border border-gray-800 ${mode==='idle' ? 'hidden' : 'block'}`} />

      <div className="flex justify-center items-center gap-6">
        {mode === 'recording' && (
          <button onClick={handlePauseResumeRecord} 
                  className="w-12 h-12 flex items-center justify-center bg-gray-800 hover:bg-gray-700 rounded-full transition text-yellow-500">
            {isPaused ? <Play fill="currentColor" size={20} /> : <Pause fill="currentColor" size={20} />}
          </button>
        )}

        {mode === 'playback' && (
          <button onClick={handlePlayPausePlayback} 
                  className="w-16 h-16 flex items-center justify-center bg-blue-600 hover:bg-blue-500 rounded-full transition text-white shadow-xl shadow-blue-900/50">
            {isPlaying ? <Pause fill="currentColor" size={24} /> : <Play fill="currentColor" size={24} />}
          </button>
        )}
        
        {mode !== 'playback' && (
           <button onClick={handleRecord} className={`w-16 h-16 flex items-center justify-center rounded-full transition-transform hover:scale-105 shadow-xl ${mode === 'recording' ? 'bg-red-500/20 text-red-500 border-2 border-red-500/50' : 'bg-red-600 text-white shadow-red-900/50'}`}>
             {mode === 'recording' ? <Square fill="currentColor" size={24} /> : <Mic fill="currentColor" size={24} />}
           </button>
        )}

        {(mode === 'recording' || mode === 'playback') && (
          <button onClick={handleTimestamp} className="w-12 h-12 flex items-center justify-center bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/50 rounded-full transition text-indigo-400 group relative">
            <Flag size={20} />
            <span className="absolute -top-10 scale-0 group-hover:scale-100 transition-transform bg-gray-800 text-xs px-2 py-1 rounded text-white whitespace-nowrap">Añadir Anotación</span>
          </button>
        )}
      </div>
    </div>
  );
}
