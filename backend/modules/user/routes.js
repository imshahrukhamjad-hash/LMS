const express = require("express");
const router = express.Router();
const {
    getProfile,
    updateProfile,
    approveTeacher,
    getAllUsers,
    getTeachers,
    getStudents,
    uploadProfilePicture,
    unlockCategory,
    unlockCategories,
    getUnlockedCategories,
    switchCategory,
    updateLocation,
    deleteUser,
    toggleBlock,
    getAdminStats,
    getTeacherStats,
    getAllUsersForPasswordMgmt,
    adminChangePassword,
    submitUnblockAppeal,
    adminHandleUnblockAppeal
} = require("./controller");
const { auth, adminAuth, teacherAuth } = require("../../middleware/auth");

router.get("/profile", auth, getProfile);
router.put("/profile", auth, uploadProfilePicture, updateProfile);
router.put("/approve-teacher/:teacherId", auth, adminAuth, approveTeacher);
router.get("/all", auth, adminAuth, getAllUsers);
router.get("/teachers", auth, adminAuth, getTeachers);
router.get("/students", auth, adminAuth, getStudents);
router.post("/unlock-category", auth, unlockCategory);
router.post("/unlock-categories", auth, unlockCategories);
router.get("/categories", auth, getUnlockedCategories);
router.post("/switch-category", auth, switchCategory);
router.post("/update-location", auth, updateLocation);
router.delete("/:id", auth, adminAuth, deleteUser);
router.put("/toggle-block/:id", auth, adminAuth, toggleBlock);
router.get("/admin-stats", auth, adminAuth, getAdminStats);
router.get("/teacher-stats", auth, teacherAuth, getTeacherStats);
router.get("/passwords", auth, adminAuth, getAllUsersForPasswordMgmt);
router.put("/change-password/:id", auth, adminAuth, adminChangePassword);

// Teacher reporting system endpoints
router.post("/unblock-appeal", auth, submitUnblockAppeal);
router.put("/handle-unblock/:id", auth, adminAuth, adminHandleUnblockAppeal);

module.exports = router;