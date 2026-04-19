import React from 'react';
import { motion } from 'framer-motion';
import { Clock, MapPin, Tag, ChevronRight, Calendar } from 'lucide-react';

const DAYS_FULL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export function TimelineList({ courses = [], sessions = [], isDark }) {
  const todayIdx = new Date().getDay();
  const dayName = DAYS_FULL[todayIdx];

  // Flatten all classes for the current day
  const todaysClasses = [];
  courses.forEach(course => {
    if (Array.isArray(course.schedule)) {
      course.schedule.forEach(unit => {
        if (unit.day === dayName) {
          todaysClasses.push({ ...unit, courseName: course.name, color: course.color });
        }
      });
    }
  });

  // Sort by start time
  todaysClasses.sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Flatten all sessions for today
  const todayStr = new Date().toDateString();
  const todaysSessions = sessions.filter(s => s.date && new Date(s.date).toDateString() === todayStr);

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, x: -20 },
    show: { opacity: 1, x: 0 }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Hoy, {dayName}</h2>
          <p className={`text-xs ${isDark ? 'text-zinc-500' : 'text-slate-400'}`}>Tus actividades para el día de hoy</p>
        </div>
        <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
          {todaysClasses.length + todaysSessions.length} Eventos
        </div>
      </div>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="space-y-6 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gradient-to-b before:from-blue-500 before:to-indigo-500 before:opacity-20"
      >
        {todaysClasses.length === 0 && todaysSessions.length === 0 && (
          <div className={`p-8 rounded-3xl border-2 border-dashed text-center ${isDark ? 'border-[#27272d]' : 'border-slate-200'}`}>
            <p className={isDark ? 'text-zinc-500' : 'text-slate-400'}>No hay clases ni sesiones programadas para hoy.</p>
          </div>
        )}

        {todaysClasses.map((cl, i) => (
          <motion.div key={`cl-${i}`} variants={item} className="relative pl-10 flex items-start gap-4 group">
            <div className={`absolute left-0 top-1 w-6 h-6 rounded-full border-4 flex items-center justify-center bg-white ${isDark ? 'border-[#111114]' : 'border-white'} shadow-sm`}>
               <div className={`w-2 h-2 rounded-full bg-gradient-to-br ${cl.color}`}></div>
            </div>
            
            <div className={`flex-1 p-5 rounded-2xl border transition hover:shadow-lg ${isDark ? 'bg-[#111114] border-[#27272d] hover:bg-[#15151a]' : 'bg-white border-slate-200 hover:shadow-blue-500/5'}`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-lg text-[10px] uppercase font-bold text-white bg-gradient-to-br ${cl.color}`}>
                   {cl.type || 'Clase'}
                  </span>
                  <h3 className="font-bold text-base">{cl.courseName}</h3>
                </div>
                <div className={`flex items-center gap-3 text-xs font-medium ${isDark ? 'text-zinc-400' : 'text-slate-500'}`}>
                  <div className="flex items-center gap-1.5"><Clock size={14} className="text-blue-500"/> {cl.startTime} - {cl.endTime}</div>
                </div>
              </div>
              
              {cl.location && (
                <div className={`flex items-center gap-1.5 text-xs mb-1 ${isDark ? 'text-zinc-500' : 'text-slate-400'}`}>
                  <MapPin size={12}/> {cl.location}
                </div>
              )}
            </div>
          </motion.div>
        ))}

        {todaysSessions.map((sx, i) => (
          <motion.div key={`sx-${i}`} variants={item} className="relative pl-10 flex items-start gap-4">
            <div className={`absolute left-0 top-1 w-6 h-6 rounded-full border-4 flex items-center justify-center bg-white ${isDark ? 'border-[#111114]' : 'border-white'} shadow-sm`}>
               <div className="w-2 h-2 rounded-full bg-zinc-400"></div>
            </div>
            
            <div className={`flex-1 p-5 rounded-2xl border border-dashed transition ${isDark ? 'bg-[#1a1a1f]/50 border-[#2d2d35]' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex items-center gap-2 mb-2">
                <Calendar size={14} className="text-indigo-500"/>
                <h3 className="font-semibold text-sm">Sesión: {sx.title}</h3>
              </div>
              {sx.topic && <p className={`text-xs ${isDark ? 'text-zinc-500' : 'text-slate-400'}`}>{sx.topic}</p>}
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
