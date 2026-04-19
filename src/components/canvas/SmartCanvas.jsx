import React, { useEffect, useRef, useState } from 'react';
import * as fabric from 'fabric';
import { Save, Pen, Type, MousePointer2, Check, Loader2 } from 'lucide-react';
import { useAuthStore, useSessionStore, useUIStore } from '../../store/useSessionStore';
import { saveVectorData, getVectorData } from '../../services/firestoreService';

export default function SmartCanvas({ courseId, sessionId }) {
  const canvasRef = useRef(null);
  const [fabricCanvas, setFabricCanvas] = useState(null);
  const [activeMode, setActiveMode] = useState('select');
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved

  const { user } = useAuthStore();
  const theme = useUIStore((s) => s.theme);
  const isDark = theme === 'dark';
  const canvasBackground = isDark ? '#121419' : '#f1f5f9';

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      width: window.innerWidth,
      height: window.innerHeight,
      isDrawingMode: false,
      backgroundColor: canvasBackground,
    });

    const brush = new fabric.PencilBrush(canvas);
    brush.color = '#3b82f6';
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
  }, []);

  const toggleMode = (mode) => {
    setActiveMode(mode);
    if (!fabricCanvas) return;
    fabricCanvas.isDrawingMode = mode === 'draw';
    if (mode === 'text') {
      const text = new fabric.IText('Anotación', {
        left: 200, top: 200,
        fill: isDark ? '#ef4444' : '#dc2626',
        fontFamily: 'system-ui',
      });
      fabricCanvas.add(text);
      fabricCanvas.setActiveObject(text);
      setActiveMode('select');
    }
  };

  const handleSave = async () => {
    if (!fabricCanvas || !user?.uid || !courseId || !sessionId) return;
    setSaveState('saving');
    try {
      const json = fabricCanvas.toJSON();
      await saveVectorData(user.uid, courseId, sessionId, json);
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
          className={`p-2.5 rounded-xl transition-all ${btnBase}`}
          onClick={() => toggleMode('text')}
          title="Texto"
        >
          <Type size={19} />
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
