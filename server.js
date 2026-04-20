
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import bodyParser from 'body-parser';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import connectDB from './config/db.js';
import Student from './models/Student.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
// Ensure JSON request bodies are parsed
app.use(express.json({ limit: '50mb' }));
app.use(bodyParser.json({ limit: '50mb' }));

// Centralised error handler for Mongoose-related errors
const handleMongooseError = (res, err) => {
  if (err?.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation error',
      details: err.errors,
    });
  }

  if (err?.name === 'CastError' && err?.kind === 'ObjectId') {
    return res.status(400).json({
      error: 'Invalid resource identifier',
      details: err.message,
    });
  }

  return res.status(500).json({
    error: 'Internal server error',
    details: err?.message || String(err),
  });
};

// ... (schemas and models remain the same)
const StaffSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    department: { type: String, required: true },
    email: { type: String, required: true },
    isAvailable: { type: Boolean, default: true },
    designation: { type: String },
    handlingSubjectCode: { type: String },
    assignedSection: { type: String },
    isTutor: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const ExamSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    subjectCode: { type: String, required: true },
    subjectName: { type: String, required: true },
    type: { type: String, required: true },
    date: { type: String, required: true },
    timeSlot: { type: String, required: true },
    department: { type: String, required: true },
    semester: { type: Number, required: true },
  },
  { timestamps: true }
);

const HallSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    rows: { type: Number, required: true },
    cols: { type: Number, required: true },
    capacity: { type: Number, required: true },
  },
  { timestamps: true }
);

const ResultSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    studentId: { type: String, required: true },
    examId: { type: String, required: true },
    marks: { type: Number, required: true },
    status: { type: String, required: true },
  },
  { timestamps: true }
);

const ScheduleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    examId: { type: String, required: true },
    hallId: { type: String, required: true },
    invigilatorId: { type: String, required: true },
    students: { type: [String], default: [] },
  },
  { timestamps: true }
);

const LeaveSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    staffId: { type: String, required: true },
    staffName: { type: String, required: true },
    type: { type: String, required: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    reason: { type: String, required: true },
    status: { type: String, required: true },
    appliedAt: { type: String, required: true },
  },
  { timestamps: true }
);

const NotificationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, required: true },
    date: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    priority: { type: String, required: true },
  },
  { timestamps: true }
);

const HallTicketSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    studentId: { type: String, required: true },
    issuedAt: { type: String, required: true },
    examSeries: { type: String, required: true },
    examType: { type: String, required: true },
  },
  { timestamps: true }
);

const Staff = mongoose.model('Staff', StaffSchema);
const Exam = mongoose.model('Exam', ExamSchema);
const Hall = mongoose.model('Hall', HallSchema);
const Result = mongoose.model('Result', ResultSchema);
const Schedule = mongoose.model('Schedule', ScheduleSchema);
const Leave = mongoose.model('Leave', LeaveSchema);
const Notification = mongoose.model('Notification', NotificationSchema);
const HallTicket = mongoose.model('HallTicket', HallTicketSchema);

// Generic API Routes
// Note: 'schedules' collection serves as both Duty Allocation and Seating Plan database
const models = {
  students: Student,
  staff: Staff,
  exams: Exam,
  halls: Hall,
  results: Result,
  schedules: Schedule,
  leaves: Leave,
  notifications: Notification,
  hallTickets: HallTicket,
};

Object.entries(models).forEach(([name, Model]) => {
  const basePath = `/api/${name}`;

  // GET /api/<model> – fetch all documents
  app.get(basePath, async (req, res) => {
    try {
      console.log(`🔍 Fetching from MongoDB: collection=${name}`);
      const data = await Model.find();
      res.json(data);
    } catch (err) {
      handleMongooseError(res, err);
    }
  });

  // GET /api/<model>/:id – fetch by business id
  app.get(`${basePath}/:id`, async (req, res) => {
    try {
      console.log(`🔍 Fetching from MongoDB: collection=${name}, id=${req.params.id}`);
      const doc = await Model.findOne({ id: req.params.id });
      if (!doc) return res.status(404).json({ error: 'Not found' });
      res.json(doc);
    } catch (err) {
      handleMongooseError(res, err);
    }
  });

  // POST /api/students – use new Student(req.body) + save with logging
  if (name === 'students') {
    app.post(basePath, async (req, res) => {
      try {
        console.log('📥 Saving to MongoDB (students):', req.body);
        const student = new Student(req.body);
        const saved = await student.save();
        console.log('✅ Saved student document with _id:', saved._id);
        res.status(201).json(saved);
      } catch (err) {
        console.error('❌ Error saving student:', err);
        handleMongooseError(res, err);
      }
    });
  } else {
    // Default POST handler for other models
    app.post(basePath, async (req, res) => {
      try {
        console.log(`📥 Saving to MongoDB (${name}):`, req.body);
        const doc = new Model(req.body);
        const saved = await doc.save();
        console.log(`✅ Saved ${name} document with _id:`, saved._id);
        res.status(201).json(saved);
      } catch (err) {
        console.error(`❌ Error saving ${name}:`, err);
        handleMongooseError(res, err);
      }
    });
  }

  // PUT /api/<model>/:id – update by business id using .save()
  app.put(`${basePath}/:id`, async (req, res) => {
    try {
      console.log(`✏️ Updating MongoDB: collection=${name}, id=${req.params.id}`, req.body);
      const doc = await Model.findOne({ id: req.params.id });
      if (!doc) return res.status(404).json({ error: 'Not found' });
      Object.assign(doc, req.body);
      const saved = await doc.save();
      res.json(saved);
    } catch (err) {
      console.error(`❌ Error updating ${name}:`, err);
      handleMongooseError(res, err);
    }
  });
  app.post('/api/students', async (req, res) => {
    try {
      console.log('📥 Saving to MongoDB (students):', req.body);
      const student = new Student(req.body);
      const saved = await student.save();            // writes into eduexam_db.students
      res.status(201).json(saved);
    } catch (err) {
      console.error('❌ Error saving student:', err);
      handleMongooseError(res, err);
    }
  });
  app.post(`${basePath}/batch`, async (req, res) => {
    try {
      console.log(
        `📥 Bulk replace in MongoDB: collection=${name}, count=${
          Array.isArray(req.body) ? req.body.length : 'N/A'
        }`
      );
      await Model.deleteMany({});
      const data = await Model.insertMany(req.body);
      res.json(data);
    } catch (err) {
      handleMongooseError(res, err);
    }
  });

  app.delete(`${basePath}/:id`, async (req, res) => {
    try {
      console.log(`🗑️ Deleting from MongoDB: collection=${name}, id=${req.params.id}`);
      const data = await Model.deleteOne({ id: req.params.id });
      res.json(data);
    } catch (err) {
      handleMongooseError(res, err);
    }
  });
});

