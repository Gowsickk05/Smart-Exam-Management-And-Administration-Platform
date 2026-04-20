
import React, { useState, useMemo } from 'react';
import { User, Invigilator, TimetableEntry, ScheduleEntry, Exam } from '../types';
import { MOCK_TIMETABLE, PERIOD_SLOTS } from '../constants';

interface TeacherTimetableProps {
  currentUser: User;
  invigilators: Invigilator[];
  schedules: ScheduleEntry[];
  exams: Exam[];
}

const TeacherTimetable: React.FC<TeacherTimetableProps> = ({ currentUser, invigilators, schedules, exams }) => {
  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    currentUser.role === 'staff' ? currentUser.id : invigilators[0]?.id || ''
  );
  const [selectedDay, setSelectedDay] = useState<'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'>('Monday');

  const DAYS: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[] = 
    ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const staffTimetable = useMemo(() => 
    MOCK_TIMETABLE.filter(tt => String(tt.teacherId) === String(selectedStaffId)),
  [selectedStaffId]);

  const staffInvigilations = useMemo(() => 
    schedules.filter(s => String(s.invigilatorId) === String(selectedStaffId)),
  [schedules, selectedStaffId]);

  const getSubjectColor = (code: string) => {
    const hash = code.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const colors = ['bg-blue-500', 'bg-indigo-500', 'bg-purple-500', 'bg-emerald-500', 'bg-rose-500', 'bg-amber-500'];
    return colors[hash % colors.length];
  };

  const visiblePeriods = useMemo(() => {
    if (selectedDay === 'Saturday') return PERIOD_SLOTS.filter(p => p.id <= 4);
    return PERIOD_SLOTS;
  }, [selectedDay]);

  return (
    <div className="space-y-6 animate-fadeIn font-sans pb-12">
      <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm flex flex-col xl:flex-row justify-between items-start xl:items-center gap-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
        <div className="relative z-10">
           <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase leading-none">Academic Schedule</h2>
           <p className="text-slate-500 text-sm font-medium mt-1">Master 7-period daily workload registry</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4 relative z-10 w-full xl:w-auto">
          {currentUser.role === 'admin' && (
            <div className="flex flex-col gap-1">
               <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Faculty Member</label>
               <select 
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-black text-slate-700 outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                  value={selectedStaffId}
                  onChange={(e) => setSelectedStaffId(e.target.value)}
                >
                  {invigilators.map(inv => <option key={inv.id} value={inv.id}>{inv.name}</option>)}
                </select>
            </div>
          )}
          <div className="flex flex-col gap-1">
             <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Daily Focus</label>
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
                {selectedDay} Schedule
              </h3>
              <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mt-2">
                Verified Institutional Load {selectedDay === 'Saturday' && '(Half Day)'}
              </p>
           </div>
           <div className="flex gap-4">
              <div className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl flex items-center gap-3">
                 <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                 <span className="text-[10px] font-black uppercase tracking-widest">Regular Class</span>
              </div>
              <div className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl flex items-center gap-3">
                 <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                 <span className="text-[10px] font-black uppercase tracking-widest">Exam Duty</span>
              </div>
           </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100">
                <th className="px-12 py-6">Period ID</th>
                <th className="px-8 py-6">Time Window</th>
                <th className="px-12 py-6">Course Focus / Assignment</th>
                <th className="px-8 py-6 text-center">Room / Venue</th>
                <th className="px-8 py-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {visiblePeriods.map((slot) => {
                const classEntry = staffTimetable.find(tt => tt.day === selectedDay && tt.period === slot.id);
                
                // Logic: Does this staff have an exam duty during this time?
                // Period 1 & 2 (08:30 - 10:10) covers the exam window (08:30 - 10:20)
                const isExamTime = (slot.id === 1 || slot.id === 2);
                const dutyEntry = isExamTime ? staffInvigilations.find(inv => {
                  const exam = exams.find(e => e.id === inv.examId);
                  if (!exam) return false;
                  const examDay = new Date(exam.date).toLocaleDateString('en-US', { weekday: 'long' });
                  return examDay === selectedDay;
                }) : null;

                const examDetail = dutyEntry ? exams.find(e => e.id === dutyEntry.examId) : null;

                return (
                  <tr key={slot.id} className="hover:bg-slate-50/50 transition-all group">
                    <td className="px-12 py-8">
                       <span className="w-10 h-10 bg-slate-100 text-slate-500 rounded-xl flex items-center justify-center font-black text-xs">0{slot.id}</span>
                    </td>
                    <td className="px-8 py-8">
                       <div className="flex items-center gap-3">
                          <i className="fas fa-clock text-slate-300 text-xs"></i>
                          <span className="text-[11px] font-black text-slate-900">{slot.time}</span>
                       </div>
                    </td>
                    <td className="px-12 py-8">
                      {examDetail ? (
                        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-4 animate-fadeIn">
                           <div className="w-10 h-10 bg-rose-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-rose-600/20">
                              <i className="fas fa-exclamation-triangle"></i>
                           </div>
                           <div>
                              <p className="text-[10px] font-black text-rose-600 uppercase tracking-widest leading-none mb-1">Priority: Exam Duty</p>
                              <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">{examDetail.subjectName}</h4>
                              <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">{examDetail.type} Protocol</p>
                           </div>
                        </div>
                      ) : classEntry ? (
                        <div className="flex items-center gap-4 group-hover:translate-x-2 transition-transform">
                           <div className={`w-10 h-10 ${getSubjectColor(classEntry.subjectCode)} text-white rounded-xl flex items-center justify-center shadow-xl`}>
                              <i className="fas fa-book-open"></i>
                           </div>
                           <div>
                              <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">{classEntry.subjectName}</h4>
                              <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest mt-0.5">Section {classEntry.section} • {classEntry.subjectCode}</p>
                           </div>
                        </div>
                      ) : (
                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] italic">No Academic Load</span>
                      )}
                    </td>
                    <td className="px-8 py-8 text-center">
                       {dutyEntry || classEntry ? (
                         <span className="inline-flex items-center px-4 py-1.5 bg-slate-100 text-slate-700 rounded-xl text-[10px] font-black border border-slate-200 uppercase tracking-widest">
                            <i className="fas fa-map-marker-alt mr-2 text-slate-300"></i>
                            {dutyEntry ? "Exam Hall" : classEntry?.room}
                         </span>
                       ) : "--"}
                    </td>
                    <td className="px-8 py-8 text-right">
                       {dutyEntry ? (
                         <span className="text-[9px] font-black text-rose-500 uppercase tracking-widest bg-rose-50 px-3 py-1 rounded border border-rose-100">Mandatory</span>
                       ) : classEntry ? (
                         <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded border border-emerald-100">Active</span>
                       ) : (
                         <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Free</span>
                       )}
                    </td>
                  </tr>
                );
              })}
              
              {/* Common Intervals */}
              <tr className="bg-slate-50/50">
                 <td colSpan={5} className="px-12 py-3">
                    <div className="flex items-center gap-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.5em]">
                       <div className="h-[1px] flex-1 bg-slate-200"></div>
                       <span>Institutional Interval: 11:00 - 11:15</span>
                       <div className="h-[1px] flex-1 bg-slate-200"></div>
                    </div>
                 </td>
              </tr>
              
              {/* Lunch - Only for full days */}
              {selectedDay !== 'Saturday' && (
                <tr className="bg-slate-50/50">
                  <td colSpan={5} className="px-12 py-3">
                      <div className="flex items-center gap-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.5em]">
                        <div className="h-[1px] flex-1 bg-slate-200"></div>
                        <span>Mid-Day Recess: 12:55 - 01:45</span>
                        <div className="h-[1px] flex-1 bg-slate-200"></div>
                      </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TeacherTimetable;
