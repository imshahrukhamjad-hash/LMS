const express = require("express");
const router = express.Router();
const {
    markAttendance,
    getAttendanceByCourse,
    getMyAttendance,
    requestAttendance,
    updateAttendanceStatus,
    getAllAttendance
} = require("./controller");
const { auth, teacherAuth, adminAuth } = require("../../middleware/auth");

router.post("/", auth, teacherAuth, markAttendance);
router.post("/request", auth, requestAttendance);
router.put("/status/:id", auth, teacherAuth, updateAttendanceStatus);
router.get("/course/:courseId", auth, teacherAuth, getAttendanceByCourse);
router.get("/course/:courseId/:date", auth, teacherAuth, getAttendanceByCourse);
router.get("/my", auth, getMyAttendance);
router.get("/my/:courseId", auth, getMyAttendance);
router.get("/all", auth, adminAuth, getAllAttendance);

module.exports = router;