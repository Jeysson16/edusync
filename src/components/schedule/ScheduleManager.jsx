import React from 'react';
import { Plus, Trash2, Clock, MapPin, Tag } from 'lucide-react';

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export function ScheduleManager({ schedule = [], onChange, isDark }) {
  // Ensure schedule is always an array
  const activeSchedule = Array.isArray(schedule) ? schedule : [];

  const addUnit = () => {
    const newUnit = { 
      id: Date.now(), 
      day: DAYS[0], 
      startTime: '08:00', 
      endTime: '10:00', 
      location: '', 
      type: 'Clase' 
    };
    onChange([...activeSchedule, newUnit]);
  };

  const removeUnit = (id) => {
    onChange(activeSchedule.filter(u => u.id !== id));
  };

  const updateUnit = (id, field, value) => {
    onChange(activeSchedule.map(u => u.id === id ? { ...u, [field]: value } : u));
  };

  const inputCls = isDark
    ? 'bg-[#1a1a1f] border-[#27272d] text-white placeholder-zinc-600 focus:border-blue-500'
    : 'bg-slate-100 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className={`text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-zinc-500' : 'text-slate-400'}`}>
          Horarios de Clase
        </label>
        <button
          onClick={addUnit}
          className="text-xs flex items-center gap-1 text-blue-500 hover:text-blue-400 font-medium transition"
        >
          <Plus size={14} /> Agregar Horario
        </button>
      </div>

      {activeSchedule.length === 0 ? (
        <div className={`text-center py-6 border-2 border-dashed rounded-2xl ${isDark ? 'border-[#27272d]' : 'border-slate-200'}`}>
          <p className={`text-xs ${isDark ? 'text-zinc-600' : 'text-slate-400'}`}>No hay horarios definidos para este curso.</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
          {activeSchedule.map((unit) => (
            <div key={unit.id || unit.startTime + unit.day} className={`p-4 rounded-2xl border ${isDark ? 'bg-[#1a1a1f] border-[#2d2d35]' : 'bg-slate-50 border-slate-200'}`}>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="text-[10px] font-medium text-zinc-500 block mb-1">Día</label>
                  <select
                    className={`w-full px-2 py-2 rounded-lg border text-xs outline-none ${inputCls}`}
                    value={unit.day}
                    onChange={(e) => updateUnit(unit.id, 'day', e.target.value)}
                  >
                    {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="flex items-end justify-end">
                  <button onClick={() => removeUnit(unit.id)} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="text-[10px] font-medium text-zinc-500 block mb-1 flex items-center gap-1"><Clock size={10}/> Inicio</label>
                  <input
                    type="time"
                    className={`w-full px-2 py-2 rounded-lg border text-xs outline-none ${inputCls}`}
                    value={unit.startTime}
                    onChange={(e) => updateUnit(unit.id, 'startTime', e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-medium text-zinc-500 block mb-1 flex items-center gap-1"><Clock size={10}/> Fin</label>
                  <input
                    type="time"
                    className={`w-full px-2 py-2 rounded-lg border text-xs outline-none ${inputCls}`}
                    value={unit.endTime}
                    onChange={(e) => updateUnit(unit.id, 'endTime', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-medium text-zinc-500 block mb-1 flex items-center gap-1"><MapPin size={10}/> Lugar</label>
                  <input
                    className={`w-full px-2 py-2 rounded-lg border text-xs outline-none ${inputCls}`}
                    placeholder="ej. Aula 402"
                    value={unit.location}
                    onChange={(e) => updateUnit(unit.id, 'location', e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-medium text-zinc-500 block mb-1 flex items-center gap-1"><Tag size={10}/> Tipo</label>
                  <input
                    className={`w-full px-2 py-2 rounded-lg border text-xs outline-none ${inputCls}`}
                    placeholder="ej. Teoría"
                    value={unit.type}
                    onChange={(e) => updateUnit(unit.id, 'type', e.target.value)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
