
import React, { useState, useMemo } from 'react';
import { Exam, Hall } from '../types';
import { geminiService } from '../services/geminiService';

interface ExamListProps {
  exams: Exam[];
  halls: Hall[];
}

const ExamList: React.FC<ExamListProps> = ({ exams, halls }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [conflicts, setConflicts] = useState<Array<{ examId: string, type: 'critical' | 'warning', message: string }>>([]);

  const filteredExams = useMemo(() => {
    return exams.filter(e =>
      e.subjectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.subjectCode.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [exams, searchTerm]);

  const runConflictDetection = async () => {
    setIsScanning(true);
    try {
      // In a real app, we'd pass the actual schedules state here. 
      // For this demonstration, we use a snapshot of MOCK data.
      const detected = await geminiService.detectConflicts(exams, [], halls);
      setConflicts(detected);
    } catch (error) {
      console.error("Conflict detection failed", error);
    } finally {
      setIsScanning(false);
    }
  };

  const getConflictForExam = (examId: string) => {
    return conflicts.find(c => c.examId === examId);
  };

  return (
    <div className="space-y-6 animate-fadeIn font-sans pb-12">
      {/* AI Intelligence Header */}
      <div className="bg-white p-8 rounded-[3rem] border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <i className="fas fa-microchip text-indigo-600"></i>
            Scheduling Intelligence
          </h2>
          <p className="text-slate-500 text-sm font-medium">AI-powered conflict detection and registry management</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={runConflictDetection}
            disabled={isScanning}
            className={`px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl flex items-center gap-3 ${
              isScanning ? 'bg-slate-100 text-slate-400' : 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95'
            }`}
          >
            <i className={`fas ${isScanning ? 'fa-sync fa-spin' : 'fa-bolt'} ${isScanning ? 'text-slate-300' : 'text-amber-300'}`}></i>
            {isScanning ? 'Analyzing Registry...' : 'Scan for Conflicts'}
          </button>
        </div>
      </div>

      {conflicts.length > 0 && (
        <div className="bg-rose-50 border border-rose-100 p-6 rounded-[2rem] animate-fadeIn">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-10 h-10 bg-rose-600 text-white rounded-xl flex items-center justify-center shadow-lg">
              <i className="fas fa-exclamation-triangle"></i>
            </div>
            <div>
              <h3 className="font-black text-rose-900 uppercase text-xs tracking-widest">Integrity Report</h3>
              <p className="text-rose-700/60 text-[10px] font-bold">AI detected {conflicts.length} potential scheduling violations.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {conflicts.slice(0, 4).map((c, i) => (
               <div key={i} className="bg-white/50 p-4 rounded-2xl border border-rose-200 flex items-start gap-3">
                  <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${c.type === 'critical' ? 'bg-rose-500 animate-pulse' : 'bg-amber-500'}`}></div>
                  <p className="text-[10px] font-bold text-rose-900 leading-tight">{c.message}</p>
               </div>
             ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Exam Registry</h2>
            <p className="text-slate-500 text-xs font-black uppercase tracking-widest mt-1">Institutional Scheduling Protocol</p>
          </div>
          <div className="flex gap-4">
            <div className="relative">
              <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input 
                type="text" 
                placeholder="Filter subjects..." 
                className="pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-blue-500/5 w-full md:w-64 transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button className="bg-slate-900 hover:bg-black text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center shadow-lg transition-all active:scale-95">
              <i className="fas fa-calendar-plus mr-2"></i> Schedule Entry
            </button>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-8 py-6">Course Identification</th>
                <th className="px-8 py-6">Series Type</th>
                <th className="px-8 py-6">Calendar Date</th>
                <th className="px-8 py-6 text-center">Time Window</th>
                <th className="px-8 py-6 text-right">Integrity Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExams.map((exam) => {
                const conflict = getConflictForExam(exam.id);
                return (
                  <tr key={exam.id} className={`hover:bg-slate-50/50 transition-all group ${conflict?.type === 'critical' ? 'bg-rose-50/30' : ''}`}>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        {conflict && (
                          <div className={`w-2 h-2 rounded-full ${conflict.type === 'critical' ? 'bg-rose-500' : 'bg-amber-500'}`} title={conflict.message}></div>
                        )}
                        <div>
                          <div className="text-[11px] text-blue-600 font-black mb-1 font-mono uppercase tracking-tighter">[{exam.subjectCode}]</div>
                          <div className="text-sm font-black text-slate-900 uppercase tracking-tight group-hover:text-blue-600 transition-colors">{exam.subjectName}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <span className={`inline-flex items-center px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border ${
                        exam.type === 'Model Exam' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}>
                        {exam.type}
                      </span>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs ${new Date(exam.date).getDay() === 1 ? 'bg-indigo-50 text-indigo-600' : 'bg-purple-50 text-purple-600'}`}>
                            <i className="fas fa-calendar-day"></i>
                        </div>
                        <div>
                            <div className="text-xs font-black text-slate-800 uppercase leading-none">{new Date(exam.date).toLocaleDateString('en-US', { weekday: 'long' })}</div>
                            <div className="text-[10px] font-bold text-slate-400 mt-1">{exam.date}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-center">
                      <span className="inline-flex items-center px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest bg-slate-900 text-white shadow-md border-b-2 border-indigo-500">
                        <i className="fas fa-clock mr-2 text-indigo-400"></i>
                        {exam.timeSlot}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-right">
                      {conflict ? (
                        <div className="flex items-center justify-end gap-2 text-rose-500 group" title={conflict.message}>
                           <span className="text-[9px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">Issue Detected</span>
                           <i className={`fas ${conflict.type === 'critical' ? 'fa-circle-xmark' : 'fa-circle-exclamation'} text-lg`}></i>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-2 text-emerald-500">
                           <span className="text-[9px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">Verified</span>
                           <i className="fas fa-check-circle text-lg"></i>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {filteredExams.length === 0 && (
          <div className="p-20 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200 text-2xl mx-auto mb-4">
                <i className="fas fa-calendar-times"></i>
            </div>
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">No scheduled events found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExamList;
