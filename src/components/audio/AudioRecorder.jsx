import React, { useState, useEffect, useRef } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RecordPlugin from 'wavesurfer.js/dist/plugins/record.esm.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.esm.js';
import { Mic, Square, Pause, Play, Flag, Upload, Rewind, FastForward, Film, X } from 'lucide-react';
import { useSessionStore, useUIStore, useAuthStore } from '../../store/useSessionStore';
import { useParams } from 'react-router-dom';
import { saveSessionAudio } from '../../services/storageService';
import { saveAnnotations } from '../../services/firestoreService';

export default function AudioRecorder() {
  const { courseId, sessionId } = useParams();
  const { user } = useAuthStore();
  const containerRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRef = useRef(null); // SINGLE MEDIA ELEMENT FOR EVERYTHING

  const theme = useUIStore((s) => s.theme);
  const isDark = theme === 'dark';

  const [wavesurfer, setWavesurfer] = useState(null);
  const [recordPlugin, setRecordPlugin] = useState(null);
  const [regionsPlugin, setRegionsPlugin] = useState(null);

  const [mode, setMode] = useState('idle'); // idle, recording, playback
  const [isVideo, setIsVideo] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeDisplay, setCurrentTimeDisplay] = useState('0:00');
  const [currentTimeMs, setCurrentTimeMs] = useState(0);

  const addTimestamp = useSessionStore((state) => state.addTimestamp);
  const timestamps = useSessionStore((state) => state.timestamps);

  // Dialog state
  const [showDialog, setShowDialog] = useState(false);
  const [noteText, setNoteText] = useState('');
  
  // Transcription State
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribeError, setTranscribeError] = useState('');

  const [audioReady, setAudioReady] = useState(false);
  const [audioDuration, setAudioDuration] = useState(1);
  const [currentBlobData, setCurrentBlobData] = useState(null);

  useEffect(() => {
    if (!containerRef.current || !mediaRef.current) return;
    
    const ws = WaveSurfer.create({
      container: containerRef.current,
      media: mediaRef.current, // <-- CRUCIAL FIX: BIND NATIVE MEDIA ELEMENT FOR ROCK SOLID PLAYBACK!
      waveColor: isDark ? '#4f46e5' : '#cbd5e1',
      progressColor: isDark ? '#818cf8' : '#3b82f6',
      barWidth: 3,
      barGap: 3,
      barRadius: 3,
      cursorWidth: 2,
      cursorColor: '#ef4444',
      height: 80,
    });

    const recPlugin = ws.registerPlugin(RecordPlugin.create({ 
       scrollingWaveform: true, 
       renderRecordedAudio: false,
       mimeType: 'audio/webm;codecs=opus',
       audioBitsPerSecond: 64000 // Highly compressed 64kbps for voice mapping
    }));
    const regPlugin = ws.registerPlugin(RegionsPlugin.create());
    
    setWavesurfer(ws);
    setRecordPlugin(recPlugin);
    setRegionsPlugin(regPlugin);
    
    // Listeners for recording
    recPlugin.on('record-progress', (time) => {
       updateTimeDisplay(time);
    });

    recPlugin.on('record-end', async (blob) => {
       setCurrentBlobData(blob);
       if (user?.uid && courseId && sessionId) {
          try {
             await saveSessionAudio(user?.uid, courseId, sessionId, blob);
          } catch(e) { console.error('Error saving audio', e); }
       }
    });

    ws.on('timeupdate', (time) => {
       const tMs = time * 1000;
       updateTimeDisplay(tMs);
       
       const state = useSessionStore.getState();
       if (state.timestamps && state.timestamps.length > 0) {
           const sorted = [...state.timestamps].sort((a,b) => a.timeMs - b.timeMs);
           let currentIntervalId = null;
           for (let i = sorted.length - 1; i >= 0; i--) {
               if (tMs >= sorted[i].timeMs - 100) {
                   currentIntervalId = sorted[i].id;
                   break;
               }
           }
           if (currentIntervalId !== state.activeTimestampId) {
               state.setActiveTimestampId(currentIntervalId);
           }
       }
    });
    
    ws.on('finish', () => setIsPlaying(false));
    ws.on('play', () => setIsPlaying(true));
    ws.on('pause', () => setIsPlaying(false));
    ws.on('error', (err) => {
       if (err && (err.name === 'AbortError' || err.message?.includes('aborted'))) return; 
       setAudioReady(true);
       console.error('WaveSurfer Error:', err);
    });
    
    ws.on('ready', () => {
       setAudioDuration(ws.getDuration() || 1);
       setAudioReady(true);
    });

    return () => { 
       try { ws.destroy(); } catch (e) { }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dynamic Theme Updates
  useEffect(() => {
      if (wavesurfer && !wavesurfer.isDestroyed) {
         try {
            wavesurfer.setOptions({
               waveColor: isDark ? '#4f46e5' : '#cbd5e1',
               progressColor: isDark ? '#818cf8' : '#3b82f6'
            });
         } catch(e) { /* ignore */ }
      }
  }, [isDark, wavesurfer]);

  // Sync simple plugin regions (red blocks) for the seek handling
  useEffect(() => {
    if (!regionsPlugin || !wavesurfer || !wavesurfer.getWrapper()) return;
    
    try {
       regionsPlugin.clearRegions();
       timestamps.forEach(ts => {
         regionsPlugin.addRegion({
           id: ts.id,
           start: ts.timeMs / 1000,
           end: (ts.timeMs / 1000) + 0.1,
           color: 'rgba(239, 68, 68, 0.4)',
           drag: false,
           resize: false,
         });
       });
       
       regionsPlugin.on('region-clicked', (region, e) => {
          e.stopPropagation();
          useSessionStore.getState().requestSeek(region.start * 1000, region.id);
          wavesurfer.setTime(region.start);
       });
    } catch(e) { }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timestamps, regionsPlugin, wavesurfer, audioReady]);

  const seekRequest = useSessionStore((state) => state.seekRequest);

  // Sync seek requests
  useEffect(() => {
    if (seekRequest && wavesurfer && mode === 'playback' && wavesurfer.getWrapper()) {
       try {
          wavesurfer.setTime(seekRequest.timeMs / 1000);
       } catch(e) {}
    }
  }, [seekRequest, wavesurfer, mode]);

  // Restore existing Session Audio & Annotations
  useEffect(() => {
    if (!wavesurfer || !user?.uid || !courseId || !sessionId) return;
    
    if (mode === 'idle') {
       import('../../services/storageService').then(({ getSessionAudio }) => {
          getSessionAudio(user.uid, courseId, sessionId).then(async (media) => {
             if (media && media.url) {
                setMode('playback');
                setIsVideo(media.isVideo);
                
                setTimeout(async () => {
                   setAudioReady(false);
                   try {
                      const response = await fetch(media.url);
                      if (!response.ok) throw new Error('Network fetch failed');
                      const blob = await response.blob();
                      setCurrentBlobData(blob); // Save for transcription
                      
                      const objectUrl = URL.createObjectURL(blob);
                      
                      // Inject exclusively via Native element
                      if (mediaRef.current) mediaRef.current.src = objectUrl;
                      // WaveSurfer automatically loads from mediaRef.current.src
                      wavesurfer.load(objectUrl); 
                   } catch (err) {
                      console.warn('Blob fetch failed, fallback direct URL:', err);
                      // Bypass CORS errors by piping URL directly to DOM Element!
                      if (mediaRef.current) mediaRef.current.src = media.url;
                      wavesurfer.load(media.url);
                   }
                }, 100);
             }
          });
       });

       import('../../services/firestoreService').then(({ getAnnotations }) => {
          getAnnotations(user.uid, courseId, sessionId).then((data) => {
             if (data && Array.isArray(data)) {
                useSessionStore.setState({ timestamps: data });
             }
          });
       });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wavesurfer, user?.uid, courseId, sessionId]);

  const updateTimeDisplay = (timeMs) => {
    setCurrentTimeMs(timeMs);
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
      setIsVideo(false);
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
    if (mediaRef.current) {
        if (mediaRef.current.paused) mediaRef.current.play();
        else mediaRef.current.pause();
    }
  };

  const skip = (seconds) => {
    if (mediaRef.current && mode === 'playback') {
       mediaRef.current.currentTime += seconds;
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setMode('playback');
      const isVid = file.type.startsWith('video/');
      setIsVideo(isVid);
      setCurrentBlobData(file); // Save for transcription

      const url = URL.createObjectURL(file);
      if (mediaRef.current) mediaRef.current.src = url;
      
      setAudioReady(false);
      wavesurfer.load(url);

      if (user?.uid && courseId && sessionId) {
         try {
            await saveSessionAudio(user.uid, courseId, sessionId, file);
         } catch(e) { console.error('Error saving file', e); }
      }
    }
  };

  // Trigger Automatic AI Transcription
  const handleTranscribe = async () => {
     if (!currentBlobData) return;
     setIsTranscribing(true);
     setTranscribeError('');
     try {
        const { transcribeAudio } = await import('../../services/geminiService');
        
        const reader = new FileReader();
        reader.readAsDataURL(currentBlobData);
        reader.onloadend = async () => {
           try {
              const text = await transcribeAudio(reader.result, currentBlobData.type);
              
              const tsNote = `📝 Transcripción Automática:\n\n${text}`;
              addTimestamp(currentTimeMs, currentTimeDisplay, tsNote);
              
              if (user?.uid && courseId && sessionId) {
                 const currentTimestamps = useSessionStore.getState().timestamps;
                 await saveAnnotations(user.uid, courseId, sessionId, currentTimestamps);
              }
              setIsTranscribing(false);
           } catch(e) {
              setTranscribeError('Error al contactar con la API de Gemini (¿Audio muy pesado?)');
              setIsTranscribing(false);
           }
        };
     } catch (e) {
        setTranscribeError('Ocurrió un error inesperado al transcribir.');
        setIsTranscribing(false);
     }
  };

  // Setup the snapshot trigger mechanism
  const triggerTimestampSnapshot = () => {
    if (mode === 'playback' && !isPaused) wavesurfer.pause();
    
    // We dispatch an event that SmartCanvas will catch
    window.dispatchEvent(new CustomEvent('request-timestamp-snapshot', { 
       detail: { timeMs: currentTimeMs, timeDisplay: currentTimeDisplay } 
    }));
    
    // Instead of finishing it here, we expect SmartCanvas to give us the JSON,
    // but a cleaner way is SmartCanvas saves it directly to the store!
    // We just show our local dialog to get the Note text.
    setShowDialog(true);
  };

  const confirmNote = async (e) => {
     e.preventDefault();
     const canvasData = useSessionStore.getState().vectorData;
     const finalNote = noteText.trim() === '' ? `Anotación [${currentTimeDisplay}]` : noteText;
     
     addTimestamp(currentTimeMs, currentTimeDisplay, finalNote, canvasData);
     
     const currentTimestamps = useSessionStore.getState().timestamps;
     if (user?.uid && courseId && sessionId) {
        saveAnnotations(user.uid, courseId, sessionId, currentTimestamps).catch(console.error);
     }

     setShowDialog(false);
     setNoteText('');
     if (mode === 'playback') wavesurfer.play();
  };

  return (
    <div className="flex flex-col w-full relative">
      <div className="flex items-center justify-between mb-4">
        <h3 className={`text-xl font-bold tracking-wide ${isDark ? 'text-white' : 'text-slate-800'}`}>Visualizador Multimedia</h3>
        {mode === 'recording' && (
          <div className="flex items-center gap-2">
            <span className={`font-mono text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>{currentTimeDisplay}</span>
            <div className={`w-3 h-3 bg-red-500 rounded-full ${!isPaused ? 'animate-pulse' : ''}`} />
            <span className="text-red-500 font-mono text-sm tracking-widest">{isPaused ? 'PAUSED' : 'REC'}</span>
          </div>
        )}
        {mode === 'playback' && (
          <div className="flex items-center gap-2 mr-8">
            <span className={`font-mono text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>{currentTimeDisplay}</span>
          </div>
        )}
        {mode === 'idle' && (
          <div className="flex items-center gap-2">
             <input type="file" accept="audio/*,video/*" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
             <button onClick={() => fileInputRef.current.click()} className={`flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg border transition ${isDark ? 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-white' : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700 shadow-sm'}`}>
               <Upload size={16} /> Subir Audio/Video
             </button>
          </div>
        )}
      </div>

      <div className="w-full relative min-h-[80px] mb-6 mt-4">
         
         {/* IDLE OVERLAY */}
         {mode === 'idle' && (
           <div className={`absolute inset-0 rounded-xl border border-dashed flex items-center justify-center text-sm z-10 ${isDark ? 'bg-zinc-900/40 border-zinc-700 text-zinc-500' : 'bg-slate-50 border-slate-300 text-slate-400'}`}>
             Sube un medio o empieza a grabar audio
           </div>
         )}

         {/* NATIVE MEDIA ELEMENT PREVIEW */}
         <div className={isVideo && mode === 'playback' ? "w-full mb-4 bg-black rounded-xl overflow-hidden aspect-video flex items-center justify-center border border-black/10" : "hidden"}>
             <video ref={mediaRef} className="w-full h-full object-contain" />
         </div>
         
         {/* WAVESURFER PARENT ALWAYS IN LAYOUT */}
         <div className={`w-full h-[80px] rounded-xl isolate transition-opacity duration-300 relative ${mode === 'idle' ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
            
            {!audioReady && mode === 'playback' && (
                <div className={`absolute inset-0 z-10 flex items-center justify-center rounded-xl backdrop-blur-sm shadow-inner ${isDark ? 'bg-[#111114]/50 text-indigo-400' : 'bg-white/50 text-blue-500'}`}>
                   <div className="flex items-center gap-2 font-medium animate-pulse text-sm select-none">
                      <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                      Analizando pista de audio...
                   </div>
                </div>
            )}

            <div ref={containerRef} className="w-full h-full" />
            
            {/* Custom Tooltips Native React Overlay */}
            {mode !== 'idle' && audioReady && timestamps.map(ts => {
               const leftPercent = (ts.timeMs / 1000) / audioDuration * 100;
               const hasCanvas = ts.canvasSnapshot?.objects?.length > 0;
               
               return (
                  <div key={ts.id} 
                       className="absolute top-0 bottom-0 w-3 -ml-1.5 group cursor-pointer z-20 flex justify-center"
                       style={{ left: `${Math.min(100, Math.max(0, leftPercent))}%` }}
                       onClick={() => {
                          useSessionStore.getState().requestSeek(ts.timeMs, ts.id);
                          if (mediaRef.current) mediaRef.current.currentTime = ts.timeMs / 1000;
                       }}
                  >
                     <div className={`w-0.5 h-full transition-all group-hover:w-1 ${isDark ? 'bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]' : 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]'}`} />
                     <div className={`absolute -top-2 w-3 h-3 rounded-full border-2 border-white shadow-md transition-transform group-hover:scale-150 ${isDark ? 'bg-indigo-500' : 'bg-blue-500'}`} />
                     
                     <div className={`absolute bottom-full mb-3 w-64 p-3 rounded-xl shadow-xl border opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all transform translate-y-2 group-hover:translate-y-0 z-50 ${isDark ? 'bg-[#1a1a1f] border-[#3f3f46]' : 'bg-white border-slate-200'}`}
                          style={{
                              left: leftPercent > 80 ? 'auto' : '50%',
                              right: leftPercent > 80 ? '0' : 'auto',
                              transform: leftPercent <= 80 ? 'translateX(-50%) translateY(8px)' : 'translateY(8px)',
                          }}
                     >
                        <div className="flex items-center justify-between mb-2">
                           <span className="bg-indigo-500/10 text-indigo-500 px-1.5 py-0.5 rounded text-[10px] font-bold font-mono">{ts.timeDisplay}</span>
                           <span className={`text-[10px] flex items-center gap-1 ${isDark ? 'text-zinc-500' : 'text-slate-400'}`}>
                              {hasCanvas ? (
                                 <><Film size={12} className="opacity-80" /> Canvas</>
                              ) : (
                                 <><span className="w-2 h-2 rounded-full border-2 border-current opacity-80" /> Marca</>
                              )}
                           </span>
                        </div>
                        <p className={`text-xs font-medium leading-relaxed max-h-48 overflow-y-auto custom-scrollbar ${isDark ? 'text-zinc-300' : 'text-slate-700'}`}>
                           {ts.note || 'Punto importante'}
                        </p>
                     </div>
                  </div>
               );
            })}
         </div>

      </div>

      <div className="flex justify-center items-center gap-4 sm:gap-6 mt-4 relative">
        {mode === 'playback' && (
           <button onClick={() => skip(-10)} className={`p-3 rounded-full transition ${isDark ? 'text-zinc-400 hover:text-white hover:bg-zinc-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`} title="Retroceder 10s">
             <Rewind size={20} />
           </button>
        )}

        {mode === 'recording' && (
          <button onClick={handlePauseResumeRecord} 
                  className={`w-12 h-12 flex items-center justify-center rounded-full transition text-yellow-500 ${isDark ? 'bg-zinc-800 hover:bg-zinc-700' : 'bg-slate-100 hover:bg-slate-200'}`}>
            {isPaused ? <Play fill="currentColor" size={20} /> : <Pause fill="currentColor" size={20} />}
          </button>
        )}

        {mode === 'playback' && (
          <button onClick={handlePlayPausePlayback} 
                  className="w-14 h-14 flex items-center justify-center bg-blue-600 hover:bg-blue-500 rounded-full transition text-white shadow-xl shadow-blue-900/50">
            {isPlaying ? <Pause fill="currentColor" size={24} /> : <Play fill="currentColor" size={24} />}
          </button>
        )}
        
        {mode !== 'playback' && (
           <button onClick={handleRecord} className={`w-14 h-14 flex items-center justify-center rounded-full transition-transform hover:scale-105 shadow-xl ${mode === 'recording' ? 'bg-red-500/20 text-red-500 border-2 border-red-500/50' : 'bg-red-600 text-white shadow-red-900/50'}`}>
             {mode === 'recording' ? <Square fill="currentColor" size={24} /> : <Mic fill="currentColor" size={24} />}
           </button>
        )}

        {mode === 'playback' && (
           <button onClick={() => skip(10)} className={`p-3 rounded-full transition ${isDark ? 'text-zinc-400 hover:text-white hover:bg-zinc-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`} title="Adelantar 10s">
             <FastForward size={20} />
           </button>
        )}

        {(mode === 'recording' || mode === 'playback') && (
           <div className="flex items-center gap-2 ml-4">
              <button onClick={triggerTimestampSnapshot} className="w-12 h-12 flex items-center justify-center bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/50 rounded-full transition text-indigo-400 group relative">
                <Flag size={20} />
                <span className="absolute -top-10 scale-0 group-hover:scale-100 transition-transform bg-zinc-800 text-xs px-2 py-1 rounded text-white whitespace-nowrap z-50">
                  Capturar Pizarra + Audio
                </span>
              </button>
              
              {mode === 'playback' && (
                <button 
                  onClick={handleTranscribe} 
                  disabled={isTranscribing}
                  className={`px-4 h-12 flex items-center justify-center rounded-full border transition relative group ${
                    isTranscribing 
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500 cursor-not-allowed' 
                      : 'bg-emerald-600/20 hover:bg-emerald-600/40 border-emerald-500/50 text-emerald-400'
                  }`}
                >
                  {isTranscribing ? (
                     <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"/>
                        <span className="text-sm font-medium">Transcribiendo...</span>
                     </div>
                  ) : (
                     <span className="text-sm font-medium">Transcribir Audio completo</span>
                  )}
                </button>
              )}
           </div>
        )}
      </div>
      
      {transcribeError && (
         <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 text-sm text-center">
            {transcribeError}
         </div>
      )}

      {/* Custom Note Dialog */}
      {showDialog && (
        <div className="absolute inset-0 z-50 rounded-[2rem] bg-black/60 backdrop-blur-sm flex items-center justify-center animate-in fade-in zoom-in-95">
          <form onSubmit={confirmNote} className={`w-full max-w-sm p-6 rounded-3xl border shadow-2xl ${isDark ? 'bg-[#111114] border-[#27272d]' : 'bg-white border-slate-200'}`}>
             <h4 className={`text-lg font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-800'}`}>Guardar Marcador</h4>
             <p className={`text-sm mb-4 ${isDark ? 'text-zinc-400' : 'text-slate-500'}`}>Agrega un nombre opcional. El sistema guardará una captura de lo que está dibujado en la pizarra y el punto exacto en el reproductor.</p>
             <input 
               autoFocus
               type="text"
               value={noteText}
               onChange={e => setNoteText(e.target.value)}
               placeholder="Punto importante (opcional)"
               className={`w-full px-4 py-3 rounded-xl border outline-none mb-4 ${isDark ? 'bg-[#1a1a1f] border-[#3f3f46] text-white focus:border-blue-500' : 'bg-slate-50 border-slate-200 focus:border-blue-500'}`}
             />
             <div className="flex gap-2 justify-end">
                <button type="button" onClick={() => setShowDialog(false)} className={`px-4 py-2 rounded-xl text-sm font-medium ${isDark ? 'hover:bg-white/10 text-zinc-300' : 'hover:bg-slate-100 text-slate-600'}`}>Cancelar</button>
                <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium shadow-lg shadow-blue-500/20">Guardar</button>
             </div>
          </form>
        </div>
      )}
    </div>
  );
}
