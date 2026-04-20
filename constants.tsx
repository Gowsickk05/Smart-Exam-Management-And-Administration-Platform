
import { Student, Exam, Hall, Invigilator, Result, ExamType, TimetableEntry } from './types';

export const DEPARTMENTS = ['Computer Science'];

export const PERIOD_SLOTS = [
  { id: 1, time: "08:30 - 09:20" },
  { id: 2, time: "09:20 - 10:10" },
  { id: 3, time: "10:10 - 11:00" },
  { id: 4, time: "11:15 - 12:05" },
  { id: 5, time: "12:05 - 12:55" },
  { id: 6, period: 6, time: "01:45 - 02:35" },
  { id: 7, period: 7, time: "02:35 - 03:25" }
];

const ALL_NAMES_RAW = [
  "Abinandhini", "Divya Sri J", "Divyadharshini V", "ABINASH K", "AJAYKUMAR S", 
  "ARUNACHALAM S", "ABINAYASHREE G", "GEETHA S", "GOPIKA B", "ABITHA R", 
  "DIVYA PRIYA M", "HEMALATHA J", "DARSHAN N", "GRISHMA S", "AMRUTHA L", 
  "BOOMIKA N", "CHAITHANYA V", "GAYATHRI P", "ANANTHA KUMAR C", "DHANUSH H", 
  "RAHUL R", "ASHLY ROSE S", "GNANASUBASHREE S", "ASIF A", "BARANIDHARA C", 
  "GOWSICK K", "AYEESHA BEGUM S", "CINITHYA G", "BALAKRISHNAN S", "GOKUL S", 
  "AJAY KANNA A", "DEEPAN PRASATH C", "GOKULRAJ S", "ASHWIN M", 
  "GURURISH G", "GURUPRASANTH S", "Bhavana N", "Divya G", "Harini N", 
  "Barath v", "Gokul R", "Harish kumar B", "DHINAKARAN R", "HARI K", 
  "Diviyesh P", "Dravid P", "Hemachndran D", "DIVYA DHARSNI LM", "FATHIMA ZUHRA AB", 
  "GNANA MURTHY J", "GNANASEKAR K", "DEEPICASREE S", "DEVASHREE J", "HARINI R", 
  "AKBAR E AZAM A", "GOUTHAM E", "CHANDHAN S", "BALASUNDAR S", "CHANDRAMOULEESWARAN S", 
  "HARISH K", "SRINIVASAN B K", "Tamilarsan J", "Thirunavukarasan Y", "Yokeshraj S", 
  "SHALENI K", "SHARVESH PRASATH S", "THASMIA R", "Purushothaman S", "Sanjay S.", 
  "Vasanth V", "Vikram P", "Vimal Raj M", "Premkumar K", "Siva Prakash S", 
  "Udhayakumar S", "Vignesh D", "SUDHARSANA R", "THARVESH FATHIMA A S", "SOWMIYA K", 
  "THANUVIDHYA C", "SABIPRIYA A", "SRUTHIKA.S.", "PRIWANGA.G.", "SUDARSAN S M.", 
  "SATHISH.M", "SEKAR.V", "YESUDAS S", "PRANESH M", "SHANTHI R", "SIVARANJINI K", 
  "SANTHIYA K", "SRINITHI S M", "SURESH KUMAR S", "Rohith N", "Tamilarasan R", 
  "Soundar pandiyan C", "RASHAD AHMED Z", "SAN S", "SANJAY M", "Reshvanth RR", 
  "Siva Sakthi pandiyan M", "Vigneshwarar N", "Srivanan. V", "Vasanth Priyan", 
  "Vikram. S", "SATHISH KUMAR V", "RAISUDEEN Z", "PARASURAMAN G", "PUSHPALATHA B", 
  "SOORIASRI K", "VASANTH S", "Srihari SB", "Raghul C", "Tharun Kumar V", 
  "Rakshith Rao S V", "Sheik Mohammed Ali M", "Vimalesh D", "SAMBATHKUMAR N", 
  "M SIVARAMAN", "THIRUKUMARAN R", "YOGA PRADEEP S", "Shyamsundar C", "INDHUMATHI.M", 
  "KASHMEERA R", "KAVIPRIYA B", "JAIGANESH J", "JAYADHEEP R", "MOHAMMED FAIZAN N", 
  "JAYASRI R", "MUHSEENA B", "NIVIDHA V", "JEENOKANTH G", "MOHAMMED UNAIS N", 
  "LOHIT U", "JEEVA L", "MOHAN RAGAVENDHRA R", "PARTHASARATHI K", "JEEVAN KORE B", 
  "KARTHIKEYAN M", "NITHISHKUMAR M", "JESILYN L", "NANDHITHA S K", "Jeevanandham S", 
  "Kabilan S", "Kaviarasan P", "KUMARAN G L", "JEEVA K", "MUSHARAFF SHERIFF M C", 
  "KARUNYA S", "LAVANYA SREE V", "MARIA SNOWBE S", "KEVIN SINCLAIR CRASTA", "KAMALNATH V", 
  "MONESH S", "KAVINILA J T", "KEERTHANA K", "POORNI T C", "KUSHAAL R", "NANDHISH L", 
  "PAVAN KUMAR S", "LAKSHMI B", "NATHIYA M", "NAVYAA S", "MANOHAR", "MEVIN R", 
  "NANTHA KUMAR G R", "Madhusudhan N", "Nadish M", "Nirmal Kumar K", "MANASADEVI J", 
  "MENAKHA PRIYA N", "PAVITHRA A", "KAVERI SELVAN C", "LALUPRASATH A", "PRAKASH M", 
  "Nisha S", "Janavi CV", "Jenu shakara Fathima AR", "KISHORE K", "PRADEEP KUMAR A", 
  "LOGESH KUMAR G"
];

