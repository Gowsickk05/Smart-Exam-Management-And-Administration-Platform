
import React, { useState, useEffect, useCallback } from 'react';
import { ViewType, User, Student, Invigilator, Result, ScheduleEntry, HallTicket, AppNotification, LeaveRequest, Exam, Hall } from './types';
import Dashboard from './components/Dashboard';
import ExamList from './components/ExamList';
import SeatingMatrix from './components/SeatingMatrix';
import AiAssistant from './components/AiAssistant';
import StudentManagement from './components/StudentManagement';
import InvigilatorManagement from './components/InvigilatorManagement';
import ResultsManagement from './components/ResultsManagement';
import DutyAllocation from './components/DutyAllocation';
import HallTicketManagement from './components/HallTicketManagement';
import HallTicketView from './components/HallTicketView';
import DataCenter from './components/DataCenter';
import Login from './components/Login';
import TeacherTimetable from './components/TeacherTimetable';
import ClassTimetable from './components/ClassTimetable';
import LeaveManagement from './components/LeaveManagement';
import { api } from './services/api';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeView, setActiveView] = useState<ViewType>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const [students, setStudents] = useState<Student[]>([]);
  const [invigilators, setInvigilators] = useState<Invigilator[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [hallTickets, setHallTickets] = useState<HallTicket[]>([]);
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [halls, setHalls] = useState<Hall[]>([]);

  // Sync with Mongo-backed API (single source of truth).
  // If database is empty, we seed once with the existing default dataset.
  useEffect(() => {
    let cancelled = false;

    const syncBackend = async () => {
      try {
        const [
          studentsData,
          staffData,
          resultsData,
          schedulesData,
          hallTicketsData,
          leavesData,
          notificationsData,
          examsData,
          hallsData,
        ] = await Promise.all([
          api.fetchStudents(),
          api.fetchStaff(),
          api.fetchResults(),
          api.fetchSchedules(),
          api.fetchHallTickets(),
          api.fetchLeaves(),
          api.fetchNotifications(),
          api.fetchExams(),
          api.fetchHalls(),
        ]);

        const shouldBootstrap =
          studentsData.length === 0 ||
          staffData.length === 0 ||
          examsData.length === 0 ||
          hallsData.length === 0;

        if (shouldBootstrap) {
          await api.bootstrapFromMocks();
          const [
            seededStudents,
            seededStaff,
            seededResults,
            seededSchedules,
            seededHallTickets,
            seededLeaves,
            seededNotifications,
            seededExams,
            seededHalls,
          ] = await Promise.all([
            api.fetchStudents(),
            api.fetchStaff(),
            api.fetchResults(),
            api.fetchSchedules(),
            api.fetchHallTickets(),
            api.fetchLeaves(),
            api.fetchNotifications(),
            api.fetchExams(),
            api.fetchHalls(),
          ]);

          if (cancelled) return;
          setStudents(seededStudents);
          setInvigilators(seededStaff);
          setResults(seededResults);
          setSchedules(seededSchedules);
          setHallTickets(seededHallTickets);
          setLeaves(seededLeaves);
          setNotifications(seededNotifications);
          setExams(seededExams);
          setHalls(seededHalls);
          return;
        }

        if (cancelled) return;
        setStudents(studentsData);
        setInvigilators(staffData);
        setResults(resultsData);
        setSchedules(schedulesData);
        setHallTickets(hallTicketsData);
        setLeaves(leavesData);
        setNotifications(notificationsData);
        setExams(examsData);
        setHalls(hallsData);
      } catch (error) {
        console.error('Backend sync failed; UI will remain empty until API is reachable.', error);
      }
    };

    syncBackend();

    return () => {
      cancelled = true;
    };
  }, []);

  const performGlobalReallocation = useCallback(() => {
    const allNewSchedules: ScheduleEntry[] = [];
    const activePool = invigilators.filter(
      inv => inv.isAvailable && inv.designation !== 'Head of the Department'
    );
    if (activePool.length === 0 || students.length === 0) return;

    const workload: Record<string, number> = {};
    activePool.forEach(s => workload[s.id] = 0);

    const examsToProcess = exams.filter(e => students.some(s => s.semester === e.semester));

    examsToProcess.forEach(exam => {
      let studentOffset = 0;
      const examCandidates = students.filter(s => s.semester === exam.semester && s.department === exam.department);
      const shuffledCandidates = [...examCandidates].sort((a, b) => a.rollNumber.localeCompare(b.rollNumber));

      halls.forEach(hall => {
        const remainingStudents = shuffledCandidates.length - studentOffset;
        if (remainingStudents <= 0) return;

        const assignedCount = Math.min(hall.capacity, remainingStudents);
        const studentBatch = shuffledCandidates.slice(studentOffset, studentOffset + assignedCount).map(s => s.rollNumber);
        studentOffset += assignedCount;

        const staffRequired = hall.name === 'Main Auditorium' ? 3 : 1;

        for (let i = 0; i < staffRequired; i++) {
          const sortedPool = [...activePool].sort((a, b) => (workload[a.id] || 0) - (workload[b.id] || 0));
          const staff = sortedPool[0];
          if (!staff) continue;
          const staffId = staff.id;
          workload[staffId] = (workload[staffId] || 0) + 1;

          allNewSchedules.push({
            id: `sch_${exam.id}_${hall.id}_${i}_${Math.random().toString(36).substr(2, 6)}`,
            examId: exam.id,
            hallId: hall.id,
            invigilatorId: staffId,
            students: studentBatch
          });
        }
      });
    });
    
    setSchedules(allNewSchedules);
    // persist to MongoDB
    void api.replaceSchedules(allNewSchedules).catch((err) => {
      console.error('Failed to persist schedules to backend', err);
    });
  }, [students, invigilators, exams, halls]);

  useEffect(() => {
    if (schedules.length === 0 && students.length > 0) {
      performGlobalReallocation();
    }
  }, [schedules.length, students.length, performGlobalReallocation]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setActiveView(user.role === 'student' ? 'seating' : 'dashboard');
  };

  const handleLogout = () => { setCurrentUser(null); setIsNotifOpen(false); };

  if (!currentUser) {
    return <Login onLogin={handleLogin} students={students} staff={invigilators} />;
  }

  const allNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'fa-chart-pie', roles: ['admin', 'staff'] },
    { id: 'students', label: 'Students', icon: 'fa-user-graduate', roles: ['admin'] },
    { id: 'invigilators', label: 'Faculty Registry', icon: 'fa-user-tie', roles: ['admin', 'staff'] },
    { id: 'leaves', label: 'Leave Portal', icon: 'fa-envelope-open', roles: ['admin', 'staff'] },
    { id: 'timetable', label: 'Daily Schedule', icon: 'fa-clock-rotate-left', roles: ['admin', 'staff', 'student'] },
    { id: 'exams', label: 'Exam Timetable', icon: 'fa-calendar-alt', roles: ['admin', 'staff', 'student'] },
    { id: 'seating', label: 'Seating Plan', icon: 'fa-th', roles: ['admin', 'staff', 'student'] },
    { id: 'hall-tickets', label: 'Hall Tickets', icon: 'fa-id-card', roles: ['admin', 'student'] },
    { id: 'duties', label: 'Duty Allocation', icon: 'fa-user-shield', roles: ['admin', 'staff'] },
    { id: 'results', label: 'Results', icon: 'fa-poll', roles: ['admin', 'staff', 'student'] },
    { id: 'data-center', label: 'Data Center', icon: 'fa-database', roles: ['admin'] },
  ];

  const filteredNavItems = allNavItems.filter(item => item.roles.includes(currentUser.role));
  const userNotifs = notifications.filter(n => n.userId === currentUser.id);

  const renderContent = () => {
    switch (activeView) {
      case 'dashboard': return <Dashboard students={students} invigilators={invigilators} schedules={schedules} notifications={userNotifs} currentUser={currentUser} exams={exams} halls={halls} onNavigate={setActiveView} />;
      case 'students': return <StudentManagement students={students} setStudents={setStudents} />;
      case 'invigilators': return <InvigilatorManagement invigilators={invigilators} setInvigilators={setInvigilators} schedules={schedules} setSchedules={setSchedules} onReallocate={performGlobalReallocation} />;
      case 'timetable': 
        return currentUser.role === 'staff' 
          ? <TeacherTimetable currentUser={currentUser} invigilators={invigilators} schedules={schedules} exams={exams} />
          : <ClassTimetable currentUser={currentUser} invigilators={invigilators} exams={exams} />;
      case 'leaves': return <LeaveManagement currentUser={currentUser} leaves={leaves} setLeaves={setLeaves} invigilators={invigilators} setInvigilators={setInvigilators} setNotifications={setNotifications} />;
      case 'exams': return <ExamList exams={exams} halls={halls} />;
      case 'seating': return <SeatingMatrix students={students} currentUser={currentUser} schedules={schedules} setSchedules={setSchedules} exams={exams} halls={halls} />;
      case 'hall-tickets': return currentUser.role === 'admin' ? <HallTicketManagement students={students} hallTickets={hallTickets} setHallTickets={setHallTickets} /> : <HallTicketView currentUser={currentUser} students={students} hallTickets={hallTickets} schedules={schedules} exams={exams} halls={halls} />;
      case 'duties': return <DutyAllocation currentUser={currentUser} invigilators={invigilators} schedules={schedules} setSchedules={setSchedules} onSync={performGlobalReallocation} notifications={notifications} exams={exams} halls={halls} />;
      case 'results': return <ResultsManagement currentUser={currentUser} results={results} setResults={setResults} students={students} schedules={schedules} exams={exams} />;
      case 'data-center': return <DataCenter students={students} setStudents={setStudents} invigilators={invigilators} setInvigilators={setInvigilators} results={results} setResults={setResults} schedules={schedules} setSchedules={setSchedules} exams={exams} />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 font-sans">
      <aside className={`${isSidebarOpen ? 'w-64' : 'w-20'} transition-all duration-300 bg-slate-900 text-slate-300 flex flex-col fixed inset-y-0 z-50 shadow-2xl`}>
        <div className="p-6 flex items-center space-x-3 text-white border-b border-white/5">
          <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-blue-500/20"><i className="fas fa-graduation-cap"></i></div>
          {isSidebarOpen && <span className="font-bold text-lg tracking-tight">EduExam</span>}
        </div>
        <nav className="flex-1 mt-6 px-3 space-y-1 overflow-y-auto">
          {filteredNavItems.map((item) => (
            <button key={item.id} onClick={() => setActiveView(item.id as ViewType)} className={`w-full flex items-center p-3 rounded-lg transition-all ${activeView === item.id ? 'bg-blue-600 text-white shadow-lg' : 'hover:bg-slate-800 hover:text-white'}`}>
              <i className={`fas ${item.icon} w-6 text-center`}></i>
              {isSidebarOpen && <span className="ml-3 font-medium">{item.label}</span>}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-800">
          <button onClick={handleLogout} className="w-full flex items-center p-2 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors">
            <i className="fas fa-sign-out-alt w-6 text-center"></i>
            {isSidebarOpen && <span className="ml-3 text-sm">Logout</span>}
          </button>
        </div>
      </aside>

      <main className={`flex-1 transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'}`}>
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 text-slate-400 hover:text-slate-900 transition-colors"><i className="fas fa-bars"></i></button>
            <h1 className="text-sm font-semibold text-slate-400 uppercase tracking-widest">{allNavItems.find(i => i.id === activeView)?.label || 'Portal'}</h1>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-black text-slate-900 uppercase">{currentUser.name}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{currentUser.isHOD ? 'HOD' : currentUser.role}</p>
            </div>
            <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name)}&background=random`} alt="Avatar" className="w-8 h-8 rounded-full border border-slate-200" />
          </div>
        </header>
        <div className="p-8 max-w-7xl mx-auto">{renderContent()}</div>
      </main>
    </div>
  );
};

export default App;
