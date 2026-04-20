
export interface Student {
  id: string;
  name: string;
  rollNumber: string;
  department: string;
  semester: number;
  section: 'A' | 'B' | 'C';
  password?: string;
}

export type ExamType = 'CIA 1' | 'CIA 2' | 'CIA 3' | 'Model Exam';

export interface Exam {
  id: string;
  subjectCode: string;
  subjectName: string;
  type: ExamType;
  date: string;
  timeSlot: string;
  department: string;
  semester: number;
}

export interface TimetableEntry {
  id: string;
  teacherId: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  period: number; // 1 to 7
  subjectCode: string;
  subjectName: string;
  room: string;
  section: 'A' | 'B' | 'C';
}

export interface Hall {
  id: string;
  name: string;
  rows: number;
  cols: number;
  capacity: number;
}

export interface Invigilator {
  id: string;
  name: string;
  department: string;
  email: string;
  isAvailable: boolean;
  designation?: string;
  handlingSubjectCode?: string;
  assignedSection?: 'A' | 'B' | 'C';
  isTutor?: boolean;
}

export interface ScheduleEntry {
  id: string;
  examId: string;
  hallId: string;
  invigilatorId: string;
  students: string[]; 
}

export interface Result {
  id: string;
  studentId: string;
  examId: string;
  marks: number;
  status: 'Pass' | 'Fail' | 'Absent';
}

export interface HallTicket {
  id: string;
  studentId: string;
  issuedAt: string;
  examSeries: string;
  examType: ExamType;
}

export type LeaveStatus = 'pending' | 'approved' | 'rejected';
export type LeaveType = 'Casual' | 'Sick' | 'On Duty' | 'Personal';

export interface LeaveRequest {
  id: string;
  staffId: string;
  staffName: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  appliedAt: string;
  hodComment?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'duty_reminder' | 'system' | 'result' | 'leave_update';
  date: string;
  isRead: boolean;
  priority: 'low' | 'high' | 'urgent';
  channel?: 'email' | 'browser' | 'sms';
  deliveryStatus?: 'queued' | 'sent' | 'failed';
}

export interface User {
  id: string;
  name: string;
  role: 'admin' | 'staff' | 'student';
  email: string;
  handlingSubjectCode?: string;
  section?: 'A' | 'B' | 'C';
  designation?: string;
  isHOD?: boolean;
}

export type ViewType = 'dashboard' | 'exams' | 'halls' | 'duties' | 'seating' | 'results' | 'ai-helper' | 'students' | 'invigilators' | 'hall-tickets' | 'data-center' | 'timetable' | 'leaves';
