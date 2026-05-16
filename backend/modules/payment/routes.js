const express = require("express");
const router = express.Router();
const {
    getAllPayments,
    getPaymentsByTeacher,
    getTotalEarnings,
    createCheckoutSession,
    registerTeacherWithPayment,
    createRenewalCheckoutSession,
    renewTeacherLicense,
    createCategoryCheckoutSession,
    createUnlockAllCheckoutSession,
    createCourseCheckoutSession,
    verifyAndEnrollAfterPayment
} = require("./controller");
const { auth, adminAuth, teacherAuth } = require("../../middleware/auth");

router.post("/create-checkout-session", createCheckoutSession);
router.post("/register-with-payment", registerTeacherWithPayment);
router.post("/create-renewal-checkout-session", auth, createRenewalCheckoutSession);
router.post("/renew-license", auth, renewTeacherLicense);
router.post("/create-category-checkout-session", auth, createCategoryCheckoutSession);
router.post("/create-unlock-all-checkout-session", auth, createUnlockAllCheckoutSession);
router.post("/create-course-checkout-session", auth, createCourseCheckoutSession);
router.post("/verify-course-payment", auth, verifyAndEnrollAfterPayment);
router.get("/", auth, adminAuth, getAllPayments);
router.get("/teacher", auth, teacherAuth, getPaymentsByTeacher);
router.get("/earnings", auth, adminAuth, getTotalEarnings);

module.exports = router;