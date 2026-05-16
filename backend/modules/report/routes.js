const express = require("express");
const router = express.Router();
const {
    createReport,
    getMyReports,
    getAllReports,
    updateReportStatus,
    resolveReportByStudent
} = require("./controller");
const { auth, adminAuth } = require("../../middleware/auth");
const multer = require("multer");

// Configure multer for evidence upload
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/");
    },
    filename: (req, file, cb) => {
        cb(null, `report_evidence_${Date.now()}_${file.originalname}`);
    }
});
const upload = multer({ storage });

router.post("/", auth, upload.single("evidence"), createReport);               // Log single report
router.get("/me", auth, getMyReports);              // Get personal reports
router.get("/admin/all", auth, adminAuth, getAllReports);  // Admin tracking
router.patch("/:id/status", auth, adminAuth, updateReportStatus); // Admin update
router.patch("/:id/resolve-by-student", auth, resolveReportByStudent); // Student manual remove

module.exports = router;
