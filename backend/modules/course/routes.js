const express = require("express");
const router = express.Router();
const {
    createCourse,
    getAllCourses,
    getCourseById,
    getCoursesByTeacher,
    getCoursesByCategory,
    updateCourse,
    deleteCourse,
    approveCourse,
    getPendingCourses,
    addReview,
    getGlobalReviews,
    adminDeleteReview,
    uploadThumbnail
} = require("./controller");
const { auth, adminAuth, teacherAuth } = require("../../middleware/auth");

router.post("/", auth, teacherAuth, uploadThumbnail, createCourse);
router.get("/", getAllCourses);
router.get("/by-category/:category", getCoursesByCategory);
router.get("/pending", auth, adminAuth, getPendingCourses);
router.get("/my-courses", auth, teacherAuth, getCoursesByTeacher);
router.get("/:id", getCourseById);
router.put("/:id", auth, teacherAuth, uploadThumbnail, updateCourse);
router.delete("/:id", auth, deleteCourse);

router.put("/approve/:id", auth, adminAuth, approveCourse);
router.get("/reviews/admin", auth, adminAuth, getGlobalReviews);
router.delete("/reviews/admin/:courseId/:reviewId", auth, adminAuth, adminDeleteReview);
router.post("/:id/review", auth, addReview);

module.exports = router;