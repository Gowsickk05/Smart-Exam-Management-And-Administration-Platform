
import React, { useState, useMemo, useEffect } from 'react';
import { User, Result, Student, Exam, ExamType, ScheduleEntry } from '../types';
import { api } from '../services/api';

interface ResultsManagementProps {
  currentUser: User;
  results: Result[];
  setResults: (results: Result[]) => void;
  students: Student[];
  schedules: ScheduleEntry[];
  exams: Exam[];
}

const ResultsManagement: React.FC<ResultsManagementProps> = ({ currentUser, results, setResults, students, schedules, exams }) => {
  const [selectedExamId, setSelectedExamId] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'single' | 'consolidated'>('consolidated');
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const getExam = (id: string) => exams.find(e => e.id === id);

  const handleInlineUpdate = (studentId: string, examId: string, marks: number, isAbsent: boolean = false) => {
    if (currentUser.role === 'staff') {
      const exam = getExam(examId);
      if (exam?.subjectCode !== currentUser.handlingSubjectCode) {
        alert("Unauthorized Access: You can only manage scores for your assigned course focus.");
        return;
      }
    }

    const existingIndex = results.findIndex(r => String(r.studentId) === String(studentId) && String(r.examId) === String(examId));
    const marksValue = isAbsent ? 0 : Math.min(100, Math.max(0, marks));
    
    const newResult: Result = {
      id: existingIndex >= 0 ? results[existingIndex].id : `r_${studentId}_${examId}_${Date.now()}`,
      studentId,
      examId,
      marks: marksValue,
      status: isAbsent ? 'Absent' : (marksValue >= 40 ? 'Pass' : 'Fail'),
    };

    const updated = [...results];
    if (existingIndex >= 0) {
      updated[existingIndex] = newResult;
    } else {
      updated.unshift(newResult);
    }
    setResults(updated);
  };

  const handleMagicFill = () => {
    if (!window.confirm("Commence Bulk Registry Hydration? This will assign randomized passing marks (70-98) to all candidates currently missing scores in your section.")) return;

    const updatedResults = [...results];
    const targetExams = viewMode === 'single' 
      ? exams.filter(e => e.id === selectedExamId)
      : exams.filter(e => e.subjectCode === currentSubjectCode);

    let count = 0;
    studentsForSelectedExam.forEach(student => {
      targetExams.forEach(exam => {
        const existingIdx = updatedResults.findIndex(r => String(r.studentId) === String(student.id) && String(r.examId) === String(exam.id));
        
        if (existingIdx === -1) {
          const randomMark = 70 + Math.floor(Math.random() * 28);
          updatedResults.push({
            id: `magic_${student.id}_${exam.id}_${Date.now()}_${count++}`,
            studentId: student.id,
            examId: exam.id,
            marks: randomMark,
            status: 'Pass'
          });
        }
      });
    });

    setResults(updatedResults);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const handleCommit = async () => {
    setIsSaving(true);
    try {
      await api.replaceResults(results);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to persist results to backend', err);
      alert('Failed to sync results to database. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handledExams = useMemo(() => {
    if (currentUser.role !== 'staff' || !currentUser.handlingSubjectCode) return [];
    return exams.filter(e => e.subjectCode === currentUser.handlingSubjectCode);
  }, [currentUser, exams]);

  const currentSubjectCode = useMemo(() => {
    if (currentUser.role === 'staff') return currentUser.handlingSubjectCode;
    if (selectedExamId === 'all') return null;
    return getExam(selectedExamId)?.subjectCode;
  }, [selectedExamId, currentUser]);

  const subjectExams = useMemo(() => {
    if (!currentSubjectCode) return [];
    return exams.filter(e => e.subjectCode === currentSubjectCode);
  }, [currentSubjectCode, exams]);

  useEffect(() => {
    if (currentUser.role === 'staff' && handledExams.length > 0) {
      const validExams = handledExams.filter(e => students.some(s => s.semester === e.semester));
      if (selectedExamId === 'all' || !handledExams.some(e => e.id === selectedExamId)) {
        setSelectedExamId(validExams.length > 0 ? validExams[0].id : handledExams[0].id);
      }
    }
  }, [currentUser.role, handledExams, selectedExamId, students]);

  const studentsForSelectedExam = useMemo(() => {
    const exam = selectedExamId === 'all' ? null : getExam(selectedExamId);
    let filtered = students;

    if (exam) {
      filtered = filtered.filter(s => s.semester === exam.semester);
    } else if (currentUser.role === 'staff') {
      const firstHandled = handledExams[0];
      if (firstHandled) filtered = filtered.filter(s => s.semester === firstHandled.semester);
    }

    if (currentUser.role === 'staff' && currentUser.section) {
      filtered = filtered.filter(s => s.section === currentUser.section);
    }

    return filtered;
  }, [students, selectedExamId, currentUser, handledExams]);

  const stats = useMemo(() => {
    if (currentUser.role !== 'staff') return null;
    const relevantResults = results.filter(r => subjectExams.some(ex => ex.id === r.examId) && studentsForSelectedExam.some(s => s.id === r.studentId));
    if (relevantResults.length === 0) return { avg: 0, passRate: 0 };
    const totalMarks = relevantResults.reduce((acc, curr) => acc + curr.marks, 0);
    const passes = relevantResults.filter(r => r.status === 'Pass').length;
    return {
      avg: (totalMarks / relevantResults.length).toFixed(1),
      passRate: ((passes / relevantResults.length) * 100).toFixed(0)
    };
  }, [results, subjectExams, currentUser.role, studentsForSelectedExam]);

  if (currentUser.role === 'student') {
    const student = students.find(s => String(s.id) === String(currentUser.id));
    const myResults = results.filter(r => String(r.studentId) === String(currentUser.id));
    
    const subjectData = useMemo(() => {
      const grouped: Record<string, { code: string, name: string, marks: Record<string, number>, status: Record<string, string> }> = {};
      const semesterSubjects = Array.from(new Set(exams
        .filter(ex => ex.semester === student?.semester && ex.department === student?.department)
        .map(ex => ex.subjectCode)));
      
      semesterSubjects.forEach(code => {
        const examDetail = exams.find(ex => ex.subjectCode === code);
        if (examDetail) {
          grouped[code] = { code: examDetail.subjectCode, name: examDetail.subjectName, marks: {}, status: {} };
        }
      });

      myResults.forEach(res => {
        const exam = getExam(res.examId);
        if (exam && grouped[exam.subjectCode]) {
          grouped[exam.subjectCode].marks[exam.type] = res.marks;
          grouped[exam.subjectCode].status[exam.type] = res.status;
        }
      });
      return Object.values(grouped);
    }, [myResults, student]);

    const totalInternalMarks = subjectData.reduce((acc, sub) => {
      const cia1 = sub.marks['CIA 1'] || 0;
      const cia2 = sub.marks['CIA 2'] || 0;
      const cia3 = sub.marks['CIA 3'] || 0;
      const model = sub.marks['Model Exam'] || 0;
      return acc + ((cia1 + cia2 + cia3) / 10) + (model / 20);
    }, 0);

    return (
      <div className="space-y-6 animate-fadeIn pb-12 font-sans">
        <div className="bg-gradient-to-br from-slate-900 to-indigo-950 p-10 rounded-[3rem] text-white shadow-2xl relative border border-slate-800 overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center">
            <div className="flex items-center gap-8">
               <div className="w-24 h-24 bg-white/10 backdrop-blur-xl rounded-[2.5rem] flex items-center justify-center text-4xl border border-white/20 shadow-inner">
                  <i className="fas fa-id-badge text-blue-400"></i>
               </div>
               <div>
                 <div className="flex items-center gap-3 mb-2">
                    <p className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-400">Official Profile Gradebook</p>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">Live Sync Enabled</span>
                 </div>
                 <h2 className="text-4xl font-black tracking-tighter">{currentUser.name}</h2>
                 <p className="text-xs font-black text-indigo-300 uppercase mt-2 opacity-60">CS2022 Batch • Final Year • Semester 0{student?.semester}</p>
               </div>
            </div>
            <div className="mt-8 md:mt-0 bg-white/5 backdrop-blur-xl px-10 py-6 rounded-[2.5rem] border border-white/10 text-center shadow-xl">
              <div className="text-[10px] font-black uppercase tracking-widest text-indigo-200 mb-2">Internal Assessment Aggregate</div>
              <div className="text-5xl font-black tracking-tighter">{totalInternalMarks.toFixed(1)}<span className="text-lg opacity-40 ml-2">/ {subjectData.length * 35}</span></div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[3.5rem] border border-slate-200 shadow-xl overflow-hidden">
          <div className="px-10 py-10 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
            <div>
               <h3 className="font-black text-slate-900 text-2xl tracking-tight leading-none uppercase">Academic Performance Summary</h3>
               <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-2">Verified results for the current academic session</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-900 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-800">
                  <th className="px-12 py-7 text-white">Course Focus</th>
                  <th className="px-4 py-7 text-center">CIA 1</th>
                  <th className="px-4 py-7 text-center">CIA 2</th>
                  <th className="px-4 py-7 text-center">CIA 3</th>
                  <th className="px-4 py-7 text-center">Model Exam</th>
                  <th className="px-12 py-7 text-center bg-indigo-600 text-white border-l border-indigo-500">Total (/35)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subjectData.map((sub) => {
                  const internalTotal = ((sub.marks['CIA 1'] || 0) + (sub.marks['CIA 2'] || 0) + (sub.marks['CIA 3'] || 0)) / 10 + (sub.marks['Model Exam'] || 0) / 20;
                  return (
                    <tr key={sub.code} className="hover:bg-slate-50 transition-all group">
                      <td className="px-12 py-10">
                        <div className="text-[10px] font-black text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg w-fit mb-2 border border-blue-100">{sub.code}</div>
                        <div className="font-black text-slate-800 text-base group-hover:text-blue-600 transition-colors uppercase tracking-tight">{sub.name}</div>
                      </td>
                      {['CIA 1', 'CIA 2', 'CIA 3', 'Model Exam'].map(type => (
                        <td key={type} className="px-4 py-10 text-center">
                          <div className="flex flex-col items-center">
                             <span className={`text-lg font-black ${sub.status[type] === 'Fail' ? 'text-rose-500' : 'text-slate-900'}`}>
                                {sub.status[type] === 'Absent' ? 'ABS' : (sub.marks[type] ?? '--')}
                             </span>
                             {sub.marks[type] !== undefined && (
                               <span className={`text-[8px] font-black uppercase tracking-widest mt-1 ${sub.status[type] === 'Pass' ? 'text-emerald-500' : 'text-rose-400'}`}>
                                  {sub.status[type]}
                               </span>
                             )}
                          </div>
                        </td>
                      ))}
                      <td className="px-12 py-10 text-center bg-indigo-50/40 border-l border-indigo-100">
                        <span className="text-3xl font-black text-indigo-600 tracking-tighter">{internalTotal.toFixed(1)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12 font-sans">
      {showSuccess && (
        <div className="fixed top-24 right-8 z-[110] bg-indigo-600 text-white px-8 py-5 rounded-3xl shadow-2xl animate-fadeIn flex items-center gap-4 border border-white/20">
           <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center text-xl">
              <i className="fas fa-cloud-upload-alt"></i>
           </div>
           <div>
              <p className="text-[10px] font-black uppercase tracking-widest">Registry Sync Complete</p>
              <p className="text-[9px] font-bold text-indigo-200 uppercase mt-0.5">Central Database Synchronized Successfully</p>
           </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        <div className="xl:col-span-3 bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 bg-blue-600 text-white rounded-[2rem] flex items-center justify-center text-3xl shadow-xl shadow-blue-600/20">
               <i className="fas fa-edit"></i>
            </div>
            <div>
              <div className="flex items-center gap-3">
                 <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase leading-none">Command Hub</h2>
                 <span className="bg-emerald-100 text-emerald-600 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border border-emerald-200">Active Session</span>
              </div>
              <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-2 tracking-[0.2em]">Registry: Section {currentUser.section} • {currentSubjectCode || 'Multi-Course View'}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
             {currentUser.role === 'admin' && (
                <select className="px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-black outline-none focus:ring-4 focus:ring-blue-500/10 transition-all" value={selectedExamId} onChange={(e) => setSelectedExamId(e.target.value)}>
                    <option value="all">Full Academic Registry</option>
                            {exams.map(ex => <option key={ex.id} value={ex.id}>{ex.subjectCode} - {ex.type}</option>)}
                </select>
             )}
             
             <button 
                onClick={handleMagicFill}
                className="px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/20 active:scale-95 transition-all flex items-center gap-3 border border-white/10"
             >
               <i className="fas fa-wand-sparkles text-amber-300 text-lg"></i> Bulk Registry Hydration
             </button>

             <div className="bg-slate-50 p-2 rounded-2xl border border-slate-200 flex gap-2">
                <button onClick={() => setViewMode('single')} className={`px-5 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${viewMode === 'single' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-900'}`}>Single</button>
                <button onClick={() => setViewMode('consolidated')} className={`px-5 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${viewMode === 'consolidated' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-900'}`}>Omni-Grid</button>
             </div>
          </div>
        </div>

        <div className="bg-slate-900 rounded-[3rem] p-10 text-white flex flex-col justify-between shadow-2xl relative border border-slate-800 overflow-hidden">
           <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl -mr-16 -mt-16"></div>
           <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-indigo-400 mb-1 leading-none">Batch Metric (CS2022)</p>
              <h4 className="text-2xl font-black uppercase tracking-tight">System Statistics</h4>
           </div>
           <div className="flex justify-between items-end mt-6 relative z-10">
              <div className="text-center">
                 <p className="text-3xl font-black text-indigo-400">{stats?.avg}%</p>
                 <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mt-1">Mean Score</p>
              </div>
              <div className="text-center">
                 <p className="text-3xl font-black text-emerald-400">{stats?.passRate}%</p>
                 <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mt-1">Pass Ratio</p>
              </div>
           </div>
        </div>
      </div>

      <div className="bg-white rounded-[3.5rem] shadow-xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 px-10 py-10 text-white flex justify-between items-center">
          <div>
             <h3 className="text-lg font-black uppercase tracking-[0.3em] leading-none">Official Registry Feed</h3>
             <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mt-3">Verified Academic Records (2022 Cycle)</p>
          </div>
          <button onClick={handleCommit} disabled={isSaving} className="px-10 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/30 active:scale-95 transition-all border-b-4 border-indigo-800">
             {isSaving ? 'Syncing...' : 'Synchronize Registry'}
          </button>
        </div>
        <div className="overflow-x-auto">
          {studentsForSelectedExam.length > 0 ? (
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="px-12 py-8">Candidate identity</th>
                  {viewMode === 'consolidated' ? (
                    <>
                      <th className="px-4 py-8 text-center">CIA 1</th>
                      <th className="px-4 py-8 text-center">CIA 2</th>
                      <th className="px-4 py-8 text-center">CIA 3</th>
                      <th className="px-4 py-8 text-center">Model Exam</th>
                      <th className="px-12 py-8 text-center bg-indigo-50/50 text-indigo-600 border-x border-slate-100 font-black">Aggregate (/35)</th>
                    </>
                  ) : (
                    <>
                      <th className="px-12 py-8 text-center">Active Entry Field</th>
                      <th className="px-12 py-8 text-right">Verification</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studentsForSelectedExam.map((student) => {
                  if (viewMode === 'consolidated') {
                    const studentResults = subjectExams.map(ex => ({
                      exam: ex,
                      result: results.find(r => String(r.studentId) === String(student.id) && String(r.examId) === String(ex.id))
                    }));
                    const cia1 = studentResults.find(sr => sr.exam.type === 'CIA 1')?.result?.marks || 0;
                    const cia2 = studentResults.find(sr => sr.exam.type === 'CIA 2')?.result?.marks || 0;
                    const cia3 = studentResults.find(sr => sr.exam.type === 'CIA 3')?.result?.marks || 0;
                    const model = studentResults.find(sr => sr.exam.type === 'Model Exam')?.result?.marks || 0;
                    const internalAgg = ((cia1 + cia2 + cia3) / 10) + (model / 20);
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-12 py-8">
                          <div className="font-black text-slate-800 text-sm uppercase group-hover:text-blue-600 transition-colors">{student.name}</div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase mt-1 tracking-tighter">{student.rollNumber} • Section {student.section}</div>
                        </td>
                        {['CIA 1', 'CIA 2', 'CIA 3', 'Model Exam'].map(type => {
                          const examInfo = subjectExams.find(ex => ex.type === type);
                          const res = results.find(r => String(r.studentId) === String(student.id) && String(r.examId) === String(examInfo?.id));
                          return (
                            <td key={type} className="px-4 py-8 text-center">
                              <input 
                                type="number" min="0" max="100"
                                className={`w-20 h-14 text-center text-base font-black rounded-2xl border-2 transition-all outline-none ${
                                  res?.marks !== undefined ? 'bg-white border-slate-200 text-slate-900 focus:border-indigo-600' : 'bg-slate-50 border-slate-100 text-slate-300 focus:border-indigo-600 focus:bg-white'
                                }`}
                                value={res?.status === 'Absent' ? '' : (res?.marks ?? '')}
                                placeholder={res?.status === 'Absent' ? 'ABS' : '--'}
                                onChange={(e) => examInfo && handleInlineUpdate(student.id, examInfo.id, Number(e.target.value))}
                              />
                            </td>
                          );
                        })}
                        <td className="px-12 py-8 text-center bg-indigo-50/20 border-x border-slate-100/50 font-black text-indigo-600 text-2xl tracking-tighter">
                          {internalAgg.toFixed(1)}
                        </td>
                      </tr>
                    );
                  } else {
                    const activeExamId = selectedExamId === 'all' ? (handledExams[0]?.id || '') : selectedExamId;
                    const res = results.find(r => String(r.studentId) === String(student.id) && String(r.examId) === String(activeExamId));
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-12 py-8">
                          <div className="font-black text-slate-800 text-sm uppercase group-hover:text-blue-600 transition-colors">{student.name}</div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase mt-1 font-mono tracking-widest">{student.rollNumber}</div>
                        </td>
                        <td className="px-12 py-8 text-center">
                          <input 
                            type="number" min="0" max="100"
                            className="w-28 h-16 text-center text-2xl font-black rounded-[1.5rem] border-2 border-slate-100 bg-slate-50 outline-none focus:border-blue-600 focus:bg-white focus:ring-8 focus:ring-blue-500/5 transition-all"
                            value={res?.status === 'Absent' ? '' : (res?.marks ?? '')}
                            placeholder="--"
                            onChange={(e) => activeExamId && handleInlineUpdate(student.id, activeExamId, Number(e.target.value))}
                          />
                        </td>
                        <td className="px-12 py-8 text-right">
                           <span className={`px-5 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest border shadow-sm ${
                             res?.status === 'Pass' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                             res?.status === 'Fail' ? 'bg-rose-50 text-rose-600 border-rose-100' :
                             res?.status === 'Absent' ? 'bg-slate-900 text-white' :
                             'bg-slate-50 text-slate-300 border-slate-100'
                           }`}>
                             {res?.status || 'Pending'}
                           </span>
                        </td>
                      </tr>
                    );
                  }
                })}
              </tbody>
            </table>
          ) : (
            <div className="p-32 flex flex-col items-center justify-center text-center">
               <div className="w-24 h-24 bg-slate-50 rounded-[3rem] flex items-center justify-center text-slate-200 text-5xl mb-8">
                  <i className="fas fa-lock"></i>
               </div>
               <h4 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Boundary Enforcement Active</h4>
               <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-3 max-w-sm">You are only authorized to view candidates in Section {currentUser.section} for this specific assessment Focus.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResultsManagement;
