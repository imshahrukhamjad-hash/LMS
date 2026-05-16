const express = require("express");
const router = express.Router();
const {
    createLiveClass,
    getLiveClassesByCourse,
    getMyLiveClasses,
    getTeacherLiveClasses,
    getStudentLiveClasses,
    updateLiveClass,
    deleteLiveClass,
    getAllLiveClasses,
    getLiveClassCount
} = require("./controller");
const { auth, adminAuth, teacherAuth } = require("../../middleware/auth");

router.post("/", auth, teacherAuth, createLiveClass);
router.get("/course/:courseId", auth, getLiveClassesByCourse);
router.get("/my", auth, teacherAuth, getMyLiveClasses);
router.get("/teacher", auth, teacherAuth, getTeacherLiveClasses);
router.get("/student", auth, getStudentLiveClasses);     // Student: all live classes for enrolled courses
router.get("/count", auth, teacherAuth, getLiveClassCount);
router.get("/", auth, adminAuth, getAllLiveClasses);
router.put("/:id", auth, teacherAuth, updateLiveClass);
router.delete("/:id", auth, teacherAuth, deleteLiveClass);

module.exports = router;