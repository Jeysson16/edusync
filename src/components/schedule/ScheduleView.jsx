import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, List, Clock, ChevronLeft } from 'lucide-react';
import { CalendarGrid } from './CalendarGrid';
import { TimelineList } from './TimelineList';

export function ScheduleView({ courses = [], sessions = [], isDark, onBack }) {
  const [activeTab, setActiveTab] = useState('calendar'); // 'calendar' | 'timeline'

  const tabs = [
    { id: 'calendar', label: 'Calendario', icon: Calendar },
    { id: 'timeline', label: 'Línea de Tiempo', icon: List },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className={`p-2 rounded-xl border transition ${isDark ? 'border-[#27272d] hover:bg-[#1a1a1f] text-zinc-400' : 'border-slate-200 hover:bg-slate-50 text-slate-500'}`}
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold italic">Horario Interactivo</h1>
            <p className={`text-xs ${isDark ? 'text-zinc-500' : 'text-slate-400'}`}>Visualiza tus clases y sesiones de estudio</p>
          </div>
        </div>

        <div className={`flex p-1 rounded-2xl border ${isDark ? 'bg-[#111114] border-[#27272d]' : 'bg-white border-slate-200'}`}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${isActive ? (isDark ? 'text-white' : 'text-blue-600') : (isDark ? 'text-zinc-500 hover:text-zinc-300' : 'text-slate-400 hover:text-slate-600')}`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className={`absolute inset-0 rounded-xl ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'}`}
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <Icon size={14} className="relative z-10" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative min-h-[500px]">
        <AnimatePresence mode="wait">
          {activeTab === 'calendar' ? (
            <motion.div
              key="calendar"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <CalendarGrid courses={courses} sessions={sessions} isDark={isDark} />
            </motion.div>
          ) : (
            <motion.div
              key="timeline"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <TimelineList courses={courses} sessions={sessions} isDark={isDark} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