const FINAL_NAMES_SORTED = [...ALL_NAMES_RAW].sort((a, b) => 
  a.toLowerCase().localeCompare(b.toLowerCase())
);

const createStudentBatch = (names: string[], semester: number, year: string): Student[] => {
  return names.map((name, index) => {
    const studentNum = (index + 1).toString().padStart(3, '0');
    const rollNumber = `CS${year}${studentNum}`;
    const namePart = name.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase();
    const rollPart = rollNumber.slice(-3);
    const password = `${namePart}${rollPart}`;

    let section: 'A' | 'B' | 'C' = 'A';
    if (index >= 65 && index < 130) section = 'B';
    else if (index >= 130) section = 'C';

    return {
      id: `s_cs_sem${semester}_${index}`,
      name: name,
      rollNumber: rollNumber,
      department: 'Computer Science',
      semester: semester,
      section: section,
      password: password
    };
  });
};

export const MOCK_STUDENTS: Student[] = [
  ...createStudentBatch(FINAL_NAMES_SORTED, 8, '2022')
];

const SUBJECTS_8 = [
  { code: 'CS801', name: 'Programming in Python' },
  { code: 'CS802', name: 'Data Structures & Algorithms' },
  { code: 'CS803', name: 'Database Management Systems' },
  { code: 'CS804', name: 'Operating Systems' },
  { code: 'CS805', name: 'Computer Networks' },
  { code: 'CS806', name: 'Software Engineering' }
];

const EXAM_TYPES: ExamType[] = ['CIA 1', 'CIA 2', 'CIA 3', 'Model Exam'];

// Logic for Monday/Saturday scheduling
const getMonSatSchedule = (examCount: number) => {
  const dates: string[] = [];
  let current = new Date();
  while (current.getDay() !== 1) {
    current.setDate(current.getDate() + 1);
  }
  while (dates.length < examCount) {
    const day = current.getDay();
    if (day === 1 || day === 6) { 
      dates.push(current.toISOString().split('T')[0]);
    }
    current.setDate(current.getDate() + 1);
  }
  return dates;
};

