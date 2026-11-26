
const express = require("express");
const { body, validationResult } = require("express-validator");

const protect = require("../middleware/auth");
const admin = require("../middleware/admin");

const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  adminUpdateTicket,
} = require("../controllers/ticketController");

const router = express.Router();

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array(),
    });
  }

  next();
};

// Create ticket
router.post(
  "/",
  protect,
  [
    body("title").trim().isLength({ min: 3, max: 120 }),
    body("description").trim().isLength({ min: 10, max: 5000 }),
    body("category").isIn([
      "Technical",
      "Billing",
      "Account",
      "General",
      "Other",
    ]),
    body("priority")
      .optional()
      .isIn(["Low", "Medium", "High", "Urgent"]),
  ],
  validateRequest,
  createTicket
);

// Get all tickets (admin) or own tickets (user)
router.get("/", protect, getTickets);

// Admin update status/priority
router.patch("/:id/admin", protect, admin, adminUpdateTicket);

// Get single ticket
router.get("/:id", protect, getTicketById);

// Update own ticket
router.patch(
  "/:id",
  protect,
  [
    body("title").optional().trim().isLength({ min: 3, max: 120 }),
    body("description")
      .optional()
      .trim()
      .isLength({ min: 10, max: 5000 }),
    body("category")
      .optional()
      .isIn(["Technical", "Billing", "Account", "General", "Other"]),
    body("priority")
      .optional()
      .isIn(["Low", "Medium", "High", "Urgent"]),
  ],
  validateRequest,
  updateTicket
);

// Delete own ticket
router.delete("/:id", protect, deleteTicket);

module.exports = router;
