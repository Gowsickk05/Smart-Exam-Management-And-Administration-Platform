
import React, { useState, useMemo } from 'react';
import { Student, Result, ScheduleEntry } from '../types';
import { DEPARTMENTS } from '../constants';
import { api } from '../services/api';

interface StudentManagementProps {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  results?: Result[];
  setResults?: React.Dispatch<React.SetStateAction<Result[]>>;
  schedules?: ScheduleEntry[];
  setSchedules?: React.Dispatch<React.SetStateAction<ScheduleEntry[]>>;
}

const StudentManagement: React.FC<StudentManagementProps> = ({ 
  students, setStudents, 
  results = [], setResults 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    rollNumber: '',
    department: DEPARTMENTS[0],
    semester: 8, 
    section: 'A' as 'A' | 'B' | 'C'
  });

  const generatePassword = (name: string, roll: string) => {
    const namePart = name.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase();
    const rollSuffix = roll.trim().slice(-3);
    return `${namePart}${rollSuffix}`;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedRoll = formData.rollNumber.trim().toUpperCase();
    const password = generatePassword(formData.name, normalizedRoll);

    const newStudent: Student = {
      id: `s_man_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      ...formData,
      rollNumber: normalizedRoll,
      password: password
    };

    try {
      const saved = await api.createStudent(newStudent); // POST /api/students
      setStudents(prev => [saved, ...prev]);
      setFormData({ ...formData, name: '', rollNumber: '' });
      setSuccessMsg(`Database Updated: Candidate ${normalizedRoll} enrolled successfully.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error('Failed to save student to database', err);
      alert('Failed to save student to database. Please try again.');
    }
  };

  const handleDelete = async (id: string, name: string, roll: string) => {
    if (window.confirm(`Permanently remove ${name} (${roll}) from the registry?`)) {
      try {
        await api.deleteStudent(id);
        setStudents(prev => prev.filter(s => String(s.id) !== String(id)));
        if (setResults) setResults(results.filter(r => String(r.studentId) !== String(id)));
        setSuccessMsg(`Candidate ${roll} removed from registry.`);
      } catch (err) {
        console.error('Failed to delete student', err);
        alert('Failed to delete student from database. Please try again.');
      }
    }
  };

  const finalYearStudents = useMemo(() => students.filter(s => s.semester === 8 && (s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.rollNumber.toLowerCase().includes(searchTerm.toLowerCase()))), [students, searchTerm]);

  return (
    <div className="space-y-8 animate-fadeIn pb-12 font-sans">
      {successMsg && (
        <div className="fixed top-24 right-8 z-[110] bg-slate-900 text-white px-8 py-5 rounded-[2rem] shadow-2xl flex items-center gap-4 animate-fadeIn border border-white/10 scale-105">
          <div className="w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <i className="fas fa-database text-white"></i>
          </div>
          <div>
            <span className="font-black uppercase text-[10px] tracking-widest block">System Synchronized</span>
            <span className="text-[9px] text-emerald-400 font-bold uppercase">{successMsg}</span>
          </div>
        </div>
      )}

      <div className="bg-slate-900 rounded-[3.5rem] p-12 text-white shadow-2xl relative border border-slate-800 overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="relative z-10 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-10">
          <div className="max-w-xl">
             <div className="flex items-center gap-3 mb-3">
                <span className="bg-indigo-500/20 text-indigo-400 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border border-indigo-500/20">Authorized Manual Portal</span>
                <span className="bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border border-emerald-500/20 flex items-center gap-2">
                   <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> DB Sync Active
                </span>
             </div>
             <h2 className="text-4xl font-black tracking-tighter uppercase leading-none mb-4">Manual Enrollment</h2>
             <p className="text-slate-400 text-sm font-medium leading-relaxed">Enroll new students specifically for the 2022 batch (Semester 08). Standard registry controls allow for full record creation and removal.</p>
          </div>

          <form onSubmit={handleSave} className="w-full xl:w-auto flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
             <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Candidate Name</label>
                <input required placeholder="Enter Name" className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none font-bold uppercase text-white focus:ring-4 focus:ring-indigo-500/20 focus:bg-white/10 transition-all placeholder:text-slate-600" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
             </div>
             <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Roll ID</label>
                  <input
    required
    placeholder="CS2022XXX"
    className="..."
    value={formData.rollNumber}
    onChange={e => setFormData({ ...formData, rollNumber: e.target.value })}
   />
             </div>
             <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Section</label>
                <select className="w-full p-4 bg-slate-800 border border-white/10 rounded-2xl outline-none font-black text-xs text-white cursor-pointer" value={formData.section} onChange={e => setFormData({...formData, section: e.target.value as any})}>
                   <option value="A">Section A</option>
                   <option value="B">Section B</option>
                   <option value="C">Section C</option>
                </select>
             </div>
             <button type="submit" className="h-[56px] mt-auto bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] shadow-xl shadow-indigo-600/30 active:scale-95 transition-all flex items-center justify-center gap-3">
               <i className="fas fa-plus-circle text-lg"></i> Confirm Entry
             </button>
          </form>
        </div>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-center gap-6 px-4">
         <div>
            <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Active Batch Registry (2022 Cycle)</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Complete roster of Final Year Candidates</p>
         </div>
         <div className="relative w-full md:w-96">
            <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"></i>
            <input placeholder="Filter by Name or Roll ID..." className="w-full pl-12 pr-6 py-4 bg-white border border-slate-200 rounded-[2rem] text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-500/5 transition-all shadow-sm" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
         </div>
      </div>

      <div className="bg-white rounded-[3.5rem] border-2 border-indigo-100 shadow-xl shadow-indigo-600/5 overflow-hidden flex flex-col h-[800px]">
        <div className="p-10 bg-indigo-50 border-b border-indigo-100 flex justify-between items-center">
           <div className="flex items-center gap-5">
              <div className="w-14 h-14 bg-indigo-600 text-white rounded-3xl flex items-center justify-center text-2xl shadow-lg shadow-indigo-600/20">
                 <i className="fas fa-user-graduate"></i>
              </div>
              <div>
                 <h3 className="font-black text-indigo-900 uppercase tracking-tight text-lg leading-none">Final Year Roster</h3>
                 <p className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em] mt-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-600"></span> Active Registry (Sem 08)
                 </p>
              </div>
           </div>
           <div className="px-6 py-3 bg-white rounded-2xl border border-indigo-200 font-black text-indigo-700 text-sm shadow-sm flex items-center gap-3">
              <i className="fas fa-database opacity-30"></i>
              {finalYearStudents.length} Students
           </div>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <table className="w-full text-left">
            <thead className="sticky top-0 bg-white z-10 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 shadow-sm">
              <tr>
                <th className="px-12 py-6">Candidate Identity</th>
                <th className="px-8 py-6 text-center">Batch Level</th>
                <th className="px-8 py-6 text-center">Section Allocation</th>
                <th className="px-12 py-6 text-right">Registry Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {finalYearStudents.map(s => (
                <tr key={s.id} className="hover:bg-indigo-50/40 transition-colors group">
                  <td className="px-12 py-8">
                    <div className="font-black text-slate-800 uppercase text-sm tracking-tight group-hover:text-blue-600 transition-colors">{s.name}</div>
                    <div className="text-[10px] font-mono font-black text-indigo-600 mt-1 uppercase tracking-widest">{s.rollNumber}</div>
                  </td>
                  <td className="px-8 py-8 text-center">
                    <span className="bg-indigo-100 text-indigo-700 px-4 py-1.5 rounded-2xl text-[10px] font-black border border-indigo-200 shadow-sm">SEM 0{s.semester}</span>
                  </td>
                  <td className="px-8 py-8 text-center">
                    <span className={`text-[11px] font-black px-4 py-1.5 rounded-2xl border ${
                      s.section === 'A' ? 'bg-amber-50 text-amber-600 border-amber-100' : 
                      s.section === 'B' ? 'bg-blue-50 text-blue-600 border-blue-100' : 
                      'bg-purple-50 text-purple-600 border-purple-100'
                    }`}>SECTION {s.section}</span>
                  </td>
                  <td className="px-12 py-8 text-right">
                    <button onClick={() => handleDelete(s.id, s.name, s.rollNumber)} className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 hover:bg-rose-600 hover:text-white flex items-center justify-center ml-auto transition-all shadow-sm border border-rose-100 hover:border-rose-600 active:scale-90">
                      <i className="fas fa-user-minus text-base"></i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {finalYearStudents.length === 0 && (
            <div className="p-32 text-center opacity-30 flex flex-col items-center">
               <i className="fas fa-user-slash text-6xl mb-6"></i>
               <p className="text-sm font-black uppercase tracking-widest">No candidates found in registry</p>
            </div>
          )}
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 20px; border: 2px solid transparent; background-clip: content-box; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; border: 2px solid transparent; background-clip: content-box; }
      `}} />
    </div>
  );
};

export default StudentManagement;