export const MOCK_EXAMS: Exam[] = [];
const TOTAL_EXAMS_REQUIRED = SUBJECTS_8.length * EXAM_TYPES.length;
const scheduledDates = getMonSatSchedule(TOTAL_EXAMS_REQUIRED);

let dateIdx = 0;
EXAM_TYPES.forEach((type) => {
  SUBJECTS_8.forEach((sub) => {
    MOCK_EXAMS.push({
      id: `e_sem8_${sub.code}_${type.replace(/\s/g, '')}`,
      subjectCode: sub.code,
      subjectName: sub.name,
      type: type,
      date: scheduledDates[dateIdx++],
      timeSlot: '8:30 AM - 10:20 AM',
      department: 'Computer Science',
      semester: 8
    });
  });
});

export const MOCK_HALLS: Hall[] = [
  { id: 'h1', name: 'CS Lab 1', rows: 5, cols: 6, capacity: 30 },
  { id: 'h2', name: 'CS Lab 2', rows: 4, cols: 5, capacity: 20 },
  { id: 'h3', name: 'Seminar Hall', rows: 6, cols: 6, capacity: 36 },
  { id: 'h4', name: 'Main Auditorium', rows: 10, cols: 15, capacity: 150 },
  { id: 'h5', name: 'Exam Hall 1', rows: 8, cols: 8, capacity: 64 },
];

export const MOCK_INVIGILATORS: Invigilator[] = [
  // Section A Faculty
  { id: 'i1', name: 'D.M. Vijaya Lakshmi', department: 'Computer Science', email: 'vijayalakshmi@edu.com', isAvailable: true, handlingSubjectCode: 'CS801', assignedSection: 'A' },
  { id: 'i2', name: 'M. Malathi', department: 'Computer Science', email: 'malathi@edu.com', isAvailable: true, handlingSubjectCode: 'CS802', assignedSection: 'A' },
  { id: 'i3', name: 'T. Vinothini', department: 'Computer Science', email: 'vinothini@edu.com', isAvailable: true, handlingSubjectCode: 'CS803', assignedSection: 'A' },
  { id: 'i4', name: 'K. Kavitha', department: 'Computer Science', email: 'kavitha@edu.com', isAvailable: true, handlingSubjectCode: 'CS804', assignedSection: 'A' },
  { id: 'i5', name: 'G. Fathima', department: 'Computer Science', email: 'fathima@edu.com', isAvailable: true, designation: 'HOD', handlingSubjectCode: 'CS805', assignedSection: 'A' },
  { id: 'i6', name: 'A. Xavier Mary', department: 'Computer Science', email: 'xaviermary@edu.com', isAvailable: true, handlingSubjectCode: 'CS806', assignedSection: 'A' },
  // Section B Faculty
  { id: 'i7', name: 'E. Goma', department: 'Computer Science', email: 'goma@edu.com', isAvailable: true, handlingSubjectCode: 'CS801', assignedSection: 'B' },
  { id: 'i8', name: 'K. Yazhini', department: 'Computer Science', email: 'yazhini@edu.com', isAvailable: true, handlingSubjectCode: 'CS802', assignedSection: 'B' },
  { id: 'i9', name: 'DhanaLakshmi', department: 'Computer Science', email: 'dhanalakshmi@edu.com', isAvailable: true, handlingSubjectCode: 'CS803', assignedSection: 'B' },
  { id: 'i10', name: 'V. Meena', department: 'Computer Science', email: 'meenav@edu.com', isAvailable: true, handlingSubjectCode: 'CS804', assignedSection: 'B' },
  { id: 'i11', name: 'R. Vikram', department: 'Computer Science', email: 'vikram@edu.com', isAvailable: true, handlingSubjectCode: 'CS805', assignedSection: 'B' },
  { id: 'i12', name: 'R. Vijayalakshmi', department: 'Computer Science', email: 'rvijayalakshmi@edu.com', isAvailable: true, handlingSubjectCode: 'CS806', assignedSection: 'B' },
  // Section C Faculty
  { id: 'i13', name: 'K. Tamil Selvi', department: 'Computer Science', email: 'tamilselvi@edu.com', isAvailable: true, handlingSubjectCode: 'CS801', assignedSection: 'C' },
  { id: 'i14', name: 'A. Lavanya', department: 'Computer Science', email: 'lavanya@edu.com', isAvailable: true, handlingSubjectCode: 'CS802', assignedSection: 'C' },
  { id: 'i15', name: 'S. Vinoth Kumar', department: 'Computer Science', email: 'vinothkumar@edu.com', isAvailable: true, handlingSubjectCode: 'CS803', assignedSection: 'C' },
  { id: 'i16', name: 'S. Kavitha', department: 'Computer Science', email: 'skavitha@edu.com', isAvailable: true, handlingSubjectCode: 'CS804', assignedSection: 'C' },
  { id: 'i17', name: 'C. Akshaya', department: 'Computer Science', email: 'akshaya@edu.com', isAvailable: true, handlingSubjectCode: 'CS805', assignedSection: 'C' }
];

