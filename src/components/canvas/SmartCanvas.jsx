import React, { useEffect, useRef, useState } from 'react';
import * as fabric from 'fabric';
import { Save, Pen, Type, MousePointer2, Check, Loader2, Image as ImageIcon, Square, Circle } from 'lucide-react';
import { useAuthStore, useSessionStore, useUIStore } from '../../store/useSessionStore';
import { saveVectorData, getVectorData } from '../../services/firestoreService';

export default function SmartCanvas({ courseId, sessionId }) {
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const [fabricCanvas, setFabricCanvas] = useState(null);
  const [activeMode, setActiveMode] = useState('select');
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved

  const { user } = useAuthStore();
  const theme = useUIStore((s) => s.theme);
  const isDark = theme === 'dark';
  const canvasBackground = isDark ? '#121419' : '#f1f5f9';

  useEffect(() => {

    const canvas = new fabric.Canvas(canvasRef.current, {
      width: window.innerWidth,
      height: window.innerHeight,
      isDrawingMode: false,
    });
    
    canvas.backgroundColor = canvasBackground;

    const brush = new fabric.PencilBrush(canvas);
    brush.color = isDark ? '#60a5fa' : '#3b82f6';
    brush.width = 4;
    canvas.freeDrawingBrush = brush;

    // Load saved vectors from Firestore
    if (user?.uid && courseId && sessionId) {
      getVectorData(user.uid, courseId, sessionId).then((data) => {
         if (data?.objects) {
            canvas.loadFromJSON(data).then(() => canvas.renderAll()).catch(console.error);
         }
      });
    }

    setFabricCanvas(canvas);

    const handleResize = () => {
      canvas.setDimensions({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      canvas.dispose();
    };
  }, [user?.uid, courseId, sessionId]);

  // Sync background when theme changes
  useEffect(() => {
    if (fabricCanvas) {
       fabricCanvas.backgroundColor = canvasBackground;
       if (fabricCanvas.freeDrawingBrush) {
         fabricCanvas.freeDrawingBrush.color = isDark ? '#60a5fa' : '#3b82f6';
       }
       fabricCanvas.renderAll();
    }
  }, [isDark, canvasBackground, fabricCanvas]);

  // Snapshot & Sync Event Listeners
  useEffect(() => {
     if (!fabricCanvas) return;

     const syncToStore = () => {
         if (fabricCanvas.__isRestoring) return; // Prevent loop/crash during JSON restore
         const json = fabricCanvas.toJSON();
         const activeId = useSessionStore.getState().activeTimestampId;
         
         if (activeId) {
             useSessionStore.getState().updateTimestampCanvas(activeId, json);
         } else {
             useSessionStore.setState({ vectorData: json });
         }
     };

     fabricCanvas.on('object:added', syncToStore);
     fabricCanvas.on('object:modified', syncToStore);
     fabricCanvas.on('path:created', syncToStore);

     const handleSnapshotRequest = () => {
         syncToStore();
     };

     window.addEventListener('request-timestamp-snapshot', handleSnapshotRequest);
     return () => {
         window.removeEventListener('request-timestamp-snapshot', handleSnapshotRequest);
         fabricCanvas.off('object:added', syncToStore);
         fabricCanvas.off('object:modified', syncToStore);
         fabricCanvas.off('path:created', syncToStore);
     };
  }, [fabricCanvas]);

  // Timeline Active Context Restore Listener
  useEffect(() => {
     return useSessionStore.subscribe((state, prevState) => {
        // Did the timeline context change? (either from seek or natural playback)
        if (state.activeTimestampId !== prevState.activeTimestampId && fabricCanvas) {
           
           if (state.activeTimestampId) {
               const ts = state.timestamps.find(t => t.id === state.activeTimestampId);
               if (ts && ts.canvasSnapshot) {
                  fabricCanvas.__isRestoring = true;
                  fabricCanvas.loadFromJSON(ts.canvasSnapshot).then(() => {
                     fabricCanvas.backgroundColor = canvasBackground; 
                     fabricCanvas.renderAll();
                     setTimeout(() => { fabricCanvas.__isRestoring = false; }, 150);
                  }).catch((err) => {
                     console.error('Canvas load error', err);
                     fabricCanvas.__isRestoring = false;
                  });
               } else {
                  fabricCanvas.__isRestoring = true;
                  fabricCanvas.clear();
                  fabricCanvas.backgroundColor = canvasBackground;
                  fabricCanvas.renderAll();
                  setTimeout(() => { fabricCanvas.__isRestoring = false; }, 150);
               }
           } else {
               // Fallback to global vectorData if before any timestamp
               fabricCanvas.__isRestoring = true;
               if (state.vectorData) {
                  fabricCanvas.loadFromJSON(state.vectorData).then(() => {
                     fabricCanvas.backgroundColor = canvasBackground;
                     fabricCanvas.renderAll();
                     setTimeout(() => { fabricCanvas.__isRestoring = false; }, 150);
                  }).catch(() => { fabricCanvas.__isRestoring = false; });
               } else {
                  fabricCanvas.clear();
                  fabricCanvas.backgroundColor = canvasBackground;
                  fabricCanvas.renderAll();
                  setTimeout(() => { fabricCanvas.__isRestoring = false; }, 150);
               }
           }
        }
     });
  }, [fabricCanvas, canvasBackground]);

  const toggleMode = (mode) => {
    setActiveMode(mode);
    if (!fabricCanvas) return;
    fabricCanvas.isDrawingMode = mode === 'draw';
    
    if (mode === 'text') {
      const text = new fabric.IText('Anotación', {
        left: window.innerWidth / 2, top: window.innerHeight / 2,
        fill: isDark ? '#ef4444' : '#dc2626',
        fontFamily: 'system-ui',
      });
      fabricCanvas.add(text);
      fabricCanvas.setActiveObject(text);
      setActiveMode('select');
    } else if (mode === 'square') {
      const rect = new fabric.Rect({
        left: window.innerWidth / 2, top: window.innerHeight / 2,
        fill: 'transparent',
        stroke: isDark ? '#60a5fa' : '#3b82f6',
        strokeWidth: 4,
        width: 100, height: 100,
        rx: 10, ry: 10
      });
      fabricCanvas.add(rect);
      fabricCanvas.setActiveObject(rect);
      setActiveMode('select');
    } else if (mode === 'circle') {
      const circle = new fabric.Circle({
        left: window.innerWidth / 2, top: window.innerHeight / 2,
        fill: 'transparent',
        stroke: isDark ? '#f43f5e' : '#e11d48',
        strokeWidth: 4,
        radius: 50
      });
      fabricCanvas.add(circle);
      fabricCanvas.setActiveObject(circle);
      setActiveMode('select');
    }
  };

  const handleImageUpload = (e) => {
     const file = e.target.files[0];
     if (!file || !fabricCanvas) return;
     
     const reader = new FileReader();
     reader.onload = (f) => {
        const rawData = f.target.result;
        
        // Optimize Image: Resize and convert to WebP before storing to prevent JSON bloated files
        const nativeImg = new window.Image();
        nativeImg.src = rawData;
        nativeImg.onload = async () => {
           const maxD = 1200;
           let { width, height } = nativeImg;
           if (width > maxD || height > maxD) {
              const ratio = Math.min(maxD / width, maxD / height);
              width = Math.round(width * ratio);
              height = Math.round(height * ratio);
           }
           
           const offCanvas = document.createElement('canvas');
           offCanvas.width = width;
           offCanvas.height = height;
           const ctx = offCanvas.getContext('2d');
           ctx.drawImage(nativeImg, 0, 0, width, height);
           
           // HIGHLY COMPRESSED WEBP
           const optimizedDataUrl = offCanvas.toDataURL('image/webp', 0.65);
           
           const wantsOCR = window.confirm("¿Deseas extraer texto de la imagen (IA OCR) y colocarlo como vector? \n\nOK: Extraer Texto\nCancelar: Pegar como Imagen");
           
           if (wantsOCR) {
               try {
                  const { extractTextFromImage } = await import('../../services/geminiService');
                  const text = await extractTextFromImage(optimizedDataUrl);
                  
                  if (text && !text.includes('VACIO')) {
                     const itext = new fabric.IText(text.trim(), {
                       left: window.innerWidth / 4, top: window.innerHeight / 4,
                       fill: isDark ? '#ffffff' : '#1e293b',
                       fontFamily: 'system-ui',
                       fontSize: 24
                     });
                     fabricCanvas.add(itext);
                     fabricCanvas.setActiveObject(itext);
                     setActiveMode('select');
                     return; 
                  } else {
                     alert("No se encontró texto en la imagen. Se pegará como foto normal.");
                  }
               } catch (err) {
                  console.error("OCR Failed:", err);
                  alert("Error al extraer texto o no hay API Key configurada. Se pegará como foto normal.");
               }
           }

           fabric.Image.fromURL(optimizedDataUrl).then((img) => {
              if (img.width > window.innerWidth / 2) {
                 img.scaleToWidth(window.innerWidth / 2);
              }
              img.set({ left: window.innerWidth/4, top: window.innerHeight/4 });
              fabricCanvas.add(img);
              fabricCanvas.setActiveObject(img);
              setActiveMode('select');
           });
        };
     };
     reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!fabricCanvas || !user?.uid || !courseId || !sessionId) return;
    setSaveState('saving');
    try {
      const json = fabricCanvas.toJSON();
      await saveVectorData(user.uid, courseId, sessionId, json);
      // Auto-save any modified timestamp states as well!
      const currentTimestamps = useSessionStore.getState().timestamps;
      if (currentTimestamps && currentTimestamps.length > 0) {
         const { saveAnnotations } = await import('../../services/firestoreService');
         await saveAnnotations(user.uid, courseId, sessionId, currentTimestamps);
      }
      setSaveState('saved');
      setTimeout(() => setSaveState('idle'), 2500);
    } catch (e) {
      console.error(e);
      setSaveState('idle');
    }
  };

  const toolbarBg = isDark
    ? 'bg-[#111114]/90 border-[#27272d] shadow-[0_8px_30px_rgb(0,0,0,0.6)]'
    : 'bg-white/90 border-slate-200 shadow-[0_8px_30px_rgba(0,0,0,0.1)]';
  const btnBase = isDark ? 'hover:bg-white/10 text-white' : 'hover:bg-slate-100 text-slate-800';
  const btnActive = 'bg-blue-600 text-white shadow-lg shadow-blue-500/30';

  return (
    <div
      className="w-full h-full relative"
      style={{
        background: isDark
          ? `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.03'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E"), ${canvasBackground}`
          : `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23000000' fill-opacity='0.03' fill-rule='evenodd'%3E%3Ccircle cx='20' cy='20' r='1'/%3E%3C/g%3E%3C/svg%3E"), ${canvasBackground}`,
      }}
    >
      {/* Floating Toolbar */}
      <div className={`absolute top-5 left-1/2 -translate-x-1/2 z-10 flex gap-1 p-2 backdrop-blur-xl border rounded-2xl ${toolbarBg}`}>
        <button
          className={`p-2.5 rounded-xl transition-all ${activeMode === 'select' ? btnActive : btnBase}`}
          onClick={() => toggleMode('select')}
          title="Seleccionar"
        >
          <MousePointer2 size={19} />
        </button>
        <button
          className={`p-2.5 rounded-xl transition-all ${activeMode === 'draw' ? btnActive : btnBase}`}
          onClick={() => toggleMode('draw')}
          title="Dibujar"
        >
          <Pen size={19} />
        </button>
        <button
          className={`p-2.5 rounded-xl transition-all ${activeMode === 'text' ? btnActive : btnBase}`}
          onClick={() => toggleMode('text')}
          title="Texto"
        >
          <Type size={19} />
        </button>
        <button
          className={`p-2.5 rounded-xl transition-all ${activeMode === 'square' ? btnActive : btnBase}`}
          onClick={() => toggleMode('square')}
          title="Cuadrado"
        >
          <Square size={19} />
        </button>
        <button
          className={`p-2.5 rounded-xl transition-all ${activeMode === 'circle' ? btnActive : btnBase}`}
          onClick={() => toggleMode('circle')}
          title="Círculo"
        >
          <Circle size={19} />
        </button>
        <div className={`w-px mx-2 self-stretch ${isDark ? 'bg-[#27272d]' : 'bg-slate-200'}`} />
        
        <input type="file" ref={fileInputRef} accept="image/*" onChange={handleImageUpload} className="hidden" />
        <button
          className={`p-2.5 rounded-xl transition-all ${btnBase}`}
          onClick={() => fileInputRef.current.click()}
          title="Insertar Foto"
        >
          <ImageIcon size={19} />
        </button>

        <div className={`w-px mx-2 self-stretch ${isDark ? 'bg-[#27272d]' : 'bg-slate-200'}`} />

        <button
          onClick={handleSave}
          disabled={saveState !== 'idle'}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all ${
            saveState === 'saved'
              ? 'bg-emerald-600 text-white'
              : 'bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-400 hover:to-emerald-500 shadow-md shadow-green-500/20'
          } disabled:opacity-70`}
        >
          {saveState === 'saving' && <Loader2 size={16} className="animate-spin" />}
          {saveState === 'saved' && <Check size={16} />}
          {saveState === 'idle' && <Save size={16} />}
          {saveState === 'saving' ? 'Guardando...' : saveState === 'saved' ? '¡Guardado!' : 'Guardar'}
        </button>
      </div>

      <canvas ref={canvasRef} />
    </div>
  );
}
