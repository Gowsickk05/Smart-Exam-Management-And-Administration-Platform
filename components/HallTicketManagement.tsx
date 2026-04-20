
import React, { useState } from 'react';
import { Student, HallTicket, ExamType } from '../types';
import { api } from '../services/api';

interface HallTicketManagementProps {
  students: Student[];
  hallTickets: HallTicket[];
  setHallTickets: React.Dispatch<React.SetStateAction<HallTicket[]>>;
}

const HallTicketManagement: React.FC<HallTicketManagementProps> = ({ students, hallTickets, setHallTickets }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<ExamType>('CIA 1');

  const generateBatch = async () => {
    setIsProcessing(true);
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const now = new Date().toLocaleString();
    
    // Remove existing tickets of the same type to avoid duplicates during batch re-generation
    const filteredOldTickets = hallTickets.filter(ht => ht.examType !== selectedType);
    
    const newTickets: HallTicket[] = students.map(student => ({
      id: `HT-${student.rollNumber}-${selectedType.replace(/\s/g, '')}-${Date.now()}`,
      studentId: student.id,
      issuedAt: now,
      examSeries: 'Spring Semester Exam May 2026',
      examType: selectedType
    }));

    const updated = [...filteredOldTickets, ...newTickets];
    try {
      await api.replaceHallTickets(updated);
      setHallTickets(updated);
    } catch (err) {
      console.error('Failed to persist hall tickets', err);
      alert('Failed to save hall tickets to database.');
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleTicket = async (studentId: string) => {
    const existing = hallTickets.find(ht => ht.studentId === studentId && ht.examType === selectedType);
    const updated = existing
      ? hallTickets.filter(ht => !(ht.studentId === studentId && ht.examType === selectedType))
      : [
          ...hallTickets,
          {
            id: `HT-${studentId}-${selectedType.replace(/\s/g, '')}-${Date.now()}`,
            studentId,
            issuedAt: new Date().toLocaleString(),
            examSeries: 'Spring Semester Exam May 2026',
            examType: selectedType
          }
        ];
    try {
      await api.replaceHallTickets(updated);
      setHallTickets(updated);
    } catch (err) {
      console.error('Failed to persist hall tickets', err);
      alert('Failed to save hall tickets to database.');
    }
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.rollNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const examTypes: ExamType[] = ['CIA 1', 'CIA 2', 'CIA 3', 'Model Exam'];

  return (
    <div className="space-y-6 animate-fadeIn font-sans pb-12">
      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Hall Ticket Console</h2>
          <p className="text-slate-500 font-medium">Issue and manage official examination permits for current semester</p>
        </div>
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Select Exam Series</label>
            <select 
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as ExamType)}
              className="bg-slate-50 border border-slate-200 px-4 py-3 rounded-xl text-xs font-black outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            >
              {examTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <button 
            onClick={generateBatch}
            disabled={isProcessing}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-indigo-600/20 flex items-center transition-all active:scale-95 self-end"
          >
            {isProcessing ? (
              <i className="fas fa-spinner fa-spin mr-3"></i>
            ) : (
              <i className="fas fa-bolt mr-3 text-amber-300"></i>
            )}
            {isProcessing ? 'Generating...' : `Batch Issue ${selectedType}`}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-8 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-black text-slate-800 uppercase tracking-widest text-sm">Issue Status: {selectedType}</h3>
            <div className="relative w-64">
              <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input 
                type="text" 
                placeholder="Search candidates..." 
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100">
                  <th className="px-8 py-4">Candidate</th>
                  <th className="px-8 py-4">Roll ID</th>
                  <th className="px-8 py-4 text-center">Status</th>
                  <th className="px-8 py-4 text-right">Issuance Time</th>
                  <th className="px-8 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map(student => {
                  const ticket = hallTickets.find(ht => ht.studentId === student.id && ht.examType === selectedType);
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-5">
                        <div className="font-bold text-slate-800 text-sm">{student.name}</div>
                      </td>
                      <td className="px-8 py-5">
                        <span className="text-xs font-mono font-black text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">{student.rollNumber}</span>
                      </td>
                      <td className="px-8 py-5 text-center">
                        <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                          ticket ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-100 text-slate-400 border border-slate-200'
                        }`}>
                          {ticket ? 'Issued' : 'Pending'}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <span className="text-[10px] font-bold text-slate-400">{ticket?.issuedAt || '--'}</span>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <button 
                          onClick={() => toggleTicket(student.id)}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                            ticket ? 'bg-rose-50 text-rose-500 hover:bg-rose-100' : 'bg-indigo-50 text-indigo-500 hover:bg-indigo-100'
                          }`}
                        >
                          <i className={`fas ${ticket ? 'fa-times-circle' : 'fa-check-circle'}`}></i>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-900 p-8 rounded-[2rem] text-white shadow-2xl">
            <h4 className="text-lg font-black uppercase tracking-tight mb-6">Issuance: {selectedType}</h4>
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold opacity-60">Total Candidates</span>
                <span className="text-2xl font-black">{students.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold opacity-60">Tickets Generated</span>
                <span className="text-2xl font-black text-blue-400">{hallTickets.filter(ht => ht.examType === selectedType).length}</span>
              </div>
              <div className="pt-6 border-t border-white/10">
                <div className="flex justify-between text-[10px] font-black uppercase tracking-[0.2em] mb-2">
                  <span>Batch Progress</span>
                  <span>{Math.round((hallTickets.filter(ht => ht.examType === selectedType).length / students.length) * 100)}%</span>
                </div>
                <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 transition-all duration-1000" 
                    style={{ width: `${(hallTickets.filter(ht => ht.examType === selectedType).length / students.length) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-500">
                <i className="fas fa-info-circle"></i>
              </div>
              <h4 className="font-black text-slate-800 uppercase tracking-widest text-xs">Administrative Tip</h4>
            </div>
            <p className="text-slate-500 text-xs leading-relaxed font-medium">
              You can issue hall tickets for multiple series (CIA1, CIA2, etc.) separately. Students will be able to download the specific permit for the active series from their portal.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HallTicketManagement;
