
import React, { useState, useRef } from 'react';
import { Student, Invigilator, Result, ScheduleEntry } from '../types';
import { geminiService } from '../services/geminiService';
import { Exam } from '../types';
import { api } from '../services/api';
import * as XLSX from 'xlsx';

interface DataCenterProps {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  invigilators: Invigilator[];
  setInvigilators: React.Dispatch<React.SetStateAction<Invigilator[]>>;
  results: Result[];
  setResults: React.Dispatch<React.SetStateAction<Result[]>>;
  schedules: ScheduleEntry[];
  setSchedules: React.Dispatch<React.SetStateAction<ScheduleEntry[]>>;
  exams: Exam[];
  // Updated 'type' to include 'sms' to resolve type error from App.tsx
  commLogs?: {time: string, msg: string, type: 'email' | 'system' | 'sms'}[];
}

const DataCenter: React.FC<DataCenterProps> = ({ 
  students, setStudents, 
  invigilators, setInvigilators, 
  results, setResults,
  schedules, setSchedules,
  exams,
  commLogs = []
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [feedLogs, setFeedLogs] = useState<{time: string, msg: string, type: 'info' | 'success' | 'error'}[]>([
    { time: new Date().toLocaleTimeString(), msg: 'Data Command Center Initialized', type: 'info' }
  ]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const log = (msg: string, type: 'info' | 'success' | 'error' = 'info') => {
    setFeedLogs(prev => [{ time: new Date().toLocaleTimeString(), msg, type }, ...prev].slice(0, 15));
  };

  const downloadFile = (content: string, filename: string, contentType: string) => {
    const blob = new Blob([content], { type: contentType });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    log(`Initializing feed for ${file.name}...`, 'info');
    const reader = new FileReader();
    
    reader.onload = async (event) => {
      try {
        if (file.type.includes('image')) {
          processVision(event.target?.result as string, file.type);
        } else {
          const data = new Uint8Array(event.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet);
          
          await processSpreadsheetData(jsonData);
        }
      } catch (err) {
        console.error(err);
        log(`Feed Failed: Could not parse ${file.name}`, 'error');
      }
    };
    
    if (file.type.includes('image')) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsArrayBuffer(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const processSpreadsheetData = async (data: any[]) => {
    if (!data.length) {
      log('Empty spreadsheet detected', 'error');
      return;
    }

    const sample = data[0];
    const keys = Object.keys(sample).map(k => k.toLowerCase().replace(/[^a-z0-9]/g, ''));
    
    const isStudentList = keys.some(k => ['rollnumber', 'roll', 'regno', 'studentname', 'student', 'names', 'candidatename', 'fullname', 'nameofthestudent'].includes(k));
    const isResultList = keys.some(k => ['marks', 'score', 'grade', 'points', 'total'].includes(k));
    const isStaffList = !isStudentList && !isResultList && (keys.some(k => ['email', 'staff', 'faculty', 'instructor', 'member'].includes(k)));

    const getVal = (row: any, possibleKeys: string[]) => {
      const key = Object.keys(row).find(k => {
        const normalizedK = k.toLowerCase().replace(/[^a-z0-9]/g, '');
        return possibleKeys.some(pk => {
          const normalizedPK = pk.toLowerCase().replace(/[^a-z0-9]/g, '');
          return normalizedK.includes(normalizedPK) || normalizedPK.includes(normalizedK);
        });
      });
      return key ? row[key] : null;
    };

    if (isResultList) {
      log('[RESULT] Interpreting assessment scores...', 'info');
      const newResults: Result[] = [];
      data.forEach((row, idx) => {
        const roll = String(getVal(row, ['rollnumber', 'roll', 'regno', 'studentroll', 'id', 'enrollment']) || '').toUpperCase().trim();
        const student = students.find(s => s.rollNumber.toUpperCase().trim() === roll);
        
        if (student) {
          const marks = parseInt(getVal(row, ['marks', 'score', 'mark', 'total', 'points']) || '0');
          const examCode = String(getVal(row, ['examid', 'subjectcode', 'examcode', 'code', 'subject']) || 'CS801').toUpperCase().trim();
          const targetExam = exams.find(e => e.subjectCode === examCode);
          newResults.push({
            id: `fed_r_${Date.now()}_${idx}`,
            studentId: student.id,
            examId: targetExam?.id || exams[0]?.id || '',
            marks: marks,
            status: marks >= 40 ? 'Pass' : 'Fail'
          });
        }
      });
      try {
        const saved = await Promise.all(newResults.map(r => api.createResult(r)));
        setResults(prev => [...saved, ...prev]);
        log(`[RESULT] Archived ${saved.length} marks in database.`, 'success');
      } catch (err) {
        console.error(err);
        log('[RESULT] Database sync failed while saving marks.', 'error');
      }
      return;
    }

    if (isStudentList) {
      log('[STUDENT] Routing to Registry...', 'info');
      const newStudents = data.map((row, idx) => {
        const name = String(getVal(row, ['name', 'studentname', 'fullname']) || 'Unnamed Student').trim();
        const roll = String(getVal(row, ['rollnumber', 'roll', 'regno']) || `TEMP${idx}`).toUpperCase().trim();
        return {
          id: `fed_s_${Date.now()}_${idx}`,
          name,
          rollNumber: roll,
          department: getVal(row, ['department', 'dept']) || 'Computer Science',
          semester: 8,
          section: (getVal(row, ['section', 'sec']) || 'A') as 'A' | 'B' | 'C',
          password: name.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase() + roll.slice(-3)
        } as Student;
      });
      try {
        const saved = await Promise.all(newStudents.map(s => api.createStudent(s)));
        setStudents(prev => [...saved, ...prev]);
        log(`[STUDENT] Registered ${saved.length} candidates in database.`, 'success');
      } catch (err) {
        console.error(err);
        log('[STUDENT] Database sync failed while saving candidates.', 'error');
      }
      return;
    }

    if (isStaffList) {
      log('[STAFF] Routing to Roster...', 'info');
      const newStaff = data.map((row, idx) => ({
        id: `fed_i_${Date.now()}_${idx}`,
        name: getVal(row, ['name', 'staffname']) || 'Unnamed Staff',
        email: getVal(row, ['email', 'mail']) || 'staff@edu.com',
        department: getVal(row, ['department', 'dept']) || 'Computer Science',
        handlingSubjectCode: getVal(row, ['subject', 'code']) || 'CS801',
        assignedSection: (getVal(row, ['section', 'sec']) || 'A') as 'A' | 'B' | 'C',
        isAvailable: true
      } as Invigilator));
      try {
        const saved = await Promise.all(newStaff.map(s => api.createStaff(s)));
        setInvigilators(prev => [...saved, ...prev]);
        log(`[STAFF] Registered ${saved.length} faculty in database.`, 'success');
      } catch (err) {
        console.error(err);
        log('[STAFF] Database sync failed while saving faculty.', 'error');
      }
      return;
    }
    log('Data destination unknown.', 'error');
  };

  const processVision = async (dataUrl: string, mimeType: string) => {
    setIsScanning(true);
    log('AI Scanner: Syncing with Registry...', 'info');
    try {
      const base64 = dataUrl.split(',')[1];
      const result = await geminiService.extractDataFromImage(base64, mimeType, 'students');
      const processed = result.map((s: any, idx: number) => ({
        ...s,
        id: `vis_${Date.now()}_${idx}`,
        semester: 8, 
        section: s.section || 'A',
        password: s.name.replace(/[^a-zA-Z]/g, '').slice(0,4).toUpperCase() + s.rollNumber.slice(-3)
      }));
      try {
        const saved = await Promise.all(processed.map((s: any) => api.createStudent(s)));
        setStudents(prev => [...saved, ...prev]);
        log(`AI scan complete: ${saved.length} candidates registered in database.`, 'success');
      } catch (err) {
        console.error(err);
        log('AI Scan Failed to persist into database.', 'error');
      }
    } catch (err) {
      log('AI Scan Failed.', 'error');
    } finally {
      setIsScanning(false);
    }
  };

  const handleExportStudents = () => {
    const csvRows = [['name', 'rollNumber', 'department', 'semester', 'section'].join(','), ...students.map(s => `"${s.name}","${s.rollNumber}","${s.department}",${s.semester},"${s.section}"`)].join('\n');
    downloadFile(csvRows, 'Students.csv', 'text/csv');
  };

  const exportBackup = () => {
    const backupData = { students, invigilators, results, schedules, exportedAt: new Date().toISOString() };
    downloadFile(JSON.stringify(backupData, null, 2), `edueam_backup.json`, 'application/json');
  };

  const importBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (!data || typeof data !== 'object') throw new Error('Invalid backup format');

        const [currentExams, currentHalls] = await Promise.all([
          api.fetchExams(),
          api.fetchHalls(),
        ]);

        await api.seed({
          students: data.students || [],
          staff: data.invigilators || [],
          results: data.results || [],
          exams: currentExams,
          halls: currentHalls,
          schedules: data.schedules || [],
          leaves: data.leaves || [],
          notifications: data.notifications || [],
          hallTickets: data.hallTickets || [],
        });

        // Refresh local state from DB
        const [s, st, r, sch, ex, h] = await Promise.all([
          api.fetchStudents(),
          api.fetchStaff(),
          api.fetchResults(),
          api.fetchSchedules(),
          api.fetchExams(),
          api.fetchHalls(),
        ]);
        setStudents(s);
        setInvigilators(st);
        setResults(r);
        setSchedules(sch);
        log('System restored from backup into database.', 'success');
      } catch (err) { log('Restore failed.', 'error'); }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 animate-fadeIn font-sans pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900 rounded-[2.5rem] p-10 text-white shadow-2xl relative overflow-hidden border border-slate-800">
            <h2 className="text-3xl font-black uppercase mb-8">Data Hub</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div onClick={() => fileInputRef.current?.click()} className="cursor-pointer p-8 rounded-[2rem] border-2 border-white/10 bg-white/5 hover:bg-white/10 transition-all text-center">
                <i className="fas fa-file-excel text-2xl text-indigo-400 mb-4"></i>
                <h4 className="font-black text-xs uppercase tracking-widest">Spreadsheet Sync</h4>
              </div>
              <div onClick={() => fileInputRef.current?.click()} className={`cursor-pointer p-8 rounded-[2rem] border-2 border-white/10 bg-white/5 hover:bg-white/10 transition-all text-center ${isScanning ? 'animate-pulse' : ''}`}>
                <i className={`fas ${isScanning ? 'fa-sync fa-spin' : 'fa-brain'} text-2xl text-blue-400 mb-4`}></i>
                <h4 className="font-black text-xs uppercase tracking-widest">AI Vision Feed</h4>
              </div>
            </div>
            <div className="mt-8 pt-8 border-t border-white/5 flex gap-4">
               <button onClick={exportBackup} className="text-[10px] font-black uppercase tracking-widest px-4 py-2 bg-white/5 rounded-xl border border-white/10">Backup System</button>
               <button onClick={() => backupInputRef.current?.click()} className="text-[10px] font-black uppercase tracking-widest px-4 py-2 bg-white/5 rounded-xl border border-white/10">Restore State</button>
            </div>
            <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx,.xls,.csv,image/*" onChange={handleFileUpload} />
            <input type="file" ref={backupInputRef} className="hidden" accept=".json" onChange={importBackup} />
          </div>

          <div className="bg-white rounded-[2.5rem] border border-slate-200 p-10 shadow-sm overflow-hidden flex flex-col min-h-[400px]">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-6">Communication Dispatch Audit</h3>
            <div className="flex-1 space-y-4 overflow-y-auto pr-2">
              {commLogs.length > 0 ? commLogs.map((cl, i) => (
                <div key={i} className="flex gap-4 items-start p-4 bg-slate-50 rounded-2xl border border-slate-100 animate-fadeIn">
                   {/* Handle 'email', 'sms', and 'system' types with specific colors and icons */}
                   <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                     cl.type === 'email' ? 'bg-indigo-100 text-indigo-600' : 
                     cl.type === 'sms' ? 'bg-emerald-100 text-emerald-600' : 
                     'bg-slate-100 text-slate-400'}`}>
                      <i className={`fas ${
                        cl.type === 'email' ? 'fa-envelope' : 
                        cl.type === 'sms' ? 'fa-sms' : 
                        'fa-terminal'} text-xs`}></i>
                   </div>
                   <div>
                      <p className="text-[11px] font-bold text-slate-800 leading-snug">{cl.msg}</p>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">{cl.time}</p>
                   </div>
                </div>
              )) : (
                <div className="flex flex-col items-center justify-center h-full opacity-30 italic">
                   <i className="fas fa-satellite-dish text-4xl mb-4"></i>
                   <p className="text-xs">No dispatches logged in current session.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
             <h3 className="text-xs font-black uppercase tracking-widest text-slate-900">Ingestion Console</h3>
          </div>
          <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[600px]">
            {feedLogs.map((log, idx) => (
              <div key={idx} className="flex gap-3 items-start border-l-2 border-slate-100 pl-4 py-1">
                 <div className="flex flex-col flex-1">
                    <div className={`text-[11px] font-bold leading-snug ${log.type === 'error' ? 'text-rose-500' : log.type === 'success' ? 'text-emerald-600' : 'text-slate-600'}`}>{log.msg}</div>
                    <span className="text-[8px] font-black text-slate-300 mt-1 uppercase tracking-widest">{log.time}</span>
                 </div>
              </div>
            ))}
          </div>
          <div className="p-6 border-t border-slate-100 mt-auto bg-slate-50/30">
             <button
               onClick={async () => {
                 if (!confirm('Factory Reset? This will reseed the database with default data.')) return;
                 try {
                   await api.seedFromMocks();
                   window.location.reload();
                 } catch (err) {
                   console.error(err);
                   alert('Factory reset failed.');
                 }
               }}
               className="w-full py-4 text-rose-500 bg-rose-50 hover:bg-rose-100 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all"
             >
               Factory Reset Portal
             </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default DataCenter;
