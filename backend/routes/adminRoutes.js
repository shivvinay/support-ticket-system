
const express = require("express");

const protect = require("../middleware/auth");
const admin = require("../middleware/admin");

const {
  getDashboardStats,
  getAllActivities,
} = require("../controllers/adminController");

const router = express.Router();

// All routes require login + admin role
router.use(protect, admin);

// Dashboard statistics
router.get("/dashboard", getDashboardStats);

// All activity logs
router.get("/activities", getAllActivities);

module.exports = router;
