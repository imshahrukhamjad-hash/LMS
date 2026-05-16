const express = require("express");
const router = express.Router();
const {
    createQuiz,
    getQuizzesByCourse,
    getQuizById,
    submitQuiz,
    getQuizResults,
    deleteQuiz
} = require("./controller");
const { auth, teacherAuth } = require("../../middleware/auth");

router.post("/", auth, teacherAuth, createQuiz);                          // Teacher: create quiz
router.get("/course/:courseId", auth, getQuizzesByCourse);               // All users: get quizzes for a course
router.get("/:id", auth, getQuizById);                                    // All users: get single quiz
router.post("/:id/submit", auth, submitQuiz);                             // Student: submit answers
router.get("/:id/results", auth, teacherAuth, getQuizResults);           // Teacher: see all submissions
router.delete("/:id", auth, teacherAuth, deleteQuiz);                    // Teacher: delete quiz

module.exports = router;
