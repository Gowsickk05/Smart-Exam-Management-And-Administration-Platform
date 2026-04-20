
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Student, User, ScheduleEntry, Exam, Hall } from '../types';
import { api } from '../services/api';

interface SeatingMatrixProps {
  students: Student[];
  currentUser: User;
  schedules: ScheduleEntry[];
  setSchedules: React.Dispatch<React.SetStateAction<ScheduleEntry[]>>;
  exams: Exam[];
  halls: Hall[];
}

const SeatingMatrix: React.FC<SeatingMatrixProps> = ({ students, currentUser, schedules, setSchedules, exams, halls }) => {
  // Find the first exam that has assignments (usually Semester 8)
  const defaultExamId = useMemo(() => {
    const firstAssigned = schedules[0]?.examId;
    if (firstAssigned) return firstAssigned;
    const s8Exam = exams.find(e => e.semester === 8);
    return s8Exam ? s8Exam.id : (exams[0]?.id || '');
  }, [schedules, exams]);

  const [selectedExamId, setSelectedExamId] = useState<string>(defaultExamId);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isAssignMode, setIsAssignMode] = useState(false);
  const [assigningSeat, setAssigningSeat] = useState<{ idx: number; row: number; col: number } | null>(null);
  const [assignSearch, setAssignSearch] = useState('');
  const printRef = useRef<HTMLDivElement>(null);

  // Sync state if default changes (e.g. data loads)
  useEffect(() => {
    if (exams.length > 0 && selectedExamId === exams[0].id && defaultExamId !== exams[0].id) {
      setSelectedExamId(defaultExamId);
    }
  }, [defaultExamId, exams, selectedExamId]);

  const selectedExam = useMemo(() => {
    return exams.find(e => e.id === selectedExamId) || exams[0];
  }, [selectedExamId, exams]);

  const myScheduleForExam = useMemo(() => {
    if (currentUser.role !== 'student') return null;
    const student = students.find(s => s.id === currentUser.id);
    if (!student) return null;
    return schedules.find(s => s.examId === selectedExamId && s.students.includes(student.rollNumber));
  }, [schedules, selectedExamId, currentUser, students]);

  const [selectedHallId, setSelectedHallId] = useState(() => {
    if (myScheduleForExam) return myScheduleForExam.hallId;
    return halls[0]?.id || '';
  });

  const selectedHall = useMemo(() => {
    return halls.find(h => h.id === selectedHallId) || halls[0];
  }, [selectedHallId, halls]);

  const currentSchedule = useMemo(() => 
    schedules.find(s => s.examId === selectedExamId && s.hallId === selectedHallId),
  [schedules, selectedExamId, selectedHallId]);

  const hallStudents = useMemo(() => {
    if (!currentSchedule) return [];
    return currentSchedule.students.map(roll => students.find(s => s.rollNumber === roll)).filter(Boolean) as Student[];
  }, [currentSchedule, students]);

  const matrix = useMemo(() => {
    const grid = [];
    for (let r = 0; r < selectedHall.rows; r++) {
      const row = [];
      for (let c = 0; c < selectedHall.cols; c++) {
        const seatIdx = r * selectedHall.cols + c;
        const roll = currentSchedule?.students[seatIdx];
        row.push(roll ? (students.find(s => s.rollNumber === roll) || null) : null);
      }
      grid.push(row);
    }
    return grid;
  }, [selectedHall, currentSchedule, students]);

  const mySeatIdx = useMemo(() => {
    if (!myScheduleForExam || myScheduleForExam.hallId !== selectedHallId) return -1;
    const student = students.find(s => s.id === currentUser.id);
    if (!student) return -1;
    return myScheduleForExam.students.indexOf(student.rollNumber);
  }, [myScheduleForExam, selectedHallId, currentUser, students]);

  const eligibleCandidatesPool = useMemo(() => {
    const cohort = students.filter(s => s.semester === selectedExam.semester && s.department === selectedExam.department);
    const assignedGlobally = new Set(schedules.filter(s => s.examId === selectedExamId).flatMap(s => s.students).filter(Boolean));
    return cohort.filter(s => !assignedGlobally.has(s.rollNumber) || (currentSchedule?.students[assigningSeat?.idx || -1] === s.rollNumber));
  }, [students, selectedExam, schedules, selectedExamId, currentSchedule, assigningSeat]);

  const filteredPool = useMemo(() => {
    return eligibleCandidatesPool.filter(s => 
      s.name.toLowerCase().includes(assignSearch.toLowerCase()) || 
      s.rollNumber.toLowerCase().includes(assignSearch.toLowerCase())
    ).slice(0, 10);
  }, [eligibleCandidatesPool, assignSearch]);

  const handleSeatAssignment = (roll: string | null) => {
    if (!assigningSeat || !currentSchedule) return;
    const updatedSchedules = schedules.map(s => {
      if (s.id === currentSchedule.id) {
        const newStudents = [...s.students];
        while (newStudents.length <= assigningSeat.idx) newStudents.push("");
        newStudents[assigningSeat.idx] = roll || "";
        return { ...s, students: newStudents };
      }
      return s;
    });
    setSchedules(updatedSchedules);
    api.replaceSchedules(updatedSchedules).catch((err) => {
      console.error('Failed to persist seating plan change', err);
      alert('Failed to save seating plan to database.');
    });
    setAssigningSeat(null);
  };

  if (!selectedExam || !selectedHall) {
    return (
      <div className="bg-white p-8 rounded-2xl border border-slate-200 text-slate-500 text-sm font-bold">
        Loading seating data from database...
      </div>
    );
  }

  const handleDownloadPDF = async () => {
    if (!printRef.current) return;
    const opt = {
      margin: 10,
      filename: `SeatingPlan_${selectedHall.name}_${selectedExam.subjectCode}.pdf`,
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
    };
    // @ts-ignore
    html2pdf().set(opt).from(printRef.current).save();
  };

  return (
    <div className="space-y-6 animate-fadeIn font-sans pb-12">
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 bg-white p-10 rounded-[2rem] border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="space-y-1 relative z-10">
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase leading-none">Seating Hub</h2>
          <p className="text-slate-500 text-sm font-medium">Coordinate candidates for institutional examinations</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4 relative z-10 w-full xl:w-auto">
          <div className="flex flex-col gap-1">
             <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Active Exam</label>
             <select 
                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-black text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
              >
                {exams.map(exam => (
                  <option key={exam.id} value={exam.id}>[{exam.semester}] {exam.subjectName} ({exam.type})</option>
                ))}
              </select>
          </div>
          <div className="flex flex-col gap-1">
             <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Venue</label>
             <select 
                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-black text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
                value={selectedHallId}
                onChange={(e) => setSelectedHallId(e.target.value)}
              >
                {halls.map(hall => (
                  <option key={hall.id} value={hall.id}>{hall.name}</option>
                ))}
              </select>
          </div>
          
          {currentUser.role !== 'student' && (
            <button 
              onClick={() => setIsAssignMode(!isAssignMode)}
              className={`px-5 h-10 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all flex items-center gap-2 ${isAssignMode ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
               <i className={`fas ${isAssignMode ? 'fa-user-edit' : 'fa-th'}`}></i> {isAssignMode ? 'Lock Plan' : 'Manual Assign'}
            </button>
          )}

          <div className="flex gap-1">
             <button onClick={() => setViewMode('grid')} className={`p-3 rounded-xl transition-all ${viewMode === 'grid' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}><i className="fas fa-th-large"></i></button>
             <button onClick={() => setViewMode('list')} className={`p-3 rounded-xl transition-all ${viewMode === 'list' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}><i className="fas fa-list-ul"></i></button>
          </div>
          
          {currentUser.role !== 'student' && (
            <button onClick={handleDownloadPDF} className="px-6 h-10 bg-emerald-600 text-white rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-emerald-700 transition-all shadow-lg flex items-center gap-2">
              <i className="fas fa-file-pdf"></i> PDF
            </button>
          )}
        </div>
      </div>

      {currentUser.role === 'student' && myScheduleForExam && (
        <div className={`p-8 rounded-[2rem] shadow-xl flex items-center justify-between gap-6 border ${myScheduleForExam.hallId === selectedHallId ? 'bg-blue-600 text-white border-blue-700' : 'bg-amber-500 text-white border-amber-600'}`}>
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 rounded-3xl flex items-center justify-center text-3xl font-black bg-white/20 border border-white/30">
              {myScheduleForExam.hallId === selectedHallId ? `${Math.floor(mySeatIdx / selectedHall.cols) + 1}-${(mySeatIdx % selectedHall.cols) + 1}` : <i className="fas fa-search"></i>}
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Your Seating Info</p>
              <h3 className="text-2xl font-black uppercase leading-tight">
                {myScheduleForExam.hallId === selectedHallId
                  ? selectedHall.name
                  : `Go to: ${halls.find(h => h.id === myScheduleForExam.hallId)?.name}`}
              </h3>
              <p className="text-xs font-bold opacity-80">{myScheduleForExam.hallId === selectedHallId ? `Row ${Math.floor(mySeatIdx / selectedHall.cols) + 1} | Seat ${(mySeatIdx % selectedHall.cols) + 1}` : 'Change Hall in dropdown to see your seat'}</p>
            </div>
          </div>
          {myScheduleForExam.hallId !== selectedHallId && (
            <button onClick={() => setSelectedHallId(myScheduleForExam.hallId)} className="px-6 py-3 bg-white text-amber-600 rounded-xl font-black uppercase text-[10px] tracking-widest shadow-lg">View My Seat</button>
          )}
        </div>
      )}

      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 overflow-hidden" ref={printRef}>
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center text-xl shadow-lg"><i className="fas fa-map-marker-alt"></i></div>
              <div>
                 <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight leading-none">{selectedHall.name}</h3>
                 <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Assignments: {hallStudents.length} / {selectedHall.capacity}</p>
              </div>
           </div>
           <div className="text-right">
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-3 py-1 rounded-lg">{selectedExam.subjectCode}</span>
              <h4 className="text-sm font-black text-slate-800 uppercase mt-1 leading-none">{selectedExam.subjectName}</h4>
           </div>
        </div>

        <div className="p-10 overflow-x-auto">
          {!currentSchedule ? (
            <div className="py-20 flex flex-col items-center opacity-40">
               <i className="fas fa-calendar-times text-6xl mb-4 text-slate-200"></i>
               <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 text-center">No assignments exist for this Exam & Hall combination.<br/>Please run Global Redistribution in Duty Allocation.</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="space-y-12">
              <div className="flex flex-col items-center">
                <div className="px-8 py-2 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-[0.5em] shadow-xl">PODIUM FRONT AREA</div>
              </div>

              <div className="grid gap-4 mx-auto" style={{ gridTemplateColumns: `repeat(${selectedHall.cols}, minmax(130px, 1fr))` }}>
                {matrix.flat().map((student, idx) => {
                  const isMe = student?.id === currentUser.id;
                  const rowNum = Math.floor(idx / selectedHall.cols) + 1;
                  const colNum = (idx % selectedHall.cols) + 1;
                  
                  return (
                    <div 
                      key={idx}
                      onClick={() => isAssignMode && setAssigningSeat({ idx, row: rowNum, col: colNum })}
                      className={`relative p-4 rounded-2xl border-2 flex flex-col items-center justify-center min-h-[110px] transition-all duration-300 ${isAssignMode ? 'cursor-pointer hover:border-blue-400 hover:bg-blue-50/50' : ''} ${student ? (isMe ? 'bg-blue-600 border-blue-700 text-white shadow-xl scale-105 z-10' : 'bg-white border-slate-100 shadow-sm hover:border-blue-200 hover:-translate-y-1') : 'bg-slate-50 border-slate-100 border-dashed opacity-50'}`}
                    >
                      <div className={`absolute top-2 left-2 text-[8px] font-black opacity-30 ${isMe ? 'text-white' : 'text-slate-400'}`}>{rowNum}-{colNum}</div>
                      {student ? (
                        <>
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 text-[10px] ${isMe ? 'bg-white/20' : 'bg-blue-50 text-blue-600'}`}><i className="fas fa-user"></i></div>
                          <span className={`text-[9px] font-black uppercase tracking-tighter mb-0.5 ${isMe ? 'text-blue-100' : 'text-blue-600'}`}>{student.rollNumber}</span>
                          <span className={`text-[10px] font-black text-center leading-none ${isMe ? 'text-white' : 'text-slate-800'}`}>{student.name}</span>
                        </>
                      ) : (
                        <div className="flex flex-col items-center opacity-20"><i className="fas fa-couch text-xl mb-1"></i><span className="text-[8px] font-black uppercase">Vacant</span></div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="animate-fadeIn">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="px-6 py-4">Seat</th>
                    <th className="px-6 py-4">Roll Number</th>
                    <th className="px-6 py-4">Full Name</th>
                    <th className="px-6 py-4">Section</th>
                    <th className="px-6 py-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {hallStudents.map((s, i) => (
                    <tr key={s.id} className={`hover:bg-slate-50 transition-all ${s.id === currentUser.id ? 'bg-blue-50 font-bold' : ''}`}>
                       <td className="px-6 py-4"><span className="text-[10px] font-black text-slate-900 bg-slate-100 px-2 py-1 rounded">R{Math.floor(i / selectedHall.cols) + 1}-S{(i % selectedHall.cols) + 1}</span></td>
                       <td className="px-6 py-4"><span className="text-xs font-black text-blue-600 font-mono">{s.rollNumber}</span></td>
                       <td className="px-6 py-4"><span className="text-xs font-black uppercase">{s.name}</span></td>
                       <td className="px-6 py-4 text-xs font-bold text-slate-400">Section {s.section}</td>
                       <td className="px-6 py-4 text-right"><i className="fas fa-check-circle text-emerald-500"></i></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {assigningSeat && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-xl animate-fadeIn">
          <div className="bg-white rounded-[2rem] w-full max-w-md p-10 shadow-2xl border border-white/20">
             <div className="flex justify-between items-start mb-6">
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Seat Assignment</h3>
                <button onClick={() => setAssigningSeat(null)} className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center hover:bg-slate-200 transition-all"><i className="fas fa-times"></i></button>
             </div>
             <div className="space-y-4">
                <input placeholder="Search Roll Number..." className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black outline-none focus:ring-4 focus:ring-blue-500/10" value={assignSearch} onChange={(e) => setAssignSearch(e.target.value)} />
                <div className="space-y-1 max-h-56 overflow-y-auto">
                   {filteredPool.map(s => (
                      <button key={s.id} onClick={() => handleSeatAssignment(s.rollNumber)} className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:bg-blue-50 hover:border-blue-400 transition-all text-left">
                         <div>
                            <p className="text-xs font-black uppercase leading-none">{s.name}</p>
                            <p className="text-[9px] font-mono text-slate-400 font-black mt-1">{s.rollNumber}</p>
                         </div>
                         <i className="fas fa-plus-circle text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity"></i>
                      </button>
                   ))}
                </div>
                <div className="pt-4 flex gap-2">
                   <button onClick={() => handleSeatAssignment(null)} className="flex-1 py-4 bg-rose-50 text-rose-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-600 hover:text-white transition-all">Vacate Seat</button>
                   <button onClick={() => setAssigningSeat(null)} className="flex-1 py-4 bg-slate-100 text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest">Cancel</button>
                </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SeatingMatrix;
