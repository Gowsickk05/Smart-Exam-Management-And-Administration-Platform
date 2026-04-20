import {
  Student,
  Invigilator,
  Result,
  ScheduleEntry,
  HallTicket,
  AppNotification,
  LeaveRequest,
  Exam,
  Hall,
} from '../types';
import {
  MOCK_STUDENTS,
  MOCK_INVIGILATORS,
  MOCK_RESULTS,
  MOCK_EXAMS,
  MOCK_HALLS,
} from '../constants';

const API_BASE =
  (import.meta as any).env?.VITE_API_BASE_URL || '/api';

async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    throw new Error(`GET ${path} failed with ${res.status}`);
  }
  return res.json();
}

async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`POST ${path} failed with ${res.status}`);
  }
  return res.json();
}

async function apiPut<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`PUT ${path} failed with ${res.status}`);
  }
  return res.json();
}

async function apiDelete(path: string): Promise<void> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    throw new Error(`DELETE ${path} failed with ${res.status}`);
  }
}

export const api = {
  fetchStudents: () => apiGet<Student[]>('/students'),
  fetchStaff: () => apiGet<Invigilator[]>('/staff'),
  fetchResults: () => apiGet<Result[]>('/results'),
  fetchSchedules: () => apiGet<ScheduleEntry[]>('/schedules'),
  fetchHallTickets: () => apiGet<HallTicket[]>('/hallTickets'),
  fetchLeaves: () => apiGet<LeaveRequest[]>('/leaves'),
  fetchNotifications: () => apiGet<AppNotification[]>('/notifications'),
  fetchExams: () => apiGet<Exam[]>('/exams'),
  fetchHalls: () => apiGet<Hall[]>('/halls'),

  createStudent: (payload: Student) => apiPost<Student>('/students', payload),
  updateStudent: (id: string, patch: Partial<Student>) => apiPut<Student>(`/students/${encodeURIComponent(id)}`, patch),
  deleteStudent: (id: string) => apiDelete(`/students/${encodeURIComponent(id)}`),

  createStaff: (payload: Invigilator) => apiPost<Invigilator>('/staff', payload),
  updateStaff: (id: string, patch: Partial<Invigilator>) => apiPut<Invigilator>(`/staff/${encodeURIComponent(id)}`, patch),
  deleteStaff: (id: string) => apiDelete(`/staff/${encodeURIComponent(id)}`),

  replaceResults: (items: Result[]) => apiPost<Result[]>('/results/batch', items),
  replaceSchedules: (items: ScheduleEntry[]) => apiPost<ScheduleEntry[]>('/schedules/batch', items),
  replaceHallTickets: (items: HallTicket[]) => apiPost<HallTicket[]>('/halltickets/batch', items),
  replaceLeaves: (items: LeaveRequest[]) => apiPost<LeaveRequest[]>('/leaves/batch', items),
  replaceNotifications: (items: AppNotification[]) => apiPost<AppNotification[]>('/notifications/batch', items),

  createResult: (payload: Result) => apiPost<Result>('/results', payload),

  createLeave: (payload: LeaveRequest) => apiPost<LeaveRequest>('/leaves', payload),
  updateLeave: (id: string, patch: Partial<LeaveRequest>) =>
    apiPut<LeaveRequest>(`/leaves/${encodeURIComponent(id)}`, patch),

  createNotification: (payload: AppNotification) =>
    apiPost<AppNotification>('/notifications', payload),

  seed: (payload: {
    students?: Student[];
    staff?: Invigilator[];
    results?: Result[];
    exams?: Exam[];
    halls?: Hall[];
    schedules?: ScheduleEntry[];
    leaves?: LeaveRequest[];
    notifications?: AppNotification[];
    hallTickets?: HallTicket[];
  }) => apiPost<{ message: string; counts: Record<string, number> }>('/seed', payload),

  bootstrap: (payload: {
    students?: Student[];
    staff?: Invigilator[];
    results?: Result[];
    exams?: Exam[];
    halls?: Hall[];
    schedules?: ScheduleEntry[];
    leaves?: LeaveRequest[];
    notifications?: AppNotification[];
    hallTickets?: HallTicket[];
  }) => apiPost<{ message: string; inserted: Record<string, number> }>('/bootstrap', payload),

  /**
   * Seed the MongoDB backend using the existing mock data.
   * The backend /api/seed route will wipe and repopulate the collections.
   */
  seedFromMocks: () =>
    apiPost<{
      message: string;
      counts: Record<string, number>;
    }>('/seed', {
      students: MOCK_STUDENTS,
      staff: MOCK_INVIGILATORS,
      results: MOCK_RESULTS,
      exams: MOCK_EXAMS,
      halls: MOCK_HALLS,
      schedules: [],
      leaves: [],
      notifications: [],
      hallTickets: [],
    }),

  bootstrapFromMocks: () =>
    apiPost<{ message: string; inserted: Record<string, number> }>('/bootstrap', {
      students: MOCK_STUDENTS,
      staff: MOCK_INVIGILATORS,
      results: MOCK_RESULTS,
      exams: MOCK_EXAMS,
      halls: MOCK_HALLS,
      schedules: [],
      leaves: [],
      notifications: [],
      hallTickets: [],
    }),
};

