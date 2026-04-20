
import React, { useState } from 'react';
import { User, Student, Invigilator } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
  students: Student[];
  staff: Invigilator[];
}

type LoginRole = 'admin' | 'staff' | 'student';

const Login: React.FC<LoginProps> = ({ onLogin, students, staff }) => {
  const [selectedRole, setSelectedRole] = useState<LoginRole>('staff');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    await new Promise(resolve => setTimeout(resolve, 800));

    if (selectedRole === 'student') {
      const student = students.find(s => s.rollNumber.toLowerCase() === identifier.toLowerCase());
      if (student && password === student.password) { 
        onLogin({ id: student.id, name: student.name, role: 'student', email: `${student.rollNumber}@edu.com` });
      } else {
        setError(student ? 'Incorrect password.' : 'Student roll number not found.');
        setIsLoading(false);
      }
    } else if (selectedRole === 'staff') {
      const member = staff.find(s => s.email.toLowerCase() === email.toLowerCase());
      if (member && (password === 'staff123')) {
        onLogin({ 
          id: member.id, 
          name: member.name, 
          role: 'staff', 
          email: member.email,
          handlingSubjectCode: member.handlingSubjectCode,
          section: member.assignedSection,
          designation: member.designation,
          isHOD: member.designation === 'HOD'
        });
      } else {
        setError(member ? 'Incorrect password. Try staff123' : 'Staff email not found.');
        setIsLoading(false);
      }
    } else {
      if (email === 'admin@edu.com' && password === 'admin123') {
        onLogin({ id: 'a1', name: 'System Admin', role: 'admin', email: 'admin@edu.com' });
      } else {
        setError('Invalid Admin credentials.');
        setIsLoading(false);
      }
    }
  };

  const roles: { id: LoginRole; label: string; icon: string; color: string }[] = [
    { id: 'admin', label: 'Administrator', icon: 'fa-user-shield', color: 'from-rose-500 to-rose-700' },
    { id: 'staff', label: 'Faculty / Staff', icon: 'fa-user-tie', color: 'from-blue-600 to-indigo-700' },
    { id: 'student', label: 'Student Portal', icon: 'fa-user-graduate', color: 'from-emerald-500 to-teal-600' },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4 md:p-8 font-sans">
      <div className="w-full max-w-5xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col md:flex-row border border-slate-200">
        <div className={`hidden md:flex flex-col justify-between p-12 bg-gradient-to-br transition-all duration-500 text-white w-2/5 ${roles.find(r => r.id === selectedRole)?.color}`}>
          <div>
            <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mb-8 shadow-xl">
              <i className={`fas ${roles.find(r => r.id === selectedRole)?.icon} text-3xl`}></i>
            </div>
            <h2 className="text-4xl font-black leading-tight uppercase">EduExam Cloud</h2>
            <p className="mt-4 text-white/80 text-lg">Official Examination Command & Control Center.</p>
          </div>
        </div>
        <div className="flex-1 p-8 md:p-16 flex flex-col justify-center bg-white">
          <div className="mb-8">
            <h3 className="text-3xl font-bold text-slate-800 tracking-tight">Login Portal</h3>
            <p className="text-slate-400 mt-1">Select your access role</p>
          </div>
          <div className="grid grid-cols-3 gap-2 mb-8">
            {roles.map((role) => (
              <button key={role.id} onClick={() => { setSelectedRole(role.id); setError(''); }} className={`flex flex-col items-center p-3 rounded-2xl border-2 transition-all ${selectedRole === role.id ? `border-blue-500 bg-blue-50 text-blue-800` : 'border-slate-50 bg-slate-50 text-slate-400'}`}>
                <i className={`fas ${role.icon} mb-1`}></i>
                <span className="text-[10px] uppercase font-black tracking-widest">{role.label.split(' ')[0]}</span>
              </button>
            ))}
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 text-xs rounded-xl font-bold animate-shake">{error}</div>}
            {selectedRole === 'student' ? (
              <input type="text" value={identifier} required onChange={(e) => setIdentifier(e.target.value)} className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold" placeholder="Roll Number (e.g. CS202201)" />
            ) : (
              <input type="email" value={email} required onChange={(e) => setEmail(e.target.value)} className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold" placeholder="faculty@edu.com" />
            )}
            <input type="password" value={password} required onChange={(e) => setPassword(e.target.value)} className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold" placeholder="••••••••" />
            <button type="submit" disabled={isLoading} className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-2xl transition-all disabled:opacity-50">
              {isLoading ? 'Processing...' : 'Secure Login'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