// Vite middleware for development
if (process.env.NODE_ENV !== 'production') {
  const vite = await createViteServer({
    server: {
      middlewareMode: true,
      hmr: { port: process.env.HMR_PORT ? Number(process.env.HMR_PORT) : 24679 },
    },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  // Production: Serve static files from dist
  app.use(express.static('dist'));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve('dist/index.html'));
  });
}

// Seed Initial Data Endpoint
app.post('/api/seed', async (req, res) => {
  try {
    const {
      students = [],
      staff = [],
      results = [],
      exams = [],
      halls = [],
      schedules = [],
      leaves = [],
      notifications = [],
      hallTickets = [],
    } = req.body || {};
    await Promise.all([
      Student.deleteMany({}), 
      Staff.deleteMany({}), 
      Result.deleteMany({}), 
      Exam.deleteMany({}), 
      Hall.deleteMany({}),
      Schedule.deleteMany({}),
      Leave.deleteMany({}),
      Notification.deleteMany({}),
      HallTicket.deleteMany({}),
    ]);
    
    const results_data = {
      students: await Student.insertMany(students),
      staff: await Staff.insertMany(staff),
      results: await Result.insertMany(results),
      exams: await Exam.insertMany(exams),
      halls: await Hall.insertMany(halls),
      schedules: await Schedule.insertMany(schedules),
      leaves: await Leave.insertMany(leaves),
      notifications: await Notification.insertMany(notifications),
      hallTickets: await HallTicket.insertMany(hallTickets),
    };

    const counts = Object.fromEntries(
      Object.entries(results_data).map(([k, v]) => [k, v.length])
    );
    console.log('✅ Seed migration successful. Insert counts:', counts);

    res.json({
      message: 'Migration Successful',
      counts,
    });
  } catch (err) {
    handleMongooseError(res, err);
  }
});

// Bootstrap endpoint: only inserts into EMPTY collections (no deletes).
app.post('/api/bootstrap', async (req, res) => {
  try {
    const {
      students = [],
      staff = [],
      results = [],
      exams = [],
      halls = [],
      schedules = [],
      leaves = [],
      notifications = [],
      hallTickets = [],
    } = req.body || {};

    const seedIfEmpty = async (Model, items, key) => {
      const existingCount = await Model.estimatedDocumentCount();
      if (existingCount > 0) return { key, inserted: 0, skipped: true };
      if (!Array.isArray(items) || items.length === 0) return { key, inserted: 0, skipped: true };
      const insertedDocs = await Model.insertMany(items);
      return { key, inserted: insertedDocs.length, skipped: false };
    };

    const resultsArr = await Promise.all([
      seedIfEmpty(Student, students, 'students'),
      seedIfEmpty(Staff, staff, 'staff'),
      seedIfEmpty(Result, results, 'results'),
      seedIfEmpty(Exam, exams, 'exams'),
      seedIfEmpty(Hall, halls, 'halls'),
      seedIfEmpty(Schedule, schedules, 'schedules'),
      seedIfEmpty(Leave, leaves, 'leaves'),
      seedIfEmpty(Notification, notifications, 'notifications'),
      seedIfEmpty(HallTicket, hallTickets, 'hallTickets'),
    ]);

    const inserted = Object.fromEntries(resultsArr.map(r => [r.key, r.inserted]));
    res.json({ message: 'Bootstrap complete', inserted });
  } catch (err) {
    handleMongooseError(res, err);
  }
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB connection error (runtime):', err);
});

// Connect once, then start server
(async () => {
  await connectDB();
  console.log('✅ MongoDB Connected Successfully');
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 EduExam Backend running on http://0.0.0.0:${PORT}`);
  });
})().catch((err) => {
  console.error('❌ Failed to start server:', err?.message || err);
  process.exit(1);
});
