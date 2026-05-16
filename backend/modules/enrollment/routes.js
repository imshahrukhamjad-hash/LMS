const express = require("express");
const router = express.Router();
const {
    enrollInCourse,
    getMyEnrollments,
    getEnrollmentsByCourse,
    updateProgress,
    generateCertificate,
    markComplete,
    getTeacherStudents,
    deleteEnrollment,
    getAllEnrollments,
    issueCertificateAdmin
} = require("./controller");
const { auth, teacherAuth, adminAuth } = require("../../middleware/auth");

router.post("/", auth, enrollInCourse);
router.get("/my", auth, getMyEnrollments);
router.get("/all", auth, adminAuth, getAllEnrollments);           // Admin: get all enrollments
router.get("/teacher/students", auth, teacherAuth, getTeacherStudents);
router.get("/course/:courseId", auth, teacherAuth, getEnrollmentsByCourse);
router.put("/progress/:courseId", auth, updateProgress);
router.post("/certificate/:courseId", auth, generateCertificate);
router.put("/mark-complete/:enrollmentId", auth, teacherAuth, markComplete);
router.post("/issue-certificate/:enrollmentId", auth, adminAuth, issueCertificateAdmin);
router.delete("/:id", auth, adminAuth, deleteEnrollment);        // Admin only

module.exports = router;