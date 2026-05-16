const express = require("express");
const router = express.Router();
const controller = require("./controller");
const { auth, adminAuth } = require("../../middleware/auth");

// Get all (public)
router.get("/all", controller.getAllCategories);

// Admin-only operations
router.post("/add", auth, adminAuth, controller.addCategory); 
router.put("/:id", auth, adminAuth, controller.updateCategory);
router.delete("/:id", auth, adminAuth, controller.deleteCategory);

module.exports = router;
