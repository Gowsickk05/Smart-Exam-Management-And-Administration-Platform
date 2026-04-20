
import React, { useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { Student, Invigilator, ScheduleEntry, AppNotification, User, ViewType, Exam, Hall } from '../types';

interface DashboardProps {
  students: Student[];
  invigilators: Invigilator[];
  schedules: ScheduleEntry[];
  notifications: AppNotification[];
  currentUser: User;
  exams: Exam[];
  halls: Hall[];
  onAcknowledge?: (id: string) => void;
  onNavigate?: (view: ViewType) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ students, invigilators, schedules, notifications, currentUser, exams, halls, onAcknowledge, onNavigate }) => {
  const academicData = useMemo(() => {
    return [
      { name: 'Final Year (2022 Batch)', value: students.filter(s => s.semester === 8).length, color: '#6366f1' },
      { name: 'Other Registries', value: students.filter(s => s.semester !== 8).length, color: '#e2e8f0' },
    ];
  }, [students]);

  const workloadData = useMemo(() => {
    return invigilators.slice(0, 8).map(inv => ({
      name: inv.name.split(' ')[0],
      duties: schedules.filter(s => s.invigilatorId === inv.id).length
    }));
  }, [invigilators, schedules]);

  const urgentDuty = useMemo(() => {
    return notifications.find(n => n.type === 'duty_reminder' && n.priority === 'urgent' && !n.isRead);
  }, [notifications]);

  const nextStaffDuty = useMemo(() => {
    if (currentUser.role !== 'staff') return null;
    const mySchedules = schedules.filter(s => s.invigilatorId === currentUser.id);
    if (mySchedules.length === 0) return null;

    const sortedDuties = mySchedules.map(s => {
      const exam = exams.find(e => e.id === s.examId);
      const hall = halls.find(h => h.id === s.hallId);
      return { ...s, exam, hall };
    }).sort((a, b) => new Date(a.exam?.date || '').getTime() - new Date(b.exam?.date || '').getTime());

    const today = new Date().toISOString().split('T')[0];
    return sortedDuties.find(d => d.exam && d.exam.date >= today) || null;
  }, [schedules, currentUser, exams, halls]);

  const upcomingCia = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return exams
      .filter(e => e.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date))[0];
  }, [exams]);

  return (
    <div className="space-y-6 animate-fadeIn font-sans pb-12">
      {/* CIA Announcement Banner */}
      <div className="bg-slate-900 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden border border-indigo-500/30">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-[100px] -mr-48 -mt-48"></div>
        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
           <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-2xl shadow-lg shadow-indigo-600/20 border border-white/10">
                 <i className="fas fa-calendar-check"></i>
              </div>
              <div>
                 <h2 className="text-2xl font-black tracking-tight uppercase leading-none">CIA Schedule Protocol</h2>
                 <p className="text-indigo-400 text-[10px] font-black uppercase tracking-[0.3em] mt-2">Monday & Saturday Assessment Series</p>
              </div>
           </div>
           
           <div className="flex items-center gap-4">
             {currentUser.role === 'staff' && (
               <button 
                 onClick={() => onNavigate?.('leaves')}
                 className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border border-white/10 flex items-center gap-2"
               >
                 <i className="fas fa-envelope-open text-indigo-400"></i> Apply for Leave
               </button>
             )}
             {upcomingCia && (
               <div className="flex items-center gap-4 bg-white/5 backdrop-blur-md px-8 py-4 rounded-[2rem] border border-white/10">
                  <div className="text-right">
                     <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Upcoming Assessment</p>
                     <p className="text-sm font-black text-indigo-400 uppercase leading-none">{upcomingCia.type}: {upcomingCia.subjectCode}</p>
                  </div>
                  <div className="w-[1px] h-8 bg-white/10"></div>
                  <div>
                     <p className="text-lg font-black text-white leading-none uppercase">{new Date(upcomingCia.date).toLocaleDateString('en-US', { weekday: 'long' })}</p>
                     <p className="text-[10px] font-bold text-slate-400 uppercase mt-1 tracking-widest">{upcomingCia.date}</p>
                  </div>
               </div>
             )}
           </div>
        </div>
      </div>

      {currentUser.role === 'staff' && nextStaffDuty && (
        <div className="bg-indigo-600 p-10 rounded-[3rem] text-white shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8 border-b-[12px] border-indigo-800 relative overflow-hidden">
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
           <div className="flex items-center gap-8 relative z-10">
              <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-[2rem] flex items-center justify-center text-4xl shadow-2xl border border-white/20">
                 <i className="fas fa-clock animate-pulse"></i>
              </div>
              <div>
                 <p className="text-[10px] font-black uppercase tracking-[0.4em] text-indigo-200 mb-2">Next Scheduled Assignment</p>
                 <h2 className="text-3xl font-black tracking-tighter uppercase leading-tight">
                    {nextStaffDuty.exam?.subjectName}
                 </h2>
                 <p className="text-indigo-100 font-bold text-sm mt-1 flex items-center gap-3">
                   <span className="flex items-center gap-2"><i className="fas fa-calendar-day opacity-50"></i> {nextStaffDuty.exam?.date}</span>
                   <span className="opacity-30">|</span>
                   <span className="flex items-center gap-2"><i className="fas fa-map-marker-alt opacity-50"></i> {nextStaffDuty.hall?.name}</span>
                   <span className="opacity-30">|</span>
                   <span className="bg-white/20 px-2 py-0.5 rounded uppercase text-[10px]">{nextStaffDuty.exam?.timeSlot}</span>
                 </p>
              </div>
           </div>
           <div className="flex flex-col items-center relative z-10">
              <span className="text-[9px] font-black uppercase tracking-widest mb-2 opacity-60">Status</span>
              <div className="px-6 py-2 bg-emerald-500 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg">Confirmed</div>
           </div>
        </div>
      )}

      {currentUser.role === 'staff' && urgentDuty && (
        <div className="bg-rose-600 p-8 rounded-[2.5rem] text-white shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6 border-b-8 border-rose-800 animate-fadeIn">
           <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center text-3xl shadow-inner">
                 <i className="fas fa-exclamation-triangle animate-bounce"></i>
              </div>
              <div>
                 <h2 className="text-2xl font-black tracking-tight uppercase">Urgent Duty Alert</h2>
                 <p className="text-rose-100 font-medium text-sm mt-1">{urgentDuty.message}</p>
              </div>
           </div>
           <button 
             onClick={() => onAcknowledge?.(urgentDuty.id)}
             className="px-8 py-3 bg-white text-rose-600 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-rose-50 transition-all shadow-xl active:scale-95 flex items-center gap-2"
           >
              <i className="fas fa-check-circle"></i> Acknowledge
           </button>
        </div>
      )}

      <div className="bg-slate-900 rounded-[2.5rem] p-10 text-white shadow-2xl relative border border-slate-800 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 opacity-30"></div>
        <h3 className="text-sm font-black uppercase tracking-[0.2em] text-indigo-400 mb-8">Institutional Academic Command Center</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="border-l-2 border-slate-700 pl-6">
            <p className="text-[10px] font-black text-slate-500 uppercase mb-1">Global Registry</p>
            <p className="text-4xl font-black">{students.length}</p>
          </div>
          <div className="border-l-2 border-indigo-500/30 pl-6">
            <p className="text-[10px] font-black text-slate-500 uppercase mb-1">Final Year (Sem 8)</p>
            <p className="text-4xl font-black text-indigo-400">{students.filter(s => s.semester === 8).length}</p>
          </div>
          <div className="border-l-2 border-slate-800/30 pl-6">
             <div className="flex flex-col">
                <p className="text-[10px] font-black text-slate-500 uppercase mb-1">Saturday Protocol</p>
                <span className="text-xs font-black text-indigo-300 uppercase tracking-widest">Half Day Active</span>
             </div>
          </div>
          <div className="border-l-2 border-emerald-500/30 pl-6">
            <p className="text-[10px] font-black text-slate-500 uppercase mb-1">Active Staff</p>
            <p className="text-4xl font-black text-emerald-500">{invigilators.length}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
          <h3 className="font-black text-slate-800 uppercase tracking-tight mb-6 text-sm">Registry Distribution Matrix</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={academicData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} dataKey="value">
                  {academicData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
          <h3 className="font-black text-slate-800 uppercase tracking-tight mb-6 text-sm">Faculty Duty Load (CS2022 Cycle)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10}} />
                <Tooltip cursor={{fill: '#f8fafc'}} />
                <Bar dataKey="duties" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
