const mongoose = require("mongoose");

const quizSchema = new mongoose.Schema({
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: true
    },
    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ''
    },
    dueDate: {
        type: Date
    },
    questions: [{
        question: { type: String, required: true },
        options: [{ type: String }],   // 4 options
        correctAnswer: { type: Number }, // index 0-3
        marks: { type: Number, default: 1 }
    }],
    submissions: [{
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        answers: [{ type: Number }], // index of selected option per question
        score: { type: Number, default: 0 },
        totalMarks: { type: Number, default: 0 },
        submittedAt: { type: Date, default: Date.now }
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("Quiz", quizSchema, "quizzes");
