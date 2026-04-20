import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/eduexam";

export async function connectDB() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ MongoDB connected successfully");
  } catch (err) {
    console.error("❌ MongoDB connection error:", err);
    process.exit(1);
  }
}

// Define Schemas
const examSchema = new mongoose.Schema(
  {
    title: String,
    date: Date,
  },
  { timestamps: true }
);

const hallSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    capacity: { type: Number, required: true },
  },
  { timestamps: true }
);

const hallticketSchema = new mongoose.Schema(
  {
    studentId: { type: Number, required: true },
    examId: { type: Number, required: true },
    seatNo: String,
  },
  { timestamps: true }
);

const leaverequestSchema = new mongoose.Schema(
  {
    staffId: { type: Number, required: true },
    reason: String,
    status: { type: String, default: "pending" },
  },
  { timestamps: true }
);

const leaveSchema = new mongoose.Schema(
  {
    staffId: { type: Number, required: true },
    fromDate: { type: Date, required: true },
    toDate: { type: Date, required: true },
  },
  { timestamps: true }
);

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    body: String,
    targetId: Number,
  },
  { timestamps: true }
);

const resultSchema = new mongoose.Schema(
  {
    studentId: { type: Number, required: true },
    examId: { type: Number, required: true },
    grade: String,
    marks: Number,
  },
  { timestamps: true }
);

const scheduleSchema = new mongoose.Schema(
  {
    examId: { type: Number, required: true },
    hallId: Number,
    startAt: Date,
    endAt: Date,
  },
  { timestamps: true }
);

const staffSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, unique: true, sparse: true },
    role: String,
  },
  { timestamps: true }
);

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    regNo: { type: String, unique: true, sparse: true },
    email: String,
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    username: { type: String, unique: true, required: true },
    password: { type: String, required: true },
    role: String,
  },
  { timestamps: true }
);

// Export Models
export const Exam = mongoose.model("Exam", examSchema);
export const Hall = mongoose.model("Hall", hallSchema);
export const HallTicket = mongoose.model("HallTicket", hallticketSchema);
export const LeaveRequest = mongoose.model("LeaveRequest", leaverequestSchema);
export const Leave = mongoose.model("Leave", leaveSchema);
export const Notification = mongoose.model("Notification", notificationSchema);
export const Result = mongoose.model("Result", resultSchema);
export const Schedule = mongoose.model("Schedule", scheduleSchema);
export const Staff = mongoose.model("Staff", staffSchema);
export const Student = mongoose.model("Student", studentSchema);
export const User = mongoose.model("User", userSchema);

export const models = {
  exams: Exam,
  halls: Hall,
  halltickets: HallTicket,
  leaverequests: LeaveRequest,
  leaves: Leave,
  notifications: Notification,
  results: Result,
  schedules: Schedule,
  staffs: Staff,
  students: Student,
  users: User,
};
