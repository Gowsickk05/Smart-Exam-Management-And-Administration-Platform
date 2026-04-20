
import React, { useState, useMemo, useEffect } from 'react';
import { User, LeaveRequest, Invigilator, LeaveType, LeaveStatus, AppNotification } from '../types';
import { api } from '../services/api';

interface LeaveManagementProps {
  currentUser: User;
  leaves: LeaveRequest[];
  setLeaves: React.Dispatch<React.SetStateAction<LeaveRequest[]>>;
  invigilators: Invigilator[];
  setInvigilators: React.Dispatch<React.SetStateAction<Invigilator[]>>;
  setNotifications: React.Dispatch<React.SetStateAction<AppNotification[]>>;
}

const LeaveManagement: React.FC<LeaveManagementProps> = ({ 
  currentUser, leaves, setLeaves, invigilators, setInvigilators, setNotifications 
}) => {
  const [formData, setFormData] = useState({
    type: 'Casual' as LeaveType,
    startDate: '',
    endDate: '',
    reason: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'apply' | 'history' | 'manage'>('apply');

  // Logic: HOD manages, Admin oversees, Faculty applies
  const isHOD = currentUser.isHOD;
  const isAdmin = currentUser.role === 'admin';

  useEffect(() => {
    if (isHOD && activeTab === 'apply') {
      setActiveTab('manage');
    } else if (isAdmin && activeTab === 'apply') {
      setActiveTab('history'); // History serves as oversight for admin
    }
  }, [isHOD, isAdmin]);

  const myLeaves = useMemo(() => {
    if (isAdmin) return [...leaves].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
    return leaves.filter(l => l.staffId === currentUser.id).sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  }, [leaves, currentUser.id, isAdmin]);

  const pendingLeaves = useMemo(() => 
    leaves.filter(l => l.status === 'pending').sort((a, b) => a.appliedAt.localeCompare(b.appliedAt)),
  [leaves]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (new Date(formData.startDate) > new Date(formData.endDate)) {
      alert("Start date cannot be after end date.");
      return;
    }

    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 200));

    const newRequest: LeaveRequest = {
      id: `leave_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      staffId: currentUser.id,
      staffName: currentUser.name,
      type: formData.type,
      startDate: formData.startDate,
      endDate: formData.endDate,
      reason: formData.reason,
      status: 'pending',
      appliedAt: new Date().toISOString()
    };

    try {
      const saved = await api.createLeave(newRequest);
      setLeaves(prev => [saved, ...prev]);
      setFormData({ type: 'Casual', startDate: '', endDate: '', reason: '' });
      setActiveTab('history');
    } catch (err) {
      console.error('Failed to apply leave', err);
      alert('Failed to submit leave request to database.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (leaveId: string, newStatus: LeaveStatus) => {
    const leave = leaves.find(l => l.id === leaveId);
    if (!leave) return;

    try {
      const saved = await api.updateLeave(leaveId, { status: newStatus });
      setLeaves(prev => prev.map(l => l.id === leaveId ? { ...l, ...saved } : l));

      if (newStatus === 'approved') {
        await api.updateStaff(leave.staffId, { isAvailable: false });
        setInvigilators(prev => prev.map(inv =>
          inv.id === leave.staffId ? { ...inv, isAvailable: false } : inv
        ));
      }

      const newNotif: AppNotification = {
        id: `notif_leave_${Date.now()}`,
        userId: leave.staffId,
        title: `Leave Request ${newStatus.toUpperCase()}`,
        message: `Your ${leave.type} leave request from ${leave.startDate} to ${leave.endDate} has been ${newStatus} by HOD ${currentUser.name}.`,
        type: 'leave_update',
        date: new Date().toISOString(),
        isRead: false,
        priority: newStatus === 'approved' ? 'high' : 'low'
      };
      const savedNotif = await api.createNotification(newNotif);
      setNotifications(prev => [savedNotif, ...prev]);
    } catch (err) {
      console.error('Failed to change leave status', err);
      alert('Failed to update leave status in database.');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn font-sans pb-12">
      <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm flex flex-col xl:flex-row justify-between items-start xl:items-center gap-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
        <div className="relative z-10">
           <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase leading-none">Leave Portal</h2>
           <p className="text-slate-500 text-sm font-medium mt-1">Staff attendance and absence coordination</p>
        </div>
        
        <div className="flex bg-slate-50 p-1.5 rounded-2xl border border-slate-200 gap-1 relative z-10">
           {(isHOD || isAdmin) && (
             <button 
               onClick={() => setActiveTab('manage')}
               className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'manage' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-900'}`}
             >
               {isHOD ? `Manage (${pendingLeaves.length})` : 'Oversight Center'}
             </button>
           )}
           {currentUser.role === 'staff' && !isHOD && (
             <button 
               onClick={() => setActiveTab('apply')}
               className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'apply' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-900'}`}
             >
               Apply Leave
             </button>
           )}
           <button 
             onClick={() => setActiveTab('history')}
             className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'history' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-900'}`}
           >
             {isAdmin ? 'Leave Registry' : 'My History'}
           </button>
        </div>
      </div>

      {activeTab === 'manage' && (isHOD || isAdmin) && (
        <div className="bg-white rounded-[3.5rem] shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-slate-900 px-12 py-10 text-white flex justify-between items-center">
             <div>
                <h3 className="text-xl font-black uppercase tracking-[0.2em] leading-none">{isHOD ? 'HOD Command Center' : 'Administrative Oversight'}</h3>
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mt-2">{isHOD ? 'Departmental Absence Approvals' : 'System Wide Attendance Logs'}</p>
             </div>
             <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-xl">
                <i className={`fas ${isHOD ? 'fa-shield-halved' : 'fa-clipboard-list'} text-blue-400`}></i>
             </div>
          </div>
          <div className="overflow-x-auto">
             <table className="w-full text-left">
               <thead>
                 <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                   <th className="px-12 py-6">Faculty Member</th>
                   <th className="px-8 py-6">Leave Detail</th>
                   <th className="px-8 py-6">Duration</th>
                   <th className="px-12 py-6 text-right">{isHOD ? 'Approval Actions' : 'Current Status'}</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-slate-50">
                 {pendingLeaves.length > 0 ? pendingLeaves.map(leave => (
                   <tr key={leave.id} className="hover:bg-slate-50 transition-all group">
                     <td className="px-12 py-8">
                       <div className="text-sm font-black text-slate-900 uppercase tracking-tight">{leave.staffName}</div>
                       <div className="text-[10px] text-slate-400 font-bold mt-1">Applied: {new Date(leave.appliedAt).toLocaleDateString()}</div>
                     </td>
                     <td className="px-8 py-8">
                        <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border border-blue-100">{leave.type}</span>
                        <p className="text-xs text-slate-500 mt-2 font-medium leading-relaxed max-w-xs">{leave.reason}</p>
                     </td>
                     <td className="px-8 py-8">
                        <div className="text-[11px] font-black text-slate-900">{leave.startDate}</div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase mt-1">to {leave.endDate}</div>
                     </td>
                     <td className="px-12 py-8 text-right">
                        {isHOD ? (
                           <div className="flex justify-end gap-3">
                              <button 
                                onClick={() => handleStatusChange(leave.id, 'rejected')}
                                className="px-6 py-2.5 bg-rose-50 text-rose-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-600 hover:text-white transition-all shadow-sm"
                              >
                                Reject
                              </button>
                              <button 
                                onClick={() => handleStatusChange(leave.id, 'approved')}
                                className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg"
                              >
                                Approve
                              </button>
                           </div>
                        ) : (
                           <span className="px-4 py-1.5 bg-amber-50 text-amber-600 rounded-xl text-[9px] font-black uppercase tracking-widest border border-amber-100">Pending HOD</span>
                        )}
                     </td>
                   </tr>
                 )) : (
                   <tr>
                     <td colSpan={4} className="px-12 py-20 text-center opacity-30 italic">
                        <i className="fas fa-check-double text-4xl mb-4"></i>
                        <p className="text-xs font-black uppercase tracking-widest">No pending requests for review</p>
                     </td>
                   </tr>
                 )}
               </tbody>
             </table>
          </div>
        </div>
      )}

      {activeTab === 'apply' && currentUser.role === 'staff' && !isHOD && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
           <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm">
              <h3 className="text-xl font-black uppercase tracking-tighter mb-8 text-slate-900">Application Form</h3>
              <form onSubmit={handleApply} className="space-y-6">
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Leave Category</label>
                       <select 
                         className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold text-sm cursor-pointer"
                         value={formData.type}
                         onChange={e => setFormData({...formData, type: e.target.value as LeaveType})}
                       >
                          <option value="Casual">Casual Leave</option>
                          <option value="Sick">Sick Leave</option>
                          <option value="On Duty">On Duty (OD)</option>
                          <option value="Personal">Personal Leave</option>
                       </select>
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Today's Date</label>
                       <div className="w-full px-5 py-4 bg-slate-100 border border-slate-200 rounded-2xl font-bold text-sm text-slate-500">
                          {new Date().toLocaleDateString()}
                       </div>
                    </div>
                 </div>

                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Commencement Date</label>
                       <input 
                         required type="date"
                         className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold text-sm"
                         value={formData.startDate}
                         onChange={e => setFormData({...formData, startDate: e.target.value})}
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Conclusion Date</label>
                       <input 
                         required type="date"
                         className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold text-sm"
                         value={formData.endDate}
                         onChange={e => setFormData({...formData, endDate: e.target.value})}
                       />
                    </div>
                 </div>

                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Reason for Absence</label>
                    <textarea 
                      required placeholder="Provide a brief explanation..."
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-medium text-sm min-h-[120px] focus:ring-4 focus:ring-indigo-500/5 transition-all"
                      value={formData.reason}
                      onChange={e => setFormData({...formData, reason: e.target.value})}
                    />
                 </div>

                 <button 
                   type="submit" 
                   disabled={isSubmitting}
                   className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs tracking-[0.2em] shadow-xl hover:bg-black transition-all active:scale-[0.98] disabled:opacity-50"
                 >
                    {isSubmitting ? 'Submitting Registry...' : 'Submit to HOD'}
                 </button>
              </form>
           </div>

           <div className="space-y-6">
              <div className="bg-slate-900 p-10 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl -mr-24 -mt-24"></div>
                 <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-indigo-400 mb-6">Leave Eligibility</h4>
                 <div className="space-y-6">
                    <div className="flex justify-between items-center border-b border-white/5 pb-4">
                       <span className="text-xs font-bold opacity-60">Casual Leaves Left</span>
                       <span className="text-2xl font-black">12 <span className="text-[10px] opacity-30">/ 15</span></span>
                    </div>
                    <div className="flex justify-between items-center border-b border-white/5 pb-4">
                       <span className="text-xs font-bold opacity-60">Sick Leaves Left</span>
                       <span className="text-2xl font-black text-emerald-400">08 <span className="text-[10px] opacity-30 text-white">/ 10</span></span>
                    </div>
                    <div className="flex justify-between items-center">
                       <span className="text-xs font-bold opacity-60">On-Duty Provision</span>
                       <span className="text-xs font-black uppercase tracking-widest bg-white/10 px-3 py-1 rounded">Institutional Cap</span>
                    </div>
                 </div>
              </div>

              <div className="bg-indigo-50 p-10 rounded-[3rem] border border-indigo-100">
                 <div className="flex items-center gap-4 mb-4">
                    <div className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-lg">
                       <i className="fas fa-info-circle"></i>
                    </div>
                    <h4 className="font-black text-indigo-900 uppercase text-xs tracking-widest">Protocol Notice</h4>
                 </div>
                 <p className="text-indigo-900/60 text-xs font-bold leading-relaxed">
                   All leave applications must be submitted at least 48 hours prior to the requested commencement, except for medical emergencies. Approval status is determined strictly by the Head of Department.
                 </p>
              </div>
           </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="bg-white rounded-[3rem] shadow-sm border border-slate-200 overflow-hidden">
           <div className="p-8 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-900">{isAdmin ? 'Institutional Leave Registry' : 'Personal Leave History'}</h3>
              {isAdmin && <span className="px-3 py-1 bg-indigo-600 text-white text-[9px] font-black uppercase tracking-widest rounded-lg">Audit Mode</span>}
           </div>
           <div className="overflow-x-auto">
              <table className="w-full text-left">
                 <thead>
                    <tr className="text-[9px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                       <th className="px-10 py-5">Applied On</th>
                       {isAdmin && <th className="px-8 py-5">Faculty</th>}
                       <th className="px-8 py-5">Type</th>
                       <th className="px-8 py-5">Timeline</th>
                       <th className="px-10 py-5 text-right">Approval Status</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-50">
                    {myLeaves.length > 0 ? myLeaves.map(l => (
                       <tr key={l.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-10 py-6 text-[11px] font-bold text-slate-500">
                             {new Date(l.appliedAt).toLocaleString()}
                          </td>
                          {isAdmin && (
                            <td className="px-8 py-6">
                              <div className="text-xs font-black text-slate-900 uppercase">{l.staffName}</div>
                            </td>
                          )}
                          <td className="px-8 py-6">
                             <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[9px] font-black uppercase tracking-widest">{l.type}</span>
                          </td>
                          <td className="px-8 py-6">
                             <div className="text-[11px] font-black text-slate-900">{l.startDate}</div>
                             <div className="text-[10px] font-bold text-slate-400 uppercase">to {l.endDate}</div>
                          </td>
                          <td className="px-10 py-6 text-right">
                             <span className={`px-5 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest border shadow-sm ${
                                l.status === 'approved' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                l.status === 'rejected' ? 'bg-rose-50 text-rose-600 border-rose-100' :
                                'bg-amber-50 text-amber-600 border-amber-100'
                             }`}>
                                {l.status}
                             </span>
                          </td>
                       </tr>
                    )) : (
                       <tr>
                          <td colSpan={isAdmin ? 5 : 4} className="px-10 py-20 text-center opacity-20">
                             <p className="text-xs font-black uppercase tracking-widest">No prior leave records found</p>
                          </td>
                       </tr>
                    )}
                 </tbody>
              </table>
           </div>
        </div>
      )}
    </div>
  );
};

export default LeaveManagement;
