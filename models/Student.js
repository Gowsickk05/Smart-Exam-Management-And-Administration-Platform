import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    rollNumber: { type: String, required: true, unique: true },
    department: { type: String, required: true },
    semester: { type: Number, required: true },
    section: { type: String, required: true },
    password: { type: String, default: '12345' },
  },
  { timestamps: true }
);

// Collection name will be `students` (MongoDB pluralisation)
const Student = mongoose.model('Student', studentSchema);

export default Student;