// Generate Academic Time Table with coverage for ALL subjects per day
export const MOCK_TIMETABLE: TimetableEntry[] = [];
const DAYS: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[] = 
  ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SECTIONS: ('A' | 'B' | 'C')[] = ['A', 'B', 'C'];

DAYS.forEach((day, dayIdx) => {
  const isSaturday = day === 'Saturday';
  const isMonday = day === 'Monday';
  const dayPeriods = isSaturday ? [1, 2, 3, 4] : [1, 2, 3, 4, 5, 6, 7];
  
  dayPeriods.forEach((period) => {
    // REQUISITION: Reserve Monday/Saturday Periods 1-2 for assessment slots
    if ((isMonday || isSaturday) && (period === 1 || period === 2)) return;

    SECTIONS.forEach((section, secIdx) => {
      // Deterministically cycle through all 6 subjects (CS801 to CS806)
      // The offset ensures different sections don't have the same subject in the same period
      // and that each day starts with a different subject rotation.
      const subjectIndex = (dayIdx + (period - 1) + (secIdx * 2)) % SUBJECTS_8.length;
      const sub = SUBJECTS_8[subjectIndex];
      
      // Select the specific teacher for this subject and section
      const staff = MOCK_INVIGILATORS.find(i => 
        i.handlingSubjectCode === sub.code && i.assignedSection === section
      ) || MOCK_INVIGILATORS.find(i => i.assignedSection === section) || MOCK_INVIGILATORS[0];

      MOCK_TIMETABLE.push({
        id: `tt_${section}_${day}_${period}`,
        teacherId: staff.id,
        day,
        period,
        subjectCode: sub.code,
        subjectName: sub.name,
        room: `CR-0${SECTIONS.indexOf(section) + 1}`,
        section
      });
    });
  });
});

export const MOCK_RESULTS: Result[] = [];
MOCK_STUDENTS.forEach(student => {
  const rollInt = parseInt(student.rollNumber.slice(-3)) || 0;
  MOCK_EXAMS.filter(ex => ex.semester === student.semester).forEach((exam) => {
    const seed = rollInt + exam.subjectCode.charCodeAt(4) + exam.type.charCodeAt(4);
    const baseMark = 68 + (seed % 28);
    const finalMark = Math.min(100, Math.max(0, baseMark));
    MOCK_RESULTS.push({
      id: `r_${student.id}_${exam.id}`,
      studentId: student.id,
      examId: exam.id,
      marks: finalMark,
      status: finalMark >= 40 ? 'Pass' : 'Fail'
    });
  });
});
