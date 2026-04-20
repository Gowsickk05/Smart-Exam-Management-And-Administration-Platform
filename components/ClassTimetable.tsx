
import React, { useState, useMemo } from 'react';
import { User, TimetableEntry, Invigilator, Exam } from '../types';
import { MOCK_TIMETABLE, PERIOD_SLOTS } from '../constants';

interface ClassTimetableProps {
  currentUser: User;
  invigilators: Invigilator[];
  exams: Exam[];
}

const ClassTimetable: React.FC<ClassTimetableProps> = ({ currentUser, invigilators, exams }) => {
  const [selectedSection, setSelectedSection] = useState<'A' | 'B' | 'C'>(
    currentUser.role === 'student' ? (currentUser.section || 'A') : 'A'
  );
  const [selectedDay, setSelectedDay] = useState<'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'>('Monday');

  const DAYS: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[] = 
    ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const classSchedule = useMemo(() => 
    MOCK_TIMETABLE.filter(tt => tt.section === selectedSection && tt.day === selectedDay)
    .sort((a, b) => a.period - b.period),
  [selectedSection, selectedDay]);

  // Logic: Check if there's an exam for the institutional block (Mon/Sat Periods 1 & 2)
  const ciaExamForDay = useMemo(() => {
    if (selectedDay !== 'Monday' && selectedDay !== 'Saturday') return null;
    
    // In a real app, this would check against the student's semester or specific section exams
    // For mock purposes, find an exam on this weekday
    return exams.find(e => {
      const examDay = new Date(e.date).toLocaleDateString('en-US', { weekday: 'long' });
      return examDay === selectedDay;
    });
  }, [selectedDay, exams]);

  const getFacultyName = (id: string) => invigilators.find(i => i.id === id)?.name || 'Unknown Faculty';

  const getSubjectColor = (code: string) => {
    const colors: Record<string, string> = {
      'CS801': 'bg-blue-600',
      'CS802': 'bg-indigo-600',
      'CS803': 'bg-purple-600',
      'CS804': 'bg-emerald-600',
      'CS805': 'bg-rose-600',
      'CS806': 'bg-amber-600',
    };
    return colors[code] || 'bg-slate-600';
  };

  const visiblePeriods = useMemo(() => {
    if (selectedDay === 'Saturday') return PERIOD_SLOTS.filter(p => p.id <= 4);
    return PERIOD_SLOTS;
  }, [selectedDay]);

  return (
    <div className="space-y-6 animate-fadeIn font-sans pb-12">
      <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm flex flex-col xl:flex-row justify-between items-start xl:items-center gap-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
        <div className="relative z-10">
           <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase leading-none">Class Timetable</h2>
           <p className="text-slate-500 text-sm font-medium mt-1">Section-wise daily academic registry</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-6 relative z-10 w-full xl:w-auto">
          {currentUser.role === 'admin' && (
            <div className="flex flex-col gap-1">
               <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Class Section</label>
               <div className="bg-slate-50 p-1.5 rounded-2xl border border-slate-200 flex gap-1">
                  {['A', 'B', 'C'].map(sec => (
                    <button 
                      key={sec}
                      onClick={() => setSelectedSection(sec as any)}
                      className={`px-5 py-2.5 rounded-xl text-[10px] font-black transition-all ${selectedSection === sec ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-900'}`}
                    >
                      SEC {sec}
                    </button>
                  ))}
               </div>
            </div>
          )}
          <div className="flex flex-col gap-1">
             <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Day Selector</label>
             <div className="bg-slate-50 p-1.5 rounded-2xl border border-slate-200 flex gap-1">
                {DAYS.map(day => (
                  <button 
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${selectedDay === day ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-900'}`}
                  >
                    {day.slice(0, 3)}
                  </button>
                ))}
             </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[3.5rem] shadow-xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 px-12 py-10 text-white flex justify-between items-center">
           <div>
              <h3 className="text-xl font-black uppercase tracking-[0.2em] leading-none">
                {selectedDay} • Section {selectedSection}
              </h3>
              <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mt-2">
                Active Academic Load: {selectedDay === 'Saturday' ? '04 (Half Day)' : '07'} Periods
              </p>
           </div>
           <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-xl border border-white/5">
              <i className="fas fa-calendar-check text-blue-400"></i>
           </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100">
                <th className="px-12 py-6">P-ID</th>
                <th className="px-8 py-6">Time Window</th>
                <th className="px-12 py-6">Subject / Course Details</th>
                <th className="px-12 py-6">Assigned Faculty</th>
                <th className="px-10 py-6 text-right">Venue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {visiblePeriods.map((slot) => {
                const isExamPeriod = (selectedDay === 'Monday' || selectedDay === 'Saturday') && (slot.id === 1 || slot.id === 2);
                const entry = classSchedule.find(tt => tt.period === slot.id);
                
                return (
                  <tr key={slot.id} className={`hover:bg-slate-50/50 transition-all group ${isExamPeriod ? 'bg-rose-50/30' : ''}`}>
                    <td className="px-12 py-10">
                       <span className={`w-10 h-10 ${isExamPeriod ? 'bg-rose-600' : 'bg-slate-900'} text-white rounded-xl flex items-center justify-center font-black text-xs shadow-lg`}>0{slot.id}</span>
                    </td>
                    <td className="px-8 py-10">
                       <div className="flex items-center gap-3">
                          <i className={`fas fa-clock ${isExamPeriod ? 'text-rose-400' : 'text-slate-300'} text-xs`}></i>
                          <span className={`text-[11px] font-black ${isExamPeriod ? 'text-rose-900' : 'text-slate-900'}`}>{slot.time}</span>
                       </div>
                    </td>
                    <td className="px-12 py-10">
                      {isExamPeriod && ciaExamForDay ? (
                        <div className="flex items-center gap-4 animate-fadeIn">
                           <div className="w-12 h-12 bg-rose-600 text-white rounded-[1.25rem] flex items-center justify-center shadow-xl shadow-rose-600/20">
                              <i className="fas fa-file-signature"></i>
                           </div>
                           <div>
                              <div className="flex items-center gap-2">
                                 <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Institutional Assessment</h4>
                                 <span className="bg-rose-100 text-rose-600 px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest border border-rose-200">CIA Cycle</span>
                              </div>
                              <p className="text-[10px] font-black text-rose-600 uppercase tracking-widest mt-1">{ciaExamForDay.subjectName} • {ciaExamForDay.type}</p>
                           </div>
                        </div>
                      ) : entry ? (
                        <div className="flex items-center gap-4 group-hover:translate-x-2 transition-transform">
                           <div className={`w-12 h-12 ${getSubjectColor(entry.subjectCode)} text-white rounded-[1.25rem] flex items-center justify-center shadow-xl`}>
                              <i className="fas fa-book-open"></i>
                           </div>
                           <div>
                              <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">{entry.subjectName}</h4>
                              <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest mt-1">{entry.subjectCode}</p>
                           </div>
                        </div>
                      ) : (
                        <span className="text-[10px] font-black text-slate-300 uppercase italic tracking-widest">Administrative Break</span>
                      )}
                    </td>
                    <td className="px-12 py-10">
                       {isExamPeriod ? (
                         <div className="flex items-center gap-3 opacity-60">
                            <i className="fas fa-shield-halved text-rose-400 text-xs"></i>
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Invigilator Assigned</span>
                         </div>
                       ) : entry ? (
                         <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                               <i className="fas fa-user-tie text-[10px]"></i>
                            </div>
                            <span className="text-xs font-bold text-slate-700 uppercase tracking-tight">{getFacultyName(entry.teacherId)}</span>
                         </div>
                       ) : "--"}
                    </td>
                    <td className="px-10 py-10 text-right">
                       {isExamPeriod ? (
                         <span className="inline-flex items-center px-4 py-2 bg-rose-600 text-white rounded-xl text-[10px] font-black shadow-lg uppercase tracking-widest">
                            <i className="fas fa-map-marker-alt mr-2 text-rose-200"></i>
                            Exam Hall
                         </span>
                       ) : entry ? (
                         <span className="inline-flex items-center px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-[10px] font-black border border-slate-200 uppercase tracking-widest">
                            <i className="fas fa-door-open mr-2 text-slate-400"></i>
                            {entry.room}
                         </span>
                       ) : "--"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-12">
         <div className="bg-indigo-50 p-8 rounded-[2.5rem] border border-indigo-100">
            <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] mb-4">Academic Policy</h4>
            <p className="text-indigo-900/60 text-xs font-bold leading-relaxed">
              Attendance is mandatory for all scheduled periods. Saturday concludes at 12:05 PM for institutional maintenance.
            </p>
         </div>
         <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-2xl">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4">Registry Control</h4>
            <p className="text-slate-400 text-xs font-bold leading-relaxed">This timetable is digitally verified for the 2022 Cycle. Any changes must be authorized by the HOD through the Administrative Data Center.</p>
         </div>
      </div>
    </div>
  );
};

export default ClassTimetable;
