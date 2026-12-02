const express = require("express");
const mongoose = require("mongoose");
const Student = require("../models/Student");

const router = express.Router();

// Reject malformed ids early instead of letting Mongoose throw
const validateId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: "Invalid ID format" });
  }
  next();
};

// CREATE  ->  POST /api/students
router.post("/", async (req, res) => {
  try {
    const student = await Student.create(req.body);
    res.status(201).json(student);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Email already exists" });
    }
    res.status(400).json({ message: err.message });
  }
});

// READ ALL  ->  GET /api/students   (optional: ?course=Math&page=1&limit=10)
router.get("/", async (req, res) => {
  try {
    const { course, page = 1, limit = 10 } = req.query;
    const filter = course ? { course } : {};
    const pageNum = Math.max(parseInt(page) || 1, 1);
    const limitNum = Math.max(parseInt(limit) || 10, 1);

    const [students, total] = await Promise.all([
      Student.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Student.countDocuments(filter),
    ]);

    res.json({ total, page: pageNum, limit: limitNum, data: students });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// READ ONE  ->  GET /api/students/:id
router.get("/:id", validateId, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ message: "Student not found" });
    res.json(student);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// UPDATE (full/partial)  ->  PUT /api/students/:id
router.put("/:id", validateId, async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, req.body, {
      new: true, // return the updated document
      runValidators: true,
    });
    if (!student) return res.status(404).json({ message: "Student not found" });
    res.json(student);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Email already exists" });
    }
    res.status(400).json({ message: err.message });
  }
});

// DELETE  ->  DELETE /api/students/:id
router.delete("/:id", validateId, async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ message: "Student not found" });
    res.json({ message: "Student deleted", deleted: student });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
