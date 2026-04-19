import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, MapPin, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const DAYS_ES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export function CalendarGrid({ courses = [], sessions = [], isDark }) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 is Sunday
  // Adjust to start Monday (0: Mon ... 6: Sun)
  const startOffset = (firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  // Map structured schedule to a quick lookup
  const weeklyScheduleLookup = {};
  courses.forEach(course => {
    if (Array.isArray(course.schedule)) {
      course.schedule.forEach(unit => {
        const dayIdx = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].indexOf(unit.day);
        if (!weeklyScheduleLookup[dayIdx]) weeklyScheduleLookup[dayIdx] = [];
        weeklyScheduleLookup[dayIdx].push({ ...unit, courseName: course.name, color: course.color });
      });
    }
  });

  // Map specific sessions to a lookup
  const sessionLookup = {};
  sessions.forEach(s => {
    if (s.date) {
      const d = new Date(s.date).toDateString();
      if (!sessionLookup[d]) sessionLookup[d] = [];
      sessionLookup[d].push(s);
    }
  });

  const renderDays = () => {
    const days = [];
    const today = new Date().toDateString();

    // Padding for start of month
    for (let i = 0; i < startOffset; i++) {
        days.push(<div key={`pad-${i}`} className="h-24 sm:h-32 border-b border-r opacity-50 bg-slate-500/5"></div>);
    }

    // Actual days
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      const isToday = date.toDateString() === today;
      const dayOfWeek = (date.getDay() === 0 ? 6 : date.getDay() - 1); // 0-6 (Mon-Sun)
      
      const dayClasses = weeklyScheduleLookup[dayOfWeek] || [];
      const daySessions = sessionLookup[date.toDateString()] || [];

      days.push(
        <div key={d} className={`h-24 sm:h-32 border-b border-r relative p-1 sm:p-2 transition-colors ${isDark ? 'border-[#27272d]' : 'border-slate-100'} ${isToday ? (isDark ? 'bg-blue-500/5' : 'bg-blue-50') : ''}`}>
          <span className={`text-[10px] sm:text-xs font-medium ${isToday ? 'text-blue-500' : (isDark ? 'text-zinc-500' : 'text-slate-400')}`}>
            {d}
          </span>
          
          <div className="mt-1 space-y-1 overflow-y-auto max-h-[calc(100%-20px)] scrollbar-hide">
            {dayClasses.map((cl, i) => (
              <div key={`cl-${i}`} className={`text-[8px] sm:text-[10px] px-1 py-0.5 rounded-md truncate border ${cl.color} text-white flex items-center justify-between`}>
                <span className="truncate">{cl.courseName}</span>
                <span className="opacity-70 whitespace-nowrap ml-1 hidden sm:inline">{cl.startTime}</span>
              </div>
            ))}
            {daySessions.map((sx, i) => (
              <div key={`sx-${i}`} className={`text-[8px] sm:text-[10px] px-1 py-0.5 rounded-md truncate border ${isDark ? 'bg-zinc-800 border-zinc-700 text-zinc-300' : 'bg-white border-slate-200 text-slate-600 shadow-xs'}`}>
                📌 <span className="truncate">{sx.title}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return days;
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`rounded-3xl border overflow-hidden ${isDark ? 'bg-[#111114] border-[#27272d]' : 'bg-white border-slate-200'}`}
    >
      <div className="flex items-center justify-between p-4 sm:p-6 border-b border-slate-200/50">
        <h2 className="text-lg font-bold flex items-center gap-2">
          {MONTHS_ES[month]} <span className="text-blue-500 font-medium">{year}</span>
        </h2>
        <div className="flex gap-2">
          <button onClick={prevMonth} className={`p-2 rounded-xl transition ${isDark ? 'hover:bg-white/5 bg-[#1a1a1f] border-[#27272d]' : 'hover:bg-slate-50 bg-slate-50 border-slate-200'} border`}>
            <ChevronLeft size={18} />
          </button>
          <button onClick={nextMonth} className={`p-2 rounded-xl transition ${isDark ? 'hover:bg-white/5 bg-[#1a1a1f] border-[#27272d]' : 'hover:bg-slate-50 bg-slate-50 border-slate-200'} border`}>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className={`grid grid-cols-7 border-b ${isDark ? 'bg-[#1a1a1f] border-[#27272d]' : 'bg-slate-50 border-slate-100'}`}>
        {DAYS_ES.map(d => (
          <div key={d} className="py-2 text-center text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 border-l border-t transition-colors bg-inherit">
        {renderDays()}
      </div>
    </motion.div>
  );
}
