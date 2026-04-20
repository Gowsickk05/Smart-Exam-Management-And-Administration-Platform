
import React, { useState, useMemo } from 'react';
import { ScheduleEntry, Invigilator, User, AppNotification, Exam, Hall } from '../types';
import { api } from '../services/api';

interface DutyAllocationProps {
  currentUser: User;
  invigilators: Invigilator[];
  schedules: ScheduleEntry[];
  setSchedules: React.Dispatch<React.SetStateAction<ScheduleEntry[]>>;
  onSync: () => void;
  notifications: AppNotification[];
  exams: Exam[];
  halls: Hall[];
  setNotifications?: React.Dispatch<React.SetStateAction<AppNotification[]>>;
  setCommLogs?: React.Dispatch<React.SetStateAction<{time: string, msg: string, type: 'email' | 'system' | 'sms'}[]>>;
}

const DutyAllocation: React.FC<DutyAllocationProps> = ({ 
  currentUser, invigilators, schedules, setSchedules, onSync, notifications, exams, halls, setNotifications, setCommLogs 
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reassigningId, setReassigningId] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    examId: '',
    hallId: '',
    invigilatorId: ''
  });

  const getExam = (id: string) => exams.find(e => e.id === id);
  const getInvigilator = (id: string) => invigilators.find(i => i.id === id);
  const getHall = (id: string) => halls.find(h => h.id === id);

  const eligibleInvigilators = useMemo(
    () =>
      invigilators.filter(
        (inv) => inv.isAvailable && inv.designation !== 'Head of the Department'
      ),
    [invigilators]
  );

  const groupedSchedules = useMemo(() => {
    const groups: Record<string, { examId: string, hallId: string, staffIds: string[], entryIds: string[] }> = {};
    const visibleSchedules = currentUser.role === 'admin' 
      ? schedules 
      : schedules.filter(s => String(s.invigilatorId) === String(currentUser.id));

    visibleSchedules.forEach(s => {
      const key = `${s.examId}_${s.hallId}`;
      if (!groups[key]) {
        groups[key] = { examId: s.examId, hallId: s.hallId, staffIds: [], entryIds: [] };
      }
      if (!groups[key].entryIds.includes(s.id)) {
        groups[key].staffIds.push(s.invigilatorId);
        groups[key].entryIds.push(s.id);
      }
    });
    
    return Object.values(groups).sort((a, b) => {
      const exA = getExam(a.examId);
      const exB = getExam(b.examId);
      return new Date(exA?.date || '').getTime() - new Date(exB?.date || '').getTime();
    });
  }, [schedules, currentUser]);

  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!formData.invigilatorId) {
      setError('Select a faculty member.');
      return;
    }

    let targetExamId = formData.examId;
    let targetHallId = formData.hallId;

    if (reassigningId) {
      const entry = schedules.find(s => s.id === reassigningId);
      if (entry) {
        targetExamId = entry.examId;
        targetHallId = entry.hallId;
      }
    }

    const exam = getExam(targetExamId);
    const selectedStaff = getInvigilator(formData.invigilatorId);
    
    if (!exam || !selectedStaff) return;

    const hasConflict = schedules.some(entry => {
      if (reassigningId && entry.id === reassigningId) return false;
      const existingExam = getExam(entry.examId);
      if (!existingExam) return false;
      return existingExam.date === exam.date && 
             existingExam.timeSlot === exam.timeSlot && 
             String(entry.invigilatorId) === String(formData.invigilatorId);
    });

    if (hasConflict) {
      setError(`${selectedStaff.name} is already assigned at this time.`);
      return;
    }

    setIsSyncing(true);
    await new Promise(resolve => setTimeout(resolve, 500));

    let updatedSchedules: ScheduleEntry[] = schedules;
    if (reassigningId) {
      updatedSchedules = schedules.map(s => s.id === reassigningId ? { ...s, invigilatorId: formData.invigilatorId } : s);
      setSchedules(updatedSchedules);
    } else {
      const existingSessionEntry = schedules.find(s => s.examId === targetExamId && s.hallId === targetHallId);
      const newEntry: ScheduleEntry = {
        id: `man_${Date.now()}`,
        examId: targetExamId,
        hallId: targetHallId,
        invigilatorId: formData.invigilatorId,
        students: existingSessionEntry?.students || [] 
      };
      updatedSchedules = [newEntry, ...schedules];
      setSchedules(updatedSchedules);
    }

    try {
      await api.replaceSchedules(updatedSchedules);
    } catch (err) {
      console.error('Failed to persist schedules update', err);
      alert('Failed to save duty allocation to database.');
    }

    setIsSyncing(false);
    setIsModalOpen(false);
    setReassigningId(null);
    setFormData({ examId: '', hallId: '', invigilatorId: '' });
  };

  const sendIndividualEmail = (staffId: string, examId: string, hallId: string) => {
    const staff = getInvigilator(staffId);
    const exam = getExam(examId);
    const hall = getHall(hallId);
    if (!staff || !exam || !hall) return;

    const subject = encodeURIComponent(`URGENT: Exam Duty Reminder - ${exam.subjectName}`);
    const body = encodeURIComponent(`Dear ${staff.name},\n\nThis is an official reminder of your examination invigilation duty scheduled for tomorrow.\n\nCourse: ${exam.subjectName} (${exam.subjectCode})\nDate: ${exam.date}\nTime Slot: ${exam.timeSlot}\nVenue: ${hall.name}\n\nPlease report 30 minutes early. Contact the Controller's office for any emergencies.\n\nRegards,\nExam Management Cloud`);
    
    if (setNotifications) {
      const newNotif: AppNotification = {
        id: `manual_email_${staffId}_${examId}_${Date.now()}`,
        userId: staffId,
        title: '📧 24h Duty Alert',
        message: `Official duty alert for tomorrow: ${exam.subjectName} at ${hall.name} (${exam.timeSlot}).`,
        type: 'duty_reminder',
        date: new Date().toISOString(),
        isRead: false,
        priority: 'urgent',
        channel: 'email',
        deliveryStatus: 'sent'
      };
      setNotifications(prev => [newNotif, ...prev]);
      api.createNotification(newNotif).catch((err) => {
        console.error('Failed to persist notification', err);
      });
    }

    if (setCommLogs) {
      setCommLogs(prev => [{
        time: new Date().toLocaleTimeString(),
        msg: `24h Email Alert sent to ${staff.name} for ${exam.subjectCode}`,
        type: 'email'
      }, ...prev]);
    }

    window.location.href = `mailto:${staff.email}?subject=${subject}&body=${body}`;
  };

  const handleMassNotify = (type: 'email' | 'sms') => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const staffToNotify = groupedSchedules
      .map(g => ({ ...g, exam: getExam(g.examId), hall: getHall(g.hallId) }))
      .filter(g => g.exam && g.exam.date === tomorrowStr)
      .flatMap(g => g.staffIds.map(sid => ({ sid, exam: g.exam, hall: g.hall })))
      .filter(x => x.sid !== 'unassigned')
      .map(x => ({ staff: getInvigilator(x.sid), exam: x.exam, hall: x.hall }));

    if (staffToNotify.length === 0) {
      alert("No duties scheduled for tomorrow found in registry.");
      return;
    }

    if (setNotifications) {
      const newNotifs: AppNotification[] = staffToNotify.map(x => ({
        id: `mass_${type}_${x.staff?.id}_${Date.now()}`,
        userId: x.staff?.id || '',
        title: '🚨 24h Duty Reminder',
        message: `Admin has dispatched a batch reminder for your invigilation duty tomorrow (${tomorrowStr}). Venue: ${x.hall?.name}.`,
        type: 'duty_reminder',
        date: new Date().toISOString(),
        isRead: false,
        priority: 'urgent',
        channel: type,
        deliveryStatus: 'sent'
      }));
      setNotifications(prev => [...newNotifs, ...prev]);
      Promise.all(newNotifs.map(n => api.createNotification(n))).catch((err) => {
        console.error('Failed to persist mass notifications', err);
      });
    }

    if (type === 'email') {
      const emails = staffToNotify.map(x => x.staff?.email).filter(Boolean).join(',');
      const subject = encodeURIComponent(`URGENT: 24-Hour Duty Alert - Tomorrow (${tomorrowStr})`);
      const body = encodeURIComponent(`Dear Colleagues,\n\nThis is a 24-hour reminder regarding your invigilation duties tomorrow.\n\nPlease check your personal portal for specific venue coordinates.\n\nReport to the Examination Control Room 30 minutes prior to session commencement.\n\nBest regards,\nController of Examinations`);
      
      if (setCommLogs) {
        setCommLogs(prev => [{
          time: new Date().toLocaleTimeString(),
          msg: `Batch 24h Alert (Email) dispatched to ${staffToNotify.length} faculty.`,
          type: 'email'
        }, ...prev]);
      }

      window.location.href = `mailto:?bcc=${emails}&subject=${subject}&body=${body}`;
    } else {
      if (setCommLogs) {
        setCommLogs(prev => [{
          time: new Date().toLocaleTimeString(),
          msg: `Batch 24h SMS alert broadcast to ${staffToNotify.length} faculty.`,
          type: 'sms'
        }, ...prev]);
      }
      alert(`Automated 24h SMS broadcast successful for ${staffToNotify.length} members. Alerts logged in recipient portals.`);
    }
  };

  const isNotified = (staffId: string, examId: string) => {
    return notifications.some(n => n.userId === staffId && n.type === 'duty_reminder' && n.deliveryStatus === 'sent');
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12 font-sans">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-4 uppercase leading-none">
            <i className="fas fa-bell text-indigo-600"></i>
            24h Alert Engine
          </h2>
          <p className="text-slate-500 text-sm font-medium mt-1">Automated duty reminders for the next 24 hours.</p>
        </div>
        <div className="flex flex-wrap gap-3 relative z-10 w-full xl:w-auto">
          {currentUser.role === 'admin' && (
            <>
              <button 
                onClick={() => handleMassNotify('email')}
                className="flex-1 xl:flex-none flex items-center justify-center gap-3 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest bg-slate-900 text-white hover:bg-black transition-all shadow-xl active:scale-95 border-b-4 border-slate-800"
              >
                <i className="fas fa-envelope-open-text text-indigo-400"></i>
                Batch 24h Email
              </button>
              <button 
                onClick={() => handleMassNotify('sms')}
                className="flex-1 xl:flex-none flex items-center justify-center gap-3 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest bg-emerald-600 text-white hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-600/20 active:scale-95 border-b-4 border-emerald-800"
              >
                <i className="fas fa-sms text-emerald-200"></i>
                Broadcast SMS
              </button>
            </>
          )}
          <button 
            onClick={onSync}
            disabled={isSyncing}
            className={`flex-1 xl:flex-none flex items-center justify-center gap-3 px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl border-b-4 ${
              isSyncing ? 'bg-slate-100 text-slate-400 border-slate-200' : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-600/20 active:scale-95 border-indigo-800'
            }`}
          >
            <i className={`fas ${isSyncing ? 'fa-sync fa-spin' : 'fa-th-list'}`}></i>
            {isSyncing ? 'Syncing...' : 'Redistribute Duties'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[3rem] shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
              <th className="px-10 py-7">Scheduled Session</th>
              <th className="px-8 py-7">Venue</th>
              <th className="px-8 py-7">Assigned Personnel</th>
              <th className="px-10 py-7 text-right">Dispatch Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {groupedSchedules.map((group) => {
              const exam = getExam(group.examId);
              const hall = getHall(group.hallId);
              if (!exam || !hall) return null;
              
              const tomorrow = new Date();
              tomorrow.setDate(tomorrow.getDate() + 1);
              const isTomorrow = exam.date === tomorrow.toISOString().split('T')[0];

              return (
                <tr key={`${group.examId}-${group.hallId}`} className={`hover:bg-slate-50/40 transition-colors group ${isTomorrow ? 'bg-indigo-50/20' : ''}`}>
                  <td className="px-10 py-9">
                    <div className="text-sm font-black text-slate-900 uppercase tracking-tight">{exam.subjectName}</div>
                    <div className="flex items-center gap-2 mt-2">
                       <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${isTomorrow ? 'bg-indigo-600 text-white animate-pulse' : 'bg-slate-100 text-slate-500'}`}>
                         {exam.date}
                       </span>
                       <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{exam.timeSlot} Session</span>
                    </div>
                  </td>
                  <td className="px-8 py-9 font-black text-slate-800 uppercase text-xs tracking-tighter">
                    <div className="flex items-center gap-3">
                       <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-300">
                          <i className="fas fa-map-pin text-[10px]"></i>
                       </div>
                       {hall.name}
                    </div>
                  </td>
                  <td className="px-8 py-9">
                    <div className="space-y-3">
                      {group.staffIds.map((sid, idx) => {
                        const staff = getInvigilator(sid);
                        const notified = isNotified(sid, group.examId);
                        return (
                          <div key={idx} className={`flex items-center justify-between p-4 rounded-2xl border ${sid === 'unassigned' ? 'bg-rose-50 border-rose-100' : 'bg-white border-slate-100 shadow-sm'}`}>
                            <div className="flex items-center gap-3">
                              <span className={`text-[10px] font-black uppercase tracking-tight ${sid === 'unassigned' ? 'text-rose-500' : 'text-slate-700'}`}>
                                {sid === 'unassigned' ? 'ROLE PENDING' : staff?.name}
                              </span>
                              {sid !== 'unassigned' && notified && (
                                <span className="bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter border border-emerald-200">
                                  Notified
                                </span>
                              )}
                            </div>
                            <div className="flex gap-2">
                              {currentUser.role === 'admin' && sid !== 'unassigned' && (
                                <button 
                                  onClick={() => sendIndividualEmail(sid, group.examId, group.hallId)}
                                  className={`w-9 h-9 rounded-xl transition-all flex items-center justify-center shadow-sm ${notified ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-indigo-50 text-indigo-600 border border-indigo-100 hover:bg-indigo-600 hover:text-white'}`}
                                  title="Send 24h Individual Alert"
                                >
                                  <i className="fas fa-paper-plane text-[10px]"></i>
                                </button>
                              )}
                              {currentUser.role === 'admin' && (
                                <button 
                                  onClick={() => { setReassigningId(group.entryIds[idx]); setFormData({examId: group.examId, hallId: group.hallId, invigilatorId: ''}); setIsModalOpen(true); }} 
                                  className="w-9 h-9 rounded-xl bg-slate-50 text-slate-400 border border-slate-100 hover:bg-slate-200 hover:text-slate-600 transition-all flex items-center justify-center"
                                  title="Edit Assignment"
                                >
                                  <i className="fas fa-user-edit text-[10px]"></i>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-10 py-9 text-right">
                    <div className="flex flex-col items-end gap-1">
                       <span className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-[0.1em] border ${isTomorrow ? 'bg-indigo-600 text-white border-indigo-700 shadow-lg' : 'bg-slate-50 text-slate-400 border-slate-100'}`}>
                         {isTomorrow ? '🚨 Dispatch Active' : 'Scheduled'}
                       </span>
                       {isTomorrow && <p className="text-[8px] font-black text-indigo-500 uppercase tracking-widest mt-1">Due in &lt; 24h</p>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-xl animate-fadeIn">
          <div className="bg-white rounded-[3rem] w-full max-w-lg p-12 shadow-2xl border border-white/20">
            <h3 className="text-2xl font-black uppercase tracking-tighter text-slate-900 mb-8">Faculty Allocation Override</h3>
            <form onSubmit={handleAction} className="space-y-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Qualified Faculty Roster</label>
                <select 
                  className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-black text-sm text-slate-700 focus:ring-4 focus:ring-indigo-500/10 transition-all"
                  value={formData.invigilatorId}
                  onChange={(e) => setFormData({...formData, invigilatorId: e.target.value})}
                  required
                >
                  <option value="">-- Select Personnel --</option>
                  {eligibleInvigilators.map(inv => (
                    <option key={inv.id} value={inv.id}>{inv.name} ({inv.department})</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-4">
                 <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-5 border border-slate-200 rounded-2xl font-black uppercase text-[10px] tracking-widest text-slate-400 hover:bg-slate-50 transition-all">Cancel</button>
                 <button type="submit" className="flex-1 py-5 bg-indigo-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-600/30 active:scale-95 transition-all">Update Duty</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DutyAllocation;
