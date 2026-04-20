import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectDB, models } from "./mongoClient";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

// Connect to MongoDB
await connectDB();

// List of models exposed via simple CRUD endpoints
const MODELS = [
  "exams",
  "halls",
  "halltickets",
  "leaverequests",
  "leaves",
  "notifications",
  "results",
  "schedules",
  "staffs",
  "students",
  "users",
];

// Basic dynamic CRUD handlers: GET collection, GET single, POST, PUT, DELETE
MODELS.forEach((model) => {
  const base = `/api/${model}`;
  const Model = (models as any)[model];

  if (!Model) return;

  app.get(base, async (req, res) => {
    try {
      const data = await Model.find();
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.get(`${base}/:id`, async (req, res) => {
    try {
      const id = req.params.id;
      const data = await Model.findById(id);
      if (!data) return res.status(404).json({ error: "Not found" });
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.post(base, async (req, res) => {
    try {
      const payload = req.body;
      const created = await Model.create(payload);
      res.status(201).json(created);
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.put(`${base}/:id`, async (req, res) => {
    try {
      const id = req.params.id;
      const payload = req.body;
      const updated = await Model.findByIdAndUpdate(id, payload, { new: true });
      res.json(updated);
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.delete(`${base}/:id`, async (req, res) => {
    try {
      const id = req.params.id;
      await Model.findByIdAndDelete(id);
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });
});

// Batch endpoint for saving results
app.post("/api/results/batch", async (req, res) => {
  try {
    const resultsData = Array.isArray(req.body) ? req.body : [];
    const savedResults = [];

    for (const result of resultsData) {
      const studentId = Number(result.studentId);
      const examId = Number(result.examId);

      if (isNaN(studentId) || isNaN(examId)) {
        continue;
      }

      // Check if result exists
      const existing = await models.results.findOne({
        studentId,
        examId,
      });

      let saved;
      if (existing) {
        // Update existing result
        saved = await models.results.findByIdAndUpdate(
          existing._id,
          {
            marks: Number(result.marks) || 0,
            grade: result.grade || result.status,
          },
          { new: true }
        );
      } else {
        // Create new result
        saved = await models.results.create({
          studentId,
          examId,
          marks: Number(result.marks) || 0,
          grade: result.grade || result.status,
        });
      }
      savedResults.push(saved);
    }

    res.status(201).json(savedResults);
  } catch (err) {
    console.error("Batch results error:", err);
    res.status(500).json({ error: String(err) });
  }
});

// Batch endpoints for other models
app.post("/api/schedules/batch", async (req, res) => {
  try {
    const items = Array.isArray(req.body) ? req.body : [];
    const saved = [];
    for (const item of items) {
      const created = await models.schedules.create({
        examId: Number(item.examId),
        hallId: Number(item.hallId) || null,
        startAt: item.startAt ? new Date(item.startAt) : null,
        endAt: item.endAt ? new Date(item.endAt) : null,
      });
      saved.push(created);
    }
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.post("/api/halltickets/batch", async (req, res) => {
  try {
    const items = Array.isArray(req.body) ? req.body : [];
    const saved = [];
    for (const item of items) {
      const created = await models.halltickets.create({
        studentId: Number(item.studentId),
        examId: Number(item.examId),
        seatNo: item.seatNo || null,
      });
      saved.push(created);
    }
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get("/api", (req, res) => {
  res.json({ models: MODELS });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
