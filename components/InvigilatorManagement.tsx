
import React, { useState } from 'react';
import { Invigilator, ScheduleEntry } from '../types';
import { api } from '../services/api';

interface InvigilatorManagementProps {
  invigilators: Invigilator[];
  setInvigilators: React.Dispatch<React.SetStateAction<Invigilator[]>>;
  schedules: ScheduleEntry[];
  setSchedules: React.Dispatch<React.SetStateAction<ScheduleEntry[]>>;
  onReallocate: () => void;
}

const InvigilatorManagement: React.FC<InvigilatorManagementProps> = ({ invigilators, setInvigilators, schedules, setSchedules, onReallocate }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showReallocateTip, setShowReallocateTip] = useState(false);

  const initialFormState = {
    name: '',
    department: 'Computer Science',
    email: '',
    isAvailable: true,
    designation: 'Assistant Professor',
    handlingSubjectCode: 'CS801',
    assignedSection: 'A' as 'A' | 'B' | 'C'
  };

  const [formData, setFormData] = useState(initialFormState);

  const getDutyCount = (staffId: string) => {
    return schedules.filter(s => String(s.invigilatorId) === String(staffId)).length;
  };

  const handleToggleAvailability = async (id: string) => {
    const target = invigilators.find(i => String(i.id) === String(id));
    if (!target) return;
    const next = { ...target, isAvailable: !target.isAvailable };
    try {
      await api.updateStaff(id, { isAvailable: next.isAvailable });
      setInvigilators(prev =>
        prev.map(inv => (String(inv.id) === String(id) ? { ...inv, isAvailable: next.isAvailable } : inv))
      );
      setSuccess('Staff availability status updated.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Failed to update staff availability', err);
      alert('Failed to update staff availability in database.');
    }
  };

  const handleSaveInvigilator = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setShowReallocateTip(false);

    if (!formData.name || !formData.email) {
      setError('Staff Name and Email are mandatory.');
      return;
    }

    setIsSubmitting(true);
    // Mimic UI sync delay
    await new Promise(resolve => setTimeout(resolve, 200));

    if (editingId) {
      try {
        const saved = await api.updateStaff(editingId, formData as any);
        setInvigilators(prev => prev.map(inv => String(inv.id) === String(editingId) ? { ...inv, ...saved } : inv));
        setSuccess('Faculty profile successfully synced.');
        setEditingId(null);
      } catch (err) {
        console.error('Failed to update staff', err);
        setError('Failed to save changes to database.');
      }
    } else {
      const newInv: Invigilator = { 
        id: `staff_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`, 
        ...formData
      };
      try {
        const saved = await api.createStaff(newInv);
        setInvigilators(prev => [saved, ...prev]);
        setSuccess(`Prof. ${formData.name} successfully registered.`);
        setShowReallocateTip(true);
      } catch (err) {
        console.error('Failed to create staff', err);
        setError('Failed to register staff in database.');
      }
    }

    setFormData(initialFormState);
    setIsSubmitting(false);
  };

  /**
   * REFRESH DUTIES NOW
   * This function calls the parent's redistribution engine which now
   * prioritizes new staff with 0 duties.
   */
  const triggerReallocation = () => {
    onReallocate(); // Trigger the logic in App.tsx
    setSuccess('Duty roster refreshed: Newly added staff is now assigned to exam slots.');
    setShowReallocateTip(false);
    setTimeout(() => setSuccess(''), 5000);
  };

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`CRITICAL: Remove ${name} from registry and clear their ${getDutyCount(id)} assigned duties?`)) {
      try {
        await api.deleteStaff(id);
        setInvigilators(prev => prev.filter(inv => String(inv.id) !== String(id)));
        const updatedSchedules = schedules.map(s =>
          String(s.invigilatorId) === String(id) ? { ...s, invigilatorId: 'unassigned' } : s
        );
        setSchedules(updatedSchedules);
        await api.replaceSchedules(updatedSchedules);
      } catch (err) {
        console.error('Failed to delete staff / update schedules', err);
        alert('Failed to delete staff from database.');
      }
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn font-sans pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3 uppercase mb-6">
            <i className={`fas ${editingId ? 'fa-user-cog' : 'fa-user-plus'} text-indigo-600`}></i>
            {editingId ? 'Modify Faculty Profile' : 'Authorize New Faculty'}
          </h2>

          <form onSubmit={handleSaveInvigilator} className="space-y-4">
            {error && (
              <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 text-[10px] font-black uppercase rounded-2xl animate-shake">
                <i className="fas fa-exclamation-circle mr-2"></i> {error}
              </div>
            )}
            {success && (
              <div className="p-5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-3xl animate-fadeIn shadow-sm">
                <div className="flex items-center gap-3 mb-2">
                   <i className="fas fa-check-circle text-emerald-500"></i> 
                   <span className="text-[11px] font-black uppercase tracking-widest">{success}</span>
                </div>
                {showReallocateTip && (
                  <div className="mt-4 p-4 bg-white border-2 border-emerald-500/20 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center animate-pulse">
                        <i className="fas fa-bolt text-xs"></i>
                      </div>
                      <p className="text-[10px] font-black text-slate-600 uppercase tracking-tighter max-w-[200px]">
                        Sync new staff member with the active duty roster?
                      </p>
                    </div>
                    <button 
                      type="button"
                      onClick={triggerReallocation}
                      className="px-8 py-3 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-600/20 active:scale-95 flex items-center gap-2"
                    >
                      <i className="fas fa-sync-alt"></i> Refresh Duties Now
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Full Legal Name</label>
                <input required type="text" placeholder="Prof. Dr. Name" className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold uppercase transition-all focus:ring-4 focus:ring-indigo-500/5" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Institutional Email</label>
                <input required type="email" placeholder="faculty@edu.com" className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold transition-all focus:ring-4 focus:ring-indigo-500/5" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Designation</label>
                <select
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold text-xs cursor-pointer"
                  value={formData.designation}
                  onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                >
                  <option value="Assistant Professor">Assistant Professor</option>
                  <option value="Head of the Department">Head of the Department</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Assigned Section</label>
                <select className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold cursor-pointer" value={formData.assignedSection} onChange={(e) => setFormData({...formData, assignedSection: e.target.value as any})}>
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Specialization</label>
                <select className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold cursor-pointer" value={formData.handlingSubjectCode} onChange={(e) => setFormData({...formData, handlingSubjectCode: e.target.value})}>
                  <option value="CS801">CS801 - Programming in Python</option>
                  <option value="CS802">CS802 - Data Structures & Algorithms</option>
                  <option value="CS803">CS803 - Database Management Systems</option>
                  <option value="CS804">CS804 - Operating Systems</option>
                  <option value="CS805">CS805 - Computer Networks</option>
                  <option value="CS806">CS806 - Software Engineering</option>
                </select>
              </div>
              <div className="col-span-1 md:col-span-2 flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <button 
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, isAvailable: !prev.isAvailable }))}
                  className={`w-14 h-7 rounded-full transition-all relative ${formData.isAvailable ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${formData.isAvailable ? 'right-1' : 'left-1'}`}></div>
                </button>
                <div className="flex flex-col">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-900">Availability Status</span>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">
                    {formData.isAvailable ? 'Eligible for Duty Allocation' : 'Currently On Leave / Unavailable'}
                  </span>
                </div>
              </div>
            </div>

            <button type="submit" disabled={isSubmitting} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-indigo-600/30 active:scale-[0.98] disabled:opacity-50 transition-all mt-4">
              {isSubmitting ? <i className="fas fa-spinner fa-spin mr-2"></i> : null}
              {isSubmitting ? 'Syncing...' : (editingId ? 'Save Profile Changes' : 'Confirm Registration')}
            </button>
          </form>
        </div>

        <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white flex flex-col justify-between shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl -mr-16 -mt-16"></div>
          <div>
            <h3 className="text-xl font-black mb-1 uppercase tracking-tighter text-indigo-100">Workload Registry</h3>
            <p className="text-indigo-400 text-[10px] font-bold uppercase tracking-widest">Permanent Storage Active</p>
          </div>
          <div className="space-y-6 mt-8">
            <div className="flex justify-between items-end border-b border-white/10 pb-4">
              <span className="text-[10px] font-black uppercase opacity-60 text-slate-400">Total Pool</span>
              <span className="text-4xl font-black">{invigilators.length}</span>
            </div>
            <div className="flex justify-between items-end">
              <span className="text-[10px] font-black uppercase opacity-60 text-emerald-400">Available Members</span>
              <span className="text-4xl font-black text-emerald-400">{invigilators.filter(i => i.isAvailable).length}</span>
            </div>
            <div className="pt-4">
               <button onClick={triggerReallocation} className="w-full py-4 bg-white/5 border border-white/10 text-white rounded-2xl text-[9px] font-black uppercase tracking-widest hover:bg-white/10 transition-all">
                 <i className="fas fa-sync-alt mr-2"></i> Refresh Global Duty Matrix
               </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">Registry Directory</h2>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">Total {invigilators.length} persistent records found</p>
          </div>
          <div className="relative w-64">
            <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
            <input 
              type="text" 
              placeholder="Filter by name..." 
              className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-500/5 transition-all shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-10 py-6">Faculty Member</th>
                <th className="px-8 py-6">Course Focus</th>
                <th className="px-8 py-6 text-center">Status</th>
                <th className="px-8 py-6 text-center">Current Duties</th>
                <th className="px-10 py-6 text-right">Registry Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invigilators.filter(i => i.name.toLowerCase().includes(searchTerm.toLowerCase()) || i.email.toLowerCase().includes(searchTerm.toLowerCase())).map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-10 py-7">
                    <div className="text-sm font-black text-slate-900 uppercase tracking-tight">{inv.name}</div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{inv.email}</div>
                  </td>
                  <td className="px-8 py-7">
                    <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg uppercase border border-indigo-100">
                      {inv.handlingSubjectCode} (Sec {inv.assignedSection})
                    </span>
                  </td>
                  <td className="px-8 py-7 text-center">
                    <button 
                      onClick={() => handleToggleAvailability(inv.id)}
                      className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border ${
                        inv.isAvailable 
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100' 
                          : 'bg-rose-50 text-rose-500 border-rose-100 hover:bg-rose-100'
                      }`}
                    >
                      {inv.isAvailable ? 'Active' : 'Unavailable'}
                    </button>
                  </td>
                  <td className="px-8 py-7 text-center">
                    <div className="flex flex-col items-center">
                      <span className={`text-xl font-black ${getDutyCount(inv.id) === 0 ? 'text-rose-500' : 'text-slate-900'}`}>{getDutyCount(inv.id)}</span>
                      <span className="text-[8px] font-black uppercase opacity-40 tracking-widest">Assignments</span>
                    </div>
                  </td>
                  <td className="px-10 py-7 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => { setEditingId(inv.id); setFormData({ ...inv } as any); window.scrollTo({top:0, behavior:'smooth'}); }} className="w-10 h-10 flex items-center justify-center text-indigo-600 bg-indigo-50 hover:bg-indigo-600 hover:text-white rounded-xl transition-all shadow-sm"><i className="fas fa-user-edit"></i></button>
                      <button onClick={() => handleDelete(inv.id, inv.name)} className="w-10 h-10 flex items-center justify-center text-rose-500 bg-rose-50 hover:bg-rose-600 hover:text-white rounded-xl transition-all shadow-sm"><i className="fas fa-user-slash"></i></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default InvigilatorManagement;
