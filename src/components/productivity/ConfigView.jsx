import React, { useState } from 'react';
import { Settings, Key, Eye, EyeOff, Save, CheckCircle } from 'lucide-react';
import { useSettingsStore, useUIStore } from '../../store/useSessionStore';

export default function ConfigView() {
  const { geminiApiKey, setGeminiApiKey } = useSettingsStore();
  const isDark = useUIStore((s) => s.theme) === 'dark';
  
  const [apiKey, setApiKey] = useState(geminiApiKey);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setGeminiApiKey(apiKey);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const card = isDark ? 'bg-[#111114] border-[#27272d]' : 'bg-white border-slate-200 shadow-sm';
  const inputBg = isDark ? 'bg-[#1a1a1f] border-[#27272d] text-white' : 'bg-slate-50 border-slate-200 text-slate-900';
  const mutedText = isDark ? 'text-zinc-500' : 'text-slate-400';

  return (
    <div className={`border rounded-[2rem] p-6 animate-in fade-in zoom-in-95 duration-300 ${card}`}>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center shadow-md">
          <Settings size={20} className="text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold">Configuración</h2>
          <p className={`text-sm ${mutedText}`}>Ajustes del sistema y conectividad</p>
        </div>
      </div>

      <div className="max-w-2xl space-y-6">
        <div className={`p-5 rounded-2xl border ${isDark ? 'border-[#27272d] bg-[#0a0a0c]' : 'border-slate-100 bg-slate-50'}`}>
          <h3 className="font-semibold flex items-center gap-2 mb-2">
            <Key size={16} className="text-blue-500" />
            Gemini API Key
          </h3>
          <p className={`text-xs mb-4 ${mutedText}`}>
            Necesitamos tu API Key de Google Gemini para habilitar el motor de inferencia de agendamiento inteligente. 
            Esta llave se guarda localmente en tu navegador y no se envía a nuestros servidores.
          </p>
          
          <div className="relative flex items-center">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSyA..."
              className={`w-full pr-12 pl-4 py-3 rounded-xl border outline-none focus:border-blue-500 transition-colors ${inputBg}`}
            />
            <button 
              onClick={() => setShowKey(!showKey)}
              className={`absolute right-3 p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-white/10 text-zinc-400' : 'hover:bg-slate-200 text-slate-500'}`}
            >
              {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          <div className="mt-4 flex justify-end">
             <button
                onClick={handleSave}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-medium transition-colors flex items-center gap-2 shadow-lg shadow-blue-500/20"
             >
                {saved ? <CheckCircle size={16} /> : <Save size={16} />}
                {saved ? 'Guardada' : 'Guardar Llave'}
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}
