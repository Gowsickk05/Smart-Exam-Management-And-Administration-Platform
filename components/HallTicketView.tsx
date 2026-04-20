
import React, { useMemo, useRef, useState } from 'react';
import { User, Student, HallTicket, ScheduleEntry, ExamType, Exam, Hall } from '../types';

interface HallTicketViewProps {
  currentUser: User;
  students: Student[];
  hallTickets: HallTicket[];
  schedules: ScheduleEntry[];
  exams: Exam[];
  halls: Hall[];
}

const HallTicketView: React.FC<HallTicketViewProps> = ({ currentUser, students, hallTickets, schedules, exams, halls }) => {
  const ticketRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  
  // Find all tickets issued to the current student
  const studentTickets = useMemo(() => 
    hallTickets.filter(ht => ht.studentId === currentUser.id),
  [hallTickets, currentUser.id]);

  const [activeTicketType, setActiveTicketType] = useState<ExamType | 'none'>(() => {
    return studentTickets.length > 0 ? studentTickets[studentTickets.length - 1].examType : 'none';
  });
  
  const student = students.find(s => s.id === currentUser.id);
  const ticket = studentTickets.find(ht => ht.examType === activeTicketType);

  const studentExams = useMemo(() => {
    if (!student || activeTicketType === 'none') return [];
    
    // Find all schedule entries for this exam type where the student is present
    return schedules
      .filter(sch => {
        const exam = exams.find(e => e.id === sch.examId);
        return exam && exam.type === activeTicketType && sch.students.includes(student.rollNumber);
      })
      .map(sch => {
        const exam = exams.find(e => e.id === sch.examId)!;
        const hall = halls.find(h => h.id === sch.hallId);
        const seatIdx = sch.students.indexOf(student.rollNumber);
        const row = Math.floor(seatIdx / (hall?.cols || 1)) + 1;
        const seat = (seatIdx % (hall?.cols || 1)) + 1;

        return {
          ...exam,
          hallName: hall?.name || 'Assigned Venue',
          seatInfo: `R${row}-S${seat}`
        };
      })
      .sort((a, b) => new Date(a.date || '').getTime() - new Date(b.date || '').getTime());
  }, [student, schedules, activeTicketType, exams, halls]);

  const handleDownloadPDF = async () => {
    if (!ticketRef.current || !student || !ticket) return;
    
    setIsDownloading(true);
    
    // Configuration for html2pdf
    const element = ticketRef.current;
    const opt = {
      margin: 0,
      filename: `HallTicket_${student.rollNumber}_${ticket.examType.replace(/\s/g, '')}.pdf`,
      image: { type: 'jpeg', quality: 1 },
      html2canvas: { 
        scale: 2, 
        useCORS: true, 
        letterRendering: true,
        scrollY: 0,
        scrollX: 0
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    try {
      // @ts-ignore
      await html2pdf().set(opt).from(element).save();
    } catch (error) {
      console.error("PDF Generation Error:", error);
      alert("System Error: Unable to generate PDF. Please ensure all resources are loaded.");
    } finally {
      setIsDownloading(false);
    }
  };

  if (activeTicketType === 'none' || !ticket) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center animate-fadeIn text-center p-8">
        <div className="w-24 h-24 bg-slate-100 rounded-[2.5rem] flex items-center justify-center text-slate-300 text-4xl mb-6 shadow-inner">
          <i className="fas fa-id-card"></i>
        </div>
        <h3 className="text-2xl font-black text-slate-800 tracking-tight uppercase">Registry Locked</h3>
        <p className="text-slate-500 max-w-xs mt-3 font-medium text-sm">Your hall ticket has not been cleared for issuance by the controller of examinations.</p>
        <div className="mt-10 px-8 py-4 bg-indigo-50 rounded-2xl flex items-center gap-4 text-indigo-600 border border-indigo-100 shadow-sm">
          <div className="w-2 h-2 rounded-full bg-indigo-600 animate-ping"></div>
          <span className="text-[10px] font-black uppercase tracking-widest">Awaiting Verification</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-20 animate-fadeIn font-sans px-4">
      {/* Control Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-xl gap-6 sticky top-20 z-30 backdrop-blur-md bg-white/90">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Permit Console</h2>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">Active Series:</span>
            <span className="text-indigo-600 font-black text-xs uppercase">{activeTicketType}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
          {studentTickets.length > 1 && (
            <select 
              value={activeTicketType}
              onChange={(e) => setActiveTicketType(e.target.value as ExamType)}
              className="flex-1 md:flex-none bg-slate-50 border border-slate-200 px-5 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all cursor-pointer"
            >
              {studentTickets.map(t => (
                <option key={t.examType} value={t.examType}>{t.examType} Series</option>
              ))}
            </select>
          )}
          <button 
            onClick={handleDownloadPDF}
            disabled={isDownloading}
            className={`flex-1 md:flex-none bg-slate-900 hover:bg-black text-white px-10 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-2xl flex items-center justify-center gap-3 transition-all active:scale-95 border-b-4 border-slate-800 disabled:opacity-50 ${isDownloading ? 'cursor-not-allowed' : ''}`}
          >
            {isDownloading ? (
              <i className="fas fa-circle-notch fa-spin"></i>
            ) : (
              <i className="fas fa-file-pdf text-rose-500 text-sm"></i>
            )}
            {isDownloading ? 'Processing...' : 'Download PDF Permit'}
          </button>
        </div>
      </div>

      {/* Hall Ticket Document Container (Target for PDF) */}
      <div className="overflow-hidden rounded-xl shadow-2xl border border-slate-200">
        <div 
          ref={ticketRef} 
          className="bg-white p-16 relative print:p-8 min-h-[1100px] flex flex-col"
          style={{ width: '210mm', margin: '0 auto', boxSizing: 'border-box' }}
        >
          {/* Header Section */}
          <div className="flex justify-between items-start border-b-[6px] border-slate-900 pb-10 mb-10">
            <div className="flex items-center gap-8">
              <div className="w-24 h-24 bg-slate-900 text-white flex items-center justify-center text-5xl rounded-3xl shadow-xl">
                <i className="fas fa-graduation-cap"></i>
              </div>
              <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase leading-none">EduExam University</h1>
                <p className="text-[11px] font-black text-slate-400 mt-3 uppercase tracking-[0.4em]">Official Examination Hall Permit</p>
                <div className="mt-4 flex items-center gap-3">
                  <span className="px-4 py-1.5 bg-slate-900 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-lg">
                    {ticket.examType}
                  </span>
                  <div className="h-4 w-[1px] bg-slate-200 mx-2"></div>
                  <span className="text-xs font-black text-slate-700 uppercase tracking-widest">Series 2026</span>
                </div>
              </div>
            </div>
            <div className="text-right">
               <div className="bg-slate-50 border-2 border-slate-900 px-6 py-4 rounded-xl shadow-inner">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Permit No.</p>
                  <p className="text-xl font-black text-slate-900 font-mono tracking-tighter">{ticket.id.split('-')[1]}</p>
               </div>
               <p className="text-[9px] font-black text-slate-400 mt-4 uppercase tracking-widest italic">Issued: {ticket.issuedAt}</p>
            </div>
          </div>

          {/* Student Profile Grid */}
          <div className="grid grid-cols-12 gap-10 mb-12">
            <div className="col-span-3">
               <div className="aspect-[3/4] border-4 border-slate-900 bg-slate-50 flex flex-col items-center justify-center p-6 text-center rounded-xl shadow-sm">
                  <i className="fas fa-user-circle text-6xl text-slate-200 mb-4"></i>
                  <span className="text-[8px] font-black text-slate-300 uppercase leading-tight tracking-[0.2em]">Affix Recent<br/>Identity Photo</span>
               </div>
            </div>
            <div className="col-span-9 grid grid-cols-2 gap-y-8 gap-x-12">
               <div className="border-b-2 border-slate-100 pb-2">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Full Legal Name</p>
                  <p className="text-xl font-black text-slate-900 uppercase tracking-tight">{student?.name}</p>
               </div>
               <div className="border-b-2 border-slate-100 pb-2">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Candidate Roll ID</p>
                  <p className="text-xl font-black text-indigo-600 font-mono tracking-tighter">{student?.rollNumber}</p>
               </div>
               <div className="border-b-2 border-slate-100 pb-2">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Academic Department</p>
                  <p className="text-sm font-black text-slate-700 uppercase">{student?.department}</p>
               </div>
               <div className="border-b-2 border-slate-100 pb-2">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Program Level</p>
                  <p className="text-sm font-black text-slate-700 uppercase">Semester 0{student?.semester} • {student?.section}</p>
               </div>
            </div>
          </div>

          {/* Schedule Table */}
          <div className="flex-1">
            <div className="bg-slate-900 text-white px-6 py-3 flex justify-between items-center rounded-t-xl">
               <h4 className="text-[10px] font-black uppercase tracking-[0.3em]">{activeTicketType} Timetable</h4>
               <span className="text-[9px] font-bold text-slate-400 uppercase">{studentExams.length} Subjects Registered</span>
            </div>
            <table className="w-full border-2 border-t-0 border-slate-900 text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b-2 border-slate-900">
                  <th className="px-6 py-4 border-r-2 border-slate-900">Date</th>
                  <th className="px-6 py-4 border-r-2 border-slate-900">Course Code</th>
                  <th className="px-6 py-4 border-r-2 border-slate-900">Subject Description</th>
                  <th className="px-6 py-4 border-r-2 border-slate-900 text-center">Session</th>
                  <th className="px-6 py-4 text-center">Seat ID</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-slate-100">
                {studentExams.length > 0 ? studentExams.map((ex, i) => (
                  <tr key={i} className="text-[11px] font-bold text-slate-900">
                    <td className="px-6 py-5 border-r-2 border-slate-900 whitespace-nowrap">{ex.date}</td>
                    <td className="px-6 py-5 border-r-2 border-slate-900 font-mono text-indigo-600">{ex.subjectCode}</td>
                    <td className="px-6 py-5 border-r-2 border-slate-900 uppercase tracking-tight">{ex.subjectName}</td>
                    <td className="px-6 py-5 border-r-2 border-slate-900 text-center whitespace-nowrap font-black">{ex.timeSlot.split('-')[0]}</td>
                    <td className="px-6 py-5 bg-slate-50 font-black text-center text-indigo-600 text-xs border-l-2 border-slate-900">{ex.seatInfo}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-20 text-center text-[10px] uppercase font-black text-slate-300 tracking-[0.4em] italic">
                      No examination entries found in registry
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            
            <div className="mt-8 p-6 bg-slate-50 border-2 border-slate-900 rounded-2xl flex items-center gap-6">
               <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-slate-400 border border-slate-200">
                  <i className="fas fa-map-marker-alt text-xl"></i>
               </div>
               <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Primary Venue Allocation</p>
                  <p className="text-sm font-black text-slate-900 uppercase">{studentExams[0]?.hallName || 'Refer to Individual Rows'}</p>
               </div>
            </div>
          </div>

          {/* Footer & Auth Section */}
          <div className="mt-16 pt-10 border-t-2 border-slate-100">
            <div className="grid grid-cols-2 gap-20">
              <div className="space-y-6">
                <h5 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] border-l-4 border-slate-900 pl-3">Mandatory Directives</h5>
                <ul className="text-[10px] font-bold text-slate-500 space-y-3 list-none">
                  <li className="flex gap-3">
                    <span className="text-slate-900">01.</span>
                    <span>Valid physical permit is compulsory for entry to the examination block.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="text-slate-900">02.</span>
                    <span>Possession of programmable devices or mobile phones is strictly prohibited.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="text-slate-900">03.</span>
                    <span>Report to assigned Seat ID 15 minutes before session commencement.</span>
                  </li>
                </ul>
              </div>
              <div className="flex flex-col justify-end items-center">
                <div className="w-56 h-32 border-2 border-slate-900 rounded-2xl bg-slate-50/50 relative overflow-hidden flex items-center justify-center text-center p-4">
                   <div className="absolute top-0 left-0 w-full h-1 bg-slate-900 opacity-10"></div>
                   <div className="opacity-10 absolute scale-[2] grayscale">
                      <i className="fas fa-graduation-cap text-6xl"></i>
                   </div>
                   <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest relative z-10">Institutional Digital Authorization Stamp</p>
                </div>
                <div className="mt-4 text-center">
                   <div className="h-6 w-48 mx-auto italic font-serif text-slate-800 text-sm">Controller of Exams</div>
                   <p className="text-[9px] font-black uppercase text-slate-400 tracking-[0.3em] mt-1">Authorized Signature</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Security Mark */}
          <div className="mt-auto pt-10 flex justify-between items-end">
             <div className="text-[8px] font-black text-slate-300 uppercase tracking-[0.5em]">EduExam Cloud Integration • System Verified Permit</div>
             <div className="bg-slate-900 text-white px-4 py-1 text-[8px] font-black uppercase tracking-widest rounded-full">DocRef: {ticket.id}</div>
          </div>

          {/* Large Watermark */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.02] pointer-events-none select-none -rotate-12">
            <i className="fas fa-graduation-cap text-[45rem]"></i>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body * { visibility: hidden; }
          #ticket-download-area, #ticket-download-area * { visibility: visible; }
          #ticket-download-area { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}} />
    </div>
  );
};

export default HallTicketView;
